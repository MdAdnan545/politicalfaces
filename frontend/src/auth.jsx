import { createContext, useContext, useMemo, useState } from 'react';

const API = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const AuthContext = createContext(null);

export function resolveMediaUrl(url) {
  if (!url || !url.startsWith('/api/') || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(url)) return url;
  return `${API}${url}`;
}

export function administrativeLocationFromResponse(response) {
  if (!response) return null;
  const location = {};
  for (const level of ['state', 'district', 'constituency', 'municipality', 'ward']) {
    const code = response[`${level}Code`];
    const name = response[`${level}Name`];
    if (code || name) location[level] = { code: code || '', name: name || '' };
  }
  return Object.keys(location).length ? location : null;
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API}/api/${path.replace(/^\/+/, '')}`, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.detail || body.message || body.error || `Request failed (${response.status}).`);
    error.status = response.status;
    if (response.status === 401 && token && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('tpf:unauthorized'));
    }
    throw error;
  }
  return body;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('tpf.accessToken') || '');
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('tpf.user') || 'null'); }
    catch { return null; }
  });

  const value = useMemo(() => ({
    token,
    user,
    signIn: (accessToken, account) => {
      setToken(accessToken);
      setUser(account);
      if (accessToken) sessionStorage.setItem('tpf.accessToken', accessToken);
      else sessionStorage.removeItem('tpf.accessToken');
      if (account) sessionStorage.setItem('tpf.user', JSON.stringify(account));
      else sessionStorage.removeItem('tpf.user');
    },
    signOut: () => {
      setToken('');
      setUser(null);
      sessionStorage.removeItem('tpf.accessToken');
      sessionStorage.removeItem('tpf.user');
    },
  }), [token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
