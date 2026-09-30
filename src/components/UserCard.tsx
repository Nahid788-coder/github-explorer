import { useSession } from '../context/session';
import { avatar, bareUrl, compact, shortDate, withProtocol } from '../lib/format';
import { navigate } from '../lib/route';
import type { GitHubUser } from '../types';
import { IconBuilding, IconCalendar, IconCard, IconCompare, IconExternal, IconHeart, IconLink, IconPin, IconX } from './Icons';

interface Props {
  user: GitHubUser;
  onDevCard: () => void;
}

export default function UserCard({ user, onDevCard }: Props) {
  const { isFavorite, toggleFavorite } = useSession();
  const fav = isFavorite('user', user.login);

  return (
    <aside className="card profile-card">
      <div className="avatar-ring">
        <img src={avatar(user.avatar_url, 260)} alt={`${user.login} avatar`} width={128} height={128} />
      </div>
      <h1 className="profile-name">{user.name || user.login}</h1>
      <a href={user.html_url} target="_blank" rel="noreferrer" className="profile-login">
        @{user.login} <IconExternal size={13} />
      </a>
      {user.type === 'Organization' && <span className="badge">Organization</span>}
      {user.bio && <p className="profile-bio">{user.bio}</p>}

      <div className="profile-stats">
        <div>
          <b>{compact(user.followers)}</b>
          <span>followers</span>
        </div>
        <div>
          <b>{compact(user.following)}</b>
          <span>following</span>
        </div>
        <div>
          <b>{compact(user.public_repos)}</b>
          <span>repos</span>
        </div>
      </div>

      <ul className="profile-meta">
        {user.company && (
          <li>
            <IconBuilding size={15} /> {user.company}
          </li>
        )}
        {user.location && (
          <li>
            <IconPin size={15} /> {user.location}
          </li>
        )}
        {user.blog && (
          <li>
            <IconLink size={15} />
            <a href={withProtocol(user.blog)} target="_blank" rel="noreferrer nofollow">
              {bareUrl(user.blog)}
            </a>
          </li>
        )}
        {user.twitter_username && (
          <li>
            <IconX size={15} />
            <a href={`https://x.com/${user.twitter_username}`} target="_blank" rel="noreferrer nofollow">
              @{user.twitter_username}
            </a>
          </li>
        )}
        <li>
          <IconCalendar size={15} /> Joined {shortDate(user.created_at)}
        </li>
      </ul>

      <div className="profile-actions">
        <button className={`btn ${fav ? 'btn-fav-on' : 'btn-ghost'}`} onClick={() => toggleFavorite('user', user.login, { login: user.login, name: user.name, avatar_url: user.avatar_url, followers: user.followers })}>
          <IconHeart size={15} filled={fav} /> {fav ? 'Saved' : 'Save'}
        </button>
        <button className="btn btn-ghost" onClick={() => navigate({ compare: user.login })}>
          <IconCompare size={15} /> Compare
        </button>
        <button className="btn btn-primary btn-block" onClick={onDevCard}>
          <IconCard size={16} /> Dev card
        </button>
      </div>
    </aside>
  );
}
