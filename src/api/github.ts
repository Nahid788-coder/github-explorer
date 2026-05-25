import axios from 'axios';
import type { GitHubUser, GitHubRepo } from '../types/github';

const BASE_URL = 'https://api.github.com';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/vnd.github.v3+json',
  },
});

export const fetchUser = async (username: string): Promise<GitHubUser> => {
  const response = await api.get<GitHubUser>(`/users/${username}`);
  return response.data;
};

export const fetchRepos = async (username: string): Promise<GitHubRepo[]> => {
  const response = await api.get<GitHubRepo[]>(`/users/${username}/repos`, {
    params: {
      per_page: 100,
      sort: 'updated',
    },
  });
  return response.data;
};
