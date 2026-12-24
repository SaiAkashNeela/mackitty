/**
 * The film's small animation engine. Everything on screen is worked out from the time alone, so any
 * moment can be drawn by itself and a film made twice is the same film twice.
 */
import { FILM } from "../config.js";

export const W = FILM.width;
export const H = FILM.height;
/** The film's colours, from config.js. */
export const C = FILM.colors;
/** A colour made lighter (v > 0) or darker (v < 0): shade("#0B6B66", -0.2). */
export const shade = (hex, v) => `#${[1, 3, 5].map((i) => { const x = parseInt(hex.slice(i, i + 2), 16); return Math.round(v > 0 ? x + (255 - x) * v : x * (1 + v)).toString(16).padStart(2, "0"); }).join("")}`;
/** A colour with transparency: tint("#0B6B66", 0.4). */
export const tint = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;
/** The time of a beat: beat(8) is the start of the third bar. Land things on these. */
export const beat = (n) => (n * 60) / FILM.bpm;

/* ---- Time ---- */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
/** How far through [from, from + length] the time is, 0 to 1. */
export const part = (t, from, length) => clamp((t - from) / length);
export const ease = {
  line: (x) => x,
  in: (x) => x * x * x,
  out: (x) => 1 - (1 - x) ** 3,
  both: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  fall: (x) => x * x,
  rise: (x) => 1 - (1 - x) ** 2,
  /** Goes past, and comes back. */
  over: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
  overFar: (x) => 1 + 4 * (x - 1) ** 3 + 3 * (x - 1) ** 2,
  /** Pulls back first (anticipation), then goes. */
  wind: (x) => 2.9 * x ** 3 - 1.9 * x ** 2,
  sharp: (x) => (x === 1 ? 1 : 1 - 2 ** (-11 * x)),
};
/** A value over time: [[time, value], [time, value, how it gets there], …]. */
export function key(t, frames) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [at, value, how = ease.both] = frames[i];
    if (t < at) {
      const [from, before] = frames[i - 1];
      return mix(before, value, how((t - from) / (at - from)));
    }
  }
  return frames.at(-1)[1];
}
/** 0 to 1 the way a spring gets there: `f` swings a second, `d` how soon it calms down. */
export function spring(t, f = 2.4, d = 7) {
  if (t <= 0) return 0;
  return 1 - Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t);
}
/** The wobble after a hit: starts at 1, swings, dies away. 0 before it. */
export const hit = (t, f = 4, d = 7) => (t < 0 ? 0 : Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t));
/** A shake that dies away. */
export const shake = (t, size = 14, d = 7, f = 23) => (t < 0 || t > 1.4 ? [0, 0] : [Math.sin(t * f * 5.1) * size * Math.exp(-d * t), Math.cos(t * f * 6.3) * size * Math.exp(-d * t)]);
/** A thrown thing: from, speed, pull. */
export const thrown = (t, x, y, vx, vy, g = 2600) => [x + vx * t, y + vy * t + (g * t * t) / 2];
/** A jump from a to b that takes `d` seconds and rises `up` above the straight line. */
export const jump = (t, from, d, a, b, up) => {
  const x = part(t, from, d);
  return [mix(a[0], b[0], x), mix(a[1], b[1], x) - up * 4 * x * (1 - x)];
};
/** Always the same "random" numbers. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- Things on the stage ---- */
export let shots = {};
export const loadShots = (s) => (shots = s);
/** Where everything was drawn this time, to see how fast it moves (motion blur follows from it). */
export const places = new Map();
let nth = 0;

export function make(parent, cls, w = 0, h = 0, html = "") {
  const n = document.createElement("div");
  n.className = cls;
  n.innerHTML = html;
  if (w) Object.assign(n.style, { width: `${w}px`, height: `${h}px`, marginLeft: `${-w / 2}px`, marginTop: `${-h / 2}px` });
  n.big = Math.max(w, h) || 300;
  n.nr = ++nth;
  n.full = [w, h];
  // Nothing shows until it is put somewhere.
  if (/^(o|t|cut|button)\b/.test(cls)) n.style.display = "none";
  parent.append(n);
  all.push(n);
  return n;
}
const all = [];
let turn = 0;
/** A new moment: what isn't put anywhere in it is gone. */
export const begin = () => turn++;
export const tidy = () => all.forEach((n) => n.shown && n.turn !== turn && (n.style.display = (n.shown = false) ? "" : "none"));
/**
 * Shadows are painted behind everything, from where each thing stands: a blurred layer among the
 * things themselves would be cut to pieces by the browser wherever two of them cross.
 */
const flat = (w, h) => [[[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]]];
export function shadows(c) {
  for (const n of all) {
    if (!n.cast || !n.shown || n.turn !== turn) continue;
    const m = new DOMMatrix(n.style.transform);
    c.save();
    c.filter = "blur(26px)";
    c.globalAlpha = 0.42 * Number(n.alpha || 1);
    c.fillStyle = shade(C.deep, -0.4);
    for (const face of n.cast) {
      c.beginPath();
      for (const [x, y, z] of face) {
        const p = m.transformPoint(new DOMPoint(x, y, z - 30));
        const k = 2000 / Math.max(200, 2000 - p.z);
        c.lineTo(W / 2 + (p.x - W / 2) * k, H / 2 + (p.y - H / 2) * k + 34);
      }
      c.fill();
    }
    c.restore();
  }
}
/** Puts a thing somewhere: its middle, turned, scaled, squashed. */
export function put(n, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, skew = 0, o = 1, ax = 0 } = {}) {
  n.turn = turn;
  const show = o > 0.004 && s * sx !== 0 && s * sy !== 0;
  if (n.shown !== show) n.style.display = (n.shown = show) ? "" : "none";
  if (!show) return;
  n.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) skewX(${skew.toFixed(3)}deg) scale3d(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)},${s.toFixed(4)})${ax === null ? "" : ax ? ` translate(${-ax * 100}%,-50%)` : n.auto ? " translate(0,-50%)" : ""}`;
  // In a 3D scene an opacity of its own flattens a thing: only when it is needed.
  const alpha = o >= 0.996 ? "" : o.toFixed(3);
  if (n.alpha !== alpha) n.style.opacity = n.alpha = alpha;
  places.set(n.nr, [x, y, z, n.big * s, rx + ry, rz, s * n.big * Math.max(sx, sy)]);
}
export const hide = (...ns) => ns.forEach((n) => put(n, { o: 0 }));
/** The same for what is painted on a canvas. */
export const seen = (name, x, y, size, rz = 0) => places.set(name, [x, y, 0, size, 0, rz, size]);

const image = (name) => {
  const i = new Image();
  i.decoding = "sync";
  i.className = "pic";
  i.src = `/shots/${shots[name].file}`;
  return i;
};

/** The glass of a device: its pictures, one after another, and a fingertip. */
function glass(host, names) {
  const g = host.querySelector(".glass");
  const pics = new Map();
  for (const name of new Set(names)) {
    if (!shots[name]) throw new Error(`No picture called ${name}`);
    const i = image(name);
    i.style.display = "none";
    pics.set(name, i);
    g.append(i);
  }
  const ring = document.createElement("div");
  ring.className = "ring";
  const tap = document.createElement("div");
  tap.className = "tap";
  const light = document.createElement("div");
  light.className = "bright";
  g.append(ring, tap, light);
  const kind = shots[[...pics.keys()][0]];
  const [gw, gh] = kind ? [kind.w, kind.h] : [390, 844];
  /** plan: [[from, picture, "cut" | "push" | "up" | "fade"], …]; taps: [[time, picture, mark], …] */
  return (t, plan, taps = [], { dim = 0, finger = 1 } = {}) => {
    const i = Math.max(0, plan.findLastIndex((p) => p[0] <= t));
    const [from, name, how = "cut"] = plan[i];
    const x = how === "cut" || i === 0 ? 1 : ease.out(part(t, from, how === "fade" ? 0.25 : 0.32));
    const under = x < 1 ? plan[i - 1][1] : null;
    for (const [k, el] of pics) {
      const on = k === name || k === under;
      if (el.on !== on) el.style.display = (el.on = on) ? "block" : "none";
      if (!on) continue;
      el.style.zIndex = k === name ? 2 : 1;
      if (k === name) {
        el.style.transform = how === "push" ? `translateX(${((1 - x) * gw).toFixed(1)}px)` : how === "up" ? `translateY(${((1 - x) * gh).toFixed(1)}px)` : "";
        el.style.opacity = how === "fade" ? x.toFixed(3) : "";
      } else {
        el.style.transform = how === "push" ? `translateX(${(-x * gw * 0.3).toFixed(1)}px)` : "";
        el.style.opacity = "";
      }
    }
    light.style.cssText += `;z-index:5;background:${shade(C.deep, -0.4)};opacity:${dim.toFixed(3)};display:${dim > 0.004 ? "block" : "none"}`;
    // The fingertip travels between taps, presses, and leaves.
    let shown = 0, fx = 0, fy = 0, press = 0, rippled = -1;
    const spot = (k) => {
      const m = shots[taps[k][1]].marks[taps[k][2] ?? "tap"];
      if (!m) throw new Error(`No mark ${taps[k][2] ?? "tap"} on ${taps[k][1]}`);
      return [m.x + Math.min(m.w / 2, taps[k][3] ?? 1e9), m.y + m.h / 2];
    };
    for (let k = 0; k < taps.length; k++) {
      const at = taps[k][0];
      const before = k ? taps[k - 1][0] : -9;
      const next = taps[k + 1]?.[0] ?? 99;
      const near = k > 0 && at - before <= 1;
      if (t > at + 0.35 || t < (near ? before : at - 0.45)) continue;
      const [bx, by] = spot(k);
      const [ax, ay] = near ? spot(k - 1) : [bx + gw * 0.12, by + gh * 0.16];
      const start = near ? before + 0.12 : at - 0.45;
      const go = ease.both(part(t, start, at - 0.06 - start));
      fx = mix(ax, bx, go);
      fy = mix(ay, by, go);
      shown = Math.min(near ? 1 : part(t, at - 0.45, 0.15), next - at <= 1 ? 1 : 1 - part(t, at + 0.15, 0.2));
      press = Math.max(press * (near ? 1 : 0), 1 - Math.abs(t - at) / 0.1, 0);
    }
    for (const p of taps) if (t >= p[0] && t < p[0] + 0.45) rippled = taps.indexOf(p);
    const k = gw > 800 ? 1.25 : 1;
    shown *= finger;
    tap.style.cssText = shown > 0.01 ? `z-index:6;opacity:${shown.toFixed(3)};transform:translate(${fx.toFixed(1)}px,${fy.toFixed(1)}px) scale(${(k * (1 - 0.28 * press)).toFixed(3)})` : "display:none";
    if (rippled >= 0 && finger) {
      const [rx, ry] = spot(rippled);
      const p = part(t, taps[rippled][0], 0.45);
      ring.style.cssText = `z-index:6;opacity:${(1 - p).toFixed(3)};transform:translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px) scale(${(k * (0.6 + 2.4 * ease.out(p))).toFixed(3)})`;
    } else ring.style.cssText = "display:none";
  };
}

const slabs = (n, step, cls = "slab") => Array.from({ length: n }, (_, i) => `<div class="${cls}${i === 0 || i === n - 1 ? "" : " edge"}" style="transform:translateZ(${-(n - 1 - i) * step - 1}px)"></div>`).join("");

/** A phone with a real thickness and back. 418 × 872. */
export function phone(parent, names) {
  const n = make(parent, "o phone", 418, 872, `${slabs(9, 3)}<div class="rear" style="transform:translateZ(-27px) rotateY(180deg)"><i></i>${FILM.logo.onDark ? `<img src="/${FILM.logo.onDark}" alt="">` : ""}</div><div class="front flat" style="transform:translateZ(1px)"><div class="glass"></div></div>`);
  n.show = glass(n, names);
  n.cast = flat(...n.full);
  return n;
}
/** A tablet lying on its side. 1232 × 872. */
export function tablet(parent, names) {
  const n = make(parent, "o tablet", 1232, 872, `${slabs(7, 3)}<div class="front flat" style="transform:translateZ(1px)"><div class="glass"></div></div>`);
  n.show = glass(n, names);
  n.cast = flat(...n.full);
  return n;
}
/** A laptop whose lid opens. Its middle is the middle of the screen (1488 × 960). */
export function laptop(parent, names) {
  const deck = 1000;
  const n = make(parent, "o laptop", 1488, 960, `
    <div class="deck" style="left:0;top:960px;width:1488px;height:${deck}px;transform-origin:50% 0;transform:rotateX(90deg)"><div class="keys"></div><div class="pad"></div></div>
    <div class="lip" style="left:0;top:960px;width:1488px;height:30px;transform:translateZ(${deck}px)"></div>
    <div class="lid" style="width:1488px;height:960px;transform-origin:50% 100%">
      <div class="lidback flat" style="transform:translateZ(-14px) rotateY(180deg)">${FILM.logo.mark ? `<img src="/${FILM.logo.mark}" alt="">` : ""}</div>
      <div class="lidfront flat"><div class="glass"></div></div>
      <div class="lift" style="position:absolute;inset:0;transform-style:preserve-3d"></div>
    </div>`);
  const lid = n.querySelector(".lid");
  /** What rises out of the screen lives here, in the screen's own pixels. */
  n.lift = n.querySelector(".lift");
  n.show = glass(n, names);
  /** 0 closed, 1 open. */
  n.open = (v) => {
    lid.style.transform = `rotateX(${mix(-90, 7, v).toFixed(2)}deg)`;
    const a = (mix(-90, 7, v) * Math.PI) / 180;
    const [y, z] = [480 - 960 * Math.cos(a), -960 * Math.sin(a)];
    n.cast = [[[-744, y, z], [744, y, z], [744, 480, 0], [-744, 480, 0]], [[-744, 480, 0], [744, 480, 0], [744, 510, 1000], [-744, 510, 1000]]];
    places.set(`${n.nr}lid`, [0, 0, 0, 900, v * 60, 0, 900]);
  };
  n.open(1);
  return n;
}
/** A piece of a screen, cut out along a mark: {x, y, w, h} in the picture's pixels. */
export function cut(parent, name, box, pad = 0) {
  const shot = shots[name];
  if (!box) throw new Error(`Nothing marked to cut out of ${name}`);
  const b = { x: box.x - pad, y: box.y - pad, w: box.w + 2 * pad, h: box.h + 2 * pad };
  const n = make(parent, "cut o", b.w, b.h);
  const i = image(name);
  i.style.cssText = `width:${shot.w}px;height:${shot.h}px;left:${-b.x}px;top:${-b.y}px`;
  n.append(i);
  n.box = b;
  // What rises out of a screen throws its own shadow on it.
  if (parent.className === "lift") n.classList.add("near");
  else n.cast = flat(b.w, b.h);
  return n;
}
/** A sheet of paper with a picture on it. */
export function sheet(parent, name, w) {
  const h = (w * shots[name].h) / shots[name].w;
  const n = make(parent, "o sheet", w, h);
  n.append(image(name));
  n.cast = flat(w, h);
  return n;
}

/** Moves something cut out of a laptop's screen (made with `cut(lap.lift, …)`): `z` how far it rises, moved by x and y. */
export const rise = (n, { z = 0, s = 1, x = 0, y = 0, o = 1 }) => put(n, { x: 24 + n.box.x + n.box.w / 2 + x, y: 24 + n.box.y + n.box.h / 2 + y, z, s, o });

/* ---- Words ---- */
/** A line of words, letter by letter (scripts that join their letters stay whole). */
export function say(parent, text, { size = 130, color = C.ink, weight = 700, center = false } = {}) {
  const n = make(parent, "t");
  Object.assign(n.style, { fontSize: `${size}px`, color, fontWeight: weight });
  n.auto = true;
  n.center = center;
  n.big = text.length * size * 0.5;
  n.size = size;
  n.letters = [];
  for (const [i, word] of text.split(" ").entries()) {
    if (i) n.append(Object.assign(document.createElement("span"), { textContent: " " }));
    const w = document.createElement("span");
    for (const ch of /^[\u0000-\u024f\u2019\u20ac\u20b9]+$/.test(word) ? word : [word]) {
      const s = document.createElement("span");
      s.textContent = ch;
      w.append(s);
      n.letters.push(s);
    }
    n.append(w);
  }
  return n;
}
/**
 * Shows a line from `a` to `b`. how: "pop" (letters spring up), "drop" (letters fall in), "slam" (the
 * whole line lands), "side" (slides in fast). It leaves by "up", "fall", or "cut".
 */
export function tell(n, t, a, b, { x, y, how = "pop", leave = "up", s = 1, rz = 0, step = 0.02, bump = 0 }) {
  const ends = leave === "cut" ? b : b + 0.3;
  if (t < a || t >= ends) return hide(n);
  const p = { x, y, s, rz, ax: n.center ? 0.5 : 0 };
  const q = t - a;
  const whole = n.letters.length;
  if (how === "slam") {
    p.s = s * (1 + 1.5 * (1 - ease.sharp(clamp(q / 0.22)))) * (1 - 0.05 * hit(q - 0.14, 5, 9));
    p.o = clamp(q / 0.06);
  } else if (how === "side") {
    const e = spring(q, 1.9, 8);
    p.x = x - (1 - e) * 900;
    p.skew = -(1 - clamp(e)) * 26;
  }
  if (b - t < 0 && leave === "up") {
    const e = ease.in(part(t, b, 0.26));
    p.y = y - 160 * e;
    p.o = 1 - e;
  }
  if (b - t < 0 && leave === "fall") {
    const e = part(t, b, 0.3);
    p.y = y + 900 * e * e;
    p.rz = rz + 16 * e;
    p.o = 1 - part(t, b + 0.2, 0.1);
  }
  if (bump) p.y -= bump;
  put(n, p);
  let quick = 0;
  n.letters.forEach((l, i) => {
    let css = "";
    if (how === "pop" || how === "drop") {
      const d = q - i * Math.min(step, 0.34 / whole);
      if (d < 0.75) {
        const e = d <= 0 ? 0 : spring(d, 2.1, 9);
        css = how === "pop" ? `translateY(${((1 - e) * n.size * 0.7).toFixed(1)}px) rotate(${((1 - e) * 14).toFixed(1)}deg) scale(${Math.max(0, e).toFixed(3)})` : `translateY(${(-(1 - e) * n.size * 2.2).toFixed(1)}px) rotate(${((1 - e) * (i % 2 ? 20 : -20)).toFixed(1)}deg)`;
        l.style.opacity = clamp(d / 0.07).toFixed(2);
        quick = Math.max(quick, Math.abs(1 - e));
      } else l.style.opacity = "";
    } else l.style.opacity = "";
    l.style.transform = css;
  });
  if (quick > 0.02) places.set(`${n.nr}l`, [0, quick * n.size * (how === "drop" ? 2 : 0.7), 0, 1, 0, 0, 1]);
}

/* ---- The camera over everything ---- */
const cam = document.getElementById("cam");
export function camera({ x = 0, y = 0, s = 1, r = 0 } = {}) {
  // Drawn a little larger while it shakes, so that no edge shows.
  s = Math.max(s, 1 + 2 * Math.max(Math.abs(x) / W, Math.abs(y) / H) + (x || y ? 0.0006 : 0));
  cam.style.transform = x || y || s !== 1 || r ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})` : "";
  places.set("cam", [x, y, 0, 1900 * s, 0, r, 1900 * s]);
}
/** How far the fastest thing moved between two drawings, in pixels. */
export function fastest(before, after) {
  let most = 0;
  for (const [k, a] of after) {
    const b = before.get(k);
    if (!b) continue;
    const near = (v) => v[0] > -900 && v[0] < W + 900 && v[1] > -1100 && v[1] < H + 1100;
    if (!near(a) && !near(b)) continue;
    const turn = (d) => Math.abs(((d + 540) % 360) - 180) * (Math.PI / 180);
    const move = Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * 0.4) + (Math.abs(a[6] - b[6]) / 2) + (turn(a[4] - b[4]) * a[3]) / 3 + (turn(a[5] - b[5]) * a[3]) / 2;
    most = Math.max(most, move);
  }
  return most;
}

/* ---- Used in almost every scene ---- */
/** Squash and stretch after a landing `q` seconds ago: spread it into hero() or put(). */
export const squash = (q, size = 0.32) => {
  const v = hit(q, 3.6, 7.5) * size;
  return { sx: 1 + v, sy: 1 - v };
};
/** A circle of the next scene's colour that grows over everything: the usual way out of a scene. */
export const iris = (c, t, from, d, x, y, color) => {
  const r = 1.25 * Math.hypot(W, H) * ease.in(part(t, from, d));
  if (r <= 0) return;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
};
/** 1 while the eyes are shut, now and then. */
export const blinkAt = (t) => (t % 2.6 < 0.13 ? 1 : 0);
