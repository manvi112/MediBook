import api from './client';


export const list = (params) =>
  api.get('/doctors', { params }).then((r) => r.data);

export const getById = (userId) =>
  api.get(`/doctors/${userId}`).then((r) => r.data);

export const getSlots = (userId, date) =>
  api.get(`/doctors/${userId}/slots`, { params: { date } }).then((r) => r.data);


export const getMyProfile = () =>
  api.get('/doctors/profile').then((r) => r.data);

export const updateMyProfile = (payload) =>
  api.patch('/doctors/profile', payload).then((r) => r.data);


export const updateAvailability = (weeklyAvailability) =>
  api.patch('/doctors/profile/availability', { weeklyAvailability }).then((r) => r.data);

export const getMyPatients = (params) =>
  api.get('/doctors/patients', { params }).then((r) => r.data);

export const updateTimeOff = (timeOff) =>
  api.patch('/doctors/profile/time-off', { timeOff }).then((r) => r.data);

// what a proposed away period would clash with, asked before it is saved
export const getTimeOffConflicts = (params) =>
  api.get('/doctors/profile/time-off/conflicts', { params }).then((r) => r.data);

export const submitVerification = (formData) =>
  api.post('/doctors/verification', formData).then((r) => r.data);

export const getMyDocumentLink = (field) =>
  api.get(`/doctors/verification/documents/${field}`).then((r) => r.data);
