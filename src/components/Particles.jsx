import { useMemo } from 'react';

const GLYPH = { sparkle: '✦', heart: '♥', star: '★' };

export default function Particles({ kind, colors, count = 24, contained }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: kind === 'bubble' ? 10 + Math.random() * 26 : kind === 'star' ? 6 + Math.random() * 12 : 10 + Math.random() * 14,
        dur: 9 + Math.random() * 11,
        delay: -Math.random() * 20,
        drift: (Math.random() - 0.5) * 90,
        color: colors[i % colors.length],
      })),
    [kind, colors, count]
  );

  return (
    <div className={`particles ${contained ? 'particles-contained' : ''}`} aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className={`particle p-${kind}`}
          style={{
            '--l': `${p.left}%`,
            '--t': `${p.top}%`,
            '--s': `${p.size}px`,
            '--dur': `${p.dur}s`,
            '--delay': `${p.delay}s`,
            '--drift': `${p.drift}px`,
            '--c': p.color,
          }}
        >
          {GLYPH[kind] || ''}
        </span>
      ))}
    </div>
  );
}
