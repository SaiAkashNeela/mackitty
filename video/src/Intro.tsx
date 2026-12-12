import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C, FONT, MONO, cardShadow, Eyebrow, FadeUp, Pop, Icon, Paw, ease, useIn} from './theme';

// Scene lengths in frames (30 fps). Each transition overlaps two scenes.
const SCENES = [150, 135, 300, 225, 210, 150, 165];
const TRANSITION = 18;
export const INTRO_DURATION = SCENES.reduce((a, b) => a + b, 0) - TRANSITION * (SCENES.length - 1);

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** Warm cream backdrop with slow, soft colour blobs. Runs under every scene. */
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
      {blob('rgba(249, 220, 196, 0.85)', 260, 180, 520, 60, 40, 0.35)}
      {blob('rgba(13, 148, 136, 0.13)', 1700, 260, 560, 50, 60, 0.28)}
      {blob('rgba(231, 224, 248, 0.8)', 1500, 980, 520, 70, 30, 0.31)}
      {blob('rgba(252, 239, 199, 0.75)', 380, 1000, 460, 40, 50, 0.4)}
    </AbsoluteFill>
  );
};

const Title: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({
  children,
  size = 76,
  style,
}) => (
  <div
    style={{
      fontSize: size,
      fontWeight: 800,
      letterSpacing: '-0.035em',
      lineHeight: 1.06,
      color: C.ink,
      ...style,
    }}
  >
    {children}
  </div>
);

const Sub: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{fontSize: 34, lineHeight: 1.4, color: C.inkSoft, fontWeight: 450, ...style}}>{children}</div>
);

/** Paw prints that walk in from the left, one after another. */
const PawTrail: React.FC<{start: number; y: number; count?: number; x0?: number; gap?: number}> = ({
  start,
  y,
  count = 9,
  x0 = 150,
  gap = 190,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({length: count}).map((_, i) => {
        const appear = start + i * 6;
        const o = interpolate(frame, [appear, appear + 8], [0, 0.45], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <Paw
            key={i}
            size={42}
            style={{
              position: 'absolute',
              left: x0 + i * gap,
              top: y + (i % 2 === 0 ? 0 : 34),
              opacity: o,
              transform: `rotate(${i % 2 === 0 ? 78 : 102}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

const Logo: React.FC<{size: number; delay?: number}> = ({size, delay = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 11, stiffness: 120}});
  const bob = Math.sin((frame - delay) / 14) * 6 * Math.min(1, Math.max(0, (frame - delay - 20) / 20));
  return (
    <div
      style={{
        width: size,
        height: size,
        transform: `translateY(${bob}px) scale(${s}) rotate(${(1 - s) * -8}deg)`,
        filter: 'drop-shadow(0 24px 40px rgba(60, 40, 20, 0.18))',
      }}
    >
      <Img src={staticFile('logo.png')} style={{width: size, height: size}} />
    </div>
  );
};

const Pill: React.FC<{children: React.ReactNode; bg?: string; color?: string; style?: React.CSSProperties}> = ({
  children,
  bg = C.card,
  color = C.inkSoft,
  style,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: '12px 24px',
      borderRadius: 999,
      background: bg,
      color,
      fontSize: 26,
      fontWeight: 600,
      boxShadow: bg === C.card ? cardShadow : 'none',
      border: `1px solid ${C.hair}`,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

// ---------------------------------------------------------------------------
// 1. Hook — the disk is filling up, mostly with clutter
// ---------------------------------------------------------------------------
const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const clutter = ease(frame, [24, 86], [4, 34]);
  const used = Math.round(256 * (0.4 + 0.18 + clutter / 100) * 0.96);
  const barIn = useIn(10);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
      <FadeUp>
        <Title size={104} style={{textAlign: 'center'}}>
          Your Mac is filling up.
        </Title>
      </FadeUp>

      <div
        style={{
          marginTop: 64,
          width: 1180,
          padding: '40px 48px',
          background: C.card,
          borderRadius: 32,
          boxShadow: cardShadow,
          opacity: barIn,
          transform: `translateY(${(1 - barIn) * 30}px)`,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 22}}>
          <div style={{fontSize: 32, fontWeight: 700, color: C.ink}}>Macintosh HD</div>
          <div style={{fontSize: 28, color: C.muted, fontVariantNumeric: 'tabular-nums'}}>
            <span style={{color: clutter > 25 ? C.amber : C.ink, fontWeight: 700}}>{used} GB</span> of 256 GB used
          </div>
        </div>
        <div style={{display: 'flex', height: 38, borderRadius: 19, overflow: 'hidden', background: C.creamDeep}}>
          <div style={{width: '40%', background: '#9DB4C0'}} />
          <div style={{width: '18%', background: '#C9BDF0'}} />
          <div
            style={{
              width: `${clutter}%`,
              background: `repeating-linear-gradient(-45deg, #F2A766 0 14px, #F6BC86 14px 28px)`,
            }}
          />
        </div>
        <div style={{display: 'flex', gap: 40, marginTop: 22, fontSize: 24, color: C.inkSoft}}>
          {[
            ['#9DB4C0', 'Your files'],
            ['#C9BDF0', 'Apps & macOS'],
            ['#F2A766', 'Caches & leftovers'],
          ].map(([c, l]) => (
            <div key={l} style={{display: 'flex', alignItems: 'center', gap: 10}}>
              <div style={{width: 16, height: 16, borderRadius: 5, background: c}} />
              {l}
            </div>
          ))}
        </div>
      </div>

      <FadeUp delay={92} style={{marginTop: 56}}>
        <Sub style={{textAlign: 'center', maxWidth: 1240}}>
          Most of that orange isn’t yours. It’s caches, build leftovers
          <br />
          and things apps quietly left behind.
        </Sub>
      </FadeUp>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Meet MacKitty
// ---------------------------------------------------------------------------
const SceneMeet: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
    <Logo size={250} delay={4} />
    <FadeUp delay={14} style={{marginTop: 40}}>
      <Title size={128} style={{textAlign: 'center'}}>
        Meet MacKitty.
      </Title>
    </FadeUp>
    <FadeUp delay={26} style={{marginTop: 22}}>
      <Sub style={{textAlign: 'center', fontSize: 40}}>A free, cozy little cleaner that takes care of your Mac.</Sub>
    </FadeUp>
    <div style={{display: 'flex', gap: 18, marginTop: 46}}>
      {['Free', 'Native Swift', 'No telemetry', 'Signed & notarized'].map((p, i) => (
        <Pop key={p} delay={40 + i * 6}>
          <Pill>
            <Icon name="check" size={24} color={C.teal} />
            {p}
          </Pill>
        </Pop>
      ))}
    </div>
    <PawTrail start={52} y={960} />
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------
// 3. What it cleans
// ---------------------------------------------------------------------------
const CLEAN = [
  {icon: 'globe', tint: C.sky, ink: '#2563EB', title: 'Browser caches', detail: 'Safari, Chrome & Firefox', size: '2.4 GB'},
  {icon: 'hammer', tint: C.tealSoft, ink: C.tealDeep, title: 'Xcode leftovers', detail: 'DerivedData & iOS Device Support', size: '9.6 GB'},
  {icon: 'phone', tint: C.lilac, ink: '#7C3AED', title: 'Old simulators', detail: 'Unused iOS runtimes & Android emulators', size: '5.2 GB'},
  {icon: 'box', tint: C.butter, ink: '#B45309', title: 'Package caches', detail: 'npm, pnpm, Bun, uv, Gradle & Cargo', size: '3.1 GB'},
  {icon: 'folder', tint: C.peach, ink: '#C2410C', title: 'Code projects', detail: 'node_modules, build output & .venv', size: '4.3 GB'},
  {icon: 'layers', tint: C.sky, ink: '#0369A1', title: 'Docker', detail: 'Unused images & build cache', size: '1.6 GB'},
  {icon: 'doc', tint: C.rose, ink: '#BE123C', title: 'App caches & logs', detail: 'Rebuilt by apps when needed', size: '2.2 GB'},
  {icon: 'trash', tint: C.creamDeep, ink: C.inkSoft, title: 'Trash', detail: 'Only if you tick it', size: '0.7 GB'},
];

const SceneCleans: React.FC = () => {
  const frame = useCurrentFrame();
  const total = ease(frame, [96, 196], [0, 29.1]);
  return (
    <AbsoluteFill style={{padding: '84px 130px'}}>
      <FadeUp>
        <Eyebrow>What Kitty cleans</Eyebrow>
      </FadeUp>
      <FadeUp delay={6} style={{marginTop: 18}}>
        <Title>Clutter your Mac can rebuild. Never your files.</Title>
      </FadeUp>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 28,
          marginTop: 56,
        }}
      >
        {CLEAN.map((c, i) => (
          <Pop key={c.title} delay={22 + i * 9}>
            <div
              style={{
                height: 268,
                background: C.card,
                borderRadius: 28,
                boxShadow: cardShadow,
                padding: '28px 30px',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
              }}
            >
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    background: c.tint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name={c.icon} size={40} color={c.ink} />
                </div>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 22,
                    fontWeight: 700,
                    color: C.inkSoft,
                    background: C.cream,
                    padding: '6px 12px',
                    borderRadius: 10,
                  }}
                >
                  {c.size}
                </div>
              </div>
              <div style={{fontSize: 32, fontWeight: 700, color: C.ink, marginTop: 22, letterSpacing: '-0.01em'}}>
                {c.title}
              </div>
              <div style={{fontSize: 23, color: C.muted, marginTop: 6, lineHeight: 1.3}}>{c.detail}</div>
            </div>
          </Pop>
        ))}
      </div>

      <FadeUp delay={96} style={{marginTop: 44, display: 'flex', alignItems: 'center', gap: 26}}>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: C.tealDeep,
            letterSpacing: '-0.03em',
            fontVariantNumeric: 'tabular-nums',
            minWidth: 280,
          }}
        >
          {total.toFixed(1)} GB
        </div>
        <div style={{fontSize: 32, color: C.inkSoft, lineHeight: 1.3}}>
          found, safe to free.
          <br />
          <span style={{color: C.muted}}>Every item is rebuilt automatically the next time it’s needed.</span>
        </div>
      </FadeUp>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 4. Review first — nothing goes without your OK
// ---------------------------------------------------------------------------
const ROWS = [
  {name: 'Xcode Derived Data', path: '~/Library/Developer/Xcode/DerivedData', size: '9.6 GB', bar: C.teal},
  {name: 'iOS 17.5 Simulator', path: 'Older runtime · Xcode re-downloads it if needed', size: '5.2 GB', bar: '#7C3AED'},
  {name: 'Code projects · node_modules', path: '~/Developer · 6 projects', size: '4.3 GB', bar: C.peachDeep},
  {name: 'Package caches', path: '~/.npm  ~/.gradle/caches  ~/.cargo/registry', size: '3.1 GB', bar: '#2563EB'},
  {name: 'Trash', path: '~/.Trash', size: '0.7 GB', bar: '#9CA3AF'},
];

// Layout of the mock window, in its own coordinates.
const WIN = {w: 940, h: 760, bar: 64, pad: 36, header: 96, row: 86, footerGap: 22, footer: 104};
const rowsTop = WIN.bar + WIN.pad + WIN.header;
const trashCheck = {x: WIN.pad + 26 + 15, y: rowsTop + 4 * WIN.row + WIN.row / 2};
const footerTop = rowsTop + ROWS.length * WIN.row + WIN.footerGap;
const cleanBtn = {x: WIN.w - WIN.pad - 28 - 140, y: footerTop + WIN.footer / 2};

const Cursor: React.FC<{x: number; y: number; press: number}> = ({x, y, press}) => (
  <svg
    width={44}
    height={44}
    viewBox="0 0 24 24"
    style={{
      position: 'absolute',
      left: x - 6,
      top: y - 3,
      transform: `scale(${1 - press * 0.15})`,
      transformOrigin: '6px 3px',
      filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.25))',
    }}
  >
    <path d="M5.5 3.2l13 9.4-6 .9 3.4 6.6-2.7 1.4-3.4-6.7-4.3 4.2z" fill="#1F2328" stroke="#fff" strokeWidth={1.4} />
  </svg>
);

const Checkbox: React.FC<{on: number}> = ({on}) => (
  <div
    style={{
      width: 30,
      height: 30,
      borderRadius: 9,
      background: on > 0.5 ? C.teal : C.card,
      border: `2px solid ${on > 0.5 ? C.teal : 'rgba(31,35,40,0.25)'}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <div style={{opacity: on, transform: `scale(${0.6 + 0.4 * on})`, display: 'flex'}}>
      <Icon name="check" size={22} color="#fff" />
    </div>
  </div>
);

const SceneReview: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const winIn = useIn(8);

  // Cursor path: drift in → untick Trash → move to Clean → click.
  const start = {x: WIN.w + 60, y: WIN.h - 40};
  const toTrash = ease(frame, [44, 76], [0, 1]);
  const toBtn = ease(frame, [104, 140], [0, 1]);
  const away = ease(frame, [156, 186], [0, 1]);
  const cx = start.x + (trashCheck.x - start.x) * toTrash + (cleanBtn.x - trashCheck.x) * toBtn + 150 * away;
  const cy = start.y + (trashCheck.y - start.y) * toTrash + (cleanBtn.y - trashCheck.y) * toBtn + 90 * away;
  const pressAt = (f: number) => interpolate(frame, [f - 3, f, f + 5], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const press = Math.max(pressAt(82), pressAt(148));
  const trashOn = frame < 83 ? 1 : 0;
  const cleaned = spring({frame: frame - 150, fps, config: {damping: 14}});
  const total = trashOn ? '29.1' : '28.4';

  return (
    <AbsoluteFill style={{padding: '0 120px', flexDirection: 'row', alignItems: 'center'}}>
      <div style={{width: 700}}>
        <FadeUp>
          <Eyebrow>You stay in charge</Eyebrow>
        </FadeUp>
        <FadeUp delay={6} style={{marginTop: 18}}>
          <Title size={80}>Nothing goes without your OK.</Title>
        </FadeUp>
        <div style={{marginTop: 48, display: 'flex', flexDirection: 'column', gap: 30}}>
          {[
            ['eye', 'Scans only look. They never delete.'],
            ['doc', 'See every file before it goes.'],
            ['hand', 'Untick anything you want to keep.'],
          ].map(([icon, text], i) => (
            <FadeUp key={text} delay={24 + i * 14} style={{display: 'flex', alignItems: 'center', gap: 22}}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 18,
                  background: C.tealSoft,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon name={icon} size={34} color={C.tealDeep} />
              </div>
              <div style={{fontSize: 34, color: C.ink, fontWeight: 550}}>{text}</div>
            </FadeUp>
          ))}
        </div>
      </div>

      {/* Mock "Review cleanup" window, light like the real app */}
      <div
        style={{
          position: 'relative',
          marginLeft: 'auto',
          width: WIN.w,
          height: WIN.h,
          borderRadius: 26,
          background: '#F5F5F7',
          boxShadow: '0 2px 4px rgba(60,40,20,0.05), 0 40px 90px rgba(60,40,20,0.18)',
          border: '1px solid rgba(31,35,40,0.08)',
          overflow: 'hidden',
          opacity: winIn,
          transform: `translateY(${(1 - winIn) * 40}px) scale(${0.96 + 0.04 * winIn})`,
        }}
      >
        <div
          style={{
            height: WIN.bar,
            background: C.card,
            borderBottom: `1px solid ${C.hair}`,
            display: 'flex',
            alignItems: 'center',
            padding: '0 24px',
            gap: 10,
          }}
        >
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
            <div key={c} style={{width: 15, height: 15, borderRadius: '50%', background: c}} />
          ))}
          <div style={{marginLeft: 18, fontSize: 22, fontWeight: 700, color: C.ink}}>MacKitty</div>
          <div
            style={{
              marginLeft: 'auto',
              marginRight: 'auto',
              display: 'flex',
              background: '#EDEDF0',
              borderRadius: 12,
              padding: 4,
              fontSize: 19,
              fontWeight: 600,
            }}
          >
            {['Clean', 'Apps', 'Speed'].map((t) => (
              <div
                key={t}
                style={{
                  padding: '6px 24px',
                  borderRadius: 9,
                  background: t === 'Clean' ? C.card : 'transparent',
                  color: t === 'Clean' ? C.ink : C.muted,
                  boxShadow: t === 'Clean' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                }}
              >
                {t}
              </div>
            ))}
          </div>
          <div style={{width: 120}} />
        </div>

        <div style={{position: 'absolute', top: WIN.bar + WIN.pad, left: WIN.pad, right: WIN.pad}}>
          <div style={{height: WIN.header}}>
            <div style={{fontSize: 36, fontWeight: 800, color: C.ink, letterSpacing: '-0.02em'}}>Review cleanup</div>
            <div style={{fontSize: 21, color: C.muted, marginTop: 6}}>8 safe areas found. Choose what to remove.</div>
          </div>
          <div style={{background: C.card, borderRadius: 18, border: `1px solid ${C.hair}`, overflow: 'hidden'}}>
            {ROWS.map((r, i) => {
              const on = i === 4 ? trashOn : 1;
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
                    opacity: on ? 1 : 0.55,
                  }}
                >
                  <Checkbox on={on} />
                  <div style={{width: 5, height: 46, borderRadius: 3, background: r.bar}} />
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 23, fontWeight: 650, color: C.ink}}>{r.name}</div>
                    <div
                      style={{
                        fontFamily: MONO,
                        fontSize: 16,
                        color: C.muted,
                        marginTop: 4,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {i === 0 ? <span style={{color: C.tealDeep, fontFamily: FONT, fontWeight: 600}}>› Show what gets deleted (214)</span> : r.path}
                    </div>
                  </div>
                  <div style={{fontSize: 23, fontWeight: 700, color: C.ink, fontVariantNumeric: 'tabular-nums'}}>
                    {r.size}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: footerTop,
            left: WIN.pad,
            right: WIN.pad,
            height: WIN.footer,
            background: C.card,
            borderRadius: 18,
            border: `1px solid ${C.hair}`,
            display: 'flex',
            alignItems: 'center',
            padding: '0 28px',
          }}
        >
          <div>
            <div style={{fontSize: 19, color: C.muted}}>{trashOn ? 8 : 7} of 8 selected</div>
            <div style={{fontSize: 36, fontWeight: 800, color: C.ink, fontVariantNumeric: 'tabular-nums'}}>{total} GB</div>
          </div>
          <div
            style={{
              marginLeft: 'auto',
              width: 280,
              height: 62,
              borderRadius: 16,
              background: cleaned > 0.02 ? '#16A34A' : C.teal,
              color: '#fff',
              fontSize: 24,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transform: `scale(${1 - press * 0.04})`,
              boxShadow: '0 8px 20px rgba(13,148,136,0.3)',
            }}
          >
            {cleaned > 0.02 ? (
              <>
                <Icon name="check" size={26} color="#fff" /> Freed {total} GB
              </>
            ) : (
              `Clean ${total} GB`
            )}
          </div>
        </div>

        <Cursor x={cx} y={cy} press={press} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 5. Also does — Apps, Speed, menu bar
// ---------------------------------------------------------------------------
const MiniRow: React.FC<{label: string; right: React.ReactNode; dot?: string}> = ({label, right, dot}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 16px',
      background: C.cream,
      borderRadius: 14,
      fontSize: 21,
      color: C.ink,
      fontWeight: 600,
    }}
  >
    {dot && <div style={{width: 26, height: 26, borderRadius: 8, background: dot}} />}
    <div style={{flex: 1}}>{label}</div>
    {right}
  </div>
);

const Chip: React.FC<{children: React.ReactNode; color?: string; bg?: string}> = ({children, color = C.tealDeep, bg = C.tealSoft}) => (
  <div style={{fontSize: 17, fontWeight: 700, color, background: bg, padding: '5px 12px', borderRadius: 8}}>{children}</div>
);

const SceneExtras: React.FC = () => {
  const frame = useCurrentFrame();
  const grow = (d: number, to: number) => ease(frame, [40 + d, 80 + d], [0, to]);
  const cards = [
    {
      icon: 'apps',
      title: 'Uninstall apps, leftovers too',
      text: 'Removes an app with its caches, settings and helpers.',
      visual: (
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          <MiniRow label="OldEditor.app" dot="#C9BDF0" right={<Chip color={C.red} bg="#FDE7DF">Uninstall</Chip>} />
          <div style={{display: 'flex', gap: 8, paddingLeft: 16, flexWrap: 'wrap'}}>
            {['Caches', 'Preferences', 'Helpers'].map((t) => (
              <Chip key={t} color={C.inkSoft} bg={C.creamDeep}>
                {t}
              </Chip>
            ))}
          </div>
          <MiniRow label="PhotoTool.app" dot="#F6BC86" right={<Chip color={C.inkSoft} bg={C.creamDeep}>Keep</Chip>} />
        </div>
      ),
    },
    {
      icon: 'gauge',
      title: 'See what slows you down',
      text: 'Memory pressure, swap and the apps using the most memory.',
      visual: (
        <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
          {[
            ['Chrome', 3.2, '#2563EB'],
            ['Xcode', 2.1, C.teal],
            ['node dev server', 1.4, C.peachDeep],
          ].map(([n, gb, col], i) => (
            <div key={n as string}>
              <div style={{display: 'flex', fontSize: 20, fontWeight: 600, color: C.ink, marginBottom: 6}}>
                <span>{n}</span>
                <span style={{marginLeft: 'auto', color: C.muted, fontVariantNumeric: 'tabular-nums'}}>{(gb as number).toFixed(1)} GB</span>
                <span style={{marginLeft: 12}}>
                  <Chip color={C.inkSoft} bg={C.creamDeep}>
                    {i === 2 ? 'Stop' : 'Quit'}
                  </Chip>
                </span>
              </div>
              <div style={{height: 12, borderRadius: 6, background: C.creamDeep}}>
                <div style={{height: 12, borderRadius: 6, width: `${grow(i * 8, ((gb as number) / 3.4) * 100)}%`, background: col as string}} />
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: 'menubar',
      title: 'Lives in your menu bar',
      text: 'Storage and live vitals at a glance. Idles at about 2% CPU.',
      visual: (
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 20, fontWeight: 600, color: C.ink}}>
            Storage
            <span style={{marginLeft: 'auto', color: C.muted}}>142 GB free</span>
          </div>
          <div style={{display: 'flex', height: 16, borderRadius: 8, overflow: 'hidden', background: C.creamDeep}}>
            <div style={{width: `${grow(0, 44)}%`, background: '#9DB4C0'}} />
            <div style={{width: `${grow(6, 6)}%`, background: '#F2A766'}} />
          </div>
          <div style={{display: 'flex', gap: 12, marginTop: 6}}>
            {[
              ['CPU', '2%'],
              ['Memory', '61%'],
              ['Battery', '88%'],
            ].map(([k, v]) => (
              <div key={k} style={{flex: 1, background: C.cream, borderRadius: 14, padding: '12px 14px'}}>
                <div style={{fontSize: 17, color: C.muted, fontWeight: 600}}>{k}</div>
                <div style={{fontSize: 28, color: C.ink, fontWeight: 800}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];

  return (
    <AbsoluteFill style={{padding: '100px 130px'}}>
      <FadeUp>
        <Eyebrow>More than a cleaner</Eyebrow>
      </FadeUp>
      <FadeUp delay={6} style={{marginTop: 18}}>
        <Title>And a few cozy extras.</Title>
      </FadeUp>
      <div style={{display: 'flex', gap: 34, marginTop: 64}}>
        {cards.map((c, i) => (
          <Pop key={c.title} delay={18 + i * 10} style={{flex: 1}}>
            <div
              style={{
                height: 600,
                background: C.card,
                borderRadius: 32,
                boxShadow: cardShadow,
                padding: 40,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 22,
                  background: C.tealSoft,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={c.icon} size={42} color={C.tealDeep} />
              </div>
              <div style={{fontSize: 36, fontWeight: 800, color: C.ink, marginTop: 28, letterSpacing: '-0.02em'}}>
                {c.title}
              </div>
              <div style={{fontSize: 25, color: C.muted, marginTop: 12, lineHeight: 1.35}}>{c.text}</div>
              <div style={{marginTop: 'auto'}}>{c.visual}</div>
            </div>
          </Pop>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 6. Never touches
// ---------------------------------------------------------------------------
const NEVER = ['Documents', 'Desktop', 'Downloads', 'Photos', 'iCloud', 'Keychain & passwords', 'Git repositories', 'macOS system files'];

const SceneNever: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
    <Pop>
      <div
        style={{
          width: 132,
          height: 132,
          borderRadius: 40,
          background: C.tealSoft,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="shield" size={76} color={C.tealDeep} />
      </div>
    </Pop>
    <FadeUp delay={8} style={{marginTop: 36}}>
      <Title size={92} style={{textAlign: 'center'}}>
        Kitty never touches your stuff.
      </Title>
    </FadeUp>
    <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 50, maxWidth: 1400}}>
      {NEVER.map((n, i) => (
        <Pop key={n} delay={22 + i * 5}>
          <Pill>
            <span style={{color: C.red, fontWeight: 800}}>✕</span>
            {n}
          </Pill>
        </Pop>
      ))}
    </div>
    <FadeUp delay={70} style={{marginTop: 52}}>
      <Sub style={{textAlign: 'center', color: C.tealDeep, fontWeight: 650}}>
        No telemetry · No account · No subscription
      </Sub>
    </FadeUp>
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------
// 7. Outro
// ---------------------------------------------------------------------------
const SceneOutro: React.FC = () => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
    <Logo size={210} delay={2} />
    <FadeUp delay={12} style={{marginTop: 40}}>
      <Title size={96} style={{textAlign: 'center'}}>
        Allow Kitty to take care
        <br />
        of your Mac.
      </Title>
    </FadeUp>
    <Pop delay={34} style={{marginTop: 50}}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '22px 44px',
          borderRadius: 999,
          background: C.teal,
          color: '#fff',
          fontSize: 36,
          fontWeight: 700,
          boxShadow: '0 16px 36px rgba(13,148,136,0.32)',
        }}
      >
        Free download · mackitty.com
      </div>
    </Pop>
    <FadeUp delay={46} style={{marginTop: 28}}>
      <Sub style={{fontSize: 26, color: C.muted, textAlign: 'center'}}>
        macOS 14+ · Apple Silicon & Intel · Signed & notarized by Apple
      </Sub>
    </FadeUp>
    <PawTrail start={40} y={970} />
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------

const scenes = [SceneHook, SceneMeet, SceneCleans, SceneReview, SceneExtras, SceneNever, SceneOutro];

export const Intro: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT, color: C.ink}}>
    <Backdrop />
    <TransitionSeries>
      {scenes.map((Scene, i) => (
        <React.Fragment key={i}>
          {i > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: TRANSITION})} />}
          <TransitionSeries.Sequence durationInFrames={SCENES[i]}>
            <Scene />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
    </TransitionSeries>
  </AbsoluteFill>
);
