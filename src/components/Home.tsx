import { api, urls } from '../api/client';
import { useSession } from '../context/session';
import { useApi } from '../hooks/useApi';
import { avatar, compact } from '../lib/format';
import { hrefFor, navigate } from '../lib/route';
import type { TrendingItem } from '../types';
import { IconActivity, IconCard, IconClock, IconCompare, IconFlame, IconHeart, IconSpark, IconTrash } from './Icons';
import SearchBar from './SearchBar';

const SUGGESTED = ['torvalds', 'gaearon', 'sindresorhus', 'yyx990803', 'Nahid788-coder'];

const FEATURES = [
  { icon: <IconSpark size={18} />, title: 'Profile insights', text: 'Stars, top repo, languages and topics at a glance.' },
  { icon: <IconActivity size={18} />, title: 'Recent activity', text: 'Pushes, pull requests and releases as a timeline.' },
  { icon: <IconCompare size={18} />, title: 'Compare', text: 'Put two developers side by side.' },
  { icon: <IconCard size={18} />, title: 'Dev card', text: 'Download a shareable profile card image.' },
];

export default function Home() {
  const { recent, clearRecent } = useSession();
  const trending = useApi<{ items: TrendingItem[] }>('trending', urls.trending, api.trending);
  const open = (login: string) => navigate({ user: login });
  const link = (login: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    open(login);
  };
  const items = trending.data?.items ?? [];

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-glow" aria-hidden />
        <span className="eyebrow">
          <IconSpark size={14} /> Free, no sign-up needed
        </span>
        <h1>
          Explore any <span className="grad">GitHub</span> developer
        </h1>
        <p className="lead">Repos, languages, activity and stats for any public profile, with side-by-side comparison and a shareable dev card.</p>
        <SearchBar onSearch={open} autoFocus />
        <div className="chips">
          {recent.length > 0 ? (
            <>
              <span className="chips-label">
                <IconClock size={14} /> Recent
              </span>
              {recent.slice(0, 6).map((r) => (
                <a key={r} href={hrefFor({ user: r })} className="chip" onClick={link(r)}>
                  {r}
                </a>
              ))}
              <button className="chip chip-ghost" onClick={clearRecent} aria-label="Clear recent searches">
                <IconTrash size={13} />
              </button>
            </>
          ) : (
            <>
              <span className="chips-label">Try</span>
              {SUGGESTED.map((r) => (
                <a key={r} href={hrefFor({ user: r })} className="chip" onClick={link(r)}>
                  {r}
                </a>
              ))}
            </>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>
            <IconFlame size={18} /> Trending on Explorer
          </h2>
          <span className="muted">Most searched in the last 30 days</span>
        </div>
        {trending.loading ? (
          <div className="trend-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="trend-card skeleton" />
            ))}
          </div>
        ) : items.length ? (
          <div className="trend-grid">
            {items.map((t, i) => (
              <a key={t.login} href={hrefFor({ user: t.login })} className="trend-card" onClick={link(t.login)}>
                <span className="trend-rank">#{i + 1}</span>
                <img src={avatar(t.avatar_url, 80)} alt="" width={40} height={40} loading="lazy" />
                <span className="trend-text">
                  <b>{t.name || t.login}</b>
                  <small>@{t.login}</small>
                </span>
                <span className="trend-count" title="Searches">
                  {compact(t.count)}
                </span>
              </a>
            ))}
          </div>
        ) : (
          <p className="empty-note">Nothing here yet. Search a profile and it will show up for everyone.</p>
        )}
      </section>

      <section className="section features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature">
            <span className="feature-icon">{f.icon}</span>
            <b>{f.title}</b>
            <p>{f.text}</p>
          </div>
        ))}
        <div className="feature">
          <span className="feature-icon">
            <IconHeart size={18} />
          </span>
          <b>Favorites</b>
          <p>Sign in with GitHub to save profiles and repos.</p>
        </div>
      </section>
    </main>
  );
}
