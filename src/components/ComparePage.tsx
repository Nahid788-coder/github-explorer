import { useEffect, useMemo, type ReactNode } from 'react';
import { api, errorText, urls } from '../api/client';
import { useApi } from '../hooks/useApi';
import { accountAge, avatar, compact, timeAgo } from '../lib/format';
import { computeInsights, type Insights } from '../lib/insights';
import { hrefFor, navigate, type Route } from '../lib/route';
import type { Profile } from '../types';
import { IconCompare } from './Icons';
import SearchBar from './SearchBar';

function useProfile(login?: string) {
  return useApi<Profile>(login ? `profile:${login.toLowerCase()}` : null, login ? urls.profile(login) : null, () => api.profile(login!));
}

interface Row {
  label: string;
  get: (p: Profile, i: Insights) => number | string;
  show?: (v: number | string, p: Profile, i: Insights) => ReactNode;
  higherWins?: boolean;
}

const ROWS: Row[] = [
  { label: 'Followers', get: (p) => p.user.followers, show: (v) => compact(v as number), higherWins: true },
  { label: 'Public repos', get: (p) => p.user.public_repos, higherWins: true },
  { label: 'Total stars', get: (_, i) => i.totalStars, show: (v) => compact(v as number), higherWins: true },
  { label: 'Total forks', get: (_, i) => i.totalForks, show: (v) => compact(v as number), higherWins: true },
  { label: 'Following', get: (p) => p.user.following },
  { label: 'Top language', get: (_, i) => i.languages[0]?.name || '—' },
  { label: 'Languages used', get: (_, i) => i.languages.filter((l) => l.name !== 'Other').length, higherWins: true },
  { label: 'Most starred repo', get: (_, i) => i.topRepo?.name || '—', show: (v, _p, i) => (i.topRepo ? `${v} (★ ${compact(i.topRepo.stargazers_count)})` : v) },
  { label: 'On GitHub for', get: (p) => new Date(p.user.created_at).getTime(), show: (_, p) => accountAge(p.user.created_at), higherWins: false },
  { label: 'Last push', get: (_, i) => (i.lastPush ? new Date(i.lastPush).getTime() : 0), show: (_, _p, i) => (i.lastPush ? timeAgo(i.lastPush) : '—'), higherWins: true },
];

export default function ComparePage({ route }: { route: Route }) {
  const [a, b] = route.compare;
  const pa = useProfile(a);
  const pb = useProfile(b);
  const ia = useMemo(() => (pa.data ? computeInsights(pa.data.repos) : null), [pa.data]);
  const ib = useMemo(() => (pb.data ? computeInsights(pb.data.repos) : null), [pb.data]);

  useEffect(() => {
    document.title = a && b ? `${a} vs ${b} · GitHub Explorer` : 'Compare · GitHub Explorer';
  }, [a, b]);

  const set = (i: 0 | 1) => (login: string) => {
    const next = [a || '', b || ''];
    next[i] = login;
    navigate({ compare: next.join(',') }, { replace: true });
  };

  const ready = pa.data && pb.data && ia && ib;

  return (
    <main className="page">
      <div className="section-head center">
        <h1 className="page-title">
          <IconCompare size={22} /> Compare developers
        </h1>
        <p className="muted">Pick two GitHub usernames to see them side by side.</p>
      </div>

      <div className="compare-inputs">
        <SearchBar key={`a-${a}`} initial={a} onSearch={set(0)} size="md" placeholder="First username" buttonLabel="Set" showRecent />
        <span className="vs">VS</span>
        <SearchBar key={`b-${b}`} initial={b} onSearch={set(1)} size="md" placeholder="Second username" buttonLabel="Set" showRecent />
      </div>

      {[pa, pb].map((p, i) => (p.error ? <p key={i} className="empty-note">{`${route.compare[i]}: ${errorText(p.error)}`}</p> : null))}

      {(pa.loading || pb.loading) && <div className="card skeleton" style={{ height: 420, marginTop: 24 }} />}

      {ready && (
        <div className="card compare-table">
          <div className="compare-row compare-heads">
            <span />
            {[pa.data!, pb.data!].map((p) => (
              <a key={p.user.login} className="compare-user" href={hrefFor({ user: p.user.login })} onClick={(e) => { e.preventDefault(); navigate({ user: p.user.login }); }}>
                <img src={avatar(p.user.avatar_url, 120)} alt="" width={56} height={56} />
                <b>{p.user.name || p.user.login}</b>
                <small>@{p.user.login}</small>
              </a>
            ))}
          </div>
          {ROWS.map((row) => {
            const va = row.get(pa.data!, ia!);
            const vb = row.get(pb.data!, ib!);
            let win: 0 | 1 | null = null;
            if (row.higherWins !== undefined && typeof va === 'number' && typeof vb === 'number' && va !== vb) {
              win = (va > vb) === row.higherWins ? 0 : 1;
            }
            return (
              <div key={row.label} className="compare-row">
                <span className="compare-label">{row.label}</span>
                {[
                  [va, pa.data!, ia!],
                  [vb, pb.data!, ib!],
                ].map(([v, p, ins], i) => (
                  <span key={i} className={`compare-val ${win === i ? 'win' : ''}`}>
                    {row.show ? row.show(v as number | string, p as Profile, ins as Insights) : String(v)}
                  </span>
                ))}
              </div>
            );
          })}
          <div className="compare-row">
            <span className="compare-label">Languages</span>
            {[ia!, ib!].map((ins, i) => (
              <span key={i} className="compare-val">
                <span className="lang-bar small">
                  {ins.languages.map((l) => (
                    <span key={l.name} style={{ width: `${l.pct}%`, background: l.color }} title={`${l.name} ${Math.round(l.pct)}%`} />
                  ))}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
