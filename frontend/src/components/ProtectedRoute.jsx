import { Navigate } from 'react-router-dom';
import { useAuth } from '../utils/auth';

const ProtectedRoute = ({ children, roleRequired }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="grid min-h-screen place-items-center text-brand-400">Cargando...</div>;
  if (!user) return <Navigate to="/login" replace />;

  const isAuthorized = !roleRequired ||
    (Array.isArray(roleRequired)
      ? roleRequired.includes(user.role)
      : user.role === roleRequired);

  if (!isAuthorized) return <Navigate to="/" replace />;

  return children;
};

export default ProtectedRoute;
