import { getDb } from './_lib/db.js';
import { send, handler, HttpError } from './_lib/http.js';

/** GET /api/trending  The most searched profiles of the last 30 days. */
export default handler(async (req, res) => {
  if (req.method !== 'GET') throw new HttpError(405, 'Method not allowed');
  const db = await getDb();
  const items = db
    ? await db
        .collection('searches')
        .find({ lastAt: { $gt: new Date(Date.now() - 30 * 86400_000) } }, { projection: { _id: 0, login: 1, name: 1, avatar_url: 1, count: 1 } })
        .sort({ count: -1, lastAt: -1 })
        .limit(8)
        .toArray()
    : [];
  send(res, 200, { items }, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' });
});
