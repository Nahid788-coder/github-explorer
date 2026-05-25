import { useState } from 'react';
import type { KeyboardEvent } from 'react';

interface SearchBarProps {
  onSearch: (username: string) => void;
  loading: boolean;
}

const SearchBar = ({ onSearch, loading }: SearchBarProps) => {
  const [value, setValue] = useState<string>('');

  const handleSearch = (): void => {
    if (value.trim()) onSearch(value.trim());
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="search-bar">
      <div className="search-inner">
        <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder="Search GitHub username..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          className="search-input"
          disabled={loading}
        />
        <button
          onClick={handleSearch}
          disabled={loading || !value.trim()}
          className="search-btn"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
    </div>
  );
};

export default SearchBar;
