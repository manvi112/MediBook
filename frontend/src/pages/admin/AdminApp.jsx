import DashboardShell from '@/components/layout/DashboardShell';
import { usePrefetch } from '@/hooks/usePrefetch';
import { adminPendingDoctorsQuery, adminUsersQuery } from '@/lib/queries';

const AdminApp = () => {
  const prefetch = usePrefetch();

  const pendingFirstPage = adminPendingDoctorsQuery(1);
  const usersFirstPage = adminUsersQuery(1);

  const navItems = [
    { to: '/admin/doctors', label: 'Pending doctors', prefetch: prefetch(pendingFirstPage) },
    { to: '/admin/users', label: 'Users', prefetch: prefetch(usersFirstPage) },
  ];


  return <DashboardShell navItems={navItems} />;
};

export default AdminApp;
