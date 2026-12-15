import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';
import { usePrefetch } from '@/hooks/usePrefetch';
import {
  doctorAppointmentsQuery,
  myDoctorProfileQuery,
  myPatientsQuery,
} from '@/lib/queries';

const DoctorApp = () => {
  const prefetch = usePrefetch();

  const navItems = [
    {
      to: '/doctor/appointments',
      label: 'Appointments',
      prefetch: prefetch(doctorAppointmentsQuery),
    },
    { to: '/doctor/patients', label: 'My patients', prefetch: prefetch(myPatientsQuery) },
    { to: '/doctor/availability', label: 'Availability', prefetch: prefetch(myDoctorProfileQuery) },
    { to: '/doctor/assistant', label: 'Assistant' },
  ];


  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell
          navItems={navItems}
          sidebarFooter={trigger}
          profileTo="/doctor/profile"
          profilePrefetch={prefetch(myDoctorProfileQuery)}
        />
      )}
    </NotificationsPanel>
  );
};

export default DoctorApp;
