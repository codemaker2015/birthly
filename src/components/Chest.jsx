import { useId } from 'react';

const SPARKS = Array.from({ length: 12 }, (_, i) => i * 30);

/** Animated SVG treasure chest. `icon`: 'key' | 'play'. `tone`: 'gold' | 'ruby'. */
export default function Chest({ open, onClick, label, icon = 'key', tone = 'gold' }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const toneStyle = tone === 'ruby' ? { '--wood-1': '#8a2b3d', '--wood-2': '#4e1220' } : undefined;
  const lid = 'M30 115 L30 92 Q30 58 110 58 Q190 58 190 92 L190 115 Z';

  return (
    <button
      type="button"
      className={`chest ${open ? 'is-open' : ''}`}
      style={toneStyle}
      onClick={onClick}
      disabled={open}
      aria-label={label}
    >
      <span className="chest-aura" />
      <svg viewBox="0 30 220 170" className="chest-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--wood-1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--wood-2)' }} />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0a8" />
            <stop offset=".5" stopColor="#e5b93c" />
            <stop offset="1" stopColor="#b8861b" />
          </linearGradient>
          <radialGradient id={`${id}l`}>
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset=".55" stopColor="#ffd75e" />
            <stop offset="1" stopColor="#ffb300" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${id}c`}>
            <path d={lid} />
          </clipPath>
        </defs>

        <g className="chest-rays">
          {Array.from({ length: 10 }, (_, i) => (
            <polygon key={i} points="110,115 99,-70 121,-70" fill="#ffe58a" opacity=".38" transform={`rotate(${i * 36} 110 115)`} />
          ))}
        </g>

        <ellipse cx="110" cy="190" rx="92" ry="8" fill="rgba(0,0,0,.18)" />
        <rect x="30" y="115" width="160" height="72" rx="8" fill={`url(#${id}w)`} />
        <rect x="30" y="115" width="160" height="10" fill={`url(#${id}g)`} />
        <rect x="52" y="115" width="12" height="72" fill={`url(#${id}g)`} />
        <rect x="156" y="115" width="12" height="72" fill={`url(#${id}g)`} />
        <rect x="30" y="175" width="160" height="12" rx="5" fill={`url(#${id}g)`} />
        <ellipse className="chest-glow" cx="110" cy="116" rx="80" ry="13" fill={`url(#${id}l)`} />

        <g className="chest-lid">
          <path d={lid} fill={`url(#${id}w)`} />
          <g clipPath={`url(#${id}c)`}>
            <rect x="52" y="50" width="12" height="70" fill={`url(#${id}g)`} />
            <rect x="156" y="50" width="12" height="70" fill={`url(#${id}g)`} />
            <rect x="30" y="104" width="160" height="11" fill={`url(#${id}g)`} />
            <path d="M30 92 Q30 58 110 58 Q190 58 190 92" fill="none" stroke={`url(#${id}g)`} strokeWidth="5" />
          </g>
          <rect x="97" y="94" width="26" height="28" rx="5" fill={`url(#${id}g)`} stroke="#8a6212" strokeWidth="1.5" />
          {icon === 'play' ? (
            <polygon points="105,101 105,115 117,108" fill="#6b4a0c" />
          ) : (
            <>
              <circle cx="110" cy="105" r="4" fill="#6b4a0c" />
              <rect x="108.5" y="107" width="3" height="8" rx="1" fill="#6b4a0c" />
            </>
          )}
        </g>
      </svg>

      {open && (
        <span className="chest-sparks" aria-hidden="true">
          {SPARKS.map((a, i) => (
            <i key={a} style={{ '--a': `${a}deg`, '--d': `${(i % 4) * 0.08}s` }}>
              ✦
            </i>
          ))}
        </span>
      )}
    </button>
  );
}
