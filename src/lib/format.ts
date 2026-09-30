export const compact = (n: number): string =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const steps: [number, string][] = [
    [31536000, 'year'],
    [2592000, 'month'],
    [604800, 'week'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ];
  for (const [secs, unit] of steps) {
    const v = Math.floor(s / secs);
    if (v >= 1) return `${v} ${unit}${v > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

export function accountAge(iso: string): string {
  const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 86400_000);
  if (years >= 1) return `${Math.floor(years)} yr${years >= 2 ? 's' : ''}`;
  const months = Math.max(1, Math.floor(years * 12));
  return `${months} mo`;
}

/** Profile websites are often saved without "https://". */
export const withProtocol = (url: string): string => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
export const bareUrl = (url: string): string => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

/** GitHub avatar at a given pixel size (smaller downloads for small images). */
export const avatar = (url: string, size: number): string => `${url}${url.includes('?') ? '&' : '?'}s=${size}`;

export const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** Accepts "octocat", "@octocat" or a full github.com profile link. */
export function cleanLogin(raw: string): string {
  return raw
    .trim()
    .replace(/^@/, '')
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .split(/[/?#]/)[0];
}

/** Short form for tight spaces: "31m ago", "3d ago", "2mo ago". */
export function shortAgo(iso: string): string {
  return timeAgo(iso)
    .replace(/ minutes?/, 'm').replace(/ hours?/, 'h').replace(/ days?/, 'd')
    .replace(/ weeks?/, 'w').replace(/ months?/, 'mo').replace(/ years?/, 'y');
}
