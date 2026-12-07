import { Navigate, Route, Routes } from 'react-router-dom';
import { isConfigured } from './utils/supabase';
import Home from './pages/Home';
import Experience from './pages/Experience';
import AuthPage from './pages/AuthPage';
import MfaPage from './pages/MfaPage';
import Guard from './pages/Guard';
import Panel from './pages/Panel';
import Dashboard from './pages/admin/Dashboard';
import Editor from './pages/admin/Editor';
import ThemeFrame from './components/ThemeFrame';

function NotFound() {
  return (
    <ThemeFrame theme="golden">
      <main className="center-screen">
        <div className="gift">🔍</div>
        <h1 className="msg-title">Page not found</h1>
      </main>
    </ThemeFrame>
  );
}

export default function App() {
  if (!isConfigured)
    return (
      <div style={{ padding: 40, fontFamily: 'Inter, sans-serif' }}>
        <h1>Birthly needs Supabase</h1>
        <p>
          Create a <code>.env</code> file with <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, then restart the dev server.
        </p>
      </div>
    );

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/signup" element={<AuthPage initialTab="signup" />} />
      <Route path="/mfa" element={<MfaPage />} />
      <Route path="/admin/login" element={<Navigate to="/login" replace />} />
      <Route
        path="/admin"
        element={
          <Guard role="admin">
            <Panel base="/admin" />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="new" element={<Editor />} />
        <Route path="edit/:id" element={<Editor />} />
      </Route>
      <Route
        path="/account"
        element={
          <Guard role="user">
            <Panel base="/account" />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="new" element={<Editor />} />
        <Route path="edit/:id" element={<Editor />} />
      </Route>
      <Route path="/:slug" element={<Experience />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
