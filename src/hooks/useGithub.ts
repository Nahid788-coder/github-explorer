import { useState } from 'react';
import type { GitHubUser, GitHubRepo } from '../types/github';
import { fetchUser, fetchRepos } from '../api/github';

interface UseGithubReturn {
  user: GitHubUser | null;
  repos: GitHubRepo[];
  loading: boolean;
  error: string | null;
  searchUser: (username: string) => Promise<void>;
}

export const useGithub = (): UseGithubReturn => {
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const searchUser = async (username: string): Promise<void> => {
    if (!username.trim()) return;

    setLoading(true);
    setError(null);
    setUser(null);
    setRepos([]);

    try {
      const [userData, reposData] = await Promise.all([
        fetchUser(username),
        fetchRepos(username),
      ]);
      setUser(userData);
      setRepos(reposData);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError('User not found. Please check the username.');
      } else if (err.response?.status === 403) {
        setError('API rate limit exceeded. Please try again later.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return { user, repos, loading, error, searchUser };
};
