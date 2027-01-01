import api from './client';

export const list = (params) =>
  api.get('/notifications', { params }).then((r) => r.data);

export const markAsRead = (id) =>
  api.patch(`/notifications/${id}/read`).then((r) => r.data);

// one request that marks every unread notification of the user as read
export const markAllAsRead = () =>
  api.patch('/notifications/read-all').then((r) => r.data);
