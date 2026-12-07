import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function friendly(msg = '') {
  if (/invalid login/i.test(msg)) return 'Invalid email/username or password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first — check your inbox for the link.';
  if (/rate limit/i.test(msg)) return 'Too many attempts. Please wait a few minutes and try again.';
  return msg;
}

export default function AuthPage({ initialTab = 'signin' }) {
  const { login, signUp, session, isAdmin, loading } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState({ name: '', email: '', identifier: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // already signed in -> the route guards take it from here (2FA step, dashboard, …)
  if (!loading && session) return <Navigate to={isAdmin ? '/admin' : '/account'} replace />;

  function switchTab(t) {
    setTab(t);
    setError('');
    setSentTo('');
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (tab === 'signup') {
      if (form.password.length < 8) return setError('Password must be at least 8 characters.');
      if (form.password !== form.confirm) return setError('Passwords do not match.');
    }
    setBusy(true);
    try {
      if (tab === 'signin') await login(form.identifier, form.password);
      else {
        const { needsEmailConfirm } = await signUp(form);
        if (needsEmailConfirm) setSentTo(form.email.trim());
      }
    } catch (err) {
      setError(friendly(err.message));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo)
    return (
      <div className="admin-login">
        <div className="login-card">
          <div className="logo-mark">📬</div>
          <h1>Check your inbox</h1>
          <p className="muted">
            We sent a confirmation link to <b>{sentTo}</b>. Open it, then come back and sign in — you'll set up your authenticator app next.
          </p>
          <button className="btn btn-primary btn-block" onClick={() => switchTab('signin')}>
            Go to sign in
          </button>
        </div>
      </div>
    );

  return (
    <div className="admin-login">
      <form className="login-card" onSubmit={submit}>
        <Link to="/" className="logo-mark">
          🎂
        </Link>
        <h1>Birthly</h1>
        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'signin'} className={tab === 'signin' ? 'on' : ''} onClick={() => switchTab('signin')}>
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={tab === 'signup'} className={tab === 'signup' ? 'on' : ''} onClick={() => switchTab('signup')}>
            Create account
          </button>
        </div>

        {tab === 'signup' && (
          <label className="field">
            <span>Your name</span>
            <input value={form.name} onChange={set('name')} autoComplete="name" required />
          </label>
        )}
        {tab === 'signin' ? (
          <label className="field">
            <span>Email or username</span>
            <input value={form.identifier} onChange={set('identifier')} autoComplete="username" autoFocus required />
          </label>
        ) : (
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
        )}
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set('password')} autoComplete={tab === 'signin' ? 'current-password' : 'new-password'} required />
        </label>
        {tab === 'signup' && (
          <>
            <label className="field">
              <span>Confirm password</span>
              <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" required />
            </label>
            <p className="muted small tight">After creating your account you'll link an authenticator app (Google Authenticator, Authy, 1Password…). You'll need a 6-digit code every time you sign in.</p>
          </>
        )}
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Please wait…' : tab === 'signin' ? 'Sign in' : 'Create account'}
        </button>
      </form>
    </div>
  );
}
