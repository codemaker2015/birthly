import { useMemo } from 'react';
import Experience from './Experience';

// Inline SVG "photos" so the demo works with no uploads at all.
const palette = ['#f7d774', '#ff9db8', '#8fd8f0', '#d7a8ff', '#ffb36b', '#9be3b0', '#f6a6a6', '#b7c4ff'];
const emojis = ['🎈', '🎂', '🎁', '🎉', '🥳', '🍰', '🎊', '🌟', '💐', '🧁', '🍾', '🎶', '🪅', '🍭', '🕯️', '🌈'];
function art(i) {
  const h = [260, 340, 300, 380][i % 4];
  const c1 = palette[i % palette.length];
  const c2 = palette[(i + 3) % palette.length];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs><rect width='300' height='${h}' fill='url(#g)'/><text x='150' y='${h / 2 + 30}' font-size='90' text-anchor='middle'>${emojis[i % emojis.length]}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function Demo() {
  const project = useMemo(
    () => ({
      name: 'Aarav',
      title: 'Happy Birthday!',
      description:
        'Wishing you a year filled with laughter, warm hugs and every little thing that makes you smile. Thank you for being the light in so many days — here is to many more memories together.',
      photo_url: art(1),
      theme: new URLSearchParams(window.location.search).get('theme') || 'golden',
      text_style: new URLSearchParams(window.location.search).get('style') || 'elegant',
      birthday_at: new Date(Date.now() + 8000).toISOString(),
      timezone: 'Asia/Kolkata',
      collage_urls: Array.from({ length: 16 }, (_, i) => art(i)),
      video_url: null,
    }),
    []
  );
  return <Experience demoProject={project} />;
}
