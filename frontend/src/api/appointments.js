import api from './client';

export const book = (payload) =>
  api.post('/appointments', payload).then((r) => r.data);

export const listForPatient = (params) =>
  api.get('/appointments/patient', { params }).then((r) => r.data);

export const listForDoctor = (params) =>
  api.get('/appointments/doctor', { params }).then((r) => r.data);

export const updateStatus = (id, status) =>
  api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data);
