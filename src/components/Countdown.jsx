import { useEffect, useRef, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

/** `skew` = serverTime - clientTime (ms), so the countdown follows the server clock, not the device clock. */
export default function Countdown({ target, onComplete, skew = 0 }) {
  const skewRef = useRef(skew);
  skewRef.current = skew;
  const calc = () => Math.max(0, Math.ceil((target - (Date.now() + skewRef.current)) / 1000));
  const [secs, setSecs] = useState(calc);
  const cb = useRef(onComplete);
  cb.current = onComplete;
  const fired = useRef(false);

  useEffect(() => {
    const tick = () => {
      const s = calc();
      setSecs(s);
      if (s === 0 && !fired.current) {
        fired.current = true;
        cb.current?.();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [target]);

  const units = [
    ['Days', Math.floor(secs / 86400)],
    ['Hours', Math.floor((secs % 86400) / 3600)],
    ['Minutes', Math.floor((secs % 3600) / 60)],
    ['Seconds', secs % 60],
  ];

  return (
    <div className="countdown" role="timer" aria-live="off">
      {units.map(([label, val]) => (
        <div className="cd-unit" key={label}>
          <div className="cd-card">
            <span key={val} className="cd-num">
              {pad(val)}
            </span>
          </div>
          <span className="cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
