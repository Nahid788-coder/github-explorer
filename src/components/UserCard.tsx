import type { GitHubUser } from '../types/github';

interface UserCardProps {
  user: GitHubUser;
}

const UserCard = ({ user }: UserCardProps) => {
  const joinYear = new Date(user.created_at).getFullYear();

  return (
    <div className="user-card">
      <div className="user-avatar-wrap">
        <img src={user.avatar_url} alt={user.login} className="user-avatar" />
      </div>

      <div className="user-info">
        <h2 className="user-name">{user.name || user.login}</h2>
        <a href={user.html_url} target="_blank" rel="noopener noreferrer" className="user-login">
          @{user.login}
        </a>
        {user.bio && <p className="user-bio">{user.bio}</p>}

        <div className="user-meta">
          {user.location && (
            <span className="meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              {user.location}
            </span>
          )}
          {user.blog && (
            <span className="meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
              </svg>
              <a href={user.blog} target="_blank" rel="noopener noreferrer">{user.blog}</a>
            </span>
          )}
          {user.company && (
            <span className="meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
              {user.company}
            </span>
          )}
          <span className="meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            Joined {joinYear}
          </span>
        </div>
      </div>

      <div className="user-stats">
        <div className="stat">
          <div className="stat-num">{user.public_repos}</div>
          <div className="stat-label">Repos</div>
        </div>
        <div className="stat">
          <div className="stat-num">{user.followers}</div>
          <div className="stat-label">Followers</div>
        </div>
        <div className="stat">
          <div className="stat-num">{user.following}</div>
          <div className="stat-label">Following</div>
        </div>
      </div>
    </div>
  );
};

export default UserCard;
