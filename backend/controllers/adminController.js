import doctorProfileModel from '../models/doctorProfile.js';
import userModel from '../models/user.js';
import appointmentModel from '../models/appointment.js';
import { buildPaginationMeta, getPagination } from '../utils/pagination.js';

export const getPendingDoctors = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { isApproved: false };

  // documents are included on purpose: the admin needs the certificates to review
  const [doctors, total] = await Promise.all([
    doctorProfileModel
      .find(filter)
      .populate('user', 'name email phone')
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

export const approveDoctor = async (req, res) => {
  const doctor = await doctorProfileModel.findByIdAndUpdate(
    req.params.id,
    { $set: { isApproved: true } },
    { returnDocument: 'after' }
  ).populate('user', 'name email phone');

  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  res.status(200).json({ success: true, doctor });
};

export const rejectDoctor = async (req, res) => {
  const doctor = await doctorProfileModel.findByIdAndDelete(req.params.id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  await userModel.findByIdAndDelete(doctor.user);

  res.status(200).json({ success: true, message: 'Doctor rejected successfully' });
};

export const getAllUsers = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [users, total] = await Promise.all([
    userModel.find().select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    userModel.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

export const deleteUser = async (req, res) => {
  const user = await userModel.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  res.status(200).json({ success: true, message: "User deleted successfully" });
};

export const getAllAppointments = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [appointments, total] = await Promise.all([
    appointmentModel.find()
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email phone')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),
    appointmentModel.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    appointments,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};
