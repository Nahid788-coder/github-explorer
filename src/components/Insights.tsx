import { accountAge, compact, shortAgo } from '../lib/format';
import type { Insights as Data } from '../lib/insights';
import type { GitHubUser } from '../types';
import { IconClock, IconFork, IconRepo, IconStar, IconCalendar } from './Icons';
import LanguageChart from './LanguageChart';

interface Props {
  user: GitHubUser;
  data: Data;
  onOpenRepo: (fullName: string) => void;
}

export default function Insights({ user, data, onOpenRepo }: Props) {
  const tiles = [
    { icon: <IconStar size={16} />, label: 'Total stars', value: compact(data.totalStars), tone: 'gold' },
    { icon: <IconFork size={16} />, label: 'Total forks', value: compact(data.totalForks), tone: 'blue' },
    { icon: <IconRepo size={16} />, label: 'Own repos', value: String(data.originals), sub: data.forked ? `+${data.forked} forked` : undefined, tone: 'green' },
    { icon: <IconCalendar size={16} />, label: 'On GitHub', value: accountAge(user.created_at), tone: 'purple' },
    { icon: <IconClock size={16} />, label: 'Last push', value: data.lastPush ? shortAgo(data.lastPush) : 'No repos yet', tone: 'pink' },
  ];

  return (
    <section className="insights">
      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.label} className={`tile tone-${t.tone}`}>
            <span className="tile-icon">{t.icon}</span>
            <span className="tile-label">{t.label}</span>
            <b className="tile-value">{t.value}</b>
            {t.sub && <small className="tile-sub">{t.sub}</small>}
          </div>
        ))}
      </div>

      <div className="insight-row">
        <div className="card insight-card">
          <h3>Languages</h3>
          {data.languages.length ? <LanguageChart data={data.languages} /> : <p className="muted">No language data yet.</p>}
        </div>

        <div className="card insight-card">
          <h3>Most starred</h3>
          {data.topRepo ? (
            <button className="top-repo" onClick={() => onOpenRepo(data.topRepo!.full_name)}>
              <b>{data.topRepo.name}</b>
              {data.topRepo.description && <span className="muted clamp-2">{data.topRepo.description}</span>}
              <span className="top-repo-stats">
                <span>
                  <IconStar size={13} /> {compact(data.topRepo.stargazers_count)}
                </span>
                <span>
                  <IconFork size={13} /> {compact(data.topRepo.forks_count)}
                </span>
              </span>
            </button>
          ) : (
            <p className="muted">No public repos.</p>
          )}
          {data.topics.length > 0 && (
            <>
              <h3 className="mt">Top topics</h3>
              <div className="topics">
                {data.topics.map((t) => (
                  <span key={t.name} className="topic">
                    {t.name}
                    {t.count > 1 && <small>{t.count}</small>}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
