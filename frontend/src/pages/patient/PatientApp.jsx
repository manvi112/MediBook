import { CalendarDays, Search } from 'lucide-react';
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
      icon: CalendarDays,
      prefetch: prefetch(patientAppointmentsQuery),
    },
    { to: '/patient/doctors', label: 'Find doctors', icon: Search, prefetch: prefetch(doctorsOnArrival) },
  ];


  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell
          navItems={navItems}
          headerAction={trigger}
          profileTo="/patient/profile"
          profilePrefetch={prefetch(patientProfileQuery)}
        />
      )}
    </NotificationsPanel>
  );
};

export default PatientApp;
