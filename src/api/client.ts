import type { Favorite, FavoriteKind, GhEvent, Me, Profile, RepoDetails, TrendingItem } from '../types';

export class ApiError extends Error {
  status: number;
  resetAt?: number;
  constructor(status: number, message: string, resetAt?: number) {
    super(message);
    this.status = status;
    this.resetAt = resetAt;
  }
}

// Every GET goes through here: answers are kept for a while and parallel callers
// share one request, so no screen ever asks the server for the same thing twice.
const cache = new Map<string, { at: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin', ...init });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, body.error || `Request failed (${r.status})`, body.resetAt);
  return body as T;
}

function get<T>(url: string, ttlMs: number): Promise<T> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.data as T);
  let p = inflight.get(url) as Promise<T> | undefined;
  if (!p) {
    p = request<T>(url)
      .then((data) => {
        cache.set(url, { at: Date.now(), data });
        return data;
      })
      .finally(() => inflight.delete(url));
    inflight.set(url, p);
  }
  return p;
}

/** Synchronous peek, so a page can render instantly when the data is already here. */
export function peek<T>(url: string): T | undefined {
  return cache.get(url)?.data as T | undefined;
}

const MIN = 60_000;
const enc = encodeURIComponent;

export const urls = {
  profile: (login: string) => `/api/github?type=profile&login=${enc(login.toLowerCase())}`,
  events: (login: string) => `/api/github?type=events&login=${enc(login.toLowerCase())}`,
  repo: (fullName: string) => {
    const [owner, name] = fullName.split('/');
    return `/api/github?type=repo&owner=${enc(owner.toLowerCase())}&name=${enc(name.toLowerCase())}`;
  },
  trending: '/api/trending',
  me: '/api/auth?action=me',
};

export const api = {
  profile: (login: string) => get<Profile>(urls.profile(login), 15 * MIN),
  events: (login: string) => get<{ events: GhEvent[] }>(urls.events(login), 10 * MIN),
  repo: (fullName: string) => get<RepoDetails>(urls.repo(fullName), 30 * MIN),
  trending: () => get<{ items: TrendingItem[] }>(urls.trending, 5 * MIN),
  me: () => get<Me>(urls.me, Infinity),
  addFavorite: (kind: FavoriteKind, key: string, data: Favorite['data']) =>
    request<{ item: Favorite }>('/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, key, data }),
    }),
  removeFavorite: (kind: FavoriteKind, key: string) =>
    request<{ ok: true }>(`/api/favorites?kind=${kind}&key=${enc(key)}`, { method: 'DELETE' }),
  logout: () => request<{ ok: true }>('/api/auth?action=logout', { method: 'POST' }),
  loginUrl: (next: string) => `/api/auth?action=login&next=${enc(next)}`,
};

export function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 404) return 'No GitHub user or repository with that name.';
    if (err.status === 429) {
      const mins = err.resetAt ? Math.max(1, Math.ceil((err.resetAt - Date.now()) / 60_000)) : null;
      return `GitHub's rate limit was reached. Please try again${mins ? ` in about ${mins} min` : ' a little later'}.`;
    }
    return err.message;
  }
  return 'Could not reach the server. Please check your connection.';
}
