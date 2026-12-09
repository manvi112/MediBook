import appointmentModel from '../models/appointment.js';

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

export const bookingWindowError = (date) => {
  const selected = new Date(date);
  if (Number.isNaN(selected.getTime())) return 'Invalid date';

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  if (selected.getTime() < todayUtc) return 'Cannot book an appointment in the past';

  const daysAhead = Math.round((selected.getTime() - todayUtc) / (24 * 60 * 60 * 1000));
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

  const allSlots = new Set();
  for (const shift of shifts) {
    const startTotal = toMinutes(shift.startTime);
    const endTotal = toMinutes(shift.endTime);
    const duration = Number(shift.slotDurationMinutes);

    if (!Number.isFinite(duration) || duration <= 0) continue;

    for (let time = startTotal; time < endTotal; time += duration) {
      const hours = Math.floor(time / 60).toString().padStart(2, '0');
      const mins = (time % 60).toString().padStart(2, '0');
      allSlots.add(`${hours}:${mins}`);
    }
  }

  const bookedAppointments = await appointmentModel.find({
    doctor: doctor.user,
    date: selectedDate,
    status: { $in: ['pending', 'confirmed'] },
  });

  const bookedSlots = bookedAppointments.map(a => a.startTime);
  return [...allSlots].sort().filter(slot => !bookedSlots.includes(slot));
};
