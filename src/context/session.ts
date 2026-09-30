import { createContext, useContext } from 'react';
import type { Favorite, FavoriteKind, SessionUser } from '../types';

export interface SessionValue {
  ready: boolean;
  authEnabled: boolean;
  user: SessionUser | null;
  favorites: Favorite[];
  recent: string[];
  isFavorite: (kind: FavoriteKind, key: string) => boolean;
  toggleFavorite: (kind: FavoriteKind, key: string, data: Favorite['data']) => void;
  addRecent: (login: string) => void;
  clearRecent: () => void;
  login: () => void;
  logout: () => void;
  toast: (message: string) => void;
}

export const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error('useSession must be used inside <SessionProvider>');
  return v;
}
