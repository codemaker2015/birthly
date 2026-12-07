import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout() {
  const { loading, isAdmin, logout } = useAuth();
  const loc = useLocation();

  if (loading) return <div className="admin-loading">Loading…</div>;
  if (!isAdmin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;

  return (
    <div className="admin">
      <header className="admin-bar">
        <Link to="/admin" className="admin-brand">
          <span>🎂</span> Birthly <small>Admin</small>
        </Link>
        <nav>
          <Link to="/admin/new" className="btn btn-primary btn-sm">
            + New surprise
          </Link>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </nav>
      </header>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
