import { randomBytes } from 'node:crypto';
import { getDb } from './_lib/db.js';
import { send, redirect, query, handler, HttpError, cookie, origin, safeNext } from './_lib/http.js';
import { authEnabled, getSession, clearSessionCookie } from './_lib/session.js';

const OAUTH = () => (process.env.GITHUB_OAUTH_BASE || 'https://github.com').replace(/\/$/, '');

/**
 * GET  /api/auth?action=me       signed-in user + their favorites and recent searches (one request on page load)
 * GET  /api/auth?action=login    redirects to "Sign in with GitHub"
 * POST /api/auth?action=logout
 */
export default handler(async (req, res) => {
  const { action, next } = query(req);

  if (action === 'me' && req.method === 'GET') {
    const enabled = authEnabled();
    const session = enabled ? getSession(req) : null;
    if (!session) return send(res, 200, { enabled, user: null, favorites: [], recent: [] }, { 'Cache-Control': 'private, no-store' });
    const db = await getDb();
    const [doc, favorites] = db
      ? await Promise.all([
          db.collection('users').findOne({ githubId: session.id }, { projection: { recent: 1 } }),
          db.collection('favorites').find({ userId: session.id }, { projection: { _id: 0, userId: 0 } }).sort({ createdAt: -1 }).limit(200).toArray(),
        ])
      : [null, []];
    const { id, login, name, avatar_url } = session;
    return send(res, 200, { enabled, user: { id, login, name, avatar_url }, favorites, recent: doc?.recent || [] }, { 'Cache-Control': 'private, no-store' });
  }

  if (action === 'login' && req.method === 'GET') {
    if (!authEnabled()) throw new HttpError(503, 'GitHub sign-in is not configured on this server yet.');
    const state = randomBytes(16).toString('base64url');
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: `${origin(req)}/api/auth-callback`,
      state,
      allow_signup: 'true',
      // No scope: the app only reads your public profile, it cannot see private data or act for you.
    });
    return redirect(res, `${OAUTH()}/login/oauth/authorize?${params}`, {
      'Set-Cookie': [
        cookie('ge_state', state, { maxAge: 600 }),
        cookie('ge_next', safeNext(next), { maxAge: 600 }),
      ],
    });
  }

  if (action === 'logout' && req.method === 'POST') {
    return send(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
  }

  throw new HttpError(400, 'Unknown action.');
});
