import { createHash } from 'node:crypto';
import { getDb } from './_lib/db.js';
import { loadProfile, loadEvents, loadRepo } from './_lib/github.js';
import { send, query, handler, HttpError, LOGIN_RE, REPO_RE, clientIp } from './_lib/http.js';
import { getSession } from './_lib/session.js';

/**
 * GET /api/github?type=profile&login=octocat      profile + repos (counts toward Trending)
 * GET /api/github?type=events&login=octocat       recent public activity
 * GET /api/github?type=repo&owner=o&name=r        README, languages, latest commits
 */
export default handler(async (req, res) => {
  if (req.method !== 'GET') throw new HttpError(405, 'Method not allowed');
  const { type, login, owner, name } = query(req);

  if (type === 'profile' || type === 'events') {
    if (!LOGIN_RE.test(login || '')) throw new HttpError(400, 'That is not a valid GitHub username.');
    if (type === 'events') {
      const { data, cachedAt } = await loadEvents(login);
      return send(res, 200, { events: data, cachedAt }, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });
    }
    const { data, cachedAt } = await loadProfile(login);
    // Trending and the signed-in user's recent list are updated here, so the browser
    // never needs a second request just to record a search.
    await recordSearch(req, data.user).catch((err) => console.error('recordSearch', err.message));
    return send(res, 200, { ...data, cachedAt }, { 'Cache-Control': 'private, no-store' });
  }

  if (type === 'repo') {
    if (!LOGIN_RE.test(owner || '') || !REPO_RE.test(name || '')) throw new HttpError(400, 'Invalid repository.');
    const { data, cachedAt } = await loadRepo(owner, name);
    return send(res, 200, { ...data, cachedAt }, { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' });
  }

  throw new HttpError(400, 'Unknown request type.');
});

async function recordSearch(req, user) {
  const db = await getDb();
  if (!db) return;
  const login = user.login.toLowerCase();
  const session = getSession(req);

  const jobs = [];
  // Count one search per visitor per profile every 6 hours, so refreshing cannot inflate Trending.
  // (The visitor is a one-way hash; no IP address is stored.)
  const visitor = createHash('sha256').update(`${clientIp(req)}|${req.headers['user-agent'] || ''}`).digest('base64url').slice(0, 16);
  const window6h = Math.floor(Date.now() / (6 * 3600_000));
  jobs.push(
    db
      .collection('searchHits')
      .updateOne({ _id: `${login}:${visitor}:${window6h}` }, { $setOnInsert: { at: new Date() } }, { upsert: true })
      .then((r) =>
        r.upsertedCount
          ? db.collection('searches').updateOne(
              { _id: login },
              { $inc: { count: 1 }, $set: { login: user.login, name: user.name, avatar_url: user.avatar_url, lastAt: new Date() } },
              { upsert: true },
            )
          : null,
      ),
  );

  if (session) {
    // Newest first, no duplicates, 10 at most. (GitHub always returns the login in the same case.)
    const users = db.collection('users');
    jobs.push(
      users
        .updateOne({ githubId: session.id }, { $pull: { recent: user.login } })
        .then(() => users.updateOne({ githubId: session.id }, { $push: { recent: { $each: [user.login], $position: 0, $slice: 10 } } })),
    );
  }
  await Promise.all(jobs);
}
