import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, errorText } from '../api/client';
import type { Favorite, FavoriteKind, SessionUser } from '../types';
import { SessionContext, type SessionValue } from './session';

const RECENT_KEY = 'ge-recent';
const MAX_RECENT = 8;

const readLocalRecent = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
};
const writeLocalRecent = (list: string[]) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
};

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [recent, setRecent] = useState<string[]>(readLocalRecent);
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((message: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // One request on page load: who is signed in, their favorites and their recent searches.
  useEffect(() => {
    let alive = true;
    api
      .me()
      .then((me) => {
        if (!alive) return;
        setAuthEnabled(me.enabled);
        setUser(me.user);
        setFavorites(me.favorites);
        if (me.user) setRecent(me.recent.slice(0, MAX_RECENT));
      })
      .catch(() => { /* the app works without a session */ })
      .finally(() => alive && setReady(true));

    const q = new URLSearchParams(window.location.search);
    const result = q.get('login');
    if (result) {
      if (result !== 'ok') toast(result === 'cancelled' ? 'Sign-in was cancelled.' : 'Sign-in did not work. Please try again.');
      q.delete('login');
      const s = q.toString();
      window.history.replaceState(null, '', s ? `/?${s}` : '/');
    }
    return () => {
      alive = false;
    };
  }, [toast]);

  const favKeys = useMemo(() => new Set(favorites.map((f) => `${f.kind}:${f.key}`)), [favorites]);
  const isFavorite = useCallback((kind: FavoriteKind, key: string) => favKeys.has(`${kind}:${key.toLowerCase()}`), [favKeys]);

  const toggleFavorite = useCallback(
    (kind: FavoriteKind, key: string, data: Favorite['data']) => {
      if (!user) {
        toast(authEnabled ? 'Sign in with GitHub to save favorites.' : 'Favorites are not available yet.');
        return;
      }
      const k = key.toLowerCase();
      const saved = favKeys.has(`${kind}:${k}`);
      // Update the screen first, undo if the server says no.
      const before = favorites;
      setFavorites(saved ? favorites.filter((f) => !(f.kind === kind && f.key === k)) : [{ kind, key: k, data, createdAt: new Date().toISOString() }, ...favorites]);
      (saved ? api.removeFavorite(kind, k) : api.addFavorite(kind, k, data))
        .then(() => toast(saved ? 'Removed from favorites' : 'Saved to favorites'))
        .catch((err) => {
          setFavorites(before);
          toast(errorText(err));
        });
    },
    [user, authEnabled, favKeys, favorites, toast],
  );

  // The server already records searches for signed-in users (inside the profile request),
  // so this only updates the screen, and localStorage for guests.
  const addRecent = useCallback(
    (login: string) => {
      setRecent((prev) => {
        const next = [login, ...prev.filter((x) => x.toLowerCase() !== login.toLowerCase())].slice(0, MAX_RECENT);
        if (!user) writeLocalRecent(next);
        return next;
      });
    },
    [user],
  );

  const clearRecent = useCallback(() => {
    setRecent([]);
    writeLocalRecent([]);
  }, []);

  const login = useCallback(() => {
    window.location.href = api.loginUrl(window.location.pathname + window.location.search);
  }, []);

  const logout = useCallback(() => {
    api
      .logout()
      .then(() => {
        setUser(null);
        setFavorites([]);
        setRecent(readLocalRecent());
        toast('Signed out');
      })
      .catch((err) => toast(errorText(err)));
  }, [toast]);

  const value: SessionValue = {
    ready,
    authEnabled,
    user,
    favorites,
    recent,
    isFavorite,
    toggleFavorite,
    addRecent,
    clearRecent,
    login,
    logout,
    toast,
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
    </SessionContext.Provider>
  );
}
