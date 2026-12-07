import { useEffect, useState } from 'react';

const COLORS = ['#f7d774', '#e0527a', '#4cc9f0', '#a259ff', '#06d6a0', '#ffd166', '#ff7ac6'];

/** Increment the `burst` prop to fire a confetti shower. */
export default function Confetti({ burst }) {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    if (!burst) return;
    setPieces(
      Array.from({ length: 110 }, (_, i) => ({
        id: `${burst}-${i}`,
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        dur: 2.8 + Math.random() * 2.2,
        size: 6 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        drift: (Math.random() - 0.5) * 320,
        rot: 360 + Math.random() * 720,
        round: Math.random() < 0.3,
      }))
    );
    const t = setTimeout(() => setPieces([]), 6200);
    return () => clearTimeout(t);
  }, [burst]);

  if (!pieces.length) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <i
          key={p.id}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.55,
            borderRadius: p.round ? '50%' : 2,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            '--drift': `${p.drift}px`,
            '--rot': `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}
