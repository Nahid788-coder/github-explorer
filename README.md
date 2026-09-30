# GitHub Explorer

Explore any public GitHub profile: repositories, languages, recent activity and stats. Compare two developers side by side, save favorites with GitHub sign-in, and download a shareable dev card.
Built by **[Nahid Husain Doi](https://portfolio-coral-nu-78.vercel.app)**.

**Live:** https://github-explorer-ashen-two.vercel.app

## Features

- **Profile insights:** total stars and forks, most starred repo, top topics, account age and last push.
- **Language chart:** a donut chart of the languages across all repos.
- **Repositories:** search, language filter, sort by update/stars/forks/name, show forks or archived repos.
- **Repo details panel:** README, language breakdown and the latest commits.
- **Recent activity:** a timeline of pushes, pull requests, issues, releases and stars.
- **Compare:** two developers side by side, with the better value highlighted.
- **Dev card:** download a PNG profile card in three styles, or copy a share link.
- **Shareable URLs:** `/?user=octocat`, `/?compare=a,b`, `/?user=x&repo=x/y`.
- **Recent searches**, and **Trending**, which shows the most searched profiles.
- **GitHub sign-in + favorites** saved to your account.

## How it avoids duplicate requests

- The browser keeps every answer in memory and shares in-flight requests, so no screen asks for the same data twice. Filters, search and sorting run on data already loaded.
- The server bundles a profile and all its repos into **one** request, and caches GitHub responses in MongoDB: profiles for 1 hour, repo details for 1 hour, activity for 10 minutes. Parallel requests share one GitHub call.
- Trending and "recent searches" are recorded inside the profile request, and favorites and recent searches arrive with the single `/api/auth?action=me` call on page load.

## Stack

React 19, TypeScript and Vite · Vercel serverless functions (`/api`) · MongoDB Atlas · GitHub REST API and OAuth.

## Run locally

```bash
npm install
cp .env.example .env   # all keys are optional
npm run dev            # also serves the /api functions
```

Without a database the app still works. Caching, Trending and favorites are simply turned off.

## Environment variables (Vercel → Settings → Environment Variables)

| Name | Needed for |
| --- | --- |
| `GITHUB_TOKEN` | A fine-grained token with **public repositories, read-only** access. It raises GitHub's limit from 60 to 5,000 requests an hour. |
| `MONGO_URI` | MongoDB Atlas connection string, used for the cache, Trending, users and favorites. The database name is `github-explorer` (override it with `MONGO_DB`). |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | A GitHub OAuth App for "Sign in with GitHub". Set its callback URL to `https://<your-site>/api/auth-callback`. |
| `SESSION_SECRET` | A long random string that signs the login cookie. |

Sign-in only reads the public profile (no scopes). The GitHub token from sign-in is used once and never stored.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/github?type=profile&login=` | Profile + up to 300 repos (cached) |
| `GET /api/github?type=events&login=` | Recent public activity |
| `GET /api/github?type=repo&owner=&name=` | README, languages, latest commits |
| `GET /api/trending` | Most searched profiles (30 days) |
| `GET /api/auth?action=me` · `login` · `POST logout` | Session, favorites, recent searches |
| `POST /api/favorites` · `DELETE /api/favorites?kind=&key=` | Save / remove a favorite |

Not affiliated with GitHub.
