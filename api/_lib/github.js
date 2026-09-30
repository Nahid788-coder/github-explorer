import { getDb } from './db.js';
import { HttpError } from './http.js';

const API = () => (process.env.GITHUB_API_BASE || 'https://api.github.com').replace(/\/$/, '');

/** One GitHub REST call. With GITHUB_TOKEN the limit is 5,000 calls an hour instead of 60. */
async function gh(path, { accept = 'application/vnd.github+json' } = {}) {
  const headers = { Accept: accept, 'User-Agent': 'github-explorer', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(API() + path, { headers });
  if (r.status === 404) throw new HttpError(404, 'Not found on GitHub.');
  if (r.status === 403 || r.status === 429) {
    if (r.headers.get('x-ratelimit-remaining') === '0') {
      const reset = Number(r.headers.get('x-ratelimit-reset')) || 0;
      throw new HttpError(429, 'GitHub rate limit reached. Please try again a little later.', { resetAt: reset * 1000 });
    }
  }
  if (!r.ok) throw new HttpError(502, `GitHub answered ${r.status}.`);
  return { body: accept.includes('html') ? await r.text() : await r.json(), headers: r.headers };
}

// ---------------------------------------------------------------------------
// Cache: MongoDB for everyone (survives restarts, shared by all instances),
// plus a map of in-flight requests so parallel callers share one GitHub call.
// ---------------------------------------------------------------------------
const inflight = new Map();

export async function cached(key, ttlSeconds, load) {
  const db = await getDb();
  if (db) {
    const hit = await db.collection('cache').findOne({ _id: key, expireAt: { $gt: new Date() } });
    if (hit) return { data: hit.data, cachedAt: hit.cachedAt };
  }
  if (!inflight.has(key)) {
    inflight.set(
      key,
      (async () => {
        const data = await load();
        const cachedAt = new Date();
        if (db) {
          await db
            .collection('cache')
            .updateOne(
              { _id: key },
              { $set: { data, cachedAt, expireAt: new Date(Date.now() + ttlSeconds * 1000) } },
              { upsert: true },
            )
            .catch((err) => console.error('cache write failed', err.message));
        }
        return { data, cachedAt };
      })().finally(() => inflight.delete(key)),
    );
  }
  return inflight.get(key);
}

// ---------------------------------------------------------------------------
// Only the fields the app shows are kept, so cached documents stay small.
// ---------------------------------------------------------------------------
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o?.[k] ?? null]));

const USER_FIELDS = ['login', 'id', 'avatar_url', 'html_url', 'name', 'company', 'blog', 'location', 'bio',
  'twitter_username', 'public_repos', 'public_gists', 'followers', 'following', 'created_at', 'updated_at', 'type'];
const REPO_FIELDS = ['id', 'name', 'full_name', 'html_url', 'description', 'language', 'stargazers_count',
  'forks_count', 'open_issues_count', 'created_at', 'updated_at', 'pushed_at', 'fork', 'archived', 'homepage', 'size'];

const trimRepo = (r) => ({ ...pick(r, REPO_FIELDS), topics: r.topics || [], license: r.license?.spdx_id || null });

/** Profile + all public repos (up to 300) in one cached bundle. */
export async function loadProfile(login) {
  return cached(`profile:${login.toLowerCase()}`, 3600, async () => {
    const [{ body: user }, { body: first }] = await Promise.all([
      gh(`/users/${login}`),
      gh(`/users/${login}/repos?per_page=100&sort=updated&type=owner`),
    ]);
    let repos = first;
    // A second or third page is only requested when the account really has more repos.
    const pages = Math.min(3, Math.ceil((user.public_repos || 0) / 100));
    if (pages > 1) {
      const more = await Promise.all(
        Array.from({ length: pages - 1 }, (_, i) =>
          gh(`/users/${login}/repos?per_page=100&sort=updated&type=owner&page=${i + 2}`).then((x) => x.body),
        ),
      );
      repos = repos.concat(...more);
    }
    return { user: pick(user, USER_FIELDS), repos: repos.map(trimRepo), truncated: (user.public_repos || 0) > 300 };
  });
}

const firstLine = (s = '') => String(s).split('\n')[0].slice(0, 140);

function trimEvent(e) {
  const p = e.payload || {};
  const base = { id: e.id, type: e.type, repo: e.repo?.name, at: e.created_at };
  switch (e.type) {
    case 'PushEvent':
      return { ...base, count: p.size ?? p.commits?.length ?? 0, text: firstLine(p.commits?.[p.commits.length - 1]?.message), ref: p.ref?.replace('refs/heads/', '') };
    case 'PullRequestEvent':
      return { ...base, action: p.action, text: firstLine(p.pull_request?.title), number: p.pull_request?.number, merged: Boolean(p.pull_request?.merged) };
    case 'IssuesEvent':
      return { ...base, action: p.action, text: firstLine(p.issue?.title), number: p.issue?.number };
    case 'IssueCommentEvent':
      return { ...base, text: firstLine(p.issue?.title), number: p.issue?.number };
    case 'CreateEvent':
    case 'DeleteEvent':
      return { ...base, refType: p.ref_type, ref: p.ref };
    case 'ReleaseEvent':
      return { ...base, action: p.action, text: p.release?.tag_name };
    default:
      return base;
  }
}

/** Latest public activity (about the last 90 days, max 30 events). */
export function loadEvents(login) {
  return cached(`events:${login.toLowerCase()}`, 600, async () => {
    const { body } = await gh(`/users/${login}/events/public?per_page=30`);
    return body.map(trimEvent);
  });
}

/** README (rendered by GitHub), language bytes and the 5 latest commits of one repo. */
export function loadRepo(owner, name) {
  return cached(`repo:${owner.toLowerCase()}/${name.toLowerCase()}`, 3600, async () => {
    const [readme, languages, commits] = await Promise.all([
      gh(`/repos/${owner}/${name}/readme`, { accept: 'application/vnd.github.html+json' })
        .then((x) => x.body.slice(0, 250_000))
        .catch((err) => (err.status === 404 ? null : Promise.reject(err))),
      gh(`/repos/${owner}/${name}/languages`).then((x) => x.body),
      gh(`/repos/${owner}/${name}/commits?per_page=5`)
        .then((x) => x.body)
        .catch((err) => (err.status === 404 || err.status === 502 ? [] : Promise.reject(err))), // empty repos answer 409
    ]);
    return {
      readme,
      languages,
      commits: commits.map((c) => ({
        sha: c.sha,
        message: firstLine(c.commit?.message),
        author: c.commit?.author?.name || c.author?.login || 'unknown',
        avatar: c.author?.avatar_url || null,
        date: c.commit?.author?.date,
        url: c.html_url,
      })),
    };
  });
}
