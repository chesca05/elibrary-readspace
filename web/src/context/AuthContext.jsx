import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, ApiError } from '../api.js';

const KEY = 'elibrary.session';
const AuthContext = createContext(null);

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
function save(session) {
  try { session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

// session = { token, mode: 'user' | 'guest', user: {...} } or null
export function AuthProvider({ children }) {
  const [session, setSession] = useState(load);
  const [signedOut, setSignedOut] = useState(false); // true after an intentional logout / exit guest
  const [checking, setChecking] = useState(() => load()?.mode === 'user'); // verify saved login once

  const update = useCallback((s) => { save(s); setSession(s); }, []);

  useEffect(() => {
    const saved = load();
    if (saved?.mode !== 'user') return;
    api.me(saved.token)
      .then(({ user }) => update({ ...saved, user }))
      .catch((err) => { if (err instanceof ApiError && err.status === 401) update(null); })
      .finally(() => setChecking(false));
  }, [update]);

  const value = {
    session,
    checking,
    signedOut,
    isGuest: session?.mode === 'guest',
    isUser: session?.mode === 'user',
    async login(email, password) {
      const data = await api.login({ email, password });
      setSignedOut(false);
      update({ token: data.token, mode: 'user', user: data.user });
    },
    async continueAsGuest() {
      const data = await api.guest();
      setSignedOut(false);
      update({ token: data.token, mode: 'guest', user: data.user });
    },
    async logout() {
      const token = session?.token;
      setSignedOut(true);
      update(null); // sign out locally first so the UI never gets stuck
      try { await api.logout(token); } catch { /* token expires on its own if the server is unreachable */ }
    },
    exitGuest() { setSignedOut(true); update(null); },
    expire() { update(null); }, // called when the server says the session is no longer valid
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
