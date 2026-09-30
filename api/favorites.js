import { getDb } from './_lib/db.js';
import { send, query, readJson, handler, HttpError, LOGIN_RE } from './_lib/http.js';
import { getSession } from './_lib/session.js';

const MAX = 200;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
const num = (v) => (Number.isFinite(v) ? v : 0);

/** Only a small, known set of fields is stored for each favorite. */
function clean(kind, data = {}) {
  if (kind === 'user') {
    return { login: str(data.login, 39), name: str(data.name, 100), avatar_url: str(data.avatar_url, 300), followers: num(data.followers) };
  }
  return {
    full_name: str(data.full_name, 140),
    description: str(data.description, 300),
    language: str(data.language, 40),
    stargazers_count: num(data.stargazers_count),
    html_url: str(data.html_url, 300),
  };
}

const validKey = (kind, key) =>
  kind === 'user'
    ? LOGIN_RE.test(key)
    : /^[a-z\d](?:[a-z\d-]{0,38})\/[\w.-]{1,100}$/i.test(key);

/**
 * POST   /api/favorites                  { kind: 'user' | 'repo', key, data }
 * DELETE /api/favorites?kind=user&key=x
 * (The list itself arrives with /api/auth?action=me, so there is no separate GET.)
 */
export default handler(async (req, res) => {
  const session = getSession(req);
  if (!session) throw new HttpError(401, 'Sign in with GitHub to save favorites.');
  const db = await getDb();
  if (!db) throw new HttpError(503, 'Favorites are unavailable right now.');
  const favorites = db.collection('favorites');

  if (req.method === 'POST') {
    const { kind, key, data } = await readJson(req);
    if (!['user', 'repo'].includes(kind) || !validKey(kind, key || '')) throw new HttpError(400, 'Invalid favorite.');
    if ((await favorites.countDocuments({ userId: session.id })) >= MAX) throw new HttpError(400, `You can save up to ${MAX} favorites.`);
    const item = { kind, key: key.toLowerCase(), data: clean(kind, data), createdAt: new Date() };
    await favorites.updateOne({ userId: session.id, kind, key: item.key }, { $setOnInsert: item }, { upsert: true });
    return send(res, 200, { item });
  }

  if (req.method === 'DELETE') {
    const { kind, key } = query(req);
    await favorites.deleteOne({ userId: session.id, kind, key: String(key || '').toLowerCase() });
    return send(res, 200, { ok: true });
  }

  throw new HttpError(405, 'Method not allowed');
});
