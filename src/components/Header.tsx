import { useEffect, useRef, useState } from 'react';
import { useSession } from '../context/session';
import { avatar } from '../lib/format';
import { hrefFor, navigate, useRoute } from '../lib/route';
import { IconCompare, IconCompass, IconGitHub, IconHeart, IconLogout } from './Icons';

export default function Header() {
  const route = useRoute();
  const { user, authEnabled, ready, login, logout, favorites } = useSession();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const go = (e: React.MouseEvent, params: Record<string, string | undefined>) => {
    e.preventDefault();
    navigate(params);
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="brand" onClick={(e) => go(e, {})}>
          <span className="brand-mark">
            <IconCompass size={19} />
          </span>
          <span>
            GitHub <b>Explorer</b>
          </span>
        </a>

        <nav className="nav">
          <a
            href={hrefFor({ compare: route.user || '' })}
            className={`nav-link ${route.view === 'compare' ? 'active' : ''}`}
            onClick={(e) => go(e, { compare: route.user || '' })}
          >
            <IconCompare size={15} />
            <span className="hide-sm">Compare</span>
          </a>
          <a
            href={hrefFor({ view: 'favorites' })}
            className={`nav-link ${route.view === 'favorites' ? 'active' : ''}`}
            onClick={(e) => go(e, { view: 'favorites' })}
          >
            <IconHeart size={15} />
            <span className="hide-sm">Favorites</span>
            {favorites.length > 0 && <span className="nav-count">{favorites.length}</span>}
          </a>

          {ready && !user && authEnabled && (
            <button className="btn btn-light btn-sm" onClick={login}>
              <IconGitHub size={16} /> Sign in
            </button>
          )}

          {user && (
            <div className="user-menu" ref={menuRef}>
              <button className="avatar-btn" onClick={() => setMenu((m) => !m)} aria-label="Account menu" aria-expanded={menu}>
                <img src={avatar(user.avatar_url, 64)} alt="" width={30} height={30} />
              </button>
              {menu && (
                <div className="menu">
                  <div className="menu-head">
                    Signed in as <b>{user.login}</b>
                  </div>
                  <a
                    href={hrefFor({ user: user.login })}
                    className="menu-item"
                    onClick={(e) => {
                      setMenu(false);
                      go(e, { user: user.login });
                    }}
                  >
                    Your profile
                  </a>
                  <button
                    className="menu-item"
                    onClick={() => {
                      setMenu(false);
                      logout();
                    }}
                  >
                    <IconLogout size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
