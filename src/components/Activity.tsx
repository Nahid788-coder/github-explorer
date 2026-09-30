import type { ReactNode } from 'react';
import { api, errorText, urls } from '../api/client';
import { useApi } from '../hooks/useApi';
import { timeAgo } from '../lib/format';
import type { GhEvent } from '../types';
import { IconBranch, IconCommit, IconEye, IconFork, IconIssue, IconPullRequest, IconStar, IconTag, IconTrash } from './Icons';

const repoLink = (name: string) => (
  <a href={`https://github.com/${name}`} target="_blank" rel="noreferrer">
    {name}
  </a>
);

function describe(e: GhEvent): { icon: ReactNode; tone: string; text: ReactNode } {
  switch (e.type) {
    case 'PushEvent':
      return {
        icon: <IconCommit size={15} />,
        tone: 'green',
        text: (
          <>
            Pushed {e.count ?? 0} commit{e.count === 1 ? '' : 's'} to {repoLink(e.repo)}
            {e.ref && <code>{e.ref}</code>}
            {e.text && <em>{e.text}</em>}
          </>
        ),
      };
    case 'PullRequestEvent':
      return {
        icon: <IconPullRequest size={15} />,
        tone: e.merged ? 'purple' : 'blue',
        text: (
          <>
            {e.merged ? 'Merged' : e.action === 'opened' ? 'Opened' : e.action === 'closed' ? 'Closed' : 'Updated'} PR #{e.number} in {repoLink(e.repo)}
            {e.text && <em>{e.text}</em>}
          </>
        ),
      };
    case 'IssuesEvent':
      return { icon: <IconIssue size={15} />, tone: 'amber', text: <>{e.action === 'closed' ? 'Closed' : 'Opened'} issue #{e.number} in {repoLink(e.repo)}{e.text && <em>{e.text}</em>}</> };
    case 'IssueCommentEvent':
      return { icon: <IconIssue size={15} />, tone: 'muted', text: <>Commented on #{e.number} in {repoLink(e.repo)}{e.text && <em>{e.text}</em>}</> };
    case 'WatchEvent':
      return { icon: <IconStar size={15} />, tone: 'gold', text: <>Starred {repoLink(e.repo)}</> };
    case 'ForkEvent':
      return { icon: <IconFork size={15} />, tone: 'blue', text: <>Forked {repoLink(e.repo)}</> };
    case 'CreateEvent':
      return { icon: <IconBranch size={15} />, tone: 'green', text: e.refType === 'repository' ? <>Created repository {repoLink(e.repo)}</> : <>Created {e.refType} <code>{e.ref}</code> in {repoLink(e.repo)}</> };
    case 'DeleteEvent':
      return { icon: <IconTrash size={15} />, tone: 'muted', text: <>Deleted {e.refType} <code>{e.ref}</code> in {repoLink(e.repo)}</> };
    case 'ReleaseEvent':
      return { icon: <IconTag size={15} />, tone: 'purple', text: <>Released <code>{e.text}</code> in {repoLink(e.repo)}</> };
    case 'PublicEvent':
      return { icon: <IconEye size={15} />, tone: 'green', text: <>Made {repoLink(e.repo)} public</> };
    default:
      return { icon: <IconCommit size={15} />, tone: 'muted', text: <>{e.type.replace(/Event$/, '').replace(/([a-z])([A-Z])/g, '$1 $2')} in {repoLink(e.repo)}</> };
  }
}

/** Loaded only when the Activity tab is opened, and only once per profile. */
export default function Activity({ login }: { login: string }) {
  const { data, error, loading } = useApi<{ events: GhEvent[] }>(`events:${login.toLowerCase()}`, urls.events(login), () => api.events(login));

  if (loading) {
    return (
      <div className="timeline">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="tl-item skeleton" style={{ height: 52 }} />
        ))}
      </div>
    );
  }
  if (error) return <p className="empty-note">{errorText(error)}</p>;
  const events = data?.events ?? [];
  if (!events.length) return <p className="empty-note">No public activity in the last 90 days.</p>;

  return (
    <ol className="timeline">
      {events.map((e) => {
        const d = describe(e);
        return (
          <li key={e.id} className="tl-item">
            <span className={`tl-icon tone-${d.tone}`}>{d.icon}</span>
            <div className="tl-body">
              <p>{d.text}</p>
              <time dateTime={e.at} title={new Date(e.at).toLocaleString()}>
                {timeAgo(e.at)}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
