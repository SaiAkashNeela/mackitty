import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from 'remotion';
import {C, FONT, MONO, cardShadow, Icon, Paw} from './theme';

// ---------------------------------------------------------------------------
// Timing. The music is 120 BPM (a beat every 0.501 s ≈ 15.03 frames at 30 fps).
// Its first beat is at 0.267 s, so the track is trimmed by 8 frames and every
// cut, word slam and sound lands on b(n), the frame of beat n.
// ---------------------------------------------------------------------------
const BEAT = 15.03;
export const b = (n: number) => Math.round(n * BEAT);
const MUSIC_TRIM = 8;
const END_BEAT = 85;
export const INTRO_DURATION = b(END_BEAT);

// Scene start beats
const S = {hook: 0, eating: 8, meet: 16, flow: 22, cleans: 40, never: 50, extras: 58, values: 70, outro: 74};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Frames since beat `n` of the scene that starts at beat `s` (negative before it). */
const useSince = (s: number) => {
  const frame = useCurrentFrame();
  return (n: number) => frame - (b(s + n) - b(s));
};

// ---------------------------------------------------------------------------
// Motion primitives
// ---------------------------------------------------------------------------

/** A word that slams in: big → normal size with a tiny overshoot. */
const Slam: React.FC<{
  t: number; // frames since its beat
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({t, children, color = C.ink, size = 150, style}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: t, fps, config: {damping: 12, stiffness: 260, mass: 0.6}});
  const o = interpolate(t, [0, 3], [0, 1], clamp);
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: o,
        transform: `scale(${1.7 - 0.7 * s}) translateY(${(1 - s) * -18}px)`,
        fontSize: size,
        fontWeight: 900,
        letterSpacing: '-0.045em',
        lineHeight: 1,
        color,
        filter: `blur(${(1 - Math.min(1, s)) * 6}px)`,
        ...style,
      }}
    >
      {children}
    </span>
  );
};

/** Springs a block up into place. */
const Rise: React.FC<{t: number; children: React.ReactNode; style?: React.CSSProperties; distance?: number}> = ({
  t,
  children,
  style,
  distance = 40,
}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: t, fps, config: {damping: 16, stiffness: 160}});
  return (
    <div style={{opacity: interpolate(t, [0, 6], [0, 1], clamp), transform: `translateY(${(1 - s) * distance}px)`, ...style}}>
      {children}
    </div>
  );
};

/** Pops in with a bouncy overshoot. */
const PopIn: React.FC<{t: number; children: React.ReactNode; style?: React.CSSProperties}> = ({t, children, style}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: t, fps, config: {damping: 9, stiffness: 220, mass: 0.7}});
  return (
    <div style={{opacity: interpolate(t, [0, 4], [0, 1], clamp), transform: `scale(${Math.max(0, s)})`, ...style}}>
      {children}
    </div>
  );
};

/** Scene wrapper: whips in from the right and out to the left, with motion blur. */
const Whip: React.FC<{len: number; children: React.ReactNode; enter?: boolean; exit?: boolean}> = ({
  len,
  children,
  enter = true,
  exit = true,
}) => {
  const frame = useCurrentFrame();
  const inP = enter ? interpolate(frame, [0, 7], [1, 0], {...clamp, easing: Easing.out(Easing.cubic)}) : 0;
  const outP = exit ? interpolate(frame, [len - 5, len], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)}) : 0;
  const x = inP * 420 - outP * 520;
  const blur = (inP + outP) * 14;
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: 1 - outP * 0.6}}>
      {children}
    </AbsoluteFill>
  );
};

const Sparkle: React.FC<{size: number; color: string; style?: React.CSSProperties}> = ({size, color, style}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z" fill={color} />
  </svg>
);

/** Sparkles that burst out from the centre. */
const Burst: React.FC<{t: number; count?: number; radius?: number; colors?: string[]}> = ({
  t,
  count = 14,
  radius = 420,
  colors = [C.teal, C.peachDeep, '#7C3AED', '#F2B705'],
}) => {
  if (t < 0 || t > 40) return null;
  const p = interpolate(t, [0, 26], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const o = interpolate(t, [18, 38], [1, 0], clamp);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'}}>
      {Array.from({length: count}).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2) * 0.2;
        const r = radius * p * (i % 3 === 0 ? 1 : 0.75);
        const s = (i % 3 === 0 ? 46 : 28) * (1 - p * 0.4);
        return (
          <Sparkle
            key={i}
            size={s}
            color={colors[i % colors.length]}
            style={{position: 'absolute', transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${p * 90}deg)`, opacity: o}}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Paper confetti falling from a point. */
const Confetti: React.FC<{t: number; x: number; y: number}> = ({t, x, y}) => {
  if (t < 0 || t > 75) return null;
  const colors = [C.teal, '#F2A766', '#7C3AED', '#F2B705', '#2563EB', '#E11D48'];
  return (
    <>
      {Array.from({length: 46}).map((_, i) => {
        const a = -Math.PI / 2 + ((i * 137.5) % 180 - 90) * (Math.PI / 180) * 0.9;
        const v = 18 + ((i * 53) % 17);
        const tt = t;
        const px = x + Math.cos(a) * v * tt * 0.9;
        const py = y + Math.sin(a) * v * tt + 0.55 * tt * tt;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px,
              top: py,
              width: i % 2 ? 12 : 18,
              height: i % 2 ? 18 : 10,
              borderRadius: 3,
              background: colors[i % colors.length],
              transform: `rotate(${tt * (8 + (i % 7)) + i * 20}deg)`,
              opacity: interpolate(tt, [50, 75], [1, 0], clamp),
            }}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------------------
// Backdrop and camera
// ---------------------------------------------------------------------------
const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const blob = (color: string, x: number, y: number, r: number, dx: number, dy: number, speed: number) => (
    <div
      style={{
        position: 'absolute',
        left: x + Math.sin(t * speed) * dx - r,
        top: y + Math.cos(t * speed * 0.8) * dy - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color} 0%, rgba(251,246,238,0) 68%)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{background: C.cream, overflow: 'hidden'}}>
      {blob('rgba(249, 210, 180, 0.9)', 240, 160, 560, 90, 60, 0.5)}
      {blob('rgba(13, 148, 136, 0.16)', 1720, 240, 600, 80, 90, 0.42)}
      {blob('rgba(220, 208, 250, 0.85)', 1500, 1000, 560, 100, 50, 0.46)}
      {blob('rgba(252, 232, 170, 0.8)', 360, 1020, 500, 60, 70, 0.55)}
    </AbsoluteFill>
  );
};

/** Gentle push-in plus a little kick on every beat. */
const Camera: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const sinceBeat = frame - b(Math.floor(frame / BEAT));
  const kick = 0.012 * Math.exp(-sinceBeat / 3.5);
  const drift = 1 + 0.025 * ((frame % b(8)) / b(8));
  return <AbsoluteFill style={{transform: `scale(${drift + kick})`}}>{children}</AbsoluteFill>;
};

const Center: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', ...style}}>{children}</AbsoluteFill>
);

const Logo: React.FC<{t: number; size: number}> = ({t, size}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: t, fps, config: {damping: 9, stiffness: 180, mass: 0.8}});
  const bob = Math.sin(t / 12) * 6 * interpolate(t, [20, 40], [0, 1], clamp);
  return (
    <div
      style={{
        width: size,
        height: size,
        transform: `translateY(${bob}px) scale(${Math.max(0, s)}) rotate(${(1 - s) * -20}deg)`,
        filter: 'drop-shadow(0 30px 50px rgba(60, 40, 20, 0.22))',
      }}
    >
      <Img src={staticFile('logo.png')} style={{width: size, height: size}} />
    </div>
  );
};

const Chip: React.FC<{children: React.ReactNode; color?: string; bg?: string; size?: number}> = ({
  children,
  color = C.tealDeep,
  bg = C.tealSoft,
  size = 18,
}) => <div style={{fontSize: size, fontWeight: 700, color, background: bg, padding: '6px 12px', borderRadius: 9, whiteSpace: 'nowrap'}}>{children}</div>;

// ---------------------------------------------------------------------------
// 1. Hook — "Your Mac is full."
// ---------------------------------------------------------------------------
const SceneHook: React.FC = () => {
  const since = useSince(S.hook);
  const frame = useCurrentFrame();
  const lift = spring({frame: since(4), fps: 30, config: {damping: 16}});
  const fill = interpolate(frame, [b(4), b(7)], [71, 97], {...clamp, easing: Easing.inOut(Easing.quad)});
  const shake = since(7) >= 0 && since(7) < 12 ? Math.sin(since(7) * 2.4) * 9 * (1 - since(7) / 12) : 0;
  const notif = spring({frame: since(4.5), fps: 30, config: {damping: 14, stiffness: 160}});
  const barColor = fill > 90 ? '#EA580C' : '#F2A766';
  return (
    <Whip len={b(8)} enter={false}>
      <Center>
        <div style={{transform: `translateY(${-lift * 150}px) scale(${1 - lift * 0.25})`, display: 'flex', gap: 34, alignItems: 'baseline'}}>
          <Slam t={since(0)}>Your</Slam>
          {since(1) >= 0 && <Slam t={since(1)}>Mac</Slam>}
          {since(2) >= 0 && <Slam t={since(2)}>is</Slam>}
          {since(3) >= 0 && (
            <Slam t={since(3)} color="#EA580C">
              <span style={{display: 'inline-block', transform: `rotate(${Math.sin(since(3) / 2.5) * 2}deg)`}}>full.</span>
            </Slam>
          )}
        </div>
        <div
          style={{
            position: 'absolute',
            top: 610,
            width: 1100,
            opacity: interpolate(since(4), [0, 6], [0, 1], clamp),
            transform: `translateY(${(1 - lift) * 60}px) translateX(${shake}px)`,
            background: C.card,
            borderRadius: 30,
            padding: '34px 44px',
            boxShadow: cardShadow,
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 32, fontWeight: 700, marginBottom: 20}}>
            <span>Macintosh HD</span>
            <span style={{color: barColor, fontVariantNumeric: 'tabular-nums'}}>{Math.round(256 * fill / 100)} GB of 256 GB</span>
          </div>
          <div style={{height: 40, borderRadius: 20, background: C.creamDeep, overflow: 'hidden'}}>
            <div style={{width: `${fill}%`, height: '100%', background: `linear-gradient(90deg, #9DB4C0 0%, #9DB4C0 45%, ${barColor} 70%)`}} />
          </div>
        </div>
        {/* macOS-style notification */}
        <div
          style={{
            position: 'absolute',
            top: 46,
            right: 46,
            width: 560,
            transform: `translateX(${(1 - notif) * 640}px)`,
            background: 'rgba(255,255,255,0.92)',
            borderRadius: 24,
            padding: '22px 26px',
            display: 'flex',
            gap: 18,
            alignItems: 'center',
            boxShadow: '0 20px 50px rgba(60,40,20,0.16)',
            border: `1px solid ${C.hair}`,
          }}
        >
          <div style={{width: 58, height: 58, borderRadius: 14, background: '#E9E9EE', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="1.8">
              <rect x="3" y="6" width="18" height="12" rx="2.5" />
              <circle cx="17" cy="12" r="1.2" fill="#6B7280" />
            </svg>
          </div>
          <div>
            <div style={{fontSize: 24, fontWeight: 700}}>Your disk is almost full</div>
            <div style={{fontSize: 21, color: C.muted, marginTop: 2}}>Only 8 GB left on Macintosh HD.</div>
          </div>
        </div>
      </Center>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 2. What's eating it — clutter rains down and piles up
// ---------------------------------------------------------------------------
const JUNK: [string, string, string, number, number, number][] = [
  // label, size, dot colour, x (centre), y, rotation — falls in three loose rows
  ['DerivedData', '9.6 GB', C.teal, 310, 865, -5],
  ['node_modules', '4.3 GB', '#EA580C', 785, 872, 4],
  ['iOS 17 Simulator', '5.2 GB', '#7C3AED', 1170, 879, -3],
  ['Chrome cache', '1.1 GB', '#2563EB', 1625, 886, 6],
  ['Docker images', '1.6 GB', '#0369A1', 410, 733, 5],
  ['~/.npm', '0.9 GB', '#B45309', 885, 710, -6],
  ['Gradle caches', '1.2 GB', '#15803D', 1250, 717, 3],
  ['Safari cache', '0.8 GB', '#2563EB', 1675, 724, -4],
  ['.venv', '0.7 GB', '#CA8A04', 280, 571, -6],
  ['Old logs', '0.6 GB', '#BE123C', 725, 548, 5],
  ['Cargo registry', '0.8 GB', '#9A3412', 1090, 555, -2],
  ['Pods', '0.5 GB', '#6D28D9', 1545, 562, 4],
];

const SceneEating: React.FC = () => {
  const since = useSince(S.eating);
  const {fps} = useVideoConfig();
  return (
    <Whip len={b(8)}>
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 120}}>
        <div style={{display: 'flex', gap: 26}}>
          <Slam t={since(0)} size={110}>What’s</Slam>
          <Slam t={since(0) - 3} size={110}>eating</Slam>
          <Slam t={since(0) - 6} size={110}>your</Slam>
          <Slam t={since(0) - 9} size={110} color={C.teal}>
            space?
          </Slam>
        </div>
      </AbsoluteFill>
      {JUNK.map(([label, size, dot, x, y, rot], i) => {
        const t = since(1 + i * 0.5);
        const s = spring({frame: t, fps, config: {damping: 11, stiffness: 120, mass: 0.9}});
        if (t < 0) return null;
        return (
          <div
            key={label}
            style={{
              position: 'absolute',
              left: x - 190,
              top: -120 + (y + 120) * s,
              transform: `rotate(${rot * s + (1 - s) * (i % 2 ? 40 : -40)}deg)`,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              background: C.card,
              borderRadius: 999,
              padding: '18px 28px',
              boxShadow: '0 10px 26px rgba(60,40,20,0.14)',
              fontSize: 30,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            <div style={{width: 18, height: 18, borderRadius: '50%', background: dot}} />
            <span style={{fontFamily: MONO, fontSize: 27}}>{label}</span>
            <span style={{color: C.muted}}>{size}</span>
          </div>
        );
      })}
      {/* sticker */}
      <div style={{position: 'absolute', left: 1330, top: 330}}>
        <PopIn t={since(7)}>
          <div
            style={{
              transform: 'rotate(-8deg)',
              background: '#EA580C',
              color: '#fff',
              fontSize: 54,
              fontWeight: 900,
              padding: '18px 34px',
              borderRadius: 22,
              boxShadow: '0 16px 36px rgba(234,88,12,0.35)',
              letterSpacing: '-0.02em',
            }}
          >
            28 GB of clutter
          </div>
        </PopIn>
      </div>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 3. Meet MacKitty
// ---------------------------------------------------------------------------
const SceneMeet: React.FC = () => {
  const since = useSince(S.meet);
  const ring = interpolate(since(0), [0, 18], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <Whip len={b(6)}>
      <Center>
        <div
          style={{
            position: 'absolute',
            width: 1800 * ring,
            height: 1800 * ring,
            borderRadius: '50%',
            border: `${30 * (1 - ring) + 2}px solid rgba(13,148,136,${0.35 * (1 - ring)})`,
          }}
        />
        <Burst t={since(0) - 2} />
        <Logo t={since(0)} size={300} />
        <div style={{display: 'flex', gap: 30, marginTop: 50}}>
          <Slam t={since(1)} size={136}>
            Meet
          </Slam>
          <Slam t={since(1.5)} size={136} color={C.teal}>
            MacKitty.
          </Slam>
        </div>
        <Rise t={since(3)} style={{marginTop: 30}}>
          <div style={{fontSize: 44, color: C.inkSoft, fontWeight: 500}}>The cozy little cleaner for your Mac.</div>
        </Rise>
      </Center>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 4. Scan → Review → Clean, in the app
// ---------------------------------------------------------------------------
const ROWS = [
  {name: 'Xcode Derived Data', path: '~/Library/Developer/Xcode/DerivedData', size: '9.6 GB', bar: C.teal},
  {name: 'iOS 17.5 Simulator', path: 'Older runtime · Xcode re-downloads it if needed', size: '5.2 GB', bar: '#7C3AED'},
  {name: 'node_modules · 6 projects', path: '~/Developer', size: '4.3 GB', bar: '#EA580C'},
  {name: 'Browser & app caches', path: '~/Library/Caches', size: '3.5 GB', bar: '#2563EB'},
  {name: 'Trash', path: '~/.Trash', size: '0.7 GB', bar: '#9CA3AF'},
];
const WIN = {x: 360, y: 250, w: 1200, h: 720, bar: 66, pad: 40, row: 84};
const rowsTop = WIN.bar + WIN.pad + 92;
const trashBox = {x: WIN.pad + 26 + 15, y: rowsTop + 4 * WIN.row + WIN.row / 2};
const footerTop = rowsTop + ROWS.length * WIN.row + 20;
const btn = {x: WIN.w - WIN.pad - 28 - 150, y: footerTop + 50};

const Cursor: React.FC<{x: number; y: number; press: number}> = ({x, y, press}) => (
  <svg width={50} height={50} viewBox="0 0 24 24" style={{position: 'absolute', left: x - 7, top: y - 4, transform: `scale(${1 - press * 0.18})`, transformOrigin: '7px 4px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.25))'}}>
    <path d="M5.5 3.2l13 9.4-6 .9 3.4 6.6-2.7 1.4-3.4-6.7-4.3 4.2z" fill="#1F2328" stroke="#fff" strokeWidth={1.4} />
  </svg>
);

const SceneFlow: React.FC = () => {
  const since = useSince(S.flow);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const shrink = spring({frame: since(3), fps, config: {damping: 15, stiffness: 140}});
  const step = since(11.5) >= 0 ? 2 : since(6) >= 0 ? 1 : 0;
  const win = spring({frame: since(3), fps, config: {damping: 15, stiffness: 120}});
  const scan = interpolate(frame, [b(3) - b(0) + 6, b(6)], [0, 1], clamp);
  const found = 29.1 * scan;
  const paths = ['~/Library/Caches', '~/Library/Developer/Xcode', '~/.npm', '~/Developer/app/node_modules', '~/.gradle/caches', '~/Library/Logs'];

  // cursor
  const start = {x: WIN.w + 80, y: WIN.h + 40};
  const toTrash = interpolate(since(8.5), [0, 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const toBtn = interpolate(since(10.3), [0, 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const cx = start.x + (trashBox.x - start.x) * toTrash + (btn.x - trashBox.x) * toBtn;
  const cy = start.y + (trashBox.y - start.y) * toTrash + (btn.y - trashBox.y) * toBtn;
  const pressAt = (t: number) => interpolate(t, [-3, 0, 5], [0, 1, 0], clamp);
  const press = Math.max(pressAt(since(10)), pressAt(since(11.5)));
  const trashOn = since(10) < 0;
  const cleaned = since(11.5) >= 0;
  const total = trashOn ? '29.1' : '28.4';
  const big = spring({frame: since(13), fps, config: {damping: 12, stiffness: 200}});

  return (
    <Whip len={b(18)}>
      {/* Scan. Review. Clean. — big, then shrinks into a step bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: interpolate(shrink, [0, 1], [430, 90]),
          display: 'flex',
          justifyContent: 'center',
          gap: interpolate(shrink, [0, 1], [50, 70]),
          transform: `scale(${1 - shrink * 0.62})`,
          transformOrigin: 'center top',
        }}
      >
        {['Scan.', 'Review.', 'Clean.'].filter((_, i) => since(i) >= 0).map((w, i) => (
          <Slam
            key={w}
            t={since(i)}
            size={160}
            color={shrink > 0.5 ? (i === step ? C.teal : 'rgba(31,35,40,0.25)') : i === 2 ? C.teal : C.ink}
          >
            {w}
          </Slam>
        ))}
      </div>

      <div
        style={{
          position: 'absolute',
          left: WIN.x,
          top: WIN.y,
          width: WIN.w,
          height: WIN.h,
          borderRadius: 28,
          background: '#F5F5F7',
          boxShadow: '0 2px 4px rgba(60,40,20,0.05), 0 50px 100px rgba(60,40,20,0.2)',
          border: '1px solid rgba(31,35,40,0.08)',
          overflow: 'hidden',
          opacity: win,
          transform: `translateY(${(1 - win) * 500}px) scale(${0.9 + 0.1 * win})`,
        }}
      >
        <div style={{height: WIN.bar, background: C.card, borderBottom: `1px solid ${C.hair}`, display: 'flex', alignItems: 'center', padding: '0 26px', gap: 10}}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
            <div key={c} style={{width: 15, height: 15, borderRadius: '50%', background: c}} />
          ))}
          <Img src={staticFile('logo.png')} style={{width: 30, height: 30, marginLeft: 16}} />
          <div style={{fontSize: 23, fontWeight: 700}}>MacKitty</div>
          <div style={{marginLeft: 'auto', marginRight: 'auto', display: 'flex', background: '#EDEDF0', borderRadius: 12, padding: 4, fontSize: 20, fontWeight: 600}}>
            {['Clean', 'Apps', 'Speed'].map((t) => (
              <div key={t} style={{padding: '6px 26px', borderRadius: 9, background: t === 'Clean' ? C.card : 'transparent', color: t === 'Clean' ? C.ink : C.muted}}>
                {t}
              </div>
            ))}
          </div>
          <div style={{width: 150}} />
        </div>

        {step === 0 ? (
          <div style={{position: 'absolute', top: WIN.bar, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{fontSize: 30, color: C.muted, fontWeight: 600}}>Scanning…</div>
            <div style={{fontSize: 110, fontWeight: 900, color: C.tealDeep, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums', margin: '6px 0 22px'}}>
              {found.toFixed(1)} GB
            </div>
            <div style={{width: 700, height: 16, borderRadius: 8, background: C.creamDeep, overflow: 'hidden'}}>
              <div style={{width: `${scan * 100}%`, height: '100%', background: C.teal}} />
            </div>
            <div style={{fontFamily: MONO, fontSize: 22, color: C.muted, marginTop: 20}}>{paths[Math.floor(frame / 5) % paths.length]}</div>
          </div>
        ) : (
          <>
            <div style={{position: 'absolute', top: WIN.bar + WIN.pad, left: WIN.pad, right: WIN.pad}}>
              <div style={{height: 92}}>
                <div style={{fontSize: 38, fontWeight: 800, letterSpacing: '-0.02em'}}>Review cleanup</div>
                <div style={{fontSize: 22, color: C.muted, marginTop: 6}}>Every file is listed before anything goes. Untick what you want to keep.</div>
              </div>
              <div style={{background: C.card, borderRadius: 18, border: `1px solid ${C.hair}`, overflow: 'hidden'}}>
                {ROWS.map((r, i) => {
                  const t = since(6 + i * 0.5);
                  const on = i === 4 ? trashOn : true;
                  return (
                    <div
                      key={r.name}
                      style={{
                        height: WIN.row,
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 26px',
                        gap: 18,
                        borderTop: i ? `1px solid ${C.hair}` : 'none',
                        opacity: interpolate(t, [0, 5], [0, on ? 1 : 0.5], clamp),
                        transform: `translateX(${interpolate(t, [0, 8], [60, 0], {...clamp, easing: Easing.out(Easing.cubic)})}px)`,
                      }}
                    >
                      <div style={{width: 30, height: 30, borderRadius: 9, background: on ? C.teal : C.card, border: `2px solid ${on ? C.teal : 'rgba(31,35,40,0.25)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                        {on && <Icon name="check" size={22} color="#fff" />}
                      </div>
                      <div style={{width: 5, height: 46, borderRadius: 3, background: r.bar}} />
                      <div style={{flex: 1}}>
                        <div style={{fontSize: 24, fontWeight: 650}}>{r.name}</div>
                        <div style={{fontFamily: MONO, fontSize: 17, color: C.muted, marginTop: 3}}>{r.path}</div>
                      </div>
                      <div style={{fontSize: 25, fontWeight: 750, fontVariantNumeric: 'tabular-nums'}}>{r.size}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{position: 'absolute', top: footerTop, left: WIN.pad, right: WIN.pad, height: 100, background: C.card, borderRadius: 18, border: `1px solid ${C.hair}`, display: 'flex', alignItems: 'center', padding: '0 28px'}}>
              <div>
                <div style={{fontSize: 19, color: C.muted}}>{trashOn ? 5 : 4} of 5 selected</div>
                <div style={{fontSize: 38, fontWeight: 850, fontVariantNumeric: 'tabular-nums'}}>{total} GB</div>
              </div>
              <div
                style={{
                  marginLeft: 'auto',
                  width: 300,
                  height: 64,
                  borderRadius: 16,
                  background: cleaned ? '#16A34A' : C.teal,
                  color: '#fff',
                  fontSize: 25,
                  fontWeight: 750,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  transform: `scale(${1 - press * 0.05})`,
                  boxShadow: cleaned ? '0 10px 26px rgba(22,163,74,0.35)' : '0 8px 20px rgba(13,148,136,0.3)',
                }}
              >
                {cleaned ? (
                  <>
                    <Icon name="check" size={26} color="#fff" /> Freed {total} GB
                  </>
                ) : (
                  `Clean ${total} GB`
                )}
              </div>
            </div>
          </>
        )}
        <Cursor x={cx} y={cy} press={press} />
        <Confetti t={since(11.5)} x={btn.x} y={btn.y} />
      </div>

      {/* big payoff */}
      {since(13) >= 0 && (
        <Center style={{background: `rgba(251,246,238,${0.82 * Math.min(1, big)})`}}>
          <div style={{transform: `scale(${0.6 + 0.4 * big})`, opacity: Math.min(1, big * 1.4), textAlign: 'center'}}>
            <div style={{fontSize: 210, fontWeight: 900, letterSpacing: '-0.05em', color: '#16A34A', lineHeight: 1}}>+28.4 GB</div>
            <div style={{fontSize: 64, fontWeight: 800, marginTop: 18, letterSpacing: '-0.02em'}}>back. In one click.</div>
          </div>
          <Burst t={since(13)} radius={720} count={18} />
        </Center>
      )}
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 5. What it cleans
// ---------------------------------------------------------------------------
const CLEAN = [
  {icon: 'globe', tint: C.sky, ink: '#2563EB', title: 'Browser caches', detail: 'Safari, Chrome, Firefox'},
  {icon: 'doc', tint: C.rose, ink: '#BE123C', title: 'App caches & logs', detail: 'Apple’s & open apps skipped'},
  {icon: 'hammer', tint: C.tealSoft, ink: C.tealDeep, title: 'Xcode leftovers', detail: 'DerivedData, Device Support'},
  {icon: 'phone', tint: C.lilac, ink: '#7C3AED', title: 'Old simulators', detail: 'iOS runtimes, Android emulators'},
  {icon: 'box', tint: C.butter, ink: '#B45309', title: 'Package caches', detail: 'npm, pnpm, Bun, uv, Gradle, Cargo'},
  {icon: 'folder', tint: C.peach, ink: '#C2410C', title: 'Project build folders', detail: 'node_modules, target, .venv'},
  {icon: 'layers', tint: C.sky, ink: '#0369A1', title: 'Docker leftovers', detail: 'Unused images & build cache'},
  {icon: 'trash', tint: C.creamDeep, ink: C.inkSoft, title: 'Trash', detail: 'Only if you tick it'},
];

const SceneCleans: React.FC = () => {
  const since = useSince(S.cleans);
  return (
    <Whip len={b(10)}>
      <AbsoluteFill style={{padding: '90px 120px', alignItems: 'center'}}>
        <div style={{display: 'flex', gap: 24}}>
          <Slam t={since(0)} size={96}>Only</Slam>
          <Slam t={since(0) - 3} size={96}>what</Slam>
          <Slam t={since(0) - 6} size={96}>your</Slam>
          <Slam t={since(0) - 9} size={96}>Mac</Slam>
          <Slam t={since(0) - 12} size={96} color={C.teal}>
            can rebuild.
          </Slam>
        </div>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 26, marginTop: 70, width: '100%'}}>
          {CLEAN.map((c, i) => (
            <PopIn key={c.title} t={since(1 + i * 0.5)}>
              <div style={{background: C.card, borderRadius: 28, boxShadow: cardShadow, padding: '30px 30px', height: 236}}>
                <div style={{width: 76, height: 76, borderRadius: 22, background: c.tint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name={c.icon} size={42} color={c.ink} />
                </div>
                <div style={{fontSize: 33, fontWeight: 800, marginTop: 22, letterSpacing: '-0.015em'}}>{c.title}</div>
                <div style={{fontSize: 23, color: C.muted, marginTop: 6}}>{c.detail}</div>
              </div>
            </PopIn>
          ))}
        </div>
        <Rise t={since(6)} style={{marginTop: 54}}>
          <div style={{fontSize: 42, fontWeight: 700, color: C.tealDeep}}>All of it comes back on its own when it’s needed.</div>
        </Rise>
      </AbsoluteFill>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 6. Never your stuff
// ---------------------------------------------------------------------------
const FOLDERS = ['Documents', 'Desktop', 'Downloads', 'Photos', 'iCloud Drive', 'Keychain'];

const Folder: React.FC<{label: string; locked: number}> = ({label, locked}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 230}}>
    <div style={{position: 'relative'}}>
      <svg width={180} height={140} viewBox="0 0 90 70">
        <path d="M4 10a6 6 0 016-6h20l7 7h43a6 6 0 016 6v43a6 6 0 01-6 6H10a6 6 0 01-6-6V10z" fill="#7CB9F2" />
        <path d="M4 22a6 6 0 016-6h70a6 6 0 016 6v38a6 6 0 01-6 6H10a6 6 0 01-6-6V22z" fill="#A5D2FA" />
      </svg>
      <div
        style={{
          position: 'absolute',
          right: -18,
          bottom: -14,
          width: 78,
          height: 78,
          borderRadius: '50%',
          background: C.teal,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 18px rgba(13,148,136,0.35)',
          transform: `scale(${locked}) rotate(${(1 - locked) * -60}deg)`,
          border: '4px solid #fff',
        }}
      >
        <Icon name="shield" size={42} color="#fff" />
      </div>
    </div>
    <div style={{fontSize: 30, fontWeight: 700, marginTop: 22}}>{label}</div>
  </div>
);

const SceneNever: React.FC = () => {
  const since = useSince(S.never);
  const {fps} = useVideoConfig();
  return (
    <Whip len={b(8)}>
      <Center>
        <div style={{display: 'flex', gap: 30, marginBottom: 90}}>
          <Slam t={since(0)} size={140}>Never</Slam>
          {since(0.5) >= 0 && <Slam t={since(0.5)} size={140}>your</Slam>}
          {since(1) >= 0 && (
            <Slam t={since(1)} size={140} color={C.teal}>
              stuff.
            </Slam>
          )}
        </div>
        <div style={{display: 'flex', gap: 34}}>
          {FOLDERS.map((f, i) => (
            <PopIn key={f} t={since(1.5) - i * 2}>
              <Folder label={f} locked={Math.max(0, spring({frame: since(2.5 + i * 0.5), fps, config: {damping: 9, stiffness: 240}}))} />
            </PopIn>
          ))}
        </div>
        <Rise t={since(6)} style={{marginTop: 70}}>
          <div style={{fontSize: 38, fontWeight: 650, color: C.inkSoft}}>Personal files, passwords and Git repos are never touched.</div>
        </Rise>
      </Center>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 7. Extras — three quick panels
// ---------------------------------------------------------------------------
const Panel: React.FC<{title: React.ReactNode; sub: string; t: number; children: React.ReactNode}> = ({title, sub, t, children}) => (
  <AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', padding: '0 130px', gap: 80}}>
    <div style={{width: 760}}>
      <div style={{fontSize: 110, fontWeight: 900, letterSpacing: '-0.045em', lineHeight: 1.0}}>{title}</div>
      <Rise t={t - 8} style={{marginTop: 28}}>
        <div style={{fontSize: 38, color: C.inkSoft, fontWeight: 500, lineHeight: 1.3}}>{sub}</div>
      </Rise>
    </div>
    <div style={{flex: 1, display: 'flex', justifyContent: 'center'}}>{children}</div>
  </AbsoluteFill>
);

const ExtrasUninstall: React.FC = () => {
  const since = useSince(S.extras);
  const leftovers = ['Caches', 'Preferences', 'Support files', 'Helpers'];
  const suck = (i: number) => interpolate(since(2 + i * 0.25), [0, 12], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const lid = since(2) >= 0 && since(2) < 30 ? Math.sin(since(2) / 2) * 10 : 0;
  return (
    <Whip len={b(4)}>
          <Panel
            t={since(0)}
            title={
              <>
                <Slam t={since(0)} size={110}>Uninstall</Slam> <Slam t={since(0.5)} size={110} color={C.teal}>apps.</Slam>
              </>
            }
            sub="Their leftovers go too: caches, settings and helpers."
          >
            <div style={{position: 'relative', width: 720, height: 560}}>
              <PopIn t={since(0.5)} style={{position: 'absolute', left: 40, top: 40}}>
                <div style={{width: 170, height: 170, borderRadius: 42, background: 'linear-gradient(135deg, #C9BDF0, #8B7CF6)', boxShadow: cardShadow, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name="apps" size={90} color="#fff" />
                </div>
                <div style={{fontSize: 28, fontWeight: 700, textAlign: 'center', marginTop: 14}}>OldEditor</div>
              </PopIn>
              {leftovers.map((l, i) => {
                const s = suck(i);
                const x0 = 280 + (i % 2) * 210, y0 = 50 + Math.floor(i / 2) * 90;
                return (
                  <PopIn key={l} t={since(1 + i * 0.25)} style={{position: 'absolute', left: x0 + (520 - x0) * s, top: y0 + (420 - y0) * s, transform: `scale(${1 - s * 0.8})`, opacity: 1 - s}}>
                    <Chip size={26} color={C.inkSoft} bg={C.card}>
                      {l}
                    </Chip>
                  </PopIn>
                );
              })}
              <div style={{position: 'absolute', left: 470, top: 380, width: 170, height: 170, borderRadius: 40, background: C.card, boxShadow: cardShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${lid}deg)`}}>
                <Icon name="trash" size={96} color={C.red} />
              </div>
            </div>
          </Panel>
        </Whip>
  );
};

const ExtrasSpeed: React.FC = () => {
  const since = useSince(S.extras + 4);
  const quit = since(2.5);
  const bars: [string, number, string][] = [
    ['Chrome', 3.2, '#2563EB'],
    ['Xcode', 2.1, C.teal],
    ['node dev server', 1.4, '#EA580C'],
    ['Slack', 0.9, '#7C3AED'],
  ];
  return (
    <Whip len={b(S.extras + 8) - b(S.extras + 4)}>
            <Panel
              t={since(0)}
              title={
                <>
                  <Slam t={since(0)} size={110}>See what</Slam> <Slam t={since(0.5)} size={110} color={C.teal}>slows you down.</Slam>
                </>
              }
              sub="Memory pressure, swap and the hungriest apps — quit them in a click."
            >
              <div style={{width: 760, background: C.card, borderRadius: 32, boxShadow: cardShadow, padding: 44}}>
                {bars.map(([n, gb, col], i) => {
                  const grow = interpolate(since(0.5 + i * 0.25), [0, 14], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
                  const gone = i === 0 ? interpolate(quit, [0, 12], [1, 0], {...clamp, easing: Easing.in(Easing.cubic)}) : 1;
                  return (
                    <div key={n} style={{marginBottom: i < 3 ? 30 : 0, opacity: 0.3 + 0.7 * gone}}>
                      <div style={{display: 'flex', alignItems: 'center', fontSize: 30, fontWeight: 700, marginBottom: 10}}>
                        <span>{n}</span>
                        <span style={{marginLeft: 'auto', color: C.muted, fontVariantNumeric: 'tabular-nums'}}>{(gb * gone).toFixed(1)} GB</span>
                        <span style={{marginLeft: 16, transform: i === 0 ? `scale(${1 - interpolate(quit, [-3, 0, 5], [0, 0.12, 0], clamp)})` : undefined}}>
                          <Chip size={22} color={i === 0 && quit >= 0 ? '#fff' : C.inkSoft} bg={i === 0 && quit >= 0 ? '#16A34A' : C.creamDeep}>
                            {i === 0 && quit >= 0 ? 'Quit ✓' : i === 2 ? 'Stop' : 'Quit'}
                          </Chip>
                        </span>
                      </div>
                      <div style={{height: 18, borderRadius: 9, background: C.creamDeep}}>
                        <div style={{height: '100%', borderRadius: 9, width: `${(gb / 3.4) * 100 * grow * gone}%`, background: col}} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </Whip>
  );
};

const ExtrasMenuBar: React.FC = () => {
  const since = useSince(S.extras + 8);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: since(1.5), fps, config: {damping: 13, stiffness: 200}});
  const cpu = Math.round(2 + 1.5 * Math.sin(frame / 7));
  return (
    <Whip len={b(S.extras + 12) - b(S.extras + 8)}>
          <Panel
            t={since(0)}
            title={
              <>
                <Slam t={since(0)} size={110}>Lives in your</Slam> <Slam t={since(0.5)} size={110} color={C.teal}>menu bar.</Slam>
              </>
            }
            sub="Free space and live vitals at a glance. Idles at about 2% CPU."
          >
            <div style={{position: 'relative', width: 780, height: 560}}>
              <div style={{position: 'absolute', left: 0, right: 0, top: 30, height: 56, background: 'rgba(255,255,255,0.85)', borderRadius: 16, boxShadow: cardShadow, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 24px', gap: 26, fontSize: 22, fontWeight: 600}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', borderRadius: 8, background: since(1.5) >= 0 ? 'rgba(31,35,40,0.1)' : 'transparent'}}>
                  <Img src={staticFile('tray.png')} style={{width: 30, height: 30, filter: 'brightness(0)'}} />
                  <span>72%</span>
                </div>
                <span>Mon 9:41 AM</span>
              </div>
              <div
                style={{
                  position: 'absolute',
                  right: 120,
                  top: 104,
                  width: 470,
                  background: C.card,
                  borderRadius: 26,
                  boxShadow: '0 30px 70px rgba(60,40,20,0.2)',
                  padding: 30,
                  transformOrigin: '80% 0',
                  transform: `scale(${Math.max(0, pop)})`,
                  opacity: Math.min(1, Math.max(0, pop) * 2),
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                  <Img src={staticFile('logo.png')} style={{width: 48, height: 48}} />
                  <div>
                    <div style={{fontSize: 26, fontWeight: 800}}>MacKitty</div>
                    <div style={{fontSize: 19, color: '#16A34A', fontWeight: 600}}>● All good</div>
                  </div>
                </div>
                <div style={{fontSize: 21, fontWeight: 650, marginTop: 24, display: 'flex'}}>
                  Storage <span style={{marginLeft: 'auto', color: C.muted}}>142 GB free</span>
                </div>
                <div style={{height: 14, borderRadius: 7, background: C.creamDeep, marginTop: 10, overflow: 'hidden'}}>
                  <div style={{width: '72%', height: '100%', background: '#9DB4C0'}} />
                </div>
                <div style={{display: 'flex', gap: 12, marginTop: 20}}>
                  {[
                    ['CPU', `${cpu}%`],
                    ['Memory', '61%'],
                    ['Battery', '88%'],
                  ].map(([k, v]) => (
                    <div key={k} style={{flex: 1, background: C.cream, borderRadius: 16, padding: '12px 14px'}}>
                      <div style={{fontSize: 17, color: C.muted, fontWeight: 600}}>{k}</div>
                      <div style={{fontSize: 32, fontWeight: 850, fontVariantNumeric: 'tabular-nums'}}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{marginTop: 20, height: 56, borderRadius: 14, background: C.teal, color: '#fff', fontSize: 23, fontWeight: 750, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Scan</div>
              </div>
            </div>
          </Panel>
        </Whip>
  );
};

const SceneExtras: React.FC = () => {
  const at = (n: number) => b(S.extras + n) - b(S.extras);
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={at(4)}>
        <ExtrasUninstall />
      </Sequence>
      <Sequence from={at(4)} durationInFrames={at(8) - at(4)}>
        <ExtrasSpeed />
      </Sequence>
      <Sequence from={at(8)} durationInFrames={at(12) - at(8)}>
        <ExtrasMenuBar />
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 8. Values — one word a beat
// ---------------------------------------------------------------------------
const SceneValues: React.FC = () => {
  const since = useSince(S.values);
  const words: [string, string, string][] = [
    ['Free.', C.tealSoft, C.tealDeep],
    ['Native.', C.lilac, '#6D28D9'],
    ['Private.', C.peach, '#C2410C'],
    ['No subscription.', C.butter, '#A16207'],
  ];
  return (
    <Whip len={b(4)}>
      <Center>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30, width: 1500}}>
          {words.map(([w, bg, ink], i) => (
            <PopIn key={w} t={since(i)}>
              <div style={{height: 300, borderRadius: 44, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: i === 3 ? 92 : 140, whiteSpace: 'nowrap', fontWeight: 900, letterSpacing: '-0.045em', color: ink}}>
                {w}
              </div>
            </PopIn>
          ))}
        </div>
      </Center>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// 9. Outro
// ---------------------------------------------------------------------------
const PawTrail: React.FC<{t: number}> = ({t}) => (
  <>
    {Array.from({length: 9}).map((_, i) => (
      <Paw
        key={i}
        size={46}
        style={{
          position: 'absolute',
          left: 150 + i * 195,
          top: 975 + (i % 2 ? 34 : 0),
          opacity: interpolate(t - i * 4, [0, 6], [0, 0.5], clamp),
          transform: `rotate(${i % 2 ? 102 : 78}deg)`,
        }}
      />
    ))}
  </>
);

const SceneOutro: React.FC = () => {
  const since = useSince(S.outro);
  return (
    <Whip len={b(END_BEAT - S.outro)} exit={false}>
      <Center>
        <Burst t={since(0) - 2} radius={520} />
        <Logo t={since(0)} size={240} />
        <div style={{textAlign: 'center', marginTop: 44}}>
          <div style={{display: 'flex', gap: 26, justifyContent: 'center'}}>
            {['Allow', 'Kitty', 'to', 'take', 'care'].map((w, i) => (
              <Slam key={w} t={since(1) - i * 3} size={104} color={w === 'Kitty' ? C.teal : C.ink}>
                {w}
              </Slam>
            ))}
          </div>
          <div style={{display: 'flex', gap: 26, justifyContent: 'center', marginTop: 10}}>
            {['of', 'your', 'Mac.'].map((w, i) => (
              <Slam key={w} t={since(2) - i * 3} size={104}>
                {w}
              </Slam>
            ))}
          </div>
        </div>
        <PopIn t={since(3)} style={{marginTop: 50}}>
          <div style={{padding: '24px 52px', borderRadius: 999, background: C.teal, color: '#fff', fontSize: 40, fontWeight: 800, boxShadow: '0 18px 40px rgba(13,148,136,0.35)'}}>
            Free download · mackitty.com
          </div>
        </PopIn>
        <Rise t={since(4)} style={{marginTop: 28}}>
          <div style={{fontSize: 27, color: C.muted, fontWeight: 500}}>macOS 14+ · Apple Silicon & Intel · Signed & notarized by Apple</div>
        </Rise>
        <PawTrail t={since(4)} />
      </Center>
    </Whip>
  );
};

// ---------------------------------------------------------------------------
// Sound design
// ---------------------------------------------------------------------------
type Hit = [number, 'whoosh' | 'pop' | 'click' | 'thump' | 'chime' | 'meow', number];
const HITS: Hit[] = [
  [0, 'pop', 0.5], [1, 'pop', 0.5], [2, 'pop', 0.5], [3, 'thump', 0.9], [4.5, 'pop', 0.6],
  [7, 'thump', 0.5],
  [7.7, 'whoosh', 0.5], [8, 'thump', 0.7],
  ...Array.from({length: 12}, (_, i) => [S.eating + 1 + i * 0.5, 'pop', 0.3] as Hit),
  [S.eating + 7, 'thump', 0.7],
  [S.meet - 0.3, 'whoosh', 0.6], [S.meet, 'thump', 0.9], [S.meet + 0.15, 'meow', 0.8], [S.meet + 1, 'pop', 0.4], [S.meet + 1.5, 'pop', 0.4],
  [S.flow - 0.3, 'whoosh', 0.5], [S.flow, 'thump', 0.8], [S.flow + 1, 'thump', 0.8], [S.flow + 2, 'thump', 0.9],
  [S.flow + 3, 'whoosh', 0.6],
  ...Array.from({length: 5}, (_, i) => [S.flow + 6 + i * 0.5, 'pop', 0.35] as Hit),
  [S.flow + 10, 'click', 0.9], [S.flow + 11.5, 'click', 0.9], [S.flow + 11.5, 'chime', 0.8], [S.flow + 13, 'thump', 0.8],
  [S.cleans - 0.3, 'whoosh', 0.5], [S.cleans, 'thump', 0.7],
  ...Array.from({length: 8}, (_, i) => [S.cleans + 1 + i * 0.5, 'pop', 0.35] as Hit),
  [S.never - 0.3, 'whoosh', 0.5], [S.never, 'thump', 0.7], [S.never + 1, 'thump', 0.5],
  ...Array.from({length: 6}, (_, i) => [S.never + 2.5 + i * 0.5, 'pop', 0.4] as Hit),
  [S.extras - 0.3, 'whoosh', 0.5], [S.extras, 'thump', 0.6], [S.extras + 2, 'pop', 0.4],
  [S.extras + 3.7, 'whoosh', 0.5], [S.extras + 4, 'thump', 0.6], [S.extras + 6.5, 'click', 0.9],
  [S.extras + 7.7, 'whoosh', 0.5], [S.extras + 8, 'thump', 0.6], [S.extras + 9.5, 'click', 0.8], [S.extras + 9.6, 'pop', 0.5],
  [S.values - 0.3, 'whoosh', 0.5], [S.values, 'thump', 0.8], [S.values + 1, 'thump', 0.8], [S.values + 2, 'thump', 0.8], [S.values + 3, 'thump', 0.9],
  [S.outro - 0.3, 'whoosh', 0.6], [S.outro, 'thump', 0.9], [S.outro + 0.15, 'meow', 0.6], [S.outro + 3, 'chime', 0.7],
];

const Sound: React.FC = () => (
  <>
    <Audio
      src={staticFile('audio/music.mp3')}
      trimBefore={MUSIC_TRIM}
      volume={(f) =>
        0.62 *
        interpolate(f, [0, 6], [0, 1], clamp) *
        interpolate(f, [b(END_BEAT) - 40, b(END_BEAT)], [1, 0], clamp)
      }
    />
    {HITS.map(([beat, name, vol], i) => (
      <Sequence key={i} from={Math.max(0, b(beat))} durationInFrames={75} layout="none">
        <Audio src={staticFile(`audio/sfx-${name}.wav`)} volume={vol} />
      </Sequence>
    ))}
  </>
);

// ---------------------------------------------------------------------------

const SCENES: [number, number, React.FC][] = [
  [S.hook, S.eating, SceneHook],
  [S.eating, S.meet, SceneEating],
  [S.meet, S.flow, SceneMeet],
  [S.flow, S.cleans, SceneFlow],
  [S.cleans, S.never, SceneCleans],
  [S.never, S.extras, SceneNever],
  [S.extras, S.values, SceneExtras],
  [S.values, S.outro, SceneValues],
  [S.outro, END_BEAT, SceneOutro],
];

export const Intro: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT, color: C.ink}}>
    <Backdrop />
    <Camera>
      {SCENES.map(([from, to, Scene]) => (
        <Sequence key={from} from={b(from)} durationInFrames={b(to) - b(from)}>
          <Scene />
        </Sequence>
      ))}
    </Camera>
    <Sound />
  </AbsoluteFill>
);
