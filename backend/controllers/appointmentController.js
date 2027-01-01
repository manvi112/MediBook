import mongoose from 'mongoose';
import appointmentModel from "../models/appointment.js";
import doctorProfileModel from '../models/doctorProfile.js';
import patientProfileModel from '../models/patientProfile.js';
import { isProfileComplete } from '../utils/doctorVisibility.js';
import {
  CANCELLATION_LEAD_MINUTES,
  availableSlotsCheck,
  bookingWindowError,
  clinicNow,
  getShiftForSlot,
  minutesUntil,
} from '../utils/availableSlotsCheck.js';
import { expirePendingAppointments } from '../utils/expirePendingAppointments.js';
import { LIVE_STATUSES, PAYMENT_HOLD_MINUTES } from '../utils/appointmentStatus.js';
import { checkoutDetails, ensureOrder, markRefundOwed } from '../utils/payments.js';
import { isRazorpayConfigured } from '../utils/razorpay.js';

import notificationModel from '../models/notification.js';
import userModel from '../models/user.js';
import sendEmail from '../utils/sendEmail.js';
import { buildPaginationMeta, getPagination } from '../utils/pagination.js';
import {
  appointmentBookedDoctor,
  appointmentConfirmedPatient,
  appointmentCancelledPatient,
  appointmentCancelledDoctor,
  appointmentCompletedPatient,
  appointmentAutoConfirmedDoctor,
} from '../utils/emailTemplates.js';

// Attaches the doctor's CURRENT clinic location to each appointment, because an
// appointment only points at the doctor's User, not at the DoctorProfile.
//
// Specialization and the fee are deliberately not fetched here: they live on the
// appointment itself as doctorSnapshot, taken when it was booked. The address is
// the opposite case, where the patient wants today's value, because that is where
// they actually have to go.
// Doctors never see awaiting_payment bookings: until the patient pays, it is a
// hold on the slot, not an appointment. Patients see all three live statuses,
// so an unpaid hold shows up with its Pay button.
const DOCTOR_LIVE_STATUSES = ['pending', 'confirmed'];

const applyUpcoming = (filter, query, liveStatuses = LIVE_STATUSES) => {
  if (query.upcoming !== 'true') return { date: -1 };

  const { date: today, minutes } = clinicNow();
  const startOfToday = new Date(`${today}T00:00:00.000Z`);
  const nowTime = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  filter.$or = [
    { date: { $gt: startOfToday } },
    { date: startOfToday, startTime: { $gte: nowTime } },
  ];

  if (!query.status) {
    filter.status = { $in: liveStatuses };
  }

  return { date: 1, startTime: 1 };
};

const withPatientInfo = async (appointments, doctorId) => {
  const patientIds = appointments.map(a => a.patient?._id).filter(Boolean);
  if (patientIds.length === 0) return appointments.map(a => a.toObject());

  const [profiles, visits] = await Promise.all([
    patientProfileModel
      .find({ user: { $in: patientIds } })
      .select('user age gender bloodGroup allergies existingConditions'),
    appointmentModel.aggregate([
      {
        $match: {
          doctor: new mongoose.Types.ObjectId(String(doctorId)),
          patient: { $in: patientIds },
          status: { $nin: ['cancelled', 'expired', 'awaiting_payment'] },
        },
      },
      { $group: { _id: '$patient', count: { $sum: 1 } } },
    ]),
  ]);

  const profileByUser = new Map(profiles.map(p => [String(p.user), p]));
  const visitsByUser = new Map(visits.map(v => [String(v._id), v.count]));

  return appointments.map(a => {
    const id = a.patient ? String(a.patient._id) : null;
    const profile = id ? profileByUser.get(id) : null;

    return {
      ...a.toObject(),
      patientInfo: profile
        ? {
            age: profile.age,
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            allergies: profile.allergies,
            existingConditions: profile.existingConditions,
          }
        : null,
      visitCount: id ? visitsByUser.get(id) ?? 0 : 0,
    };
  });
};

const withDoctorInfo = async (appointments) => {
  const doctorIds = appointments.map(a => a.doctor?._id).filter(Boolean);
  const profiles = await doctorProfileModel
    .find({ user: { $in: doctorIds } })
    .select('user city clinicAddress');
  const profileByUser = new Map(profiles.map(p => [String(p.user), p]));

  return appointments.map(a => {
    const p = a.doctor ? profileByUser.get(String(a.doctor._id)) : null;
    return {
      ...a.toObject(),
      doctorInfo: p ? { city: p.city, clinicAddress: p.clinicAddress } : null,
    };
  });
};

export const bookAppointment = async (req, res) => {
  const { doctorId, date, startTime, reason } = req.body;

  await expirePendingAppointments();

  const windowError = bookingWindowError(date);
  if (windowError) {
    return res.status(400).json({ success: false, message: windowError });
  }

  const doctor = await doctorProfileModel.findOne({ user: doctorId });
  if (!doctor || !doctor.isApproved || !isProfileComplete(doctor)) {
    return res.status(404).json({ success: false, message: 'Doctor not found or not available' });
  }

  // one active appointment per patient per doctor per day, so a single patient
  // cannot hold several of the same doctor's slots on the same date
  const alreadyBooked = await appointmentModel.findOne({
    patient: req.session.userId,
    doctor: doctorId,
    date: new Date(date),
    status: { $in: LIVE_STATUSES },
  });
  if (alreadyBooked) {
    return res.status(409).json({
      success: false,
      message: 'You already have an appointment with this doctor on that date',
    });
  }

  const availableSlots = await availableSlotsCheck(doctor, date);

  if (!availableSlots.includes(startTime)) {
    return res.status(400).json({ success: false, message: 'This slot is not available' });
  }

  // calculating endTime from the shift that contains this start time
  const daySchedule = getShiftForSlot(doctor, date, startTime);
  if (!daySchedule) {
    return res.status(400).json({ success: false, message: 'This slot is not available' });
  }

  const [startHour, startMin] = startTime.split(':').map(Number);
  const endTotal = startHour * 60 + startMin + daySchedule.slotDurationMinutes;
  const endHour = Math.floor(endTotal / 60).toString().padStart(2, '0');
  const endMin = (endTotal % 60).toString().padStart(2, '0');
  const endTime = `${endHour}:${endMin}`;

  const fee = doctor.consultationFee ?? 0;
  const payNow = doctor.autoConfirm && fee > 0;

  if (payNow && !isRazorpayConfigured()) {
    return res.status(503).json({ success: false, message: 'Online payments are not available right now. Please try again later.' });
  }

  const status = payNow ? 'awaiting_payment' : doctor.autoConfirm ? 'confirmed' : 'pending';

  let appointment;
  try {
    appointment = await appointmentModel.create({
      status,
      holdExpiresAt: payNow ? new Date(Date.now() + PAYMENT_HOLD_MINUTES * 60 * 1000) : undefined,
      patient: req.session.userId,
      doctor: doctorId,
      date: new Date(date),
      startTime,
      endTime,
      reason,
      // frozen at booking time, see the model for why
      doctorSnapshot: {
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.patient) {
        return res.status(409).json({
          success: false,
          message: 'You already have an appointment with this doctor on that date',
        });
      }
      return res.status(409).json({ success: false, message: 'This slot was just booked by someone else' });
    }
    throw error;
  }

  if (payNow) {
    try {
      const order = await ensureOrder(appointment);
      return res.status(201).json({
        success: true,
        appointment,
        payment: checkoutDetails(appointment, order),
      });
    } catch (error) {
      await appointmentModel.deleteOne({ _id: appointment._id });
      console.error('Could not create Razorpay order:', error.message);
      return res.status(502).json({ success: false, message: 'Could not start the payment. Please try again.' });
    }
  }

  const [patient, doctorUser] = await Promise.all([
    userModel.findById(req.session.userId).select('name'),
    userModel.findById(doctorId).select('name email'),
  ]);

  const confirmedNow = status === 'confirmed';

  await notificationModel.create({
    user: doctorId,
    message: confirmedNow
      ? `New confirmed appointment with ${patient.name} on ${date} at ${startTime}`
      : `New appointment request from ${patient.name} on ${date} at ${startTime}`,
    type: 'appointment_booked',
  });

  // not awaited: sendEmail logs and swallows its own failures, and the patient
  // should not wait for Gmail's SMTP handshake before getting a response
  const template = confirmedNow
    ? appointmentAutoConfirmedDoctor(patient.name, date, startTime)
    : appointmentBookedDoctor(patient.name, date, startTime);
  sendEmail({ to: doctorUser.email, ...template });

  res.status(201).json({ success: true, appointment });
};

export const getPatientAppointments = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  await expirePendingAppointments();

  const filter = { patient: req.session.userId };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const sort = applyUpcoming(filter, req.query);

  const [appointments, total] = await Promise.all([
    appointmentModel.find(filter)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email phone')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    appointmentModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    appointments: await withDoctorInfo(appointments),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

export const getDoctorAppointments = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  await expirePendingAppointments();

  const filter = { doctor: req.session.userId, status: { $ne: 'awaiting_payment' } };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const sort = applyUpcoming(filter, req.query, DOCTOR_LIVE_STATUSES);

  const [appointments, total] = await Promise.all([
    appointmentModel.find(filter)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    appointmentModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    appointments: await withPatientInfo(appointments, req.session.userId),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

export const updateAppointmentStatus = async (req, res) => {
  const { status } = req.body;
  const role = req.session.role;

  const appointment = await appointmentModel.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  // ownership: a user may only update an appointment that belongs to them
  const ownerId = role === 'patient' ? appointment.patient : appointment.doctor;
  if (String(ownerId) !== String(req.session.userId)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this appointment' });
  }

  if (['cancelled', 'completed', 'expired'].includes(appointment.status)) {
    return res.status(400).json({ success: false, message: 'Cannot update this appointment' });
  }

  if (role === 'doctor' && appointment.status === 'awaiting_payment') {
    return res.status(400).json({ success: false, message: "This booking is waiting for the patient's payment" });
  }

  if (role === 'patient' && status !== 'cancelled') {
    return res.status(403).json({ success: false, message: 'Patients can only cancel appointments' });
  }

  if (role === 'patient' && appointment.status === 'confirmed') {
    const minutesLeft = minutesUntil(appointment.date, appointment.startTime);

    if (minutesLeft < CANCELLATION_LEAD_MINUTES) {
      return res.status(400).json({
        success: false,
        message: `Appointments can only be cancelled at least ${CANCELLATION_LEAD_MINUTES / 60} hours before they start. Please call the clinic instead.`,
      });
    }
  }

  const doctorAllowedStatuses = ['confirmed', 'cancelled', 'completed'];
  if (role === 'doctor' && !doctorAllowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }
  if (role === 'doctor' && status === 'completed') {
    const minutesLeft = minutesUntil(appointment.date, appointment.endTime);

    if (minutesLeft > 0) {
      return res.status(400).json({
        success: false,
        message: 'This appointment has not finished yet',
      });
    }
  }

  appointment.status = status;

  if (status === 'cancelled') {
    appointment.cancelledBy = role;
    if (appointment.paymentStatus === 'paid') markRefundOwed(appointment, role);
  }
  await appointment.save();

  const [patient, doctor] = await Promise.all([
    userModel.findById(appointment.patient).select('name email'),
    userModel.findById(appointment.doctor).select('name email'),
  ]);
  const dateStr = appointment.date.toDateString();

  // emails are sent without awaiting, for the reason given in bookAppointment
  if (status === 'confirmed') {
    await notificationModel.create({
      user: appointment.patient,
      message: `Your appointment with Dr. ${doctor.name} has been confirmed`,
      type: 'appointment_confirmed',
    });
    sendEmail({ to: patient.email, ...appointmentConfirmedPatient(doctor.name, dateStr, appointment.startTime) });

  } else if (status === 'cancelled' && role === 'doctor') {
    await notificationModel.create({
      user: appointment.patient,
      message: `Your appointment with Dr. ${doctor.name} has been cancelled`,
      type: 'appointment_cancelled',
    });
    sendEmail({ to: patient.email, ...appointmentCancelledPatient(doctor.name, dateStr, appointment.startTime) });

  } else if (status === 'cancelled' && role === 'patient') {
    await notificationModel.create({
      user: appointment.doctor,
      message: `${patient.name} has cancelled their appointment on ${dateStr}`,
      type: 'appointment_cancelled',
    });
    sendEmail({ to: doctor.email, ...appointmentCancelledDoctor(patient.name, dateStr, appointment.startTime) });

  } else if (status === 'completed') {
    await notificationModel.create({
      user: appointment.patient,
      message: `Your appointment with Dr. ${doctor.name} has been completed`,
      type: 'appointment_reminder',
    });
    sendEmail({ to: patient.email, ...appointmentCompletedPatient(doctor.name) });
  }

  res.status(200).json({ success: true, appointment });
};
