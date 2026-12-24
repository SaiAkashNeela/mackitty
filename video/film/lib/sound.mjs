/**
 * The film's sound: the music, low, and small soft noises made here from sine waves and noise
 * (cues.js says what is heard when).
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { FILM } from "../config.js";
import { CUES } from "../cues.js";
import { makeMusic } from "./music.mjs";
import { ROOT, loudness } from "./tools.mjs";

const RATE = 48000;
const TAU = Math.PI * 2;
const fade = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) * decay));
const glide = (t, from, to, d) => {
  // The phase of a tone that slides from one pitch to another within d seconds.
  const k = Math.log(to / from) / d;
  const x = Math.min(t, d);
  return (TAU * from * (Math.exp(k * x) - 1)) / k + TAU * to * Math.max(0, t - d);
};
/** Noise through a filter whose pitch moves. */
const airy = (length, pitch, width, level) => () => {
  let [low, band] = [0, 0];
  return (t, rnd) => {
    const q = t / length;
    if (q > 1) return 0;
    const f = 2 * Math.sin((Math.PI * Math.min(9000, pitch(q))) / RATE);
    low += f * band;
    band += f * ((rnd() * 2 - 1) * 0.9 - low - width * band);
    return band * Math.sin(Math.PI * Math.min(1, q * 1.02)) ** 1.6 * level;
  };
};
const tone = (f) => () => (t) => f(t);
const bell = (hz, decay = 5) => (t) => (Math.sin(TAU * hz * t) + 0.32 * Math.sin(TAU * hz * 2.76 * t) * Math.exp(-t * 9) + 0.2 * Math.sin(TAU * hz * 2 * t)) * fade(t, 0.004, decay) * 0.16;
const run = (notes, step, decay = 5) => (t) => notes.reduce((sum, hz, i) => (t < i * step ? sum : sum + bell(hz, decay)(t - i * step)), 0);

export const SOUNDS = {
  whoosh: [0.5, airy(0.42, (q) => 350 + 2400 * Math.sin(Math.PI * q), 0.7, 0.34)],
  swish: [0.3, airy(0.24, (q) => 900 + 3200 * q, 0.6, 0.24)],
  pop: [0.2, tone((t) => Math.sin(glide(t, 300, 900, 0.06)) * fade(t, 0.004, 34) * 0.42)],
  plop: [0.3, tone((t) => Math.sin(glide(t, 900, 260, 0.09)) * fade(t, 0.004, 22) * 0.34)],
  tap: [0.1, tone((t) => (Math.sin(TAU * 1900 * t) * 0.5 + Math.sin(TAU * 720 * t)) * fade(t, 0.001, 90) * 0.26)],
  tick: [0.1, tone((t) => Math.sin(TAU * 2600 * t) * fade(t, 0.001, 120) * 0.26)],
  thud: [0.4, () => { let l = 0; return (t, rnd) => { l += 0.06 * (rnd() * 2 - 1 - l); return Math.sin(glide(t, 170, 48, 0.12)) * fade(t, 0.004, 13) * 0.6 + l * fade(t, 0.002, 30) * 1.2; }; }],
  boing: [0.5, tone((t) => Math.sin(glide(t, 190, 430, 0.2) + 2.2 * Math.sin(TAU * 17 * t) * Math.exp(-t * 6)) * fade(t, 0.006, 9) * 0.24)],
  key: [0.06, () => (t, rnd) => ((rnd() * 2 - 1) * 0.3 + Math.sin(TAU * 1200 * t)) * fade(t, 0.001, 160) * 0.14],
  buzz: [0.5, tone((t) => (Math.sin(TAU * 148 * t) + 0.5 * Math.sin(TAU * 296 * t)) * (0.65 + 0.35 * Math.sign(Math.sin(TAU * 26 * t))) * fade(t, 0.02, 0) * Math.min(1, Math.max(0, (0.46 - t) * 40)) * 0.2)],
  scrub: [0.25, airy(0.2, (q) => 1500 + 1700 * q, 0.35, 0.3)],
  squeak: [0.7, tone((t) => Math.sin(glide(t, 700, 1500, 0.55) + 0.8 * Math.sin(TAU * 31 * t)) * Math.sin(Math.PI * Math.min(1, t / 0.6)) * 0.07)],
  splash: [0.5, airy(0.4, (q) => 3400 - 2400 * q, 0.5, 0.26)],
  ding: [1.2, tone(bell(1318.5))],
  chime: [1.8, tone(run([783.99, 1046.5, 1318.5], 0.085, 3.4))],
  win: [2.4, tone(run([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.07, 2.6))],
  love: [1.4, tone(run([1046.5, 1318.5], 0.12, 4))],
  boom: [0.7, () => { let l = 0; return (t, rnd) => { l += 0.2 * (rnd() * 2 - 1 - l); return l * fade(t, 0.002, 12) * 0.9 + Math.sin(glide(t, 130, 44, 0.1)) * fade(t, 0.003, 9) * 0.5; }; }],
};

const dice = (seed) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};
function wav(file, left, right, gain) {
  const b = Buffer.alloc(44 + left.length * 4);
  b.write("RIFF", 0); b.writeUInt32LE(36 + left.length * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(left.length * 4, 40);
  const put = (v, at) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * gain)) * 32767), at);
  for (let i = 0; i < left.length; i++) { put(left[i], 44 + i * 4); put(right[i], 46 + i * 4); }
  writeFileSync(file, b);
}


function readMusic(file, n) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(FILM.sound.firstBeat ?? 0), "-i", join(ROOT, file), "-f", "f32le", "-ac", "2", "-ar", String(RATE), "-"], { maxBuffer: 1 << 29 });
  if (r.status) throw new Error(`The music ${file} can't be read: ${r.stderr}`);
  const raw = r.stdout;
  const song = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 8)));
  if (song.length / 2 < n - RATE) console.warn(`The music is ${(n / RATE - song.length / 2 / RATE).toFixed(1)} s shorter than the film`);
  return [0, 1].map((side) => Float32Array.from({ length: n }, (_, i) => song[i * 2 + side] ?? 0));
}

/** A recorded noise of config.js `sound.samples`, used in cues.js by its name. */
function readSample(file) {
  const raw = spawnSync("ffmpeg", ["-v", "error", "-i", join(ROOT, file), "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-"], { maxBuffer: 1 << 28 }).stdout;
  if (!raw?.length) throw new Error(`The noise ${file} can't be read`);
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 4)));
}

/** Writes sound.wav into the work folder at the wished loudness, and returns its path. */
export function makeSound(work) {
  const n = Math.round(FILM.length * RATE);
  const { loudness: wish = -25, music, musicLevel = 0.62, parts } = FILM.sound;
  const sides = music ? readMusic(music, n) : makeMusic(n, RATE, FILM.bpm, parts ?? [[0, "groove"]]);
  for (const s of sides) for (let i = 0; i < n; i++) s[i] *= musicLevel;
  const samples = Object.fromEntries(Object.entries(FILM.sound.samples ?? {}).map(([name, file]) => [name, readSample(file)]));
  CUES.forEach(([at, what, loud = 1, high = 1, where = 0], nr) => {
    if (samples[what]) {
      const x = samples[what];
      const [l, r] = [Math.cos, Math.sin].map((turn) => turn(((where * 0.7 + 1) * Math.PI) / 4) * 1.41);
      for (let i = 0; i < x.length / high - 1; i++) {
        const j = Math.round(at * RATE) + i;
        if (j >= n) break;
        const v = x[Math.floor(i * high)] * loud;
        sides[0][j] += v * l;
        sides[1][j] += v * r;
      }
      return;
    }
    if (!SOUNDS[what]) throw new Error(`No sound called "${what}". There are: ${Object.keys(SOUNDS).join(", ")}`);
    const [d, make] = SOUNDS[what];
    const f = make();
    const rnd = dice(nr + 1);
    const start = Math.round(at * RATE);
    const [l, r] = [Math.cos, Math.sin].map((turn) => turn(((where * 0.7 + 1) * Math.PI) / 4) * 1.41);
    for (let i = 0; i < (d / high) * RATE && start + i < n; i++) {
      const v = f((i / RATE) * high, rnd) * loud * 0.62;
      sides[0][start + i] += v * l;
      sides[1][start + i] += v * r;
    }
  });
  // The last second and a half fades out.
  const tail = Math.min(n, Math.round(1.6 * RATE));
  for (const s of sides) for (let i = n - tail; i < n; i++) s[i] *= ((n - i) / tail) ** 1.5;
  const file = join(work, "sound.wav");
  let most = 0;
  for (const s of sides) for (const v of s) most = Math.max(most, Math.abs(v));
  if (!most) throw new Error("There is no sound at all");
  const first = 0.5 / most;
  wav(file, ...sides, first);
  // Never so loud that it clips, whatever loudness is wished.
  const gain = Math.min(first * 10 ** ((wish - loudness(file).loud) / 20), 0.89 / most);
  wav(file, ...sides, gain);
  const is = loudness(file);
  console.log(`Sound: ${is.loud} LUFS, peak ${is.peak} dBTP`);
  return file;
}
