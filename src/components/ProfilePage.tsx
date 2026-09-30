import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { api, errorText, urls, ApiError } from '../api/client';
import { useSession } from '../context/session';
import { useApi } from '../hooks/useApi';
import { computeInsights } from '../lib/insights';
import { navigate, patchRoute, type Route } from '../lib/route';
import type { Profile } from '../types';
import Activity from './Activity';
import { IconActivity, IconRepo } from './Icons';
import Insights from './Insights';
import RepoList from './RepoList';
import SearchBar from './SearchBar';
import UserCard from './UserCard';

// Heavier pieces load only when opened.
const RepoPanel = lazy(() => import('./RepoPanel'));
const DevCardModal = lazy(() => import('./DevCardModal'));

export default function ProfilePage({ route }: { route: Route }) {
  const login = route.user!;
  const { addRecent } = useSession();
  const { data, error, loading } = useApi<Profile>(`profile:${login.toLowerCase()}`, urls.profile(login), () => api.profile(login));
  const [devCard, setDevCard] = useState(false);
  const insights = useMemo(() => (data ? computeInsights(data.repos) : null), [data]);

  useEffect(() => {
    if (!data) return;
    addRecent(data.user.login);
    document.title = `${data.user.name || data.user.login} (@${data.user.login}) · GitHub Explorer`;
    // Show the real capitalisation of the username in the address bar.
    if (data.user.login !== login) patchRoute({ user: data.user.login }, { replace: true });
  }, [data, login, addRecent]);

  const openRepo = useCallback((fullName: string) => patchRoute({ repo: fullName }), []);
  const closeRepo = useCallback(() => patchRoute({ repo: undefined }, { replace: true }), []);
  const closeCard = useCallback(() => setDevCard(false), []);
  const search = (l: string) => navigate({ user: l });

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <main className="page narrow">
        <div className="card state-card">
          <h1>{notFound ? `“${login}” was not found` : 'Something went wrong'}</h1>
          <p className="muted">{notFound ? 'Check the spelling. GitHub usernames are not case-sensitive.' : errorText(error)}</p>
          <SearchBar initial={notFound ? '' : login} onSearch={search} size="md" autoFocus />
        </div>
      </main>
    );
  }

  if (loading || !data || !insights) return <ProfileSkeleton />;

  const repoForPanel = route.repo ? data.repos.find((r) => r.full_name.toLowerCase() === route.repo!.toLowerCase()) : undefined;

  return (
    <main className="page">
      <div className="page-search">
        <SearchBar key={login} onSearch={search} size="md" placeholder="Search another user…" />
      </div>

      <div className="profile-layout">
        <UserCard user={data.user} onDevCard={() => setDevCard(true)} />

        <div className="profile-main">
          <Insights user={data.user} data={insights} onOpenRepo={openRepo} />

          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={route.tab === 'repos'} className={route.tab === 'repos' ? 'on' : ''} onClick={() => patchRoute({ tab: undefined }, { replace: true })}>
              <IconRepo size={15} /> Repositories <span className="tab-count">{data.repos.length}</span>
            </button>
            <button role="tab" aria-selected={route.tab === 'activity'} className={route.tab === 'activity' ? 'on' : ''} onClick={() => patchRoute({ tab: 'activity' }, { replace: true })}>
              <IconActivity size={15} /> Activity
            </button>
          </div>

          {route.tab === 'activity' ? <Activity login={data.user.login} /> : <RepoList key={data.user.login} repos={data.repos} truncated={data.truncated} onOpen={openRepo} />}
        </div>
      </div>

      <Suspense fallback={null}>
        {route.repo && <RepoPanel key={route.repo} fullName={route.repo} repo={repoForPanel} onClose={closeRepo} />}
        {devCard && <DevCardModal user={data.user} insights={insights} onClose={closeCard} />}
      </Suspense>
    </main>
  );
}

function ProfileSkeleton() {
  return (
    <main className="page" aria-busy="true">
      <div className="profile-layout">
        <div className="card profile-card">
          <div className="skeleton circle" style={{ width: 128, height: 128 }} />
          <div className="skeleton" style={{ width: '70%', height: 22 }} />
          <div className="skeleton" style={{ width: '45%', height: 14 }} />
          <div className="skeleton" style={{ width: '100%', height: 60 }} />
        </div>
        <div className="profile-main">
          <div className="tiles">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="tile skeleton" style={{ height: 92 }} />
            ))}
          </div>
          <div className="insight-row">
            <div className="card skeleton" style={{ height: 210 }} />
            <div className="card skeleton" style={{ height: 210 }} />
          </div>
          <div className="repo-grid">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="repo-card skeleton" style={{ height: 130 }} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
