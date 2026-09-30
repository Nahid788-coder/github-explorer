import { useState } from 'react';
import type { LangShare } from '../lib/insights';

/** Donut chart of how many repos use each language. Plain SVG, no chart library. */
export default function LanguageChart({ data }: { data: LangShare[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const R = 42;
  const C = 2 * Math.PI * R;
  const total = data.reduce((a, d) => a + d.count, 0);
  const lengths = data.map((d) => (d.pct / 100) * C);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  const active = data.find((d) => d.name === hover) ?? data[0];

  return (
    <div className="lang-chart">
      <svg viewBox="0 0 120 120" className="donut" role="img" aria-label="Languages used across repositories">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="14" />
        {data.map((d, i) => (
            <circle
              key={d.name}
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke={d.color}
              strokeWidth={hover === d.name ? 17 : 14}
              strokeDasharray={`${Math.max(0, lengths[i] - 1.2)} ${C}`}
              strokeDashoffset={-starts[i]}
              transform="rotate(-90 60 60)"
              onMouseEnter={() => setHover(d.name)}
              onMouseLeave={() => setHover(null)}
              style={{ transition: 'stroke-width .15s' }}
            />
        ))}
        <text x="60" y="56" textAnchor="middle" className="donut-big">
          {Math.round(active.pct)}%
        </text>
        <text x="60" y="72" textAnchor="middle" className="donut-small">
          {active.name.length > 12 ? `${active.name.slice(0, 11)}…` : active.name}
        </text>
      </svg>
      <ul className="lang-legend">
        {data.map((d) => (
          <li key={d.name} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)} className={hover === d.name ? 'on' : ''}>
            <span className="dot" style={{ background: d.color }} />
            <span className="lang-name">{d.name}</span>
            <span className="lang-val">
              {d.count} <small>/{total}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
