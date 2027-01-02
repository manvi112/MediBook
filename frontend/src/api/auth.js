import api from './client';


export const signupPatient = (payload) =>
  api.post('/auth/signup/patient', payload).then((r) => r.data);

export const signupDoctor = (formData) =>
  api.post('/auth/signup/doctor', formData).then((r) => r.data);

export const login = (payload) =>
  api.post('/auth/login', payload).then((r) => r.data);

export const logout = () =>
  api.post('/auth/logout').then((r) => r.data);

export const getMe = () =>
  api.get('/auth/me').then((r) => r.data);

export const forgotPassword = (email) =>
  api.post('/auth/forgot-password', { email }).then((r) => r.data);

export const resetPassword = (payload) =>
  api.post('/auth/reset-password', payload).then((r) => r.data);

export const checkEmail = (email) =>
  api.post('/auth/check-email', { email }).then((r) => r.data);

export const changePassword = (payload) =>
  api.patch('/auth/password', payload).then((r) => r.data);
