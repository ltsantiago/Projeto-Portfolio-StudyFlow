import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './Feedback';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Carregando sua área..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
