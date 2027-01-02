import appointmentModel from '../models/appointment.js';
import doctorProfileModel from '../models/doctorProfile.js';
import notificationModel from '../models/notification.js';
import userModel from '../models/user.js';
import { clinicNow } from '../utils/availableSlotsCheck.js';
import sendEmail from '../utils/sendEmail.js';
import { LIVE_STATUSES } from '../utils/appointmentStatus.js';
import { rejectionLabel } from '../utils/verification.js';
import { LINK_MINUTES, documentLink } from '../utils/documentLinks.js';
import {
  appointmentCancelledAccountClosed,
  doctorApproved,
  doctorRejected,
} from '../utils/emailTemplates.js';

import { buildPaginationMeta, getPagination } from '../utils/pagination.js';

export const getPendingDoctors = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const deactivated = await userModel
    .find({ role: 'doctor', isActive: false })
    .select('_id');


  const filter = {
    verificationStatus: 'under_review',
    user: { $nin: deactivated.map(u => u._id) },
  };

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
  const doctor = await doctorProfileModel
    .findById(req.params.id)
    .populate('user', 'name email phone isActive');

  if (!doctor || !doctor.user) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  if (doctor.user.isActive === false) {
    return res.status(400).json({
      success: false,
      message: 'This account is deactivated. Reactivate it from Users before approving.',
    });
  }

  if (doctor.verificationStatus !== 'under_review') {
    return res.status(400).json({ success: false, message: 'This doctor has not sent their details for review' });
  }

  doctor.isApproved = true;
  doctor.verificationStatus = 'approved';
  doctor.rejection = undefined;
  await doctor.save();

  await notificationModel.create({
    user: doctor.user._id,
    message: 'Your account has been approved. Set your weekly availability so patients can book you.',
    type: 'account_approved',
  });
  // not awaited: sendEmail logs and swallows its own failures, and the admin
  // should not wait for the SMTP handshake
  sendEmail({ to: doctor.user.email, ...doctorApproved(doctor.user.name, `${process.env.CLIENT_URL}/login`) });

  res.status(200).json({ success: true, doctor });
};

export const rejectDoctor = async (req, res) => {
  const { reason, note } = req.body;

  const doctor = await doctorProfileModel.findById(req.params.id).populate('user', 'name email isActive');
  if (!doctor || !doctor.user) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }
  if (doctor.user.isActive === false) {
    return res.status(400).json({
      success: false,
      message: 'This account is deactivated. Manage it from Users instead.',
    });
  }
  if (doctor.verificationStatus !== 'under_review') {
    return res.status(400).json({ success: false, message: 'This doctor has not sent their details for review' });
  }

  doctor.isApproved = false;
  doctor.verificationStatus = 'rejected';
  doctor.rejection = { reason, note, at: new Date() };
  await doctor.save();

  const label = rejectionLabel(reason);
  await notificationModel.create({
    user: doctor.user._id,
    message: `Your verification needs a change: ${label}. Fix it and send your details again from your profile.`,
    type: 'account_approved',
  });
  sendEmail({
    to: doctor.user.email,
    ...doctorRejected(doctor.user.name, label, note, `${process.env.CLIENT_URL}/doctor/profile`),
  });

  res.status(200).json({ success: true, doctor });
};

export const getDoctorDocumentLink = async (req, res) => {
  const profile = await doctorProfileModel.findById(req.params.id).select('documents documentKeys');

  const url = profile && documentLink(profile, req.params.field);
  if (!url) return res.status(404).json({ success: false, message: 'That certificate was not sent' });

  res.status(200).json({ success: true, url, expiresInMinutes: LINK_MINUTES });
};

export const getAllUsers = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { role: req.query.role ? req.query.role : { $ne: 'admin' } };

  const [users, total] = await Promise.all([
    userModel.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    userModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

const cancelUpcomingFor = async (user) => {
  const side = user.role === 'doctor' ? 'doctor' : 'patient';
  const other = side === 'doctor' ? 'patient' : 'doctor';

  const { date: today, minutes } = clinicNow();
  const startOfToday = new Date(`${today}T00:00:00.000Z`);
  const nowTime = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  const upcoming = await appointmentModel
    .find({
      [side]: user._id,
      status: { $in: LIVE_STATUSES },
      $or: [
        { date: { $gt: startOfToday } },
        { date: startOfToday, startTime: { $gte: nowTime } },
      ],
    })
    .populate(other, 'name email');

  if (upcoming.length === 0) return 0;

  await appointmentModel.updateMany(
    { _id: { $in: upcoming.map(a => a._id) } },
    { $set: { status: 'cancelled', cancelledBy: 'admin' } },
  );
  await appointmentModel.updateMany(
    { _id: { $in: upcoming.map(a => a._id) }, paymentStatus: 'paid' },
    [{ $set: { refundDue: true, 'refund.amount': '$payment.amount' } }],
  );

  const closedName = side === 'doctor' ? `Dr. ${user.name}` : user.name;
  const affected = upcoming.filter(a => a[other]);

  await notificationModel.insertMany(
    affected.map(a => ({
      user: a[other]._id,
      message: `Your appointment with ${closedName} on ${a.date.toDateString()} at ${a.startTime} was cancelled because their account is no longer active`,
      type: 'appointment_cancelled',
    })),
  );
  for (const a of affected) {
    sendEmail({
      to: a[other].email,
      ...appointmentCancelledAccountClosed(closedName, a.date.toDateString(), a.startTime),
    });
  }

  return upcoming.length;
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

  const cancelled = await cancelUpcomingFor(user);

  // a deactivated doctor must also drop out of search, booking and the slots
  // endpoint, all of which already filter on isApproved
  if (user.role === 'doctor') {
    await doctorProfileModel.findOneAndUpdate(
      { user: user._id },
      { $set: { isApproved: false } }
    );
  }

  res.status(200).json({
    success: true,
    cancelled,
    message: cancelled
      ? `User deactivated. ${cancelled} upcoming appointment${cancelled === 1 ? ' was' : 's were'} cancelled and the other person notified.`
      : 'User deactivated. They had no upcoming appointments.',
  });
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
