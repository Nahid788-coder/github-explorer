import { useSession } from '../context/session';
import { compact, timeAgo } from '../lib/format';
import { langColor } from '../lib/languages';
import type { Repo } from '../types';
import { IconArchive, IconFork, IconHeart, IconStar } from './Icons';

interface Props {
  repo: Repo;
  onOpen: (fullName: string) => void;
}

export default function RepoCard({ repo, onOpen }: Props) {
  const { isFavorite, toggleFavorite } = useSession();
  const fav = isFavorite('repo', repo.full_name);

  return (
    <article className="repo-card" onClick={() => onOpen(repo.full_name)}>
      <div className="repo-head">
        <button className="repo-name" onClick={(e) => { e.stopPropagation(); onOpen(repo.full_name); }}>
          {repo.name}
        </button>
        {repo.fork && <span className="badge">Fork</span>}
        {repo.archived && (
          <span className="badge badge-warn">
            <IconArchive size={11} /> Archived
          </span>
        )}
        <button
          className={`icon-btn fav ${fav ? 'on' : ''}`}
          aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
          title={fav ? 'Saved' : 'Save'}
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite('repo', repo.full_name, {
              full_name: repo.full_name,
              description: repo.description,
              language: repo.language,
              stargazers_count: repo.stargazers_count,
              html_url: repo.html_url,
            });
          }}
        >
          <IconHeart size={15} filled={fav} />
        </button>
      </div>
      <p className="repo-desc clamp-2">{repo.description || <span className="muted">No description</span>}</p>
      {repo.topics.length > 0 && (
        <div className="topics small">
          {repo.topics.slice(0, 4).map((t) => (
            <span key={t} className="topic">
              {t}
            </span>
          ))}
        </div>
      )}
      <div className="repo-foot">
        {repo.language && (
          <span>
            <span className="dot" style={{ background: langColor(repo.language) }} />
            {repo.language}
          </span>
        )}
        <span title="Stars">
          <IconStar size={13} /> {compact(repo.stargazers_count)}
        </span>
        <span title="Forks">
          <IconFork size={13} /> {compact(repo.forks_count)}
        </span>
        <span className="repo-updated">Updated {timeAgo(repo.pushed_at || repo.updated_at)}</span>
      </div>
    </article>
  );
}
