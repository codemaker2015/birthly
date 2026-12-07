import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import Lightbox from './Lightbox';

const STAGGER = 110;

/** Masonry photo collage. Tiles fly out of `originRef` (the chest) into place. */
export default function Collage({ images, originRef, onDone }) {
  const tiles = useRef([]);
  const [open, setOpen] = useState(null);
  const rots = useMemo(() => images.map((_, i) => (((i * 37) % 9) - 4) * 0.6), [images]);
  const doneCb = useRef(onDone);
  doneCb.current = onDone;

  useLayoutEffect(() => {
    const o = originRef.current?.getBoundingClientRect();
    if (o) {
      const ox = o.left + o.width / 2;
      const oy = o.top + o.height / 2;
      tiles.current.forEach((el) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--dx', `${ox - (r.left + r.width / 2)}px`);
        el.style.setProperty('--dy', `${oy - (r.top + r.height / 2)}px`);
      });
    }
    const t = setTimeout(() => doneCb.current?.(), images.length * STAGGER + 1300);
    return () => clearTimeout(t);
  }, [images.length, originRef]);

  return (
    <>
      <div className="collage">
        {images.map((src, i) => (
          <div
            key={src}
            ref={(el) => (tiles.current[i] = el)}
            className="tile"
            style={{ '--i': i, '--rot': `${rots[i]}deg`, animationDelay: `${i * STAGGER}ms` }}
          >
            <button className="tile-inner" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}`}>
              <img src={src} alt="" loading="eager" />
            </button>
          </div>
        ))}
      </div>
      {open !== null && <Lightbox images={images} index={open} onClose={() => setOpen(null)} onChange={setOpen} />}
    </>
  );
}
