import type { Repo } from '../types';
import { langColor } from './languages';

export interface LangShare {
  name: string;
  count: number;
  pct: number;
  color: string;
}

export interface Insights {
  totalStars: number;
  totalForks: number;
  originals: number;
  forked: number;
  archived: number;
  topRepo: Repo | null;
  languages: LangShare[];
  topics: { name: string; count: number }[];
  lastPush: string | null;
}

/** Everything is worked out from data already loaded, so insights cost no extra requests. */
export function computeInsights(repos: Repo[]): Insights {
  const own = repos.filter((r) => !r.fork);
  const langCount = new Map<string, number>();
  const topicCount = new Map<string, number>();
  let totalStars = 0;
  let totalForks = 0;
  let topRepo: Repo | null = null;
  let lastPush: string | null = null;

  for (const r of own) {
    totalStars += r.stargazers_count;
    totalForks += r.forks_count;
    if (!topRepo || r.stargazers_count > topRepo.stargazers_count) topRepo = r;
    if (r.language) langCount.set(r.language, (langCount.get(r.language) || 0) + 1);
    for (const t of r.topics) topicCount.set(t, (topicCount.get(t) || 0) + 1);
  }
  for (const r of repos) if (r.pushed_at && (!lastPush || r.pushed_at > lastPush)) lastPush = r.pushed_at;

  const withLang = [...langCount.values()].reduce((a, b) => a + b, 0) || 1;
  const sorted = [...langCount.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6).reduce((a, [, c]) => a + c, 0);
  const languages: LangShare[] = top.map(([name, count]) => ({ name, count, pct: (count / withLang) * 100, color: langColor(name) }));
  if (rest) languages.push({ name: 'Other', count: rest, pct: (rest / withLang) * 100, color: '#6e7681' });

  return {
    totalStars,
    totalForks,
    originals: own.length,
    forked: repos.length - own.length,
    archived: repos.filter((r) => r.archived).length,
    topRepo: topRepo && topRepo.stargazers_count > 0 ? topRepo : own[0] || null,
    languages,
    topics: [...topicCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, count]) => ({ name, count })),
    lastPush,
  };
}
