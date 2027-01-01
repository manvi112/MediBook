import { CalendarDays, Clock, RotateCcw, Sparkles, Users } from 'lucide-react';
import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';
import { usePrefetch } from '@/hooks/usePrefetch';
import {
  doctorAppointmentsQuery,
  doctorRefundsQuery,
  myDoctorProfileQuery,
  myPatientsQuery,
} from '@/lib/queries';

const DoctorApp = () => {
  const prefetch = usePrefetch();

  const navItems = [
    {
      to: '/doctor/appointments',
      label: 'Appointments',
      icon: CalendarDays,
      prefetch: prefetch(doctorAppointmentsQuery),
    },
    { to: '/doctor/patients', label: 'My patients', icon: Users, prefetch: prefetch(myPatientsQuery) },
    { to: '/doctor/availability', label: 'Availability', icon: Clock, prefetch: prefetch(myDoctorProfileQuery) },
    { to: '/doctor/refunds', label: 'Refunds', icon: RotateCcw, prefetch: prefetch(doctorRefundsQuery) },
    { to: '/doctor/assistant', label: 'Assistant', icon: Sparkles },
  ];


  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell
          navItems={navItems}
          headerAction={trigger}
          profileTo="/doctor/profile"
          profilePrefetch={prefetch(myDoctorProfileQuery)}
        />
      )}
    </NotificationsPanel>
  );
};

export default DoctorApp;
