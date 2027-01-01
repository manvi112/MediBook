import appointmentModel from '../models/appointment.js';
import { LIVE_STATUSES } from './appointmentStatus.js';

const toMinutes = (time) => {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
};

// Every working block (shift) the doctor has on the weekday of `date`.
// timeZone 'UTC' because "YYYY-MM-DD" is parsed as UTC midnight; without it the
// weekday could shift by one on a server running behind UTC.
export const getDayShifts = (doctor, date) => {
  const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return doctor.weeklyAvailability.filter(d => d.day === dayName);
};

// The shift that a given start time belongs to (used to read its slot duration).
export const getShiftForSlot = (doctor, date, startTime) => {
  const start = toMinutes(startTime);
  return getDayShifts(doctor, date).find(
    shift => start >= toMinutes(shift.startTime) && start < toMinutes(shift.endTime)
  );
};

export const MAX_BOOKING_DAYS_AHEAD = 30;


export const CLINIC_TIME_ZONE = 'Asia/Kolkata';

export const MIN_LEAD_MINUTES = 15;
export const CANCELLATION_LEAD_MINUTES = 120;

export const PENDING_EXPIRY_HOURS = 24;

export const clinicNow = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23', // h23 not hour12:false, which can report midnight as "24"
  }).formatToParts(new Date());

  const part = (type) => parts.find(p => p.type === type).value;

  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    minutes: (Number(part('hour')) % 24) * 60 + Number(part('minute')),
  };
};

export const toIsoDate = (value) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);

export const minutesUntil = (date, startTime) => {
  const { date: today, minutes: nowMinutes } = clinicNow();

  const days = Math.round(
    (Date.parse(`${toIsoDate(date)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000
  );

  return days * 1440 + toMinutes(startTime) - nowMinutes;
};

export const bookingWindowError = (date) => {
  if (Number.isNaN(new Date(date).getTime())) return 'Invalid date';

  const iso = toIsoDate(date);
  const { date: today } = clinicNow();

  if (iso < today) return 'Cannot book an appointment in the past';

  const daysAhead = Math.round(
    (Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000
  );
  if (daysAhead > MAX_BOOKING_DAYS_AHEAD) {
    return `Appointments can only be booked up to ${MAX_BOOKING_DAYS_AHEAD} days in advance`;
  }

  return null;
};

export const availableSlotsCheck = async (doctor, date) => {
  const selectedDate = new Date(date);

  // no slots for a date nobody is allowed to book
  if (bookingWindowError(date)) return [];

  // an offline doctor is not taking bookings
  if (doctor.isOnline === false) return [];

  const shifts = getDayShifts(doctor, date);
  if (shifts.length === 0) return [];

  const iso = toIsoDate(date);

  /*
    The exception half of the schedule: periods the doctor is away.
  */
  const offPeriods = (doctor.timeOff ?? []).filter(
    period => iso >= toIsoDate(period.startDate) && iso <= toIsoDate(period.endDate),
  );

  if (offPeriods.some(period => period.allDay !== false)) return [];

  const offRanges = offPeriods.map(period => [
    toMinutes(period.startTime),
    toMinutes(period.endTime),
  ]);

  const { date: today, minutes: nowMinutes } = clinicNow();
  const earliestStart = iso === today ? nowMinutes + MIN_LEAD_MINUTES : -1;

  const slotEnds = new Map();
  for (const shift of shifts) {
    const startTotal = toMinutes(shift.startTime);
    const endTotal = toMinutes(shift.endTime);
    const duration = Number(shift.slotDurationMinutes);

    if (!Number.isFinite(duration) || duration <= 0) continue;


    for (let time = startTotal; time + duration <= endTotal; time += duration) {
      if (time < earliestStart) continue;

      // a slot is lost if it OVERLAPS the time off, not only if it starts
      // inside it: a 12:45 half hour slot runs into a 13:00 break, and the
      // doctor is not there for the second half of it
      const slotEnd = time + duration;
      if (offRanges.some(([from, to]) => time < to && slotEnd > from)) continue;

      slotEnds.set(time, slotEnd);
    }
  }

  const bookedAppointments = await appointmentModel.find({
    doctor: doctor.user,
    date: selectedDate,
    status: { $in: LIVE_STATUSES },
  });

  const bookedRanges = bookedAppointments.map(a => [toMinutes(a.startTime), toMinutes(a.endTime)]);

  return [...slotEnds]
    .filter(([start, end]) => !bookedRanges.some(([from, to]) => start < to && end > from))
    .map(([start]) => start)
    .sort((a, b) => a - b)
    .map(time => {
      const hours = Math.floor(time / 60).toString().padStart(2, '0');
      const mins = (time % 60).toString().padStart(2, '0');
      return `${hours}:${mins}`;
    });
};
