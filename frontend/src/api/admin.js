import api from './client';

export const pendingDoctors = (params) =>
  api.get('/admin/doctors/pending', { params }).then((r) => r.data);

export const approveDoctor = (profileId) =>
  api.put(`/admin/doctors/${profileId}/approve`).then((r) => r.data);

export const rejectDoctor = (profileId, payload) =>
  api.put(`/admin/doctors/${profileId}/reject`, payload).then((r) => r.data);

export const listUsers = (params) =>
  api.get('/admin/users', { params }).then((r) => r.data);

export const deactivateUser = (userId) =>
  api.delete(`/admin/users/${userId}`).then((r) => r.data);

export const reactivateUser = (userId) =>
  api.put(`/admin/users/${userId}/reactivate`).then((r) => r.data);

export const getDoctorDocumentLink = (profileId, field) =>
  api.get(`/admin/doctors/${profileId}/documents/${field}`).then((r) => r.data);
