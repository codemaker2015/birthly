import Particles from './Particles';
import { THEMES, DEFAULT_THEME } from '../utils/themes';

export default function ThemeFrame({ theme, contained = false, children, className = '' }) {
  const t = THEMES[theme] || THEMES[DEFAULT_THEME];
  return (
    <div className={`theme-frame ${contained ? 'contained' : ''} ${className}`} style={t.vars}>
      <Particles kind={t.particles.kind} colors={t.particles.colors} contained={contained} count={contained ? 12 : 26} />
      <div className="theme-content">{children}</div>
    </div>
  );
}
