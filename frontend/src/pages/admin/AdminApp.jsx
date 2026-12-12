import DashboardShell from '@/components/layout/DashboardShell';

const AdminApp = () => {
  const navItems = [
    { to: '/admin/doctors', label: 'Pending doctors' },
    { to: '/admin/users', label: 'Users' },
  ];

  return <DashboardShell navItems={navItems} />;
};

export default AdminApp;
