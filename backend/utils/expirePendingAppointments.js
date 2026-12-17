import appointmentModel from '../models/appointment.js';
import notificationModel from '../models/notification.js';
import { PENDING_EXPIRY_HOURS, clinicNow } from './availableSlotsCheck.js';

export const expirePendingAppointments = async () => {
  try {
    const { date: today, minutes } = clinicNow();

    const startOfToday = new Date(`${today}T00:00:00.000Z`);
    const nowTime = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const waitedTooLong = new Date(Date.now() - PENDING_EXPIRY_HOURS * 60 * 60 * 1000);

    const stale = await appointmentModel
      .find({
        status: 'pending',
        $or: [
          { date: { $lt: startOfToday } },
          { date: startOfToday, startTime: { $lte: nowTime } },
          { createdAt: { $lt: waitedTooLong } },
        ],
      })
      .select('_id patient date startTime');

    if (stale.length === 0) return 0;

    await appointmentModel.updateMany(
      { _id: { $in: stale.map(a => a._id) } },
      { $set: { status: 'expired' } },
    );

    await notificationModel.insertMany(
      stale.map(a => ({
        user: a.patient,
        message: `Your appointment request for ${a.date.toDateString()} at ${a.startTime} expired because it was not confirmed in time`,
        type: 'appointment_expired',
      })),
    );

    return stale.length;
  } catch (err) {
    console.error('Failed to expire pending appointments:', err.message);
    return 0;
  }
};

export default expirePendingAppointments;
