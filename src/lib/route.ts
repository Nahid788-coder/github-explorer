import { useSyncExternalStore } from 'react';

// The whole app state that is worth sharing lives in the URL:
//   /?user=octocat&tab=activity&repo=octocat/hello-world
//   /?compare=octocat,torvalds
//   /?view=favorites
export interface Route {
  view: 'home' | 'profile' | 'compare' | 'favorites';
  user?: string;
  tab: 'repos' | 'activity';
  repo?: string;
  compare: string[];
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
window.addEventListener('popstate', notify);

let lastSearch = '';
let lastRoute: Route | null = null;

function parse(): Route {
  const search = window.location.search;
  if (lastRoute && search === lastSearch) return lastRoute;
  const q = new URLSearchParams(search);
  const user = q.get('user')?.trim() || undefined;
  const compare = (q.get('compare') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 2);
  const view: Route['view'] = q.get('view') === 'favorites' ? 'favorites' : q.has('compare') ? 'compare' : user ? 'profile' : 'home';
  lastSearch = search;
  lastRoute = { view, user, tab: q.get('tab') === 'activity' ? 'activity' : 'repos', repo: q.get('repo') || undefined, compare };
  return lastRoute;
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    parse,
  );
}

export function hrefFor(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/?${s.replace(/%2C/g, ',').replace(/%2F/g, '/')}` : '/';
}

export function navigate(params: Record<string, string | undefined>, { replace = false } = {}): void {
  const href = hrefFor(params);
  if (href === window.location.pathname + window.location.search) return;
  window.history[replace ? 'replaceState' : 'pushState'](null, '', href);
  notify();
  if (!replace && !params.repo) window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Keeps the current parameters and changes only the given ones. */
export function patchRoute(changes: Record<string, string | undefined>, opts?: { replace?: boolean }): void {
  const q = Object.fromEntries(new URLSearchParams(window.location.search).entries());
  navigate({ ...q, ...changes }, opts);
}
