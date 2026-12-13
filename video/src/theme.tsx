import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

// Light, warm palette. The accent is the app's own teal (Theme.accent, #0D9488).
export const C = {
  cream: '#FBF6EE',
  creamDeep: '#F4ECDF',
  card: '#FFFFFF',
  ink: '#1F2328',
  inkSoft: '#4B5058',
  muted: '#7A7F87',
  hair: 'rgba(31, 35, 40, 0.08)',
  teal: '#0D9488',
  tealDeep: '#0F766E',
  tealSoft: '#DDF3EF',
  peach: '#F9DCC4',
  peachDeep: '#E58E5A',
  amber: '#D97706',
  butter: '#FCEFC7',
  lilac: '#E7E0F8',
  sky: '#DCEBFA',
  rose: '#F7D9DE',
  red: '#C2410C',
};

export const FONT = 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif';
export const MONO = '"SF Mono", "JetBrains Mono", Menlo, ui-monospace, monospace';

export const cardShadow = '0 1px 2px rgba(60, 40, 20, 0.04), 0 12px 32px rgba(60, 40, 20, 0.08)';

/** 0 → 1 with a soft, bounce-free spring, starting at `delay` frames. */
export const useIn = (delay = 0, damping = 200, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}, durationInFrames});
};

export const FadeUp: React.FC<{
  delay?: number;
  distance?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({delay = 0, distance = 28, children, style}) => {
  const p = useIn(delay);
  return (
    <div style={{opacity: p, transform: `translateY(${(1 - p) * distance}px)`, ...style}}>
      {children}
    </div>
  );
};

/** Pops in with a small, friendly overshoot. */
export const Pop: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  delay = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 13, stiffness: 140}});
  const o = interpolate(frame - delay, [0, 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <div style={{opacity: o, transform: `scale(${0.82 + 0.18 * s})`, ...style}}>{children}</div>;
};

export const Eyebrow: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = C.teal}) => (
  <div
    style={{
      fontFamily: MONO,
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: '0.14em',
      textTransform: 'uppercase',
      color,
    }}
  >
    {children}
  </div>
);

export const ease = (frame: number, input: [number, number], output: [number, number]) =>
  interpolate(frame, input, output, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

/** A soft cat paw print. */
export const Paw: React.FC<{size?: number; color?: string; style?: React.CSSProperties}> = ({
  size = 40,
  color = C.peachDeep,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40" style={style}>
    <ellipse cx="20" cy="26" rx="9" ry="7.5" fill={color} />
    <ellipse cx="9" cy="16" rx="3.6" ry="4.6" fill={color} />
    <ellipse cx="16" cy="10" rx="3.6" ry="4.8" fill={color} />
    <ellipse cx="24" cy="10" rx="3.6" ry="4.8" fill={color} />
    <ellipse cx="31" cy="16" rx="3.6" ry="4.6" fill={color} />
  </svg>
);

const stroke = {fill: 'none', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

/** Small line icons drawn on a 24×24 grid. */
export const Icon: React.FC<{name: string; size?: number; color?: string}> = ({name, size = 34, color = C.ink}) => {
  const s = {...stroke, stroke: color};
  const paths: Record<string, React.ReactNode> = {
    globe: (
      <>
        <circle cx="12" cy="12" r="9" {...s} />
        <path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" {...s} />
      </>
    ),
    hammer: (
      <>
        <path d="M14 6l4 4-9.5 9.5a2.1 2.1 0 01-3-3L14 6z" {...s} />
        <path d="M12.5 4.5l3-1.5 5 5-1.5 3" {...s} />
      </>
    ),
    phone: (
      <>
        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" {...s} />
        <path d="M10.5 18.5h3" {...s} />
      </>
    ),
    box: (
      <>
        <path d="M12 2.8l8 4.4v9.6l-8 4.4-8-4.4V7.2l8-4.4z" {...s} />
        <path d="M4 7.2l8 4.4 8-4.4M12 11.6v9.6" {...s} />
      </>
    ),
    folder: (
      <>
        <path d="M3 7a2 2 0 012-2h4l2 2.2h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" {...s} />
        <path d="M10 11.5L8 13.5l2 2M14 11.5l2 2-2 2" {...s} />
      </>
    ),
    layers: (
      <>
        <rect x="4" y="13" width="5" height="5" rx="1" {...s} />
        <rect x="9.5" y="13" width="5" height="5" rx="1" {...s} />
        <rect x="15" y="13" width="5" height="5" rx="1" {...s} />
        <rect x="6.8" y="7.5" width="5" height="5" rx="1" {...s} />
        <rect x="12.3" y="7.5" width="5" height="5" rx="1" {...s} />
      </>
    ),
    doc: (
      <>
        <path d="M7 3h7l4 4v12.5a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 016 19.5v-15A1.5 1.5 0 017 3z" {...s} />
        <path d="M9 11h6M9 14.5h6M9 18h3.5" {...s} />
      </>
    ),
    trash: (
      <>
        <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13a1.5 1.5 0 001.5 1.4h6a1.5 1.5 0 001.5-1.4l1-13" {...s} />
        <path d="M10 10.5v6.5M14 10.5v6.5" {...s} />
      </>
    ),
    apps: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="2" {...s} />
        <rect x="13.5" y="3.5" width="7" height="7" rx="2" {...s} />
        <rect x="3.5" y="13.5" width="7" height="7" rx="2" {...s} />
        <rect x="13.5" y="13.5" width="7" height="7" rx="2" {...s} />
      </>
    ),
    gauge: (
      <>
        <path d="M4 17a8 8 0 1116 0" {...s} />
        <path d="M12 17l4-5" {...s} />
        <circle cx="12" cy="17" r="1.4" fill={color} />
      </>
    ),
    menubar: (
      <>
        <rect x="2.5" y="4" width="19" height="16" rx="2.5" {...s} />
        <path d="M2.5 8h19" {...s} />
        <rect x="13" y="10.5" width="6.5" height="6" rx="1.2" {...s} />
      </>
    ),
    shield: (
      <>
        <path d="M12 2.8l7.5 3v5.4c0 4.6-3.1 8.4-7.5 9.9-4.4-1.5-7.5-5.3-7.5-9.9V5.8l7.5-3z" {...s} />
        <path d="M8.6 12l2.4 2.4 4.4-4.6" {...s} />
      </>
    ),
    check: <path d="M5 12.5l4.5 4.5L19 7.5" {...s} strokeWidth={2.6} />,
    eye: (
      <>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" {...s} />
        <circle cx="12" cy="12" r="3" {...s} />
      </>
    ),
    hand: (
      <path
        d="M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4a1.5 1.5 0 013 0v7M14 11V5.5a1.5 1.5 0 013 0V14c0 4-2.5 7-6 7-2.6 0-4.2-1.4-5.5-3.5L4 14.8a1.5 1.5 0 012.5-1.6L8 15"
        {...s}
      />
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {paths[name]}
    </svg>
  );
};
