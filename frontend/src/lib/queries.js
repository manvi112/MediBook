import { queryKeys } from '@/lib/queryKeys';
import * as appointmentsApi from '@/api/appointments';
import * as doctorsApi from '@/api/doctors';
import * as patientApi from '@/api/patient';
import * as notificationsApi from '@/api/notifications';
import * as adminApi from '@/api/admin';
import * as paymentsApi from '@/api/payments';


export const EMPTY_DOCTOR_FILTERS = { name: '', specialization: '', city: '' };

export const patientAppointmentsQuery = {
  queryKey: queryKeys.appointments.patient,
  queryFn: () => appointmentsApi.listForPatient({ limit: 100 }),
};

export const doctorListQuery = (filters) => ({
  queryKey: queryKeys.doctors.list(filters),
  queryFn: () =>
    doctorsApi.list({
      limit: 50,
      ...(filters.name && { name: filters.name }),
      ...(filters.specialization && { specialization: filters.specialization }),
      ...(filters.city && { city: filters.city }),
    }),
});

export const patientProfileQuery = {
  queryKey: queryKeys.patient.myProfile,
  queryFn: () => patientApi.getMyProfile(),
};

export const doctorAppointmentsQuery = {
  queryKey: queryKeys.appointments.doctor,
  queryFn: () => appointmentsApi.listForDoctor({ limit: 100 }),
};

export const myPatientsQuery = {
  queryKey: queryKeys.doctors.myPatients,
  queryFn: () => doctorsApi.getMyPatients({ limit: 50 }),
};

export const myDoctorProfileQuery = {
  queryKey: queryKeys.doctors.myProfile,
  queryFn: () => doctorsApi.getMyProfile(),
};

export const notificationsUnreadQuery = {
  queryKey: queryKeys.notifications.unread,
  queryFn: () => notificationsApi.list({ limit: 1 }),
};

export const notificationsListQuery = {
  queryKey: queryKeys.notifications.list,
  queryFn: () => notificationsApi.list({ limit: 50 }),
};

export const adminUsersQuery = (page, limit = 20) => ({
  queryKey: queryKeys.admin.users(page, limit),
  queryFn: () => adminApi.listUsers({ page, limit }),
});

export const adminPendingDoctorsQuery = (page, limit = 20) => ({
  queryKey: queryKeys.admin.pendingDoctors(page, limit),
  queryFn: () => adminApi.pendingDoctors({ page, limit }),
});

export const doctorRefundsQuery = {
  queryKey: queryKeys.appointments.refunds,
  queryFn: () => paymentsApi.listRefunds(),
};
