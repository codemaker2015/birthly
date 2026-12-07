// Overall project themes (background, colours, floating animation) and text styles.
export const THEMES = {
  golden: {
    label: 'Golden Glow',
    particles: { kind: 'sparkle', colors: ['#f2c94c', '#e0a526', '#fbe08a', '#d4a017'] },
    vars: {
      '--bg': 'linear-gradient(160deg,#fffaf0 0%,#fdf0c9 50%,#f7dc93 100%)',
      '--surface': 'rgba(255,252,243,.74)',
      '--ink': '#4f3b0c',
      '--ink-soft': '#80662a',
      '--accent': '#d4a017',
      '--accent-2': '#f7d774',
      '--accent-deep': '#a9770f',
      '--glow': 'rgba(230,170,30,.5)',
      '--line': 'rgba(201,151,43,.38)',
      '--wood-1': '#9a6b2e',
      '--wood-2': '#5d3a12',
    },
  },
  rose: {
    label: 'Rose Blush',
    particles: { kind: 'heart', colors: ['#ff8fab', '#e0527a', '#ffb3c6', '#f06292'] },
    vars: {
      '--bg': 'linear-gradient(160deg,#fff1f4 0%,#ffd6e0 55%,#f9b4c8 100%)',
      '--surface': 'rgba(255,245,247,.74)',
      '--ink': '#5a1f33',
      '--ink-soft': '#8e4a62',
      '--accent': '#e0527a',
      '--accent-2': '#ff9db8',
      '--accent-deep': '#b62b56',
      '--glow': 'rgba(240,90,130,.45)',
      '--line': 'rgba(224,82,122,.3)',
      '--wood-1': '#8a4b4b',
      '--wood-2': '#4f2227',
    },
  },
  midnight: {
    label: 'Midnight Stars',
    particles: { kind: 'star', colors: ['#ffffff', '#d7a8ff', '#aab4ff', '#fff3b0'] },
    vars: {
      '--bg': 'linear-gradient(160deg,#0b1030 0%,#1b1b4b 55%,#33256e 100%)',
      '--surface': 'rgba(24,26,70,.62)',
      '--ink': '#f4efff',
      '--ink-soft': '#b9b4e6',
      '--accent': '#8f9bff',
      '--accent-2': '#d7a8ff',
      '--accent-deep': '#c4cbff',
      '--glow': 'rgba(143,155,255,.55)',
      '--line': 'rgba(180,185,255,.28)',
      '--wood-1': '#4a4a8a',
      '--wood-2': '#242456',
    },
  },
  ocean: {
    label: 'Ocean Breeze',
    particles: { kind: 'bubble', colors: ['#1aa6c9', '#4cc9e6', '#7be0f5', '#0b7893'] },
    vars: {
      '--bg': 'linear-gradient(160deg,#e9fbff 0%,#bfeefb 55%,#8fd8f0 100%)',
      '--surface': 'rgba(240,253,255,.72)',
      '--ink': '#0e3d52',
      '--ink-soft': '#3d7b94',
      '--accent': '#1aa6c9',
      '--accent-2': '#7be0f5',
      '--accent-deep': '#0b7893',
      '--glow': 'rgba(26,166,201,.45)',
      '--line': 'rgba(26,166,201,.32)',
      '--wood-1': '#2f7d8f',
      '--wood-2': '#16475a',
    },
  },
  party: {
    label: 'Confetti Party',
    particles: { kind: 'confetti', colors: ['#a259ff', '#ff7ac6', '#4cc9f0', '#ffd166', '#06d6a0'] },
    vars: {
      '--bg': 'linear-gradient(160deg,#fff4fb 0%,#fde4ff 45%,#e1ecff 100%)',
      '--surface': 'rgba(255,255,255,.74)',
      '--ink': '#3a2459',
      '--ink-soft': '#6e5a8f',
      '--accent': '#a259ff',
      '--accent-2': '#ff7ac6',
      '--accent-deep': '#7a2fd0',
      '--glow': 'rgba(162,89,255,.4)',
      '--line': 'rgba(162,89,255,.3)',
      '--wood-1': '#7d5ba8',
      '--wood-2': '#4a2f73',
    },
  },
};

export const TEXT_STYLES = {
  elegant: { label: 'Elegant Script', hint: 'Golden shimmer' },
  playful: { label: 'Playful Bounce', hint: 'Bouncing letters' },
  neon: { label: 'Neon Glow', hint: 'Pulsing glow' },
  typewriter: { label: 'Typewriter', hint: 'Types the wish out' },
};

export const DEFAULT_THEME = 'golden';
export const DEFAULT_TEXT_STYLE = 'elegant';
