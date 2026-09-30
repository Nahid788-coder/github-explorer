import { useEffect, useRef, useState } from 'react';
import { useSession } from '../context/session';
import { cleanLogin, LOGIN_RE } from '../lib/format';
import { IconClock, IconSearch } from './Icons';

interface Props {
  initial?: string;
  onSearch: (login: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  size?: 'lg' | 'md';
  showRecent?: boolean;
  buttonLabel?: string;
}


export default function SearchBar({ initial = '', onSearch, placeholder = 'Search a GitHub username…', autoFocus, size = 'lg', showRecent = true, buttonLabel = 'Search' }: Props) {
  const { recent } = useSession();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Press "/" anywhere to jump to the search box.
  useEffect(() => {
    if (!autoFocus) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [autoFocus]);

  const submit = (raw = value) => {
    const login = cleanLogin(raw);
    if (!login) return;
    if (!LOGIN_RE.test(login)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setOpen(false);
    setValue(login);
    inputRef.current?.blur();
    onSearch(login);
  };

  const suggestions = showRecent ? recent.filter((r) => r.toLowerCase().includes(cleanLogin(value).toLowerCase())).slice(0, 6) : [];

  return (
    <div className={`search search-${size}`}>
      <form
        className={`search-box ${invalid ? 'invalid' : ''}`}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        role="search"
      >
        <IconSearch size={size === 'lg' ? 20 : 17} className="search-icon" />
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setInvalid(false);
            setOpen(true);
          }}
          // Opened by a click or by typing, not by autofocus, so it never covers the page on load.
          onMouseDown={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder={placeholder}
          aria-label="GitHub username"
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
        />
        {autoFocus && !value && <kbd className="search-kbd">/</kbd>}
        <button type="submit" className="btn btn-primary" disabled={!value.trim()}>
          {buttonLabel}
        </button>
      </form>
      {invalid && <p className="search-hint">GitHub usernames use only letters, numbers and single hyphens.</p>}
      {open && suggestions.length > 0 && (
        <ul className="search-drop" role="listbox">
          <li className="search-drop-title">Recent searches</li>
          {suggestions.map((s) => (
            <li key={s}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => submit(s)}>
                <IconClock size={14} /> {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
