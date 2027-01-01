import notificationModel from '../models/notification.js';
import { buildPaginationMeta, getPagination } from '../utils/pagination.js';

export const getNotifications = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.session.userId };

  // unreadCount is counted in the database, not by loading every notification
  const [notifications, total, unreadCount] = await Promise.all([
    notificationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    notificationModel.countDocuments(filter),
    notificationModel.countDocuments({ ...filter, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
};

export const markAsRead = async (req, res) => {
  // matching on the user too, so nobody can mark someone else's notification read
  const notification = await notificationModel.findOneAndUpdate(
    { _id: req.params.id, user: req.session.userId },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  );

  if (!notification) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }

  res.status(200).json({ success: true, notification });
};

export const markAllAsRead = async (req, res) => {
  const result = await notificationModel.updateMany(
    { user: req.session.userId, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({ success: true, updated: result.modifiedCount });
};
