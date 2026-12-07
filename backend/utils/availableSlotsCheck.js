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

export const availableSlotsCheck = async (doctor, date) => {
  const selectedDate = new Date(date);

  // an offline doctor is not taking bookings
  if (doctor.isOnline === false) return [];

  const shifts = getDayShifts(doctor, date);
  if (shifts.length === 0) return [];

  const allSlots = new Set();
  for (const shift of shifts) {
    const startTotal = toMinutes(shift.startTime);
    const endTotal = toMinutes(shift.endTime);

    for (let time = startTotal; time < endTotal; time += shift.slotDurationMinutes) {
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
