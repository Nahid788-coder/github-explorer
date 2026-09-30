import { useEffect, useRef, useState } from 'react';
import { useSession } from '../context/session';
import { accountAge, avatar, compact } from '../lib/format';
import type { Insights } from '../lib/insights';
import type { GitHubUser } from '../types';
import { IconClose, IconCompass, IconDownload, IconLink } from './Icons';

const THEMES = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'midnight', label: 'Midnight' },
  { id: 'sunset', label: 'Sunset' },
] as const;
type Theme = (typeof THEMES)[number]['id'];

interface Props {
  user: GitHubUser;
  insights: Insights;
  onClose: () => void;
}

export default function DevCardModal({ user, insights, onClose }: Props) {
  const { toast } = useSession();
  const [theme, setTheme] = useState<Theme>('aurora');
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const shareUrl = `${window.location.origin}/?user=${user.login}`;
  const langs = insights.languages.filter((l) => l.name !== 'Other').slice(0, 4);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);

  const download = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    try {
      // Loaded only when someone actually downloads a card.
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${user.login}-dev-card.png`;
      a.click();
      toast('Dev card downloaded');
    } catch {
      toast('Could not create the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(shareUrl).then(
      () => toast('Profile link copied'),
      () => toast(shareUrl),
    );
  };

  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Dev card" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>Dev card</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <IconClose size={18} />
          </button>
        </header>

        <div className="devcard-scroll">
          <div ref={cardRef} className={`devcard theme-${theme}`}>
            <div className="devcard-top">
              <img src={avatar(user.avatar_url, 200)} alt="" crossOrigin="anonymous" width={92} height={92} />
              <div className="devcard-id">
                <b>{user.name || user.login}</b>
                <span>@{user.login}</span>
                {user.location && <small>{user.location}</small>}
              </div>
              <IconCompass size={30} className="devcard-gh" />
            </div>
            {user.bio && <p className="devcard-bio">{user.bio}</p>}
            <div className="devcard-stats">
              <div>
                <b>{compact(user.public_repos)}</b>
                <span>Repos</span>
              </div>
              <div>
                <b>{compact(insights.totalStars)}</b>
                <span>Stars</span>
              </div>
              <div>
                <b>{compact(user.followers)}</b>
                <span>Followers</span>
              </div>
              <div>
                <b>{accountAge(user.created_at)}</b>
                <span>On GitHub</span>
              </div>
            </div>
            {langs.length > 0 && (
              <>
                <div className="devcard-bar">
                  {langs.map((l) => (
                    <span key={l.name} style={{ flexGrow: l.pct, background: l.color }} />
                  ))}
                </div>
                <div className="devcard-langs">
                  {langs.map((l) => (
                    <span key={l.name}>
                      <i style={{ background: l.color }} />
                      {l.name}
                    </span>
                  ))}
                </div>
              </>
            )}
            <div className="devcard-foot">GitHub Explorer · {window.location.host}</div>
          </div>
        </div>

        <div className="modal-foot">
          <div className="seg" role="radiogroup" aria-label="Card style">
            {THEMES.map((t) => (
              <button key={t.id} role="radio" aria-checked={theme === t.id} className={theme === t.id ? 'on' : ''} onClick={() => setTheme(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={copyLink}>
              <IconLink size={15} /> Copy link
            </button>
            <button className="btn btn-primary" onClick={download} disabled={busy}>
              <IconDownload size={15} /> {busy ? 'Creating…' : 'Download PNG'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
