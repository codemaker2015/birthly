import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** role="admin": admin only.  role="user": signed-in, 2FA-verified creator (admin is sent to /admin). */
export default function Guard({ role, children }) {
  const { loading, session, isAdmin, mfa } = useAuth();
  if (loading) return <div className="admin-loading">Loading…</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (role === 'admin') return isAdmin ? children : <Navigate to="/account" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (mfa === 'loading') return <div className="admin-loading">Loading…</div>;
  if (mfa !== 'ok') return <Navigate to="/mfa" replace />;
  return children;
}
