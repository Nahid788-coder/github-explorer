import { useState, useMemo } from 'react';
import { useGithub } from './hooks/useGithub';
import type { SortOption, FilterOption } from './types/github';
import SearchBar from './components/SearchBar';
import UserCard from './components/UserCard';
import RepoCard from './components/RepoCard';
import Loader from './components/Loader';
import './App.css';

function App() {
  const { user, repos, loading, error, searchUser } = useGithub();
  const [sort, setSort] = useState<SortOption>('updated');
  const [filter, setFilter] = useState<FilterOption>('All');

  const languages = useMemo<string[]>(() => {
    const langs = repos.map((r) => r.language).filter((l): l is string => Boolean(l));
    return ['All', ...Array.from(new Set(langs))];
  }, [repos]);

  const filteredRepos = useMemo(() => {
    let result = repos.filter((r) => !r.fork);
    if (filter !== 'All') result = result.filter((r) => r.language === filter);
    return result.sort((a, b) => {
      if (sort === 'stars') return b.stargazers_count - a.stargazers_count;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [repos, sort, filter]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <svg viewBox="0 0 24 24" fill="currentColor" width="26" height="26">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
          </svg>
          GitHub Explorer
        </div>
      </header>

      <div className="search-section">
        <h1 className="hero-title">Explore GitHub Profiles</h1>
        <p className="hero-sub">Search any GitHub user to explore their repos, stats and activity</p>
        <SearchBar onSearch={searchUser} loading={loading} />
      </div>

      {loading && <Loader />}

      {error && (
        <div className="error-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {error}
        </div>
      )}

      {user && !loading && (
        <div className="results">
          <UserCard user={user} />
          <div className="repos-section">
            <div className="repos-header">
              <h3 className="repos-title">
                Repositories
                <span className="repos-count">{filteredRepos.length}</span>
              </h3>
              <div className="repos-controls">
                <select value={filter} onChange={(e) => setFilter(e.target.value)} className="control-select">
                  {languages.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortOption)} className="control-select">
                  <option value="updated">Recently Updated</option>
                  <option value="stars">Most Stars</option>
                  <option value="name">Name A-Z</option>
                </select>
              </div>
            </div>
            <div className="repos-grid">
              {filteredRepos.length > 0
                ? filteredRepos.map((repo) => <RepoCard key={repo.id} repo={repo} />)
                : <p className="no-repos">No repositories found.</p>
              }
            </div>
          </div>
        </div>
      )}

      {!user && !loading && !error && (
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" width="72" height="72">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
          </svg>
          <p>Search a GitHub username to get started</p>
        </div>
      )}
    </div>
  );
}

export default App;
