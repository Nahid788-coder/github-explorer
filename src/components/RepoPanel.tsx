import DOMPurify from 'dompurify';
import { useEffect, useMemo } from 'react';
import { api, errorText, urls } from '../api/client';
import { useSession } from '../context/session';
import { useApi } from '../hooks/useApi';
import { compact, shortDate, timeAgo, withProtocol } from '../lib/format';
import { langColor } from '../lib/languages';
import type { Repo, RepoDetails } from '../types';
import { IconClose, IconExternal, IconFork, IconHeart, IconIssue, IconLink, IconStar } from './Icons';

interface Props {
  fullName: string;
  repo?: Repo;
  onClose: () => void;
}

/** README from GitHub is sanitized, and relative links/images are pointed at the repo. */
function cleanReadme(html: string, fullName: string): string {
  const raw = `https://raw.githubusercontent.com/${fullName}/HEAD/`;
  const blob = `https://github.com/${fullName}/blob/HEAD/`;
  const fix = (url: string, base: string) =>
    /^(https?:|data:|mailto:|#)/i.test(url) ? url : url.startsWith('/') ? `https://github.com${url}` : base + url.replace(/^\.\//, '');

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'IMG' && node.getAttribute('src')) node.setAttribute('src', fix(node.getAttribute('src')!, raw));
    if (node.tagName === 'A' && node.getAttribute('href')) {
      const href = node.getAttribute('href')!;
      if (!href.startsWith('#')) {
        node.setAttribute('href', fix(href, blob));
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noreferrer nofollow');
      }
    }
  });
  const out = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'input'], ADD_ATTR: ['target'] });
  DOMPurify.removeHook('afterSanitizeAttributes');
  return out;
}

export default function RepoPanel({ fullName, repo, onClose }: Props) {
  const { isFavorite, toggleFavorite } = useSession();
  const { data, error, loading } = useApi<RepoDetails>(`repo:${fullName.toLowerCase()}`, urls.repo(fullName), () => api.repo(fullName));
  const readme = useMemo(() => (data?.readme ? cleanReadme(data.readme, fullName) : null), [data, fullName]);
  const fav = isFavorite('repo', fullName);

  const langs = useMemo(() => {
    const entries = Object.entries(data?.languages || {});
    const total = entries.reduce((a, [, b]) => a + b, 0) || 1;
    return entries.sort((a, b) => b[1] - a[1]).map(([name, bytes]) => ({ name, pct: (bytes / total) * 100 }));
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);

  const [owner, name] = fullName.split('/');

  return (
    <div className="drawer-wrap" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`${fullName} details`} onClick={(e) => e.stopPropagation()}>
        <header className="drawer-head">
          <div>
            <span className="muted">{owner} /</span>
            <h2>{name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <IconClose size={18} />
          </button>
        </header>

        <div className="drawer-body">
          {repo?.description && <p className="drawer-desc">{repo.description}</p>}

          {repo && (
            <div className="drawer-stats">
              <span>
                <IconStar size={14} /> {compact(repo.stargazers_count)} stars
              </span>
              <span>
                <IconFork size={14} /> {compact(repo.forks_count)} forks
              </span>
              <span>
                <IconIssue size={14} /> {compact(repo.open_issues_count)} open issues
              </span>
              {repo.license && <span>{repo.license}</span>}
              <span className="muted">Created {shortDate(repo.created_at)}</span>
            </div>
          )}

          <div className="drawer-actions">
            <a className="btn btn-primary" href={`https://github.com/${fullName}`} target="_blank" rel="noreferrer">
              <IconExternal size={15} /> Open on GitHub
            </a>
            {repo?.homepage && (
              <a className="btn btn-ghost" href={withProtocol(repo.homepage)} target="_blank" rel="noreferrer nofollow">
                <IconLink size={15} /> Live site
              </a>
            )}
            <button
              className={`btn ${fav ? 'btn-fav-on' : 'btn-ghost'}`}
              onClick={() =>
                toggleFavorite('repo', fullName, {
                  full_name: fullName,
                  description: repo?.description ?? null,
                  language: repo?.language ?? null,
                  stargazers_count: repo?.stargazers_count ?? 0,
                  html_url: `https://github.com/${fullName}`,
                })
              }
            >
              <IconHeart size={15} filled={fav} /> {fav ? 'Saved' : 'Save'}
            </button>
          </div>

          {loading && (
            <div className="stack">
              <div className="skeleton" style={{ height: 10, borderRadius: 99 }} />
              <div className="skeleton" style={{ height: 180 }} />
              <div className="skeleton" style={{ height: 320 }} />
            </div>
          )}
          {error ? <p className="empty-note">{errorText(error)}</p> : null}

          {data && (
            <>
              {langs.length > 0 && (
                <section>
                  <h3>Languages</h3>
                  <div className="lang-bar">
                    {langs.map((l) => (
                      <span key={l.name} style={{ width: `${l.pct}%`, background: langColor(l.name) }} title={`${l.name} ${l.pct.toFixed(1)}%`} />
                    ))}
                  </div>
                  <ul className="lang-inline">
                    {langs.slice(0, 6).map((l) => (
                      <li key={l.name}>
                        <span className="dot" style={{ background: langColor(l.name) }} />
                        {l.name} <small>{l.pct.toFixed(1)}%</small>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3>Latest commits</h3>
                {data.commits.length ? (
                  <ul className="commits">
                    {data.commits.map((c) => (
                      <li key={c.sha}>
                        <a href={c.url} target="_blank" rel="noreferrer">
                          <span className="commit-msg">{c.message}</span>
                          <span className="muted">
                            {c.author} · {timeAgo(c.date)} · <code>{c.sha.slice(0, 7)}</code>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No commits yet.</p>
                )}
              </section>

              <section>
                <h3>README</h3>
                {readme ? <div className="readme" dangerouslySetInnerHTML={{ __html: readme }} /> : <p className="muted">This repository has no README.</p>}
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
