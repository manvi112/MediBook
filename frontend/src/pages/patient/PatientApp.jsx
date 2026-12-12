import DashboardShell from '@/components/layout/DashboardShell';
import NotificationsPanel from '@/components/layout/NotificationsPanel';

const PatientApp = () => {
  const navItems = [
    { to: '/patient/appointments', label: 'My appointments' },
    { to: '/patient/doctors', label: 'Find doctors' },
    { to: '/patient/assistant', label: 'Assistant' },
  ];

  return (
    <NotificationsPanel>
      {(trigger) => (
        <DashboardShell
          navItems={navItems}
          sidebarFooter={trigger}
          profileTo="/patient/profile"
        />
      )}
    </NotificationsPanel>
  );
};

export default PatientApp;
