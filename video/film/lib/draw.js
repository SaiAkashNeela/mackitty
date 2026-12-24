/** Painted on the canvases: the hero, and the bits that fly about. */
import { FILM } from "../config.js";
import { C, W, H, clamp, dice, ease, mix, part, seen, thrown } from "./engine.js";

const TAU = Math.PI * 2;
export const painter = (id) => document.getElementById(id).getContext("2d");
export function wipe(c) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.clearRect(0, 0, W, H);
}
export function fill(c, color) {
  c.fillStyle = color;
  c.fillRect(-200, -200, W + 400, H + 400);
}
export function disc(c, x, y, r, color) {
  if (r <= 0) return;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
export function box(c, x, y, w, h, r, color) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

/* ---- The hero ---- */
const SKINS = FILM.hero.skins;
const blend = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], t))).join(",")})`;
};
/** Where the feet are, in the hero's own pixels, from the body's middle. */
const REST = [[-34, 128], [40, 128]];
/** How far the body's middle is above the floor it stands on (at s = 1). */
export const STAND = 141;
/** Where the middle of the hero is when its feet are on `floor`, also while it is squashed: y: onFloor(880, 1.7, squash(t - 0.5).sy). */
export const onFloor = (floor, s = 1, sy = 1) => floor - STAND * s * sy;
/** Running or walking feet: walk(t * 3). A longer stride and lift for a run. */
export const walk = (q, stride = 46, lift = 30) => [0, Math.PI].map((o, i) => {
  const a = q * TAU + o;
  return [(i ? 26 : -20) + Math.cos(a) * stride, 128 - Math.max(0, Math.sin(a)) * lift];
});

/** The body, 200 wide and `h` high around 0, 0. Add the shape that suits the product (a coin, a box, a pill…). */
const SHAPES = {
  bubble(c, w, h, r) {
    const [l, t, R, b] = [-w / 2, -h / 2, w / 2, h / 2];
    c.moveTo(l + r, t);
    c.arcTo(R, t, R, b, r);
    c.lineTo(R, b - r);
    c.quadraticCurveTo(R, b, R - r * 0.75, b);
    c.lineTo(R - 22, b);
    c.lineTo(R - 22, b + 33);
    c.lineTo(R - 56, b);
    c.arcTo(l, b, l, t, r);
    c.arcTo(l, t, R, t, r);
  },
  box: (c, w, h, r) => c.roundRect(-w / 2, -h / 2, w, h, r),
  round: (c, w, h) => c.ellipse(0, 0, w / 2, h / 2 + 12, 0, 0, TAU),
  drop(c, w, h) {
    c.moveTo(0, -h / 2 - 74);
    c.bezierCurveTo(22, -h / 2 - 20, w / 2, -h / 2 + 30, w / 2, 18);
    c.bezierCurveTo(w / 2, h / 2 + 10, -w / 2, h / 2 + 10, -w / 2, 18);
    c.bezierCurveTo(-w / 2, -h / 2 + 30, -22, -h / 2 - 20, 0, -h / 2 - 74);
  },
};
/**
 * The hero: a body with a face, two rubber legs and two arms. x and y are the middle of the body.
 * mood: grumpy, worried, shock, happy, proud, dizzy, sleepy, angry, love.
 * skin, to, change: a colour pair of config.js `hero.skins`, and how far it has turned into another.
 * under, over: (c, h) => paint what it wears, in its own pixels: under its face (tape, stripes) or over it (a cap, a label).
 * hands, feet: [[x, y], [x, y]] in its own pixels; look: [-1..1, -1..1]; body: a plain colour instead.
 */
export function hero(c, { shape = FILM.hero.shape, x, y, s = 1, sx = 1, sy = 1, rot = 0, skin = Object.keys(FILM.hero.skins)[0], to = null, change = 0, mood = "grumpy", look = [0, 0], blink = 0, feet = REST, hands = null, h = 150, r = 40, limbs = 1, outline = 9, name = "hero", face = 1, body = null, edge = null, pen = C.ink, under = null, over = null }) {
  seen(name, x, y, 260 * s, (rot * 180) / Math.PI);
  const w = 200;
  const [light, dark] = [0, 1].map((i) => (to ? blend(SKINS[skin][i], SKINS[to][i], change) : SKINS[skin][i]));
  const arms = hands ?? [[-142, 30], [142, 30]];
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sx, s * sy);
  c.lineCap = "round";
  c.lineJoin = "round";
  const outlineOf = () => {
    c.beginPath();
    SHAPES[shape](c, w, h, r);
    // roundRect closes itself and leaves a lone point at its corner: closing that would stroke a dot there.
    if (shape !== "box") c.closePath();
  };
  const limb = (ax, ay, bx, by, bend) => {
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const d = Math.hypot(bx - ax, by - ay) || 1;
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo(mx + ((by - ay) / d) * bend, my - ((bx - ax) / d) * bend, bx, by);
  };
  const shoe = (fx, fy, grow) => {
    c.beginPath();
    c.ellipse(fx + 9 * limbs, fy + 2, (27 + grow) * limbs, (15 + grow) * limbs, 0, 0, TAU);
  };
  const parts = (pass) => {
    const white = pass === 0;
    c.strokeStyle = white ? "#fff" : C.ink;
    c.lineWidth = white ? 13 + outline * 2 : 13;
    if (limbs > 0) {
      const hip = [-28, 36];
      feet.forEach(([fx, fy], i) => {
        limb(hip[i], h / 2 - 8, mix(hip[i], fx, limbs), mix(h / 2, fy, limbs), i ? -14 : 14);
        c.stroke();
        shoe(mix(hip[i], fx, limbs), mix(h / 2, fy, limbs), white ? outline : 0);
        c.fillStyle = white ? "#fff" : C.ink;
        c.fill();
      });
      arms.forEach(([ax, ay], i) => {
        limb(i ? w / 2 - 6 : -w / 2 + 6, 14, mix(i ? w / 2 : -w / 2, ax, limbs), mix(14, ay, limbs), i ? 16 : -16);
        c.stroke();
        disc(c, mix(i ? w / 2 : -w / 2, ax, limbs), mix(14, ay, limbs), (white ? 15 + outline : 15) * limbs, white ? "#fff" : C.ink);
      });
    }
    outlineOf();
    if (white) {
      c.lineWidth = outline * 2;
      if (outline) c.stroke();
    } else {
      c.fillStyle = body ?? dark;
      c.fill();
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = 11;
        c.stroke();
      }
      if (!body) {
        c.save();
        outlineOf();
        c.clip();
        c.save();
        c.translate(0, -16);
        outlineOf();
        c.fillStyle = light;
        c.fill();
        c.restore();
        c.beginPath();
        shape === "drop" ? c.ellipse(-20, -h / 2 + 4, 13, 6, -1, 0, TAU) : c.ellipse(-w / 2 + 44, -h / 2 + 24, 22, 9, -0.5, 0, TAU);
        c.fillStyle = "rgba(255,255,255,.4)";
        c.fill();
        c.restore();
      }
    }
  };
  parts(0);
  parts(1);
  // What the hero wears: `under` its face (tape), `over` it (a label, a slip).
  under?.(c, h);
  if (face > 0) {
    c.save();
    c.globalAlpha *= face;
    drawFace(c, mood, look, blink, h, pen);
    c.restore();
  }
  over?.(c, h);
  c.restore();
}
function drawFace(c, mood, [lx, ly], blink, h, pen) {
  const top = -h / 2;
  const ey = top + 58;
  const wide = mood === "shock" ? 1.22 : mood === "sleepy" ? 0.9 : 1;
  const eyes = [-34, 38];
  c.strokeStyle = pen;
  c.lineWidth = 7;
  if (["happy", "love"].includes(mood) && blink >= 0) {
    // Smiling eyes: two arches (or hearts).
    for (const x of eyes) {
      if (mood === "love") {
        heart(c, x, ey, 1.05, "#fff");
        continue;
      }
      c.beginPath();
      c.arc(x, ey + 9, 19, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
    }
  } else if (mood === "dizzy") {
    for (const x of eyes) {
      disc(c, x, ey, 23, "#fff");
      c.beginPath();
      for (let a = 0; a < 11; a += 0.3) c.lineTo(x + Math.cos(a + lx * 3) * a * 1.7, ey + Math.sin(a + lx * 3) * a * 1.7);
      c.lineWidth = 4.5;
      c.stroke();
    }
  } else {
    const shut = mood === "sleepy" ? Math.max(blink, 0.62) : Math.max(0, blink);
    for (const x of eyes) {
      c.save();
      c.beginPath();
      c.ellipse(x, ey, 22 * wide, 26 * wide * Math.max(0.08, 1 - shut), 0, 0, TAU);
      c.fillStyle = "#fff";
      c.fill();
      c.clip();
      disc(c, x + lx * 9, ey + ly * 10, mood === "shock" ? 8 : 12, C.ink);
      disc(c, x + lx * 9 + 4, ey + ly * 10 - 5, 3.6, "#fff");
      c.restore();
    }
    const brow = { grumpy: [10, -6], angry: [17, -10], worried: [-11, 5], shock: [-3, -4], proud: [2, -5], sleepy: [-4, 6] }[mood] ?? [0, 0];
    c.lineWidth = 9;
    eyes.forEach((x, i) => {
      const d = i ? -1 : 1;
      c.beginPath();
      c.moveTo(x - 21 * d, ey - 36 - brow[0] * 0.55 + (brow[1] < 0 ? 0 : 2));
      c.lineTo(x + 19 * d, ey - 36 + brow[0] * 0.75);
      c.stroke();
    });
  }
  const my = ey + 50;
  c.lineWidth = 7;
  c.beginPath();
  if (mood === "happy" || mood === "love") {
    c.moveTo(-26, my - 9);
    c.quadraticCurveTo(2, my + 30, 30, my - 9);
    c.closePath();
    c.fillStyle = pen;
    c.fill();
  } else if (mood === "proud") {
    c.moveTo(-22, my - 2);
    c.quadraticCurveTo(2, my + 17, 28, my - 8);
    c.stroke();
  } else if (mood === "shock") {
    c.ellipse(2, my + 4, 13, 17, 0, 0, TAU);
    c.fillStyle = C.ink;
    c.fill();
  } else if (mood === "dizzy" || mood === "worried") {
    c.moveTo(-24, my + 4);
    for (let i = 0; i <= 6; i++) c.lineTo(-24 + i * 9, my + 4 + (i % 2 ? -7 : 5));
    c.stroke();
  } else if (mood === "angry") {
    c.roundRect(-26, my - 9, 56, 22, 8);
    c.fillStyle = "#fff";
    c.fill();
    c.stroke();
    for (const x of [-8, 11]) {
      c.moveTo(x, my - 9);
      c.lineTo(x, my + 13);
    }
    c.lineWidth = 4;
    c.stroke();
  } else if (mood === "sleepy") {
    c.moveTo(-10, my + 2);
    c.lineTo(14, my + 2);
    c.stroke();
  } else {
    c.moveTo(-22, my + 9);
    c.quadraticCurveTo(2, my - 13, 26, my + 9);
    c.stroke();
  }
}

/* ---- Small things ---- */
export function heart(c, x, y, s, color, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, 20);
  c.bezierCurveTo(-34, -4, -20, -30, 0, -12);
  c.bezierCurveTo(20, -30, 34, -4, 0, 20);
  c.fillStyle = color;
  c.fill();
  c.restore();
}
export function star(c, x, y, r, color, rot = 0, points = 4, waist = 0.32) {
  if (r <= 0) return;
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    c.lineTo(x + Math.cos(a) * (i % 2 ? r * waist : r), y + Math.sin(a) * (i % 2 ? r * waist : r));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
/** Lines flying out of a hit. */
export function burst(c, t, x, y, { n = 12, r = 120, len = 90, color = "#fff", width = 10, d = 0.4, from = 0, arc = TAU } = {}) {
  if (t < 0 || t > d) return;
  const p = t / d;
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineWidth = width * (1 - p);
  for (let i = 0; i < n; i++) {
    const a = from + (i * arc) / n;
    const a0 = r + 1.5 * len * ease.out(p);
    const a1 = r + 1.5 * len * ease.out(clamp(p * 0.55));
    c.beginPath();
    c.moveTo(x + Math.cos(a) * a0, y + Math.sin(a) * a0);
    c.lineTo(x + Math.cos(a) * a1, y + Math.sin(a) * a1);
    c.stroke();
  }
}
/** Dust that a landing kicks up, both ways along the floor. */
export function dust(c, t, x, y, { n = 10, size = 1, color = "rgba(255,255,255,.9)", seed = 5, d = 0.55 } = {}) {
  if (t < 0 || t > d) return;
  const rnd = dice(seed);
  const p = t / d;
  for (let i = 0; i < n; i++) {
    const way = i % 2 ? 1 : -1;
    const far = (60 + rnd() * 190) * size;
    const r = (16 + rnd() * 26) * size * (1 - p) * clamp(p * 9);
    disc(c, x + way * far * ease.out(p), y - (rnd() * 70 * size) * ease.out(p), r, color);
  }
}
const PAPER = FILM.confetti;
/** Confetti from a point, thrown up and out, fluttering down. */
export function confetti(c, t, x, y, { n = 120, up = 1900, out = 1500, seed = 3, d = 3.2, spread = 1, colors = PAPER } = {}) {
  if (t < 0 || t > d) return;
  const rnd = dice(seed);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 2 - 1;
    const v = 0.35 + rnd() * 0.65;
    const drag = 2.1 + rnd() * 1.2;
    const slow = (1 - Math.exp(-drag * t)) / drag;
    const px = x + a * spread * out * v * slow * 1.4 + Math.sin(t * (3 + rnd() * 4) + i) * 18;
    const py = y - up * v * (1.15 - Math.abs(a) * 0.4) * slow * 1.4 + 330 * t * t * (0.5 + rnd() * 0.4);
    const w = 16 + rnd() * 16;
    const turn = rnd() * 6 + t * (4 + rnd() * 9);
    const flip = Math.cos(t * (6 + rnd() * 8) + i);
    const color = colors[Math.floor(rnd() * colors.length)];
    if (py > H + 40) continue;
    c.save();
    c.translate(px, py);
    c.rotate(turn);
    c.scale(1, flip);
    c.globalAlpha = 1 - part(t, d - 0.5, 0.5);
    c.fillStyle = color;
    if (i % 4 === 0) {
      c.beginPath();
      c.arc(0, 0, w * 0.45, 0, TAU);
      c.fill();
    } else c.fillRect(-w / 2, -w / 3.2, w, w / 1.6);
    c.restore();
  }
  if (t < 1.5) seen(`confetti${seed}`, x + 700 * (1 - Math.exp(-2.5 * t)), y, 0);
}
export function speedLines(c, t, { n = 22, speed = 4200, color = "rgba(255,255,255,.35)", seed = 9, y0 = 0, y1 = H, alpha = 1 } = {}) {
  const rnd = dice(seed);
  c.fillStyle = color;
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const w = 180 + rnd() * 460;
    const v = speed * (0.6 + rnd() * 0.8);
    const x = W + 400 - ((rnd() * 5000 + t * v) % (W + 1400));
    c.beginPath();
    c.roundRect(x, mix(y0, y1, rnd()), w, 4 + rnd() * 9, 6);
    c.fill();
  }
  c.globalAlpha = 1;
}
/** Soap bubbles and foam. */
export function bubble(c, x, y, r) {
  if (r <= 1) return;
  disc(c, x, y, r, "rgba(255,255,255,.34)");
  c.lineWidth = Math.max(2, r * 0.07);
  c.strokeStyle = "rgba(255,255,255,.95)";
  c.stroke();
  c.beginPath();
  c.ellipse(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.13, -0.7, 0, TAU);
  c.fillStyle = "#fff";
  c.fill();
}

export function splash(c, t, x, y, { n = 14, color = C.accent, seed = 8 } = {}) {
  if (t < 0 || t > 0.9) return;
  const rnd = dice(seed);
  for (let i = 0; i < n; i++) {
    const [px, py] = thrown(t, x + (rnd() - 0.5) * 160, y, (rnd() - 0.5) * 900, -500 - rnd() * 700, 3200);
    disc(c, px, py, (6 + rnd() * 12) * (1 - t), color);
  }
}

/** A line of words on a rounded label. */
export function label(c, text, x, y, { size = 44, color = C.ink, back = "#fff", s = 1, rot = 0, tail = 0, padX = 0.8, padY = 0.52 } = {}) {
  if (s <= 0.01) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.font = `600 ${size}px Film`;
  const w = c.measureText(text).width + size * padX * 2;
  const h = size * (1.1 + padY * 2);
  box(c, -w / 2, -h / 2, w, h, h / 2.4, back);
  if (tail) {
    c.beginPath();
    c.moveTo(tail - 26, h / 2 - 4);
    c.lineTo(tail + 26, h / 2 - 4);
    c.lineTo(tail + 34, h / 2 + 34);
    c.fillStyle = back;
    c.fill();
  }
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 0, size * 0.05);
  c.restore();
}
