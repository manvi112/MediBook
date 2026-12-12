import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';

const DoctorApp = () => {
  const navItems = [
    { to: '/doctor/appointments', label: 'Appointments' },
    { to: '/doctor/patients', label: 'My patients' },
    { to: '/doctor/availability', label: 'Availability' },
    { to: '/doctor/assistant', label: 'Assistant' },
  ];

  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell navItems={navItems} sidebarFooter={trigger} profileTo="/doctor/profile" />
      )}
    </NotificationsPanel>
  );
};

export default DoctorApp;
