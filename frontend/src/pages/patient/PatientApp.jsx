import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';
import { usePrefetch } from '@/hooks/usePrefetch';
import {
  EMPTY_DOCTOR_FILTERS,
  doctorListQuery,
  patientAppointmentsQuery,
  patientProfileQuery,
} from '@/lib/queries';

const PatientApp = () => {
  const prefetch = usePrefetch();
  const doctorsOnArrival = doctorListQuery(EMPTY_DOCTOR_FILTERS);

  const navItems = [
    {
      to: '/patient/appointments',
      label: 'My appointments',
      prefetch: prefetch(patientAppointmentsQuery),
    },
    { to: '/patient/doctors', label: 'Find doctors', prefetch: prefetch(doctorsOnArrival) },
    // the assistant has nothing to fetch: its history lives in component state
    { to: '/patient/assistant', label: 'Assistant' },
  ];


  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell
          navItems={navItems}
          sidebarFooter={trigger}
          profileTo="/patient/profile"
          profilePrefetch={prefetch(patientProfileQuery)}
        />
      )}
    </NotificationsPanel>
  );
};

export default PatientApp;
