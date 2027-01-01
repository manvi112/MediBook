import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'appointment_booked',
        'appointment_confirmed',
        'appointment_cancelled',
        'appointment_reminder',
        'appointment_expired',
        'account_approved',
      ],
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// getNotifications filters on user and sorts by createdAt, so both belong in one
// index, in that order: equality first, then the sort field.
notificationSchema.index({ user: 1, createdAt: -1 });

const notificationModel = mongoose.model('Notification', notificationSchema);

export default notificationModel;