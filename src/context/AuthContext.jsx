import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, ADMIN_EMAIL } from '../utils/supabase';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = still loading

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, s) => setSession(s ?? null));
    return () => subscription.unsubscribe();
  }, []);

  const login = async (username, password) => {
    const u = username.trim().toLowerCase();
    const email = u.includes('@') ? u : `${u}@birthly.app`;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const logout = () => supabase.auth.signOut();

  const value = {
    session,
    loading: session === undefined,
    isAdmin: session?.user?.email === ADMIN_EMAIL,
    login,
    logout,
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
