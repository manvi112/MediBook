import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Spinner from '@/components/common/Spinner';
import { myDoctorProfileQuery } from '@/lib/queries';
import { isVerified } from '@/lib/verification';

const RequireVerified = () => {
  const { data, isLoading } = useQuery(myDoctorProfileQuery);

  if (isLoading) {
    return (
      <div className="py-20">
        <Spinner label="Loading" />
      </div>
    );
  }

  if (!isVerified(data?.profile)) return <Navigate to="/doctor/profile" replace />;

  return <Outlet />;
};

export default RequireVerified;
