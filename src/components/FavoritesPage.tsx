import { useEffect } from 'react';
import { useSession } from '../context/session';
import { avatar, compact } from '../lib/format';
import { langColor } from '../lib/languages';
import { hrefFor, navigate } from '../lib/route';
import { IconExternal, IconGitHub, IconHeart, IconStar, IconTrash } from './Icons';

export default function FavoritesPage() {
  const { ready, user, authEnabled, favorites, toggleFavorite, login } = useSession();
  const people = favorites.filter((f) => f.kind === 'user');
  const repos = favorites.filter((f) => f.kind === 'repo');

  useEffect(() => {
    document.title = 'Favorites · GitHub Explorer';
  }, []);

  if (!ready) return <main className="page narrow"><div className="card skeleton" style={{ height: 220 }} /></main>;

  if (!user) {
    return (
      <main className="page narrow">
        <div className="card state-card">
          <span className="state-icon">
            <IconHeart size={26} />
          </span>
          <h1>Save profiles and repos</h1>
          <p className="muted">
            {authEnabled
              ? 'Sign in with GitHub to keep a list of developers and repositories you like. We only read your public profile.'
              : 'Favorites need GitHub sign-in, which is not switched on for this site yet.'}
          </p>
          {authEnabled && (
            <button className="btn btn-light" onClick={login}>
              <IconGitHub size={17} /> Sign in with GitHub
            </button>
          )}
        </div>
      </main>
    );
  }

  const open = (login: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate({ user: login });
  };

  return (
    <main className="page">
      <div className="section-head">
        <h1 className="page-title">
          <IconHeart size={22} /> Your favorites
        </h1>
        <span className="muted">Saved to your account, available on any device</span>
      </div>

      {!favorites.length && <p className="empty-note">Nothing saved yet. Use the heart on a profile or repository.</p>}

      {people.length > 0 && (
        <section className="section">
          <h2 className="sub-title">People ({people.length})</h2>
          <div className="fav-grid">
            {people.map((f) => (
              <div key={f.key} className="fav-card">
                <a href={hrefFor({ user: String(f.data.login) })} onClick={open(String(f.data.login))} className="fav-main">
                  <img src={avatar(String(f.data.avatar_url), 80)} alt="" width={44} height={44} loading="lazy" />
                  <span>
                    <b>{f.data.name || f.data.login}</b>
                    <small>
                      @{f.data.login} · {compact(Number(f.data.followers) || 0)} followers
                    </small>
                  </span>
                </a>
                <button className="icon-btn" aria-label="Remove" onClick={() => toggleFavorite('user', f.key, f.data)}>
                  <IconTrash size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {repos.length > 0 && (
        <section className="section">
          <h2 className="sub-title">Repositories ({repos.length})</h2>
          <div className="fav-grid">
            {repos.map((f) => {
              const fullName = String(f.data.full_name || f.key);
              const [owner] = fullName.split('/');
              return (
                <div key={f.key} className="fav-card">
                  <a href={hrefFor({ user: owner, repo: fullName })} onClick={(e) => { e.preventDefault(); navigate({ user: owner, repo: fullName }); }} className="fav-main">
                    <span>
                      <b>{fullName}</b>
                      {f.data.description && <small className="clamp-2">{f.data.description}</small>}
                      <small className="fav-meta">
                        {f.data.language && (
                          <>
                            <span className="dot" style={{ background: langColor(String(f.data.language)) }} /> {f.data.language} ·{' '}
                          </>
                        )}
                        <IconStar size={12} /> {compact(Number(f.data.stargazers_count) || 0)}
                      </small>
                    </span>
                  </a>
                  <a className="icon-btn" href={`https://github.com/${fullName}`} target="_blank" rel="noreferrer" aria-label="Open on GitHub">
                    <IconExternal size={15} />
                  </a>
                  <button className="icon-btn" aria-label="Remove" onClick={() => toggleFavorite('repo', f.key, f.data)}>
                    <IconTrash size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
