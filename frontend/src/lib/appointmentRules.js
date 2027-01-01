import { minutesUntil } from '@/utils/date';

export const CANCELLATION_LEAD_MINUTES = 120;

export const canPatientCancel = (appointment) => {
  if (appointment.status === 'pending' || appointment.status === 'awaiting_payment') return true;
  if (appointment.status !== 'confirmed') return false;

  return minutesUntil(appointment.date, appointment.startTime) >= CANCELLATION_LEAD_MINUTES;
};

export const canMarkDone = (appointment) =>
  appointment.status === 'confirmed' && minutesUntil(appointment.date, appointment.endTime) <= 0;

const feeOf = (appointment) => appointment.doctorSnapshot?.consultationFee ?? 0;

export const PATIENT_REFUND_PERCENT = 90;

const paidRupees = (appointment) =>
  (appointment.payment?.amount ?? feeOf(appointment) * 100) / 100;

export const cancelDescription = (appointment, viewer) => {
  const paid = appointment.paymentStatus === 'paid';

  if (viewer === 'doctor') {
    return paid
      ? `This appointment is paid. Cancelling it refunds the patient the full ₹${paidRupees(appointment)}, which you then send from Refunds.`
      : 'The patient is notified and the slot is freed for someone else.';
  }

  if (paid) {
    const back = Math.round(paidRupees(appointment) * PATIENT_REFUND_PERCENT) / 100;
    return `You've paid for this appointment. Cancelling it refunds ${PATIENT_REFUND_PERCENT}% of the fee (₹${back}). The doctor sends the refund, and it can take 5-7 working days to reach you.`;
  }
  return 'The doctor is told, and the slot goes back up for anyone else to book. You can book again, but this time may be gone.';
};


export const canPayNow = (appointment) => {
  if (appointment.paymentStatus === 'paid' || feeOf(appointment) <= 0) return false;

  if (appointment.status === 'awaiting_payment') {
    return new Date(appointment.holdExpiresAt).getTime() > Date.now();
  }
  return appointment.status === 'completed';
};

export const canMarkPaidAtClinic = (appointment) =>
  appointment.status === 'completed' &&
  appointment.paymentStatus !== 'paid' &&
  feeOf(appointment) > 0;

