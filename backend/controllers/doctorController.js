import mongoose from 'mongoose';
import doctorProfileModel from '../models/doctorProfile.js';
import appointmentModel from '../models/appointment.js';
import { availableSlotsCheck } from '../utils/availableSlotsCheck.js';
import userModel from '../models/user.js';


const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAllDoctors = async (req, res) => {
  try {
    const { specialization, city, name } = req.query;
    const filter = { isApproved: true };

    if (specialization) filter.specialization = new RegExp(escapeRegex(String(specialization)), 'i');
    if (city) filter.city = new RegExp(escapeRegex(String(city)), 'i');

    // the name lives on the User document, so find matching doctor users first
    if (name) {
      const matchingUsers = await userModel
        .find({ role: 'doctor', name: new RegExp(escapeRegex(String(name)), 'i') })
        .select('_id');
      filter.user = { $in: matchingUsers.map(u => u._id) };
    }

    const doctors = await doctorProfileModel
      .find(filter)
      .select('-documents')
      .populate('user', 'name');

    res.status(200).json({ success: true, doctors });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDoctorById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const doctor = await doctorProfileModel
      .findOne({ user: req.params.id, isApproved: true })
      .select('-documents')
      .populate('user', 'name');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    res.status(200).json({ success: true, doctor });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDoctorProfile = async (req, res) => {
  try {
    if (req.body.phone) {
      await userModel.findByIdAndUpdate(
        req.session.userId,
        { $set: { phone: req.body.phone } },
        { runValidators: true }
      );
    }

    const allowedFields = [
      'specialization',
      'qualification',
      'experienceYears',
      'consultationFee',
      'bio',
      'city',
      'clinicAddress',
      'isOnline',
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0 && !req.body.phone) {
      return res.status(400).json({ success: false, message: 'No valid fields to update' });
    }

    const profile = await doctorProfileModel.findOneAndUpdate(
      { user: req.session.userId },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).populate('user', '-password');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, profile });

  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAvailability = async (req, res) => {
  try {
    const { weeklyAvailability } = req.body;

    if (!weeklyAvailability || !Array.isArray(weeklyAvailability)) {
      return res.status(400).json({ success: false, message: 'weeklyAvailability must be an array' });
    }

    const doctor = await doctorProfileModel.findOneAndUpdate(
      { user: req.session.userId },
      { $set: { weeklyAvailability } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    res.status(200).json({ success: true, doctor });

  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required' });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const doctor = await doctorProfileModel.findOne({ user: req.params.id, isApproved: true });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }


    const availableSlots = await availableSlotsCheck(doctor, date);

    res.status(200).json({ success: true, availableSlots });

  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDoctorProfile = async (req, res) => {
  try {
    const profile = await doctorProfileModel
      .findOne({ user: req.session.userId })
      .populate('user', '-password');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.status(200).json({ success: true, profile });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyPatients = async (req, res) => {
  try {
    const summary = await appointmentModel.aggregate([
      { $match: { doctor: new mongoose.Types.ObjectId(req.session.userId), status: { $ne: 'cancelled' } } },
      { $group: { _id: '$patient', totalAppointments: { $sum: 1 }, lastAppointment: { $max: '$date' } } },
      { $sort: { lastAppointment: -1 } },
    ]);

    const users = await userModel
      .find({ _id: { $in: summary.map(s => s._id) } })
      .select('name email phone');
    const userById = new Map(users.map(u => [String(u._id), u]));

    const patients = summary
      .filter(s => userById.has(String(s._id)))
      .map(s => ({
        patient: userById.get(String(s._id)),
        totalAppointments: s.totalAppointments,
        lastAppointment: s.lastAppointment,
      }));

    res.status(200).json({ success: true, patients });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};