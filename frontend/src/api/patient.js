import api from './client';

export const getMyProfile = () =>
  api.get('/patient/profile').then((r) => r.data);

export const updateMyProfile = (payload) =>
  api.patch('/patient/profile', payload).then((r) => r.data);
