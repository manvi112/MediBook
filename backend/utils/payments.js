import appointmentModel from '../models/appointment.js';
import notificationModel from '../models/notification.js';
import userModel from '../models/user.js';
import sendEmail from './sendEmail.js';
import { createOrder, razorpayKeyId } from './razorpay.js';
import {
  appointmentAutoConfirmedDoctor,
  appointmentConfirmedPatient,
  latePaymentSlotTaken,
} from './emailTemplates.js';

// A patient who cancels a paid appointment with enough notice gets this share of
// the fee back; the clinic keeps the rest. Inside the notice period the patient
// cannot cancel in the app at all, and a no-show gets nothing back.
export const PATIENT_REFUND_PERCENT = 90;

export const refundAmountFor = (appointment, cancelledBy) => {
  const paid = appointment.payment?.amount ?? amountInPaise(appointment);
  return cancelledBy === 'patient' ? Math.round((paid * PATIENT_REFUND_PERCENT) / 100) : paid;
};

export const markRefundOwed = (appointment, cancelledBy) => {
  appointment.refundDue = true;
  appointment.set('refund.amount', refundAmountFor(appointment, cancelledBy));
};

export const amountInPaise = (appointment) =>
  Math.round((appointment.doctorSnapshot?.consultationFee ?? 0) * 100);

export const ensureOrder = async (appointment) => {
  const amount = amountInPaise(appointment);

  if (appointment.payment?.orderId && appointment.payment.amount === amount) {
    return { orderId: appointment.payment.orderId, amount };
  }

  const order = await createOrder({
    amount,
    receipt: String(appointment._id),
    notes: { appointmentId: String(appointment._id) },
  });

  appointment.set('payment.orderId', order.id);
  appointment.set('payment.amount', amount);
  await appointment.save();

  return { orderId: order.id, amount };
};

export const checkoutDetails = (appointment, { orderId, amount }) => ({
  orderId,
  amount,
  currency: 'INR',
  keyId: razorpayKeyId(),
  appointmentId: appointment._id,
  holdExpiresAt: appointment.status === 'awaiting_payment' ? appointment.holdExpiresAt : null,
});

const notify = async (userId, message, type, email) => {
  await notificationModel.create({ user: userId, message, type });
  if (email) sendEmail(email);
};

export const recordOnlinePayment = async ({ orderId, paymentId }) => {
  const updated = await appointmentModel.findOneAndUpdate(
    { 'payment.orderId': orderId, paymentStatus: 'unpaid' },
    {
      $set: {
        paymentStatus: 'paid',
        'payment.paymentId': paymentId,
        'payment.method': 'online',
        'payment.paidAt': new Date(),
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    const existing = await appointmentModel.findOne({ 'payment.orderId': orderId });
    return { result: existing ? 'already_recorded' : 'unknown_order', appointment: existing };
  }

  const [patient, doctor] = await Promise.all([
    userModel.findById(updated.patient).select('name email'),
    userModel.findById(updated.doctor).select('name email'),
  ]);
  const dateStr = updated.date.toDateString();

  const confirmBooking = async () => {
    updated.status = 'confirmed';
    updated.holdExpiresAt = undefined;
    await updated.save();

    await notify(
      updated.doctor,
      `New confirmed appointment with ${patient?.name} on ${dateStr} at ${updated.startTime} (paid online)`,
      'appointment_booked',
      doctor && { to: doctor.email, ...appointmentAutoConfirmedDoctor(patient?.name, dateStr, updated.startTime) },
    );
    await notify(
      updated.patient,
      `Your appointment with Dr. ${doctor?.name} on ${dateStr} at ${updated.startTime} is confirmed`,
      'appointment_confirmed',
      patient && { to: patient.email, ...appointmentConfirmedPatient(doctor?.name, dateStr, updated.startTime) },
    );
  };

  if (updated.status === 'awaiting_payment') {
    await confirmBooking();
  } else if (updated.status === 'expired' && updated.holdExpiresAt) {
    try {
      await confirmBooking();
    } catch (error) {
      if (error.code !== 11000) throw error;
      updated.status = 'cancelled';
      updated.cancelledBy = 'system';
      markRefundOwed(updated, 'system');
      await updated.save();
      await notify(
        updated.patient,
        `Your payment for ${dateStr} at ${updated.startTime} arrived after the slot was released and someone else booked it. You will be refunded.`,
        'appointment_cancelled',
        patient && { to: patient.email, ...latePaymentSlotTaken(doctor?.name, dateStr, updated.startTime) },
      );
    }
  } else if (updated.status === 'cancelled') {
    markRefundOwed(updated, 'system');
    await updated.save();
  } else if (updated.status === 'completed') {
    await notify(
      updated.doctor,
      `${patient?.name} paid online for the visit on ${dateStr}`,
      'appointment_reminder',
    );
  }

  return { result: 'recorded', appointment: updated };
};
