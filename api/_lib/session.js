import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, cookie } from './http.js';

const NAME = 'ge_session';
const MAX_AGE = 30 * 24 * 3600;
const b64 = (s) => Buffer.from(s).toString('base64url');

const secret = () => process.env.SESSION_SECRET || '';
export const authEnabled = () =>
  Boolean(secret() && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

const sign = (payload) => createHmac('sha256', secret()).update(payload).digest('base64url');

/** Signed, http-only session cookie holding the GitHub id, login, name and avatar. */
export function sessionCookie(user) {
  const payload = b64(JSON.stringify({ ...user, exp: Math.floor(Date.now() / 1000) + MAX_AGE }));
  return cookie(NAME, `${payload}.${sign(payload)}`, { maxAge: MAX_AGE });
}

export const clearSessionCookie = () => cookie(NAME, '', { maxAge: 0 });

/** The signed-in user from the cookie, or null. */
export function getSession(req) {
  if (!secret()) return null;
  const raw = cookies(req)[NAME];
  if (!raw) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > Date.now() / 1000 ? data : null;
  } catch {
    return null;
  }
}
