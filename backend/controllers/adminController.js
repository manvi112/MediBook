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
  const doctor = await doctorProfileModel.findById(req.params.id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  // Only a doctor who was never approved can be removed outright: they could
  // neither sign in nor be booked, so there are no appointments or notifications
  // to orphan, and deleting frees the email address again.
  // An approved doctor has history, so they must be deactivated instead.
  if (doctor.isApproved) {
    return res.status(400).json({
      success: false,
      message: 'This doctor is already approved. Deactivate the account instead.',
    });
  }

  await doctorProfileModel.findByIdAndDelete(doctor._id);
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

// Deactivates rather than deletes. Appointment history is a medical record that
// should not disappear, and removing the User row would leave their profile,
// appointments and notifications referencing an id that no longer exists.
export const deleteUser = async (req, res) => {
  if (String(req.params.id) === String(req.session.userId)) {
    return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
  }

  const user = await userModel.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  // admin accounts are protected here, so the panel can never be left with
  // nobody able to administer it
  if (user.role === 'admin') {
    return res.status(403).json({ success: false, message: 'Admin accounts cannot be deactivated' });
  }

  user.isActive = false;
  await user.save();

  // a deactivated doctor must also drop out of search, booking and the slots
  // endpoint, all of which already filter on isApproved
  if (user.role === 'doctor') {
    await doctorProfileModel.findOneAndUpdate(
      { user: user._id },
      { $set: { isApproved: false } }
    );
  }

  res.status(200).json({ success: true, message: 'User deactivated successfully' });
};

export const reactivateUser = async (req, res) => {
  const user = await userModel
    .findByIdAndUpdate(req.params.id, { $set: { isActive: true } }, { returnDocument: 'after' })
    .select('-password');

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  // a doctor's profile is left unapproved on purpose: an admin should review the
  // account again before it becomes bookable
  res.status(200).json({
    success: true,
    user,
    message: user.role === 'doctor'
      ? 'Doctor reactivated. Approve the account again to make it bookable.'
      : 'User reactivated successfully',
  });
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
