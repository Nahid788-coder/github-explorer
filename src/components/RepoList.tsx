import { useMemo, useState } from 'react';
import type { Repo } from '../types';
import { IconSearch } from './Icons';
import RepoCard from './RepoCard';

type Sort = 'pushed' | 'stars' | 'forks' | 'name';
const PAGE = 24;

interface Props {
  repos: Repo[];
  truncated: boolean;
  onOpen: (fullName: string) => void;
}

/** Searching, filtering and sorting all happen in the browser on data that is already loaded. */
export default function RepoList({ repos, truncated, onOpen }: Props) {
  const [q, setQ] = useState('');
  const [lang, setLang] = useState('All');
  const [sort, setSort] = useState<Sort>('pushed');
  const [showForks, setShowForks] = useState(false);
  const [showArchived, setShowArchived] = useState(true);
  const [limit, setLimit] = useState(PAGE);

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of repos) if (r.language) counts.set(r.language, (counts.get(r.language) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [repos]);

  const forkCount = useMemo(() => repos.filter((r) => r.fork).length, [repos]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = repos.filter(
      (r) =>
        (showForks || !r.fork) &&
        (showArchived || !r.archived) &&
        (lang === 'All' || r.language === lang) &&
        (!needle ||
          r.name.toLowerCase().includes(needle) ||
          (r.description || '').toLowerCase().includes(needle) ||
          r.topics.some((t) => t.includes(needle))),
    );
    const by: Record<Sort, (a: Repo, b: Repo) => number> = {
      pushed: (a, b) => (b.pushed_at || b.updated_at).localeCompare(a.pushed_at || a.updated_at),
      stars: (a, b) => b.stargazers_count - a.stargazers_count || b.forks_count - a.forks_count,
      forks: (a, b) => b.forks_count - a.forks_count || b.stargazers_count - a.stargazers_count,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return out.sort(by[sort]);
  }, [repos, q, lang, sort, showForks, showArchived]);

  const reset = () => {
    setQ('');
    setLang('All');
    setShowForks(false);
    setShowArchived(true);
  };

  return (
    <div className="repo-list">
      <div className="filters">
        <label className="filter-search">
          <IconSearch size={15} />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Find a repository…"
            aria-label="Find a repository"
          />
        </label>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          <option value="All">All languages</option>
          {languages.map(([name, n]) => (
            <option key={name} value={name}>
              {name} ({n})
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="pushed">Last updated</option>
          <option value="stars">Most stars</option>
          <option value="forks">Most forks</option>
          <option value="name">Name A–Z</option>
        </select>
        {forkCount > 0 && (
          <label className="toggle">
            <input type="checkbox" checked={showForks} onChange={(e) => setShowForks(e.target.checked)} />
            <span>Forks ({forkCount})</span>
          </label>
        )}
        <label className="toggle">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          <span>Archived</span>
        </label>
      </div>

      <p className="list-count">
        {list.length} {list.length === 1 ? 'repository' : 'repositories'}
        {truncated && <span className="muted"> · showing the 300 most recently updated</span>}
      </p>

      {list.length ? (
        <>
          <div className="repo-grid">
            {list.slice(0, limit).map((r) => (
              <RepoCard key={r.id} repo={r} onOpen={onOpen} />
            ))}
          </div>
          {list.length > limit && (
            <button className="btn btn-ghost btn-block" onClick={() => setLimit((l) => l + PAGE)}>
              Show more ({list.length - limit} left)
            </button>
          )}
        </>
      ) : (
        <div className="empty-note">
          No repositories match.{' '}
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
