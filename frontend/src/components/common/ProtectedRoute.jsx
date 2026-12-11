import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { homeFor } from '../../utils/routes';
import Spinner from './Spinner';

const ProtectedRoute = ({ allow }) => {
  const { user, loading } = useAuth();
  const location = useLocation();


  if (loading) return <Spinner fullScreen label="Checking your session" />;

  // state.from remembers where they were heading, so login can send them back
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  if (allow && !allow.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;

  return <Outlet />;
};

export default ProtectedRoute;
