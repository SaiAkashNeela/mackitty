/**
 * MacKitty in 18 seconds. 120 beats a minute: everything lands on a half second or half of that.
 *
 *  0     A stuffed Mac groans, three paid apps stomp onto the desk. Kitty stares, and does what cats do
 *        with things on a desk: "Nah."
 *  3     She jumps into a very small box: 11 MB, free.
 *  4.5   The real review screen: scan, check every file, clean. A paw presses the button.
 *  7     Eight kinds of junk on two shelves; she runs through them, one every quarter second.
 *  9.5   A paw swipes through the rest: uninstall, memory, menu bar.
 *  11.75 Open source: a magnifying glass over the real code that decides what is never touched.
 *  14.75 The end card. One paid app comes back. It should not have.
 */
import { C, H, W, blinkAt, camera, clamp, cut, dice, ease, hide, hit, iris, key, make, mix, part, put, say, seen, shake, shots, spring, squash, tell, thrown, tint } from "./lib/engine.js";
import { burst, box, confetti, disc, dust, fill, hero, label, onFloor, speedLines, walk } from "./lib/draw.js";
import { arm, junk, kitty, mac } from "./cat.js";

const DESK = 850;
/** A paid app: a proud box with a price tag. */
function paid(c, i, o) {
  const [skin, tag] = [["pro", "PRO $$$"], ["coral", "Subscribe!"], ["blue", "Trial over"]][i];
  hero(c, {
    name: `paid${i}`, skin, shape: "box", h: 170, r: 26, pen: C.ink, ...o,
    over: (k) => {
      k.save();
      k.translate(0, -118);
      k.rotate(-0.06 + i * 0.05);
      k.font = "800 32px Film";
      const w = k.measureText(tag).width + 34;
      box(k, -w / 2 - 6, -36, w + 12, 72, 20, C.ink);
      box(k, -w / 2, -30, w, 60, 15, "#FFD166");
      k.fillStyle = C.ink;
      k.textAlign = "center";
      k.textBaseline = "middle";
      k.fillText(tag, 0, 3);
      k.restore();
    },
  });
}

/* 0 to 3 */
function hook(world, type) {
  const L = {
    full: say(type, "Mac full?", { size: 150, weight: 800, center: true }),
    pay: say(type, "Pay every month?", { size: 116, weight: 800, center: true }),
    nah: say(type, "Nah.", { size: 230, weight: 800, center: true, color: C.accentInk }),
  };
  const EDGE = 1660;
  return {
    from: 0, to: 3.05,
    draw(t, { back: b, front: f, top }) {
      fill(b, "#FFC98F");
      disc(b, 960, 520, 560 + 12 * Math.sin(t * 4), "#FFD9AE");
      const [ax, ay] = shake(t - 1, 9);
      const [bx, by] = shake(t - 2.25, 14);
      camera({ x: ax + bx, y: ay + by });

      // Kitty comes up behind the desk: ears, eyes, and a long look at us.
      const up = ease.over(part(t, 1.25, 0.3));
      const push = ease.in(part(t, 2.12, 0.16));
      const back2 = part(t, 2.12, 0.02) ? 0 : ease.out(part(t, 1.95, 0.15));
      const kx = 846 - 30 * back2 + 60 * push;
      const ky = mix(1010, DESK - 106, up);
      if (t > 1.2) {
        kitty(b, { pose: "peek", x: kx, y: ky, s: 1.2, mood: t < 1.5 ? "wide" : "flat", look: [key(t, [[1.4, 0], [1.45, 1], [1.68, 1], [1.74, 0], [1.95, 0], [2, 1]]), 0], tilt: 0.05 * push });
      }
      // The desk.
      box(b, -100, DESK, EDGE + 100, 400, [0, 26, 0, 0], C.main);
      box(b, -100, DESK, EDGE + 100, 34, [0, 26, 0, 0], "#12B3A4");
      box(b, EDGE - 150, DESK + 120, 60, 400, 0, "#0B7D73");

      // The Mac swells with junk that keeps popping out of it.
      const groan = 0.5 + 0.5 * Math.sin(t * Math.PI * 4 - Math.PI / 2);
      const calm = part(t, 2.3, 0.4);
      const [mx, my] = shake(t % 0.5, 5, 9);
      mac(f, { x: 390 + mx * (1 - calm), y: DESK + my * 0, s: 1.02, t, swell: groan * (1 - 0.5 * calm), sy: 1 + 0.03 * groan });
      const rnd = dice(4);
      for (let i = 0; i < 9; i++) {
        const at = 0.06 + i * 0.25;
        const q = t - at;
        const [vx, vy] = [(rnd() - 0.6) * 900, -650 - rnd() * 380];
        const r = 34 + rnd() * 24;
        const color = ["#8B7E99", "#C58F6A", "#7C93A8"][i % 3];
        if (q > 0 && q < 1.5) {
          const [x, y] = thrown(q, 390, DESK - 380, vx, vy, 3000);
          junk(f, { x, y, r, color, t, seed: 20 + i, rot: q * 4 * (i % 2 ? 1 : -1), s: clamp(q / 0.08), mood: "shock" });
        }
      }

      // Three paid apps land in a row, very pleased with themselves, until the paw comes.
      const rest = [1105, 1328, 1548];
      const pushed = [2.2, 2.27, 2.34];
      for (const i of [2, 1, 0]) {
        const land = 0.5 + i * 0.25;
        if (t < land - 0.3) continue;
        const S = 0.98;
        const q = t - pushed[i];
        const sq = squash(t - land, 0.28);
        let [x, y, rot] = [rest[i], t < land ? mix(-300, onFloor(DESK, S), ease.fall(part(t, land - 0.3, 0.3))) : onFloor(DESK, S, sq.sy), 0];
        if (q > 0) {
          // Along the desk, and over its edge.
          const slide = 2300 * q;
          const over = (rest[i] + slide - EDGE) / 2300;
          x = rest[i] + slide;
          if (over > 0) [x, y, rot] = [EDGE + 900 * over, y + 2600 * over * over * 1.6, over * 7];
          else rot = -0.22 * clamp(q * 14);
        }
        const strut = t > 1.25 && q < 0 ? Math.max(0, Math.sin(t * Math.PI * 4 + i)) : 0;
        paid(f, i, { x, y, rot, s: S, ...(t > land ? sq : { sx: 0.9, sy: 1.12 }), mood: q > -0.1 ? "shock" : t > 1.45 && i === 0 ? "worried" : "proud", look: [q > -0.6 && i === 0 ? -1 : -0.2, t < 1.5 ? -0.2 : 0], feet: q > 0 ? [[-60, 110], [70, 120]] : [[-34, 128], [44, 128 - 14 * strut]], hands: q > 0 ? [[-150, -90], [150, -90]] : [[-128, 20], [128, 20]] });
        dust(f, t - land, rest[i], DESK, { size: 1.1, n: 8, color: "#fff", seed: 5 + i });
      }
      // The paw.
      if (t > 1.95) {
        const away = ease.both(part(t, 2.5, 0.2));
        const px = mix(mix(900, 860, back2), 1500, push);
        arm(f, [kx + 60, DESK + 6], [mix(px, 940, away), mix(DESK - 110, DESK - 20, away)], { w: 66, bend: 26, claws: push });
        burst(top, t - 2.2, 1040, DESK - 120, { r: 90, len: 170, n: 14, color: "#fff", width: 18 });
      }
      tell(L.full, t, -0.2, 1.98, { x: 400, y: 170, how: "slam", leave: "cut" });
      tell(L.pay, t, 1, 1.98, { x: 1330, y: 170, how: "pop", leave: "cut" });
      tell(L.nah, t, 2.2, 3.1, { x: 1290, y: 270, how: "slam", rz: -4, leave: "cut" });
      iris(top, t, 2.7, 0.33, kx, ky, C.main);
    },
  };
}

/* 3 to 4.5 */
function tiny(world, type) {
  const L = {
    name: say(type, "Meet MacKitty.", { size: 124, weight: 800, color: "#fff" }),
    mb: say(type, "Just 11 MB.", { size: 176, weight: 800, color: "#FFD166" }),
  };
  const [X, F] = [1420, 900];
  return {
    from: 3, to: 4.55,
    draw(t, { back: b, front: f, top }) {
      fill(b, C.main);
      disc(b, X, 560, 470 + 14 * Math.sin(t * 4), "#17A79A");
      box(b, -100, F, W + 200, 300, 0, "#0B7D73");
      const land = 3.5;
      const sq = squash(t - land, 0.26);
      const [sx, sy] = shake(t - land, 14);
      camera({ x: sx, y: sy });
      const [bw, bh] = [330 * sq.sx, 200 * sq.sy];
      // The back of the box, the cat, the front of the box: if it fits, she sits.
      box(f, X - bw / 2, F - bh, bw, 60, 10, "#8A5A33");
      const y = t < land ? mix(-340, F - 20, ease.fall(part(t, 3.02, 0.48))) : F - 20;
      kitty(f, { x: X, y: y + (t > land ? 60 * hit(t - land, 3, 8) : 0), s: 1.32, ...(t < land ? { sx: 0.88, sy: 1.14 } : { sx: 1 + (sq.sx - 1) * 0.6, sy: 1 - (sq.sx - 1) * 0.6 }), t, mood: t < land ? "wow" : t < 3.95 ? "flat" : "lick", tilt: t > 3.95 ? 0.14 * Math.sin((t - 3.95) * 8) : 0 });
      const flap = 1 + 0.9 * hit(t - land, 3, 6);
      for (const w of [-1, 1]) {
        f.save();
        f.translate(X + (w * bw) / 2, F - bh);
        f.rotate(w * (0.55 * flap));
        f.scale(w, 1);
        box(f, -8, -8, 126, 34, 8, C.ink);
        box(f, 0, 0, 110, 18, 4, "#E0AA74");
        f.restore();
      }
      box(f, X - bw / 2 - 9, F - bh - 9, bw + 18, bh + 18, 16, C.ink);
      box(f, X - bw / 2, F - bh, bw, bh, 9, "#D0945A");
      box(f, X - 32, F - bh, 64, bh, 0, "#E0AA74");
      dust(f, t - land, X, F, { size: 2.2, n: 16 });
      label(f, "11 MB", X, F - bh / 2, { size: 76, back: "#fff", rot: -0.04 });
      burst(top, t - land, X, F - 60, { r: 280, len: 160, n: 16, color: "#FFD166", width: 14 });
      tell(L.name, t, 2.96, 4.7, { x: 110, y: 400, how: "pop", leave: "cut", step: 0.012 });
      tell(L.mb, t, 3.5, 4.7, { x: 106, y: 570, how: "slam", leave: "cut" });
      const p = ease.over(part(t, 3.75, 0.2));
      label(f, "Free download. No subscription.", 515, 740, { size: 52, s: p, back: "#fff", rot: -0.02 });
      iris(top, t, 4.24, 0.3, X, 480, C.cream);
    },
  };
}

/** A window of the app as it is, with its round corners. */
function appWindow(world, name, w) {
  const h = Math.round((w * shots[name].h) / shots[name].w);
  const n = make(world, "o", w, h, `<img decoding="sync" src="/shots/${shots[name].file}" style="width:${w}px;height:${h}px;border-radius:22px;display:block;background:#fff;box-shadow:0 0 0 2px rgba(22,24,31,.16)" alt="">`);
  n.cast = [[[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]]];
  return n;
}

/* 4.5 to 7 */
function clean(world, type) {
  const WW = 1300;
  const k = WW / 1120;
  const win = appWindow(world, "review", WW);
  const M = shots.review.marks;
  const rows = [0, 1, 2].map((i) => cut(world, "review", M[`row${i}`]));
  const button = cut(world, "review", M.clean);
  button.style.borderRadius = "9px";
  rows.forEach((r) => (r.style.borderRadius = "12px"));
  const L = {
    scan: say(type, "Scan.", { size: 150, weight: 800, center: true }),
    check: say(type, "See every file.", { size: 150, weight: 800, center: true }),
    clean: say(type, "Clean!", { size: 150, weight: 800, center: true, color: C.main }),
    gb: say(type, "29 GB back.", { size: 230, weight: 800, center: true, color: C.main }),
  };
  const [X, Y] = [960, 690];
  const at = (m) => [X + (m.x + m.w / 2 - 560) * k, Y + (m.y + m.h / 2 - 383) * k];
  const PRESS = 6;
  return {
    from: 4.5, to: 7.05,
    draw(t, { back: b, front: f, top }) {
      fill(b, C.cream);
      disc(b, 260, 300, 320 + 10 * Math.sin(t * 3), "#FDE3CC");
      disc(b, 1680, 800, 380 + 10 * Math.cos(t * 3), C.soft);
      const inn = spring(t - 4.45, 1.5, 7);
      const gone = t - PRESS - 0.12;
      const [sx, sy] = shake(t - PRESS, 14);
      camera({ x: sx, y: sy });
      const drop = gone > 0 ? 2600 * gone * gone : 0;
      put(win, { x: X, y: mix(1500, Y, inn) + drop, rx: 10 * (1 - inn), rz: gone > 0 ? 9 * gone : 0, s: 1 - 0.03 * hit(t - PRESS, 4, 9) * (t > PRESS) });
      // A light runs down the list: the scan.
      const scan = part(t, 4.62, 0.45);
      if (scan > 0 && scan < 1) {
        const y = mix(Y - 300, Y + 380, scan);
        const g = f.createLinearGradient(0, y - 130, 0, y);
        g.addColorStop(0, tint(C.main, 0));
        g.addColorStop(1, tint(C.main, 0.35));
        f.fillStyle = g;
        f.fillRect(X - WW / 2, y - 130, WW, 130);
        box(f, X - WW / 2 - 14, y - 5, WW + 28, 10, 5, C.main);
        seen("scan", X, y, 10);
      }
      // Each row comes towards us, and all of them leave at once.
      rows.forEach((n, i) => {
        const [x, y] = at(M[`row${i}`]);
        const from = 5 + i * 0.25;
        if (t < from) return hide(n);
        const e = spring(t - from, 1.8, 7.5);
        const p = { x: mix(x, 960, e), y: mix(y, 420 + i * 162, e), z: 60 + i * 50, s: mix(k, 1.5, e), rz: (i - 1) * 1.4 * e };
        if (gone > 0) {
          const [gx, gy] = thrown(gone, p.x, p.y, (i % 2 ? -1 : 1) * (1500 + i * 300), -1500 + i * 250, 3400);
          Object.assign(p, { x: gx, y: gy, rz: p.rz + (i % 2 ? -1 : 1) * 460 * gone });
        }
        put(n, p);
      });
      // The button, big enough to be pressed by a paw.
      const [bx, by] = at(M.clean);
      const e = spring(t - 5.65, 1.8, 7);
      const pressed = clamp(1 - Math.abs(t - PRESS - 0.03) / 0.09);
      if (t > 5.65 && t < 6.35) put(button, { x: mix(bx, 1330, e), y: mix(by, 930, e) + (gone > 0 ? 4200 * gone * gone : 0), z: 240, s: mix(k, 3, e) * (1 - 0.12 * pressed), rz: -3 * e });
      const reach = ease.out(part(t, 5.72, 0.28)) - ease.in(part(t, 6.12, 0.25));
      if (reach > 0) arm(top, [2150, 1330], [mix(2150, 1560, reach), mix(1330, 965, reach) - 60 * (1 - part(t, 5.88, 0.12)) * reach], { w: 118, bend: -60 });
      burst(top, t - PRESS, 1400, 930, { r: 190, len: 200, n: 18, color: C.accent, width: 18 });

      tell(L.scan, t, 4.62, 5, { x: W / 2, y: 130, how: "slam", leave: "cut" });
      tell(L.check, t, 5, 5.98, { x: W / 2, y: 130, how: "pop", leave: "cut", step: 0.012 });
      tell(L.clean, t, 6, 6.24, { x: W / 2, y: 130, how: "slam", leave: "cut" });
      tell(L.gb, t, 6.25, 7.1, { x: W / 2, y: 390, how: "slam", leave: "cut" });
      confetti(b, t - 6.05, 960, 820, { n: 120, seed: 7, up: 2300, out: 1900 });
      if (t > 6.2) {
        const y = mix(1500, 1070, ease.over(part(t, 6.2, 0.28)));
        kitty(f, { x: 960, y, s: 1.25, t, mood: "lick", tilt: 0.12 * Math.sin(t * Math.PI * 4) });
      }
      iris(top, t, 6.76, 0.28, 960, 760, "#BFEDE2");
    },
  };
}

/* 7 to 9.5 */
const JUNK = [["Browser caches", "#8B7E99"], ["App caches", "#C58F6A"], ["Xcode leftovers", "#6E8FB5"], ["Old simulators", "#A9789B"], ["node_modules", "#7E9A6B"], ["Docker images", "#5F9DB8"], ["Old logs", "#B58A5C"], ["Trash", "#8A8F9C"]];
function shelves(world, type) {
  const L = { eats: say(type, "Sweeps out the junk", { size: 118, weight: 800, center: true }) };
  const YS = [590, 1000];
  const spot = (i) => [i < 4 ? 330 + i * 420 : 1590 - (i - 4) * 420, YS[i < 4 ? 0 : 1]];
  const when = (i) => (i < 4 ? 7.75 + i * 0.1875 : 8.6 + (i - 4) * 0.1875);
  return {
    from: 7, to: 9.55,
    draw(t, { back: b, front: f, top }) {
      fill(b, "#BFEDE2");
      disc(b, 960, 600, 640 + 12 * Math.sin(t * 3), "#CFF3EA");
      const hits = JUNK.map((_, i) => when(i));
      const last = hits.filter((h) => h <= t).at(-1) ?? -9;
      const [sx, sy] = shake(t - last, 8, 12);
      camera({ x: sx, y: sy });
      for (const [k, y] of YS.entries()) {
        const w = ease.out(part(t, 6.95 + k * 0.08, 0.3)) * 1760;
        box(b, 960 - w / 2, y, w, 34, 17, C.main);
        box(b, 960 - w / 2, y, w, 12, 6, "#12B3A4");
      }
      JUNK.forEach(([name, color], i) => {
        const [x, y] = spot(i);
        const pop = spring(t - 7.02 - i * 0.05, 1.9, 7.5);
        const q = t - when(i);
        const o = { r: 78, color, t, seed: 40 + i };
        if (q <= 0) {
          const scared = t > when(i) - 0.3;
          junk(f, { x: x + (scared ? 5 * Math.sin(t * 90) : 0), y: y - 82 - 6 * Math.abs(Math.sin(t * 6 + i)), s: pop, mood: scared ? "shock" : "smug", ...o });
          if (pop > 0) label(f, name, x, y - 218, { size: 42, s: pop, back: "#fff", rot: (i % 2 ? 1 : -1) * 0.025 });
        } else if (q < 1) {
          const way = i < 4 ? 1 : -1;
          const [gx, gy] = thrown(q, x, y - 82, way * (900 + (i % 3) * 300), i < 4 ? -1200 : -1650, 3600);
          junk(f, { x: gx, y: gy, mood: "shock", rot: way * q * 14, ...o, name: `fly${i}` });
          if (q < 0.2) label(f, name, x, y - 218 - 160 * q, { size: 42, s: 1 - ease.in(q / 0.2), back: "#fff", rot: way * q * 3 });
        }
        burst(top, q, x, y - 90, { r: 70, len: 120, n: 10, color: "#fff", width: 14, d: 0.3 });
      });
      // She runs along the upper shelf, and back along the lower one.
      const V = 420 / 0.1875;
      const one = t < 8.42;
      const x = one ? spot(0)[0] - 150 + (t - when(0)) * V : spot(4)[0] + 150 - (t - when(4)) * V;
      const y = YS[one ? 0 : 1];
      if (x > -500 && x < W + 500) {
        speedLines(b, one ? t : -t, { n: 9, color: "rgba(255,255,255,.75)", y0: y - 220, y1: y - 20, seed: one ? 3 : 8 });
        kitty(f, { pose: "run", x, y, q: t * 5, s: 0.98, mood: "wide", look: [1, 0], flip: !one, reach: Math.abs(((t - when(0)) / 0.1875 + 8) % 1 - 0.5) > 0.25 ? [250, -30] : null, claws: 1 });
      }
      tell(L.eats, t, 7.06, 9.4, { x: W / 2, y: 130, how: "pop", leave: "cut", step: 0.012 });
      iris(top, t, 9.24, 0.28, 330, 900, "#FFD9AE");
    },
  };
}

/* 9.5 to 11.75 */
function more(world, type) {
  const WW = 1080;
  const ws = [appWindow(world, "apps", WW), appWindow(world, "speed", WW)];
  const T = shots.tray;
  const TH = 800;
  const TW = Math.round((TH * T.w) / T.h);
  const tray = make(world, "o", TW, TH, `<img decoding="sync" src="/shots/${T.file}" style="width:${TW}px;height:${TH}px;border-radius:24px;display:block;box-shadow:0 0 0 2px rgba(22,24,31,.16)" alt="">`);
  tray.cast = [[[-TW / 2, -TH / 2, 0], [TW / 2, -TH / 2, 0], [TW / 2, TH / 2, 0], [-TW / 2, TH / 2, 0]]];
  const things = [...ws, tray];
  const lines = [["Uninstall", "every crumb."], ["Catch the", "memory hogs."], ["Lives in your", "menu bar."]].map(([a, c]) => [say(type, a, { size: 94, weight: 800 }), say(type, c, { size: 94, weight: 800, color: C.accentInk })]);
  const START = [9.5, 10.25, 11, 11.75];
  const X = 1360;
  return {
    from: 9.5, to: 11.8,
    draw(t, { back: b, front: f, top }) {
      const n = t < 10.25 ? 0 : t < 11 ? 1 : 2;
      fill(b, "#FFD9AE");
      disc(b, X, 540, 520 + 12 * Math.sin(t * 3), "#FFE8CE");
      things.forEach((w, i) => {
        const s0 = START[i];
        const out = t - START[i + 1] + 0.08;
        if (t < s0 - 0.1 || out > 0.4) return;
        const e = spring(t - s0 + 0.1, 1.6, 8);
        const p = { x: X, y: mix(1700, 560, e) + 5 * Math.sin(t * 3), z: i * 40, rz: mix(10, i % 2 ? 2 : -2, e), ry: -10, s: 1 };
        if (out > 0 && i < 2) Object.assign(p, { x: p.x + 7000 * out * out + 1800 * out, rz: p.rz + 90 * out, y: p.y - 900 * out });
        put(w, p);
      });
      lines.forEach(([a, c], i) => {
        const end = START[i + 1] - 0.03;
        tell(a, t, START[i] + 0.02, end, { x: 90, y: 300, how: "side", leave: "cut" });
        tell(c, t, START[i] + 0.12, end, { x: 90, y: 425, how: "side", leave: "cut" });
      });
      // She keeps watching what goes by.
      const y = mix(1500, 1040, ease.over(part(t, 9.55, 0.3)));
      // Her paw swipes one away for the next.
      let reach = null;
      for (const at of [10.25, 11]) {
        const q = part(t, at - 0.24, 0.44);
        if (q > 0 && q < 1) reach = q < 0.75 ? [mix(90, 1420, ease.both(q / 0.75)), -170 - 330 * Math.sin((Math.PI * q) / 0.9)] : [mix(1420, 90, (q - 0.75) / 0.25), -340 + 700 * (q - 0.75)];
      }
      kitty(f, { x: 330, y, s: 1.12, t, mood: n === 0 ? "wide" : n === 1 ? "wow" : "happy", look: [1, -0.4], blink: blinkAt(t), tilt: 0.1 * Math.sin(t * Math.PI * 2), sy: 1 - 0.03 * Math.abs(Math.sin(t * Math.PI * 2)), reach, claws: 1 });
      iris(top, t, 11.52, 0.26, X, 560, C.main);
    },
  };
}

/* 11.75 to 14.75 */
document.fonts.add(await new FontFace("Code", "url(/node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2)").load());
// Sources/MacKitty/Services/NativeCleanerService.swift, word for word from line 169.
const SWIFT = String.raw`/// Children of a target that must never be touched. For the catch-all
/// "Other App Caches" this also protects Apple's own caches (iCloud, CloudKit…)
/// and the caches of apps that are running right now.
func protectedNames(in url: URL, for spec: TargetSpec) -> Set<String> {
    var names = spec.excludedSubpaths
    let children = (try? fileManager.contentsOfDirectory(atPath: url.path)) ?? []
    if !spec.onlySubpaths.isEmpty {
        names.formUnion(children.filter { !spec.onlySubpaths.contains($0) })
    }
    guard spec.id == "application-cache" else { return names }
    let running = Set(NSWorkspace.shared.runningApplications.compactMap { $0.bundleIdentifier?.lowercased() })
    for child in children {
        let lower = child.lowercased()
        if lower.hasPrefix("com.apple.") || running.contains(lower) {
            names.insert(child)
        }
    }
    return names
}`.split("\n");
function open(world, type) {
  const L = {
    open: say(type, "Open", { size: 190, weight: 800, color: "#fff" }),
    source: say(type, "source.", { size: 190, weight: 800, color: "#fff" }),
    read: say(type, "Read every line.", { size: 84, weight: 800, color: "#FFD166" }),
  };
  const PROOF = ["MIT License", "No tracking", "Notarized by Apple"];
  const [WX, WY, WW, WH] = [850, 80, 1010, 770];
  const [CX, CY, SIZE, STEP] = [WX + 92, WY + 160, 20, 31];
  const line = (c, i, x, y, k) => {
    c.font = `500 ${SIZE * k}px Code`;
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillStyle = "#A3A8B4";
    c.fillText(String(169 + i), x - 72 * k, y);
    const text = SWIFT[i];
    c.fillStyle = text.startsWith("///") ? C.main : "#2B2F3A";
    c.fillText(text, x, y);
  };
  return {
    from: 11.75, to: 14.8,
    draw(t, { back: b, front: f, top }) {
      fill(b, C.main);
      disc(b, 1390, 520, 560 + 12 * Math.sin(t * 4), "#17A79A");
      const [sx, sy] = shake(t - 12, 12);
      camera({ x: sx, y: sy });
      // The code as it is on GitHub.
      const up = 1300 * (1 - spring(t - 11.8, 1.5, 8));
      f.save();
      f.translate(0, up);
      box(f, WX - 9, WY - 9, WW + 18, WH + 18, 34, C.ink);
      f.beginPath();
      f.roundRect(WX, WY, WW, WH, 26);
      f.clip();
      f.fillStyle = "#fff";
      f.fillRect(WX, WY, WW, WH);
      f.fillStyle = "#EEF1F4";
      f.fillRect(WX, WY, WW, 92);
      ["#FF6159", "#FFBD2E", "#28C941"].forEach((k, i) => disc(f, WX + 42 + i * 34, WY + 46, 11, k));
      box(f, WX + 160, WY + 18, 720, 56, 28, "#fff");
      f.font = "600 31px Film";
      f.textBaseline = "middle";
      f.textAlign = "center";
      f.fillStyle = C.ink;
      f.fillText("github.com/SaiAkashNeela/mackitty", WX + 520, WY + 47);
      const mark = ease.both(part(t, 12.95, 0.4));
      if (mark) box(f, CX - 6, CY - 17, (52 * 12 + 12) * mark, 35, 6, "#FFE9A8");
      SWIFT.forEach((_, i) => line(f, i, CX, CY + i * STEP, 1));
      f.restore();
      // Her paw brings the glass and moves it along the line that matters.
      const inn = ease.out(part(t, 12.3, 0.35));
      const q = ease.both(part(t, 12.7, 1.15));
      const gone = ease.in(part(t, 14.05, 0.25));
      const [gx, gy] = [mix(700, mix(CX + 90, CX + 520, q), inn) - 420 * gone, mix(1000, CY + 108 + 8 * Math.sin(t * 5), inn) + 700 * gone];
      const R = 164;
      const cat = [330, mix(1500, 1040, ease.over(part(t, 11.95, 0.3)))];
      const hold = [gx - 20, gy + R + 108];
      kitty(f, { x: cat[0], y: cat[1], s: 1.12, t, mood: t > 13.9 ? "happy" : "wide", look: [0.9, -0.6], blink: blinkAt(t), tilt: 0.08 * Math.sin(t * Math.PI * 2), reach: inn > 0 && gone < 1 ? [(hold[0] - cat[0]) / 1.12, (hold[1] - cat[1]) / 1.12] : null });
      if (inn > 0 && gone < 1) {
        const K = 1.7;
        f.save();
        f.lineCap = "round";
        for (const [w, color] of [[50, C.ink], [32, C.accent]]) {
          f.lineWidth = w;
          f.strokeStyle = color;
          f.beginPath();
          f.moveTo(gx - 2, gy + R + 14);
          f.lineTo(gx - 22, gy + R + 96);
          f.stroke();
        }
        disc(f, gx, gy, R + 23, C.ink);
        disc(f, gx, gy, R + 15, "#E8EBF0");
        f.beginPath();
        f.arc(gx, gy, R, 0, Math.PI * 2);
        f.clip();
        f.fillStyle = "#fff";
        f.fillRect(gx - R, gy - R, R * 2, R * 2);
        // What is under its middle, twice as big.
        const at = (x, y) => [gx + (x - gx) * K, gy + (y - CY - 14) * K];
        const [hx, hy] = at(CX - 6, CY - 17);
        if (mark) box(f, hx, hy, (52 * 12 + 12) * mark * K, 35 * K, 8, "#FFE9A8");
        SWIFT.slice(0, 7).forEach((_, i) => line(f, i, ...at(CX, CY + i * STEP), K));
        f.lineWidth = 12;
        f.strokeStyle = "rgba(255,255,255,.8)";
        f.beginPath();
        f.arc(gx, gy, R - 18, Math.PI * 1.08, Math.PI * 1.4);
        f.stroke();
        f.restore();
        // The paw again, in front of the handle.
        arm(f, [hold[0] - 4, hold[1] - 2], hold, { w: 51, bend: 0 });
      }
      tell(L.open, t, 11.95, 14.9, { x: 80, y: 150, how: "slam", leave: "cut" });
      tell(L.source, t, 12.1, 14.9, { x: 80, y: 325, how: "slam", leave: "cut" });
      tell(L.read, t, 12.5, 14.9, { x: 86, y: 475, how: "pop", leave: "cut", step: 0.012 });
      // Three more reasons, stamped one after the other.
      top.font = "700 40px Film";
      const ws = PROOF.map((p) => top.measureText(p).width + 112);
      PROOF.forEach((text, i) => {
        const at = 13.25 + i * 0.25;
        const s = t < at ? 0 : 1 + 0.5 * (1 - ease.out(part(t, at, 0.14)));
        const w = ws[i];
        const x = 1870 - ws.slice(i).reduce((a, n) => a + n, 0) - 22 * (2 - i) + w / 2;
        if (!s) return;
        top.save();
        top.translate(x, 960);
        top.rotate([-0.03, 0.02, -0.02][i]);
        top.scale(s, s);
        top.font = "700 40px Film";
        box(top, -w / 2 - 7, -49, w + 14, 98, 49, C.ink);
        box(top, -w / 2, -42, w, 84, 42, "#fff");
        disc(top, -w / 2 + 43, 0, 26, C.good);
        top.strokeStyle = "#fff";
        top.lineWidth = 7;
        top.lineCap = top.lineJoin = "round";
        top.beginPath();
        top.moveTo(-w / 2 + 32, 1);
        top.lineTo(-w / 2 + 40, 9);
        top.lineTo(-w / 2 + 55, -9);
        top.stroke();
        top.fillStyle = C.ink;
        top.textAlign = "left";
        top.textBaseline = "middle";
        top.fillText(text, -w / 2 + 82, 2);
        top.restore();
        burst(top, t - at, x, 960, { r: 130, len: 60, n: 12, color: "#FFD166", width: 10, d: 0.3 });
      });
      iris(top, t, 14.5, 0.28, 330, 780, C.cream);
    },
  };
}

/* 14.75 to 18 */
function end(world, type) {
  const logo = make(type, "o", 214, 214, `<img src="/shots/logo.png" style="width:256px;height:256px;margin:-21px;display:block" alt="">`);
  const L = {
    name: say(type, "MacKitty", { size: 150, weight: 800 }),
    line: say(type, "The only Mac cleaner you need.", { size: 62, weight: 700, color: "#3E434F", center: true }),
    web: say(type, "mackitty.com", { size: 140, weight: 800, color: C.main, center: true }),
  };
  const PILLS = ["Free", "Open source", "11 MB", "No subscription", "No tracking"];
  const TABLE = 975;
  const SHOVE = 16.5;
  return {
    from: 14.75, to: 19,
    draw(t, { back: b, front: f, top }) {
      const q = t - 14.75;
      fill(b, C.cream);
      disc(b, 960, 420, 620 + 12 * Math.sin(t * 2), C.soft);
      box(b, -100, TABLE, 1760, 300, [0, 26, 0, 0], C.main);
      box(b, -100, TABLE, 1760, 24, [0, 26, 0, 0], "#12B3A4");
      const [sx, sy] = shake(t - SHOVE, 10);
      camera({ x: sx, y: sy });
      put(logo, { x: 590, y: 160, s: spring(q + 0.08, 1.8, 7), rz: 20 * (1 - spring(q, 1.6, 6)), ax: null });
      tell(L.name, t, 14.85, 99, { x: 722, y: 162, how: "pop", step: 0.012 });
      tell(L.line, t, 15, 99, { x: W / 2, y: 315, how: "pop", step: 0.006 });
      tell(L.web, t, 15.25, 99, { x: W / 2, y: 442, how: "slam" });
      f.font = "600 46px Film";
      const ws = PILLS.map((p) => f.measureText(p).width + 74);
      let x = 960 - (ws.reduce((a, w) => a + w, 0) + 24 * (PILLS.length - 1)) / 2;
      PILLS.forEach((p, i) => {
        label(f, p, x + ws[i] / 2, 580, { size: 46, s: ease.over(part(t, 15.5 + i * 0.09, 0.22)), back: i < 2 ? "#FFD166" : "#fff" });
        x += ws[i] + 24;
      });
      for (const w of [-1, 1]) confetti(b, t - 15.25, 960 + w * 860, H + 40, { n: 50, seed: 15 + w, up: 2100, out: 380, d: 2.4 });

      // One more try. She doesn't even look.
      const push = ease.in(part(t, SHOVE - 0.12, 0.14));
      const back2 = push ? 0 : ease.out(part(t, SHOVE - 0.3, 0.16));
      const rest = 1 - ease.both(part(t, SHOVE + 0.2, 0.25));
      const kx = 1130;
      const inn = ease.over(part(t, 14.95, 0.3));
      const g = t - SHOVE;
      const bx0 = 1500;
      if (t > 15.7) {
        const come = part(t, 15.7, 0.5);
        let [x1, y1, rot] = [mix(2150, bx0, ease.out(come)), onFloor(TABLE, 0.72), 0];
        if (g > 0) {
          x1 = bx0 + 1700 * g;
          const over = (x1 - 1650) / 1700;
          if (over > 0) [x1, y1, rot] = [1650 + 700 * over, y1 + 3600 * over * over, over * 8];
          else rot = -0.2;
        }
        if (y1 < H + 300) paid(f, 0, { x: x1, y: y1, rot, s: 0.72, mood: g > -0.12 ? "shock" : "proud", look: [-1, 0], feet: come < 1 ? walk(-t * 4) : g > 0 ? [[-60, 110], [70, 120]] : undefined, hands: g > 0 ? [[-150, -90], [150, -90]] : [[-128, 20], [128, 20 - 30 * Math.max(0, Math.sin(t * 17))]] });
      }
      const reach = t > SHOVE - 0.3 && rest > 0 ? [mix(mix(95, 70, back2), 285, push * rest), mix(-60, -110, rest)] : null;
      kitty(f, { x: kx, y: mix(1500, TABLE, inn), s: 0.82, t, mood: t < 15.7 ? "happy" : t < 17 ? "flat" : "lick", look: [t < SHOVE - 0.4 && t > 15.9 ? 1 : 0, 0], tilt: t > 17 ? 0.12 * Math.sin((t - 17) * 7) : 0, reach, claws: push * rest });
      burst(top, g, 1430, TABLE - 100, { r: 60, len: 130, n: 12, color: C.accent, width: 17 });
      f.globalAlpha = 1;
      if (q < 0.1) { top.globalAlpha = 1 - q / 0.1; fill(top, C.cream); top.globalAlpha = 1; }
    },
  };
}

export const SCENES = [hook, tiny, clean, shelves, more, open, end];
