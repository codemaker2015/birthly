import { useEffect, useRef, useState } from 'react';

function useTypewriter(text, enabled) {
  const [n, setN] = useState(enabled ? 0 : text.length);
  const done = useRef(false);
  useEffect(() => {
    if (!enabled || done.current) {
      setN(text.length);
      return;
    }
    const speed = Math.min(40, Math.max(12, 6000 / Math.max(text.length, 1)));
    let i = 0;
    setN(0);
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) {
        clearInterval(id);
        done.current = true;
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, enabled]);
  return n;
}

export function StyledName({ text, textStyle }) {
  if (textStyle !== 'playful') return text;
  return Array.from(text).map((ch, i) => (
    <span key={i} className="letter" style={{ '--i': i }}>
      {ch === ' ' ? ' ' : ch}
    </span>
  ));
}

/** The birthday wish: photo, title, name, description in the chosen text style. */
export default function WishCard({ project, instant = false, compact = false }) {
  const { name, title, description, photo_url, text_style } = project;
  const typed = text_style === 'typewriter' && !instant;
  const desc = description || '';
  const n = useTypewriter(desc, typed);

  return (
    <article className={`wish ts-${text_style} ${compact ? 'wish-compact' : ''}`}>
      <div className="photo-frame">
        <span className="photo-ring" />
        {photo_url ? <img src={photo_url} alt={name} /> : <span className="photo-fallback">🎂</span>}
      </div>
      {title && <h2 className="wish-title">{title}</h2>}
      <h1 className="wish-name">
        <StyledName text={name} textStyle={text_style} />
      </h1>
      <p className="wish-desc">
        {typed ? (
          <>
            {desc.slice(0, n)}
            <span className="rest">{desc.slice(n)}</span>
          </>
        ) : (
          desc
        )}
      </p>
    </article>
  );
}
