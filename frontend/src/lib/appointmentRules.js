import { minutesUntil } from '@/utils/date';

export const CANCELLATION_LEAD_MINUTES = 120;

export const canPatientCancel = (appointment) => {
  if (appointment.status === 'pending') return true;
  if (appointment.status !== 'confirmed') return false;

  return minutesUntil(appointment.date, appointment.startTime) >= CANCELLATION_LEAD_MINUTES;
};

export const canMarkDone = (appointment) =>
  appointment.status === 'confirmed' && minutesUntil(appointment.date, appointment.endTime) <= 0;
