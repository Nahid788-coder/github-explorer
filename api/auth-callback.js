import { getDb } from './_lib/db.js';
import { redirect, query, handler, cookies, cookie, origin, safeNext } from './_lib/http.js';
import { authEnabled, sessionCookie } from './_lib/session.js';

const OAUTH = () => (process.env.GITHUB_OAUTH_BASE || 'https://github.com').replace(/\/$/, '');
const API = () => (process.env.GITHUB_API_BASE || 'https://api.github.com').replace(/\/$/, '');

/** GET /api/auth-callback  GitHub sends the visitor back here after "Sign in with GitHub". */
export default handler(async (req, res) => {
  const { code, state, error } = query(req);
  const jar = cookies(req);
  const next = safeNext(jar.ge_next);
  const clear = [cookie('ge_state', '', { maxAge: 0 }), cookie('ge_next', '', { maxAge: 0 })];
  const back = (reason) => redirect(res, `${next}${next.includes('?') ? '&' : '?'}login=${reason}`, { 'Set-Cookie': clear });

  if (!authEnabled()) return back('unavailable');
  if (error) return back('cancelled');
  if (!code || !state || state !== jar.ge_state) return back('failed');

  // Swap the one-time code for a token. The token is used once to read the public profile and is never stored.
  const tokenRes = await fetch(`${OAUTH()}/login/oauth/access_token`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin(req)}/api/auth-callback`,
    }),
  });
  const { access_token: token } = await tokenRes.json().catch(() => ({}));
  if (!token) return back('failed');

  const userRes = await fetch(`${API()}/user`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'github-explorer' },
  });
  if (!userRes.ok) return back('failed');
  const gh = await userRes.json();
  const user = { id: gh.id, login: gh.login, name: gh.name || null, avatar_url: gh.avatar_url };

  const db = await getDb();
  if (db) {
    await db.collection('users').updateOne(
      { githubId: user.id },
      { $set: { login: user.login, name: user.name, avatar_url: user.avatar_url, lastLoginAt: new Date() }, $setOnInsert: { createdAt: new Date(), recent: [] } },
      { upsert: true },
    );
  }
  return redirect(res, next, { 'Set-Cookie': [...clear, sessionCookie(user)] });
});
