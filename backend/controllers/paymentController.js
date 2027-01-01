import appointmentModel from '../models/appointment.js';
import notificationModel from '../models/notification.js';
import { checkoutDetails, ensureOrder, recordOnlinePayment } from '../utils/payments.js';
import { createRefund, isRazorpayConfigured, verifyPaymentSignature, verifyWebhookSignature } from '../utils/razorpay.js';
import userModel from '../models/user.js';
import sendEmail from '../utils/sendEmail.js';
import { refundSentPatient } from '../utils/emailTemplates.js';
import { expirePendingAppointments } from '../utils/expirePendingAppointments.js';


export const getPaymentOrder = async (req, res) => {
  await expirePendingAppointments();

  const appointment = await appointmentModel.findById(req.params.id);
  if (!appointment || String(appointment.patient) !== String(req.session.userId)) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  if (appointment.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, message: 'This appointment is already paid' });
  }
  if (!appointment.doctorSnapshot?.consultationFee) {
    return res.status(400).json({ success: false, message: 'This appointment has no fee to pay' });
  }

  const holdOpen = appointment.status === 'awaiting_payment' && appointment.holdExpiresAt > new Date();
  if (!holdOpen && appointment.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: appointment.status === 'expired'
        ? 'The time to pay for this booking has run out. Please book the slot again.'
        : 'This appointment cannot be paid for yet',
    });
  }

  if (!isRazorpayConfigured()) {
    return res.status(503).json({ success: false, message: 'Online payments are not available right now' });
  }

  const order = await ensureOrder(appointment);
  res.status(200).json({ success: true, payment: checkoutDetails(appointment, order) });
};

export const verifyPayment = async (req, res) => {
  const { orderId, paymentId, signature } = req.body;

  if (!verifyPaymentSignature({ orderId, paymentId, signature })) {
    return res.status(400).json({ success: false, message: 'Payment could not be verified' });
  }

  const owned = await appointmentModel.exists({ 'payment.orderId': orderId, patient: req.session.userId });
  if (!owned) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const { appointment } = await recordOnlinePayment({ orderId, paymentId });
  res.status(200).json({ success: true, appointment });
};


export const razorpayWebhook = async (req, res) => {
  const signature = req.get('X-Razorpay-Signature');
  if (!verifyWebhookSignature(req.body, signature)) {
    return res.status(400).json({ success: false });
  }

  let event;
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.status(400).json({ success: false });
  }

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    if (payment?.order_id && payment?.id) {
      await recordOnlinePayment({ orderId: payment.order_id, paymentId: payment.id });
    }
  }

  if (event.event === 'refund.processed' || event.event === 'refund.failed') {
    const refund = event.payload?.refund?.entity;
    if (refund?.id) {
      const processed = event.event === 'refund.processed';
      await appointmentModel.updateOne(
        { 'refund.refundId': refund.id },
        {
          $set: processed
            ? { 'refund.status': 'processed', 'refund.processedAt': new Date() }
            : { 'refund.status': 'failed', 'refund.failureReason': 'Razorpay could not complete the refund', refundDue: true },
        },
      );
    }
  }

  res.status(200).json({ success: true });
};

export const markPaidAtClinic = async (req, res) => {
  const appointment = await appointmentModel.findById(req.params.id);
  if (!appointment || String(appointment.doctor) !== String(req.session.userId)) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  if (appointment.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, message: 'This appointment is already paid' });
  }
  // Patients pay at the clinic only after the consultation, so only a visit the
  // doctor has marked done can be paid there. This also means a clinic payment
  // can never belong to an appointment that is later cancelled and owed back.
  if (appointment.status !== 'completed') {
    return res.status(400).json({ success: false, message: 'Mark the visit as done before recording a payment at the clinic' });
  }

  const updated = await appointmentModel.findOneAndUpdate(
    { _id: appointment._id, paymentStatus: 'unpaid' },
    {
      $set: {
        paymentStatus: 'paid',
        'payment.method': 'clinic',
        'payment.amount': Math.round((appointment.doctorSnapshot?.consultationFee ?? 0) * 100),
        'payment.paidAt': new Date(),
      },
    },
    { returnDocument: 'after' },
  );
  if (!updated) {
    return res.status(400).json({ success: false, message: 'This appointment is already paid' });
  }

  await notificationModel.create({
    user: updated.patient,
    message: `Your payment for the appointment on ${updated.date.toDateString()} was received at the clinic`,
    type: 'appointment_reminder',
  });

  res.status(200).json({ success: true, appointment: updated });
};


export const listRefunds = async (req, res) => {
  const appointments = await appointmentModel
    .find({
      doctor: req.session.userId,
      $or: [{ refundDue: true }, { 'refund.status': { $in: ['sending', 'pending', 'processed'] } }],
    })
    .populate('patient', 'name email phone')
    .sort({ updatedAt: -1 })
    .limit(200);

  res.status(200).json({
    success: true,
    due: appointments.filter(a => a.refundDue),
    sent: appointments.filter(a => !a.refundDue),
  });
};

export const sendRefund = async (req, res) => {
  const claimed = await appointmentModel.findOneAndUpdate(
    {
      _id: req.params.id,
      doctor: req.session.userId,
      refundDue: true,
      'refund.status': { $ne: 'sending' },
    },
    { $set: { 'refund.status': 'sending' } },
    { returnDocument: 'after' },
  );

  if (!claimed) {
    return res.status(400).json({ success: false, message: 'There is no refund to send for this appointment' });
  }

  const amount = claimed.refund?.amount ?? claimed.payment?.amount;

  if (claimed.payment?.method === 'clinic') {
    claimed.set('refund.method', 'clinic');
    claimed.set('refund.status', 'processed');
    claimed.set('refund.amount', amount);
    claimed.set('refund.processedAt', new Date());
    claimed.refundDue = false;
    await claimed.save();
    await tellPatient(claimed, amount, false);
    return res.status(200).json({ success: true, appointment: claimed });
  }

  try {
    const refund = await createRefund({
      paymentId: claimed.payment.paymentId,
      amount,
      notes: { appointmentId: String(claimed._id) },
    });

    claimed.set('refund.method', 'online');
    claimed.set('refund.refundId', refund.id);
    claimed.set('refund.amount', amount);
    claimed.set('refund.status', refund.status === 'processed' ? 'processed' : 'pending');
    if (refund.status === 'processed') claimed.set('refund.processedAt', new Date());
    claimed.set('refund.failureReason', undefined);
    claimed.refundDue = false;
    await claimed.save();

    await tellPatient(claimed, amount, true);
    res.status(200).json({ success: true, appointment: claimed });
  } catch (error) {
    claimed.set('refund.status', 'failed');
    claimed.set('refund.failureReason', error.message);
    await claimed.save();
    res.status(502).json({ success: false, message: `Refund failed: ${error.message}` });
  }
};

const tellPatient = async (appointment, amount, online) => {
  const rupees = amount / 100;
  const dateStr = appointment.date.toDateString();

  await notificationModel.create({
    user: appointment.patient,
    message: online
      ? `₹${rupees} for your cancelled appointment on ${dateStr} has been refunded. It can take 5-7 working days to reach your account.`
      : `₹${rupees} for your cancelled appointment on ${dateStr} was refunded at the clinic.`,
    type: 'appointment_cancelled',
  });

  if (online) {
    const patient = await userModel.findById(appointment.patient).select('name email');
    if (patient) sendEmail({ to: patient.email, ...refundSentPatient(patient.name, rupees, dateStr) });
  }
};

