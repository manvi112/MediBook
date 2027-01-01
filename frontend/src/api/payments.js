import api from './client';


export const getOrder = (appointmentId) =>
  api.post(`/payments/appointments/${appointmentId}/order`).then((r) => r.data);

export const verify = (result) =>
  api.post('/payments/verify', result).then((r) => r.data);

export const listRefunds = () =>
  api.get('/payments/refunds').then((r) => r.data);

export const sendRefund = (appointmentId) =>
  api.post(`/payments/appointments/${appointmentId}/refund`).then((r) => r.data);

export const markPaidAtClinic = (appointmentId) =>
  api.patch(`/payments/appointments/${appointmentId}/clinic`).then((r) => r.data);
