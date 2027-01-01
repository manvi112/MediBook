import { CalendarDays, Search, Sparkles } from 'lucide-react';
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
    // the assistant has nothing to fetch: its history lives in component state
    { to: '/patient/assistant', label: 'Assistant', icon: Sparkles },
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
