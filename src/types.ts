export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
  name: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  bio: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
  type: string;
}

export interface Repo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
  homepage: string | null;
  size: number;
  topics: string[];
  license: string | null;
}

export interface Profile {
  user: GitHubUser;
  repos: Repo[];
  truncated: boolean;
  cachedAt: string;
}

export interface GhEvent {
  id: string;
  type: string;
  repo: string;
  at: string;
  count?: number;
  text?: string;
  ref?: string;
  refType?: string;
  action?: string;
  number?: number;
  merged?: boolean;
}

export interface Commit {
  sha: string;
  message: string;
  author: string;
  avatar: string | null;
  date: string;
  url: string;
}

export interface RepoDetails {
  readme: string | null;
  languages: Record<string, number>;
  commits: Commit[];
  cachedAt: string;
}

export interface SessionUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
}

export type FavoriteKind = 'user' | 'repo';

export interface Favorite {
  kind: FavoriteKind;
  key: string;
  data: Record<string, string | number | null>;
  createdAt: string;
}

export interface Me {
  enabled: boolean;
  user: SessionUser | null;
  favorites: Favorite[];
  recent: string[];
}

export interface TrendingItem {
  login: string;
  name: string | null;
  avatar_url: string;
  count: number;
}
