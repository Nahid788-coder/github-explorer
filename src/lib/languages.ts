// GitHub's linguist colors for the languages people use most.
const COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  HTML: '#e34c26',
  CSS: '#663399',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Astro: '#ff5a03',
  Shell: '#89e051',
  PowerShell: '#012456',
  Lua: '#000080',
  Scala: '#c22d40',
  Elixir: '#6e4a7e',
  Haskell: '#5e5086',
  'Jupyter Notebook': '#DA5B0B',
  R: '#198CE7',
  'Objective-C': '#438eff',
  Dockerfile: '#384d54',
  MDX: '#fcb32c',
  Zig: '#ec915c',
  Solidity: '#AA6746',
  'Vim Script': '#199f4b',
  Nix: '#7e7eff',
};

const FALLBACK = ['#8b949e', '#79c0ff', '#d2a8ff', '#7ee787', '#ffa657', '#ff7b72'];

export function langColor(name: string | null | undefined): string {
  if (!name) return '#8b949e';
  if (COLORS[name]) return COLORS[name];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK[h % FALLBACK.length];
}
