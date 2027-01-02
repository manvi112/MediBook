import { BadgeCheck, CalendarDays, Clock, RotateCcw, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';
import { usePrefetch } from '@/hooks/usePrefetch';
import {
  doctorAppointmentsQuery,
  doctorRefundsQuery,
  myDoctorProfileQuery,
  myPatientsQuery,
} from '@/lib/queries';
import { isVerified } from '@/lib/verification';

const DoctorApp = () => {
  const prefetch = usePrefetch();

  const { data } = useQuery(myDoctorProfileQuery);
  const verified = isVerified(data?.profile);

  const tabs = [
    {
      to: '/doctor/appointments',
      label: 'Appointments',
      icon: CalendarDays,
      prefetch: prefetch(doctorAppointmentsQuery),
    },
    { to: '/doctor/patients', label: 'My patients', icon: Users, prefetch: prefetch(myPatientsQuery) },
    { to: '/doctor/availability', label: 'Availability', icon: Clock, prefetch: prefetch(myDoctorProfileQuery) },
    { to: '/doctor/refunds', label: 'Refunds', icon: RotateCcw, prefetch: prefetch(doctorRefundsQuery) },
  ];

  const navItems = verified
    ? tabs
    : [
        { to: '/doctor/profile', label: 'Get verified', icon: BadgeCheck },
        // no prefetch: the server would only refuse those requests
        ...tabs.map(({ prefetch: _, ...tab }) => ({ ...tab, locked: true })),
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
