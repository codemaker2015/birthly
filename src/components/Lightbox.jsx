import { useEffect, useRef } from 'react';

export default function Lightbox({ images, index, onClose, onChange }) {
  const startX = useRef(null);
  useEffect(() => {
    const h = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChange((index + 1) % images.length);
      if (e.key === 'ArrowLeft') onChange((index - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [index, images.length, onClose, onChange]);

  return (
    <div
      className="lightbox"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (startX.current === null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) onChange((index + (dx < 0 ? 1 : -1) + images.length) % images.length); // swipe
      }}
    >
      <button className="lb-btn lb-close" onClick={onClose} aria-label="Close">
        ✕
      </button>
      <button
        className="lb-btn lb-prev"
        onClick={(e) => {
          e.stopPropagation();
          onChange((index - 1 + images.length) % images.length);
        }}
        aria-label="Previous"
      >
        ‹
      </button>
      <img src={images[index]} alt="" onClick={(e) => e.stopPropagation()} />
      <button
        className="lb-btn lb-next"
        onClick={(e) => {
          e.stopPropagation();
          onChange((index + 1) % images.length);
        }}
        aria-label="Next"
      >
        ›
      </button>
      <span className="lb-count">
        {index + 1} / {images.length}
      </span>
    </div>
  );
}
