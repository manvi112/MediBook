import mongoose from 'mongoose';
import doctorProfileModel from '../models/doctorProfile.js';
import appointmentModel from '../models/appointment.js';
import { availableSlotsCheck } from '../utils/availableSlotsCheck.js';
import { expirePendingAppointments } from '../utils/expirePendingAppointments.js';
import { completeProfileFilter } from '../utils/doctorVisibility.js';
import userModel from '../models/user.js';
import { buildPaginationMeta, getPagination } from '../utils/pagination.js';
import { LIVE_STATUSES } from '../utils/appointmentStatus.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAllDoctors = async (req, res) => {
  const { specialization, city, name } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = { isApproved: true, ...completeProfileFilter };

  if (specialization) filter.specialization = new RegExp(escapeRegex(String(specialization)), 'i');
  if (city) filter.city = new RegExp(escapeRegex(String(city)), 'i');

  // the name lives on the User document, so find matching doctor users first
  if (name) {
    const matchingUsers = await userModel
      .find({ role: 'doctor', name: new RegExp(escapeRegex(String(name)), 'i') })
      .select('_id');
    filter.user = { $in: matchingUsers.map(u => u._id) };
  }

  const [doctors, total] = await Promise.all([
    doctorProfileModel
      .find(filter)
      .select('-documents')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    doctorProfileModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    doctors,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

export const getDoctorById = async (req, res) => {
  const doctor = await doctorProfileModel
    .findOne({ user: req.params.id, isApproved: true, ...completeProfileFilter })
    .select('-documents')
    .populate('user', 'name');

  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  res.status(200).json({ success: true, doctor });
};

export const updateDoctorProfile = async (req, res) => {
  const { phone, ...updates } = req.body;

  if (phone) {
    await userModel.findByIdAndUpdate(
      req.session.userId,
      { $set: { phone } },
      { runValidators: true }
    );
  }

  const profile = Object.keys(updates).length
    ? await doctorProfileModel
        .findOneAndUpdate(
          { user: req.session.userId },
          { $set: updates },
          { returnDocument: 'after', runValidators: true }
        )
        .populate('user', 'name email phone')
    : await doctorProfileModel
        .findOne({ user: req.session.userId })
        .populate('user', 'name email phone');

  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found' });
  }

  res.status(200).json({ success: true, profile });
};

export const updateAvailability = async (req, res) => {
  const { weeklyAvailability } = req.body;

  const doctor = await doctorProfileModel.findOneAndUpdate(
    { user: req.session.userId },
    { $set: { weeklyAvailability } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  res.status(200).json({ success: true, doctor });
};

export const getAvailableSlots = async (req, res) => {
  await expirePendingAppointments();

  const doctor = await doctorProfileModel.findOne({
    user: req.params.id,
    isApproved: true,
    ...completeProfileFilter,
  });
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  const availableSlots = await availableSlotsCheck(doctor, req.query.date);

  res.status(200).json({ success: true, availableSlots });
};

export const updateTimeOff = async (req, res) => {
  const profile = await doctorProfileModel.findOneAndUpdate(
    { user: req.session.userId },
    { $set: { timeOff: req.body.timeOff } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found' });
  }

  res.status(200).json({ success: true, timeOff: profile.timeOff });
};

export const getTimeOffConflicts = async (req, res) => {
  const { startDate, endDate, allDay, startTime, endTime } = req.query;

  const appointments = await appointmentModel
    .find({
      doctor: req.session.userId,
      date: { $gte: new Date(startDate), $lte: new Date(endDate) },
      // settled appointments cannot clash with anything
      status: { $in: LIVE_STATUSES },
    })
    .populate('patient', 'name email phone')
    .sort({ date: 1, startTime: 1 });

  const conflicts =
    allDay === 'false'
      ? appointments.filter(a => a.startTime < endTime && a.endTime > startTime)
      : appointments;

  res.status(200).json({
    success: true,
    appointments: conflicts,
    counts: {
      confirmed: conflicts.filter(a => a.status === 'confirmed').length,
      pending: conflicts.filter(a => a.status === 'pending').length,
    },
  });
};

export const getDoctorProfile = async (req, res) => {
  const profile = await doctorProfileModel
    .findOne({ user: req.session.userId })
    .populate('user', 'name email phone');

  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found' });
  }

  res.status(200).json({ success: true, profile });
};

export const getMyPatients = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  // One row per patient with at least one real appointment with this doctor.
  const [result] = await appointmentModel.aggregate([
    {
      $match: {
        doctor: new mongoose.Types.ObjectId(req.session.userId),
        status: { $nin: ['cancelled', 'expired', 'awaiting_payment'] },
      },
    },
    {
      $group: {
        _id: '$patient',
        totalAppointments: { $sum: 1 },
        lastAppointment: { $max: '$date' },
      },
    },
    { $sort: { lastAppointment: -1 } },
    {
      $facet: {
        rows: [{ $skip: skip }, { $limit: limit }],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const rows = result?.rows ?? [];
  const total = result?.total?.[0]?.count ?? 0;

  const users = await userModel
    .find({ _id: { $in: rows.map(r => r._id) } })
    .select('name email phone');
  const userById = new Map(users.map(u => [String(u._id), u]));

  const patients = rows
    .filter(r => userById.has(String(r._id)))
    .map(r => ({
      patient: userById.get(String(r._id)),
      totalAppointments: r.totalAppointments,
      lastAppointment: r.lastAppointment,
    }));

  res.status(200).json({
    success: true,
    patients,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};
