import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { useAuth } from '../context/AuthContext';

/** Two-step page: link an authenticator app (first time) or enter the 6-digit code (every sign-in). */
export default function MfaPage() {
  const { session, loading, mfa, isAdmin, refreshMfa, logout } = useAuth();
  const [factorId, setFactorId] = useState(null);
  const [qr, setQr] = useState(null);
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (loading || !session || mfa === 'loading' || mfa === 'ok' || started.current) return;
    started.current = true;
    (async () => {
      const { data: f, error: fe } = await supabase.auth.mfa.listFactors();
      if (fe) return setError(fe.message);
      if (mfa === 'challenge') return setFactorId(f.totp?.[0]?.id ?? null);
      // first-time setup: drop any half-finished enrolment, then start a fresh one
      for (const x of (f.all || []).filter((x) => x.status === 'unverified')) await supabase.auth.mfa.unenroll({ factorId: x.id });
      const { data, error: ee } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Birthly ${Date.now()}` });
      if (ee) return setError(/disabled/i.test(ee.message) ? `${ee.message} — enable TOTP in Supabase → Authentication → Multi-Factor.` : ee.message);
      setFactorId(data.id);
      // qr_code is a raw SVG data-URI; re-encode it so every browser renders it reliably
      const raw = data.totp.qr_code || '';
      setQr(raw.startsWith('data:image/svg+xml') ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw.slice(raw.indexOf(',') + 1))}` : raw);
      setSecret(data.totp.secret);
    })();
  }, [loading, session, mfa]);

  if (loading || mfa === 'loading') return <div className="admin-loading">Loading…</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (isAdmin || mfa === 'ok') return <Navigate to={isAdmin ? '/admin' : '/account'} replace />;

  async function verify(e) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError('');
    const { error: ve } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    if (ve) {
      setError(/invalid/i.test(ve.message) ? 'That code didn’t work. Check your app and try again.' : ve.message);
      setCode('');
      setBusy(false);
      return;
    }
    await refreshMfa(); // flips mfa to 'ok' and the redirect above takes over
    setBusy(false);
  }

  const enrolling = mfa === 'none';
  return (
    <div className="admin-login">
      <form className="login-card" onSubmit={verify}>
        <div className="logo-mark">🔐</div>
        <h1>{enrolling ? 'Set up 2-step login' : 'Enter your code'}</h1>
        {enrolling ? (
          <>
            <p className="muted">
              <b>1.</b> Open an authenticator app (Google Authenticator, Authy, 1Password…) and scan this QR code.
            </p>
            <div className="qr-box">{qr ? <img src={qr} alt="Authenticator QR code" /> : <span className="muted small">{error ? '' : 'Preparing…'}</span>}</div>
            {secret && (
              <p className="muted small tight">
                Can't scan? Enter this key manually:
                <code className="secret">{secret}</code>
              </p>
            )}
            <p className="muted">
              <b>2.</b> Type the 6-digit code it shows to finish.
            </p>
          </>
        ) : (
          <p className="muted">Open your authenticator app and type the 6-digit code for Birthly.</p>
        )}
        <input
          className="code-input"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          placeholder="••••••"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          autoFocus
          aria-label="6-digit code"
        />
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6 || !factorId}>
          {busy ? 'Verifying…' : enrolling ? 'Verify & finish' : 'Verify'}
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={logout}>
          Cancel &amp; sign out
        </button>
      </form>
    </div>
  );
}
