import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, ADMIN_EMAIL } from '../utils/supabase';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

/**
 * mfa: 'loading' | 'none' (no authenticator linked yet) | 'challenge' (linked, needs a code) | 'ok' (2FA verified)
 * The admin account is exempt from the 2FA step.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = still loading
  const [mfa, setMfa] = useState('loading');

  const computeMfa = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return setMfa('none');
    if (s.session.user.email === ADMIN_EMAIL) return setMfa('ok');
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) return setMfa('none');
    if (data.currentLevel === 'aal2') setMfa('ok');
    else if (data.nextLevel === 'aal2') setMfa('challenge');
    else setMfa('none');
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      computeMfa();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s ?? null);
      if (event === 'SIGNED_OUT') return setMfa('none');
      if (event === 'SIGNED_IN' || event === 'MFA_CHALLENGE_VERIFIED') {
        setMfa((m) => (m === 'ok' ? m : 'loading'));
        setTimeout(computeMfa, 0); // never call supabase inside the auth callback directly
      }
    });
    return () => subscription.unsubscribe();
  }, [computeMfa]);

  const login = async (identifier, password) => {
    const id = identifier.trim().toLowerCase();
    const email = id.includes('@') ? id : `${id}@birthly.app`; // "admin" -> admin@birthly.app
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  /** Resolves { needsEmailConfirm } */
  const signUp = async ({ name, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/login` },
    });
    if (error) throw error;
    if (data.user && data.user.identities?.length === 0) throw new Error('An account with this email already exists. Please sign in.');
    return { needsEmailConfirm: !data.session };
  };

  const logout = () => supabase.auth.signOut();

  const user = session?.user ?? null;
  const value = {
    session,
    user,
    loading: session === undefined,
    isAdmin: user?.email === ADMIN_EMAIL,
    displayName: user?.user_metadata?.full_name || user?.email || '',
    mfa,
    refreshMfa: computeMfa,
    login,
    signUp,
    logout,
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
