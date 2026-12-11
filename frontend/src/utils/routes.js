
export const homeFor = (role) => {
  if (role === 'patient') return '/patient/appointments';
  if (role === 'doctor') return '/doctor/appointments';
  if (role === 'admin') return '/admin/doctors';
  return '/';
};
