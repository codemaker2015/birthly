import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Shared signed-in layout for /account (creators) and /admin. */
export default function Panel({ base }) {
  const { isAdmin, displayName, logout } = useAuth();
  return (
    <div className="admin">
      <header className="admin-bar">
        <Link to={base} className="admin-brand">
          <span>🎂</span> Birthly <small>{isAdmin ? 'Admin' : 'Creator'}</small>
        </Link>
        <nav>
          <span className="who" title={displayName}>
            {displayName}
          </span>
          <Link to={`${base}/new`} className="btn btn-primary btn-sm">
            <span>
              + New<span className="hide-sm"> surprise</span>
            </span>
          </Link>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </nav>
      </header>
      <main className="admin-main">
        <Outlet context={{ base, scope: isAdmin ? 'all' : 'mine' }} />
      </main>
    </div>
  );
}
