import api from './client';

export const list = (params) =>
  api.get('/notifications', { params }).then((r) => r.data);

export const markAsRead = (id) =>
  api.patch(`/notifications/${id}/read`).then((r) => r.data);
