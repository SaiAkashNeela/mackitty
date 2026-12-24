/**
 * Light, bouncy music made here from sine waves, for films without a music file: marimba, plucked
 * chords, bass, snaps and a shaker over C, A minor, F, G. Always the same, free, and on the beat.
 */
const TAU = Math.PI * 2;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];
/** Steps of an eighth in a bar of the tune: notes of the scale C D E G A, or nothing. */
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88];
const TUNES = [
  [2, null, 3, null, 4, 3, null, 2], [0, null, 2, 3, null, 2, 0, null], [4, null, 4, 5, null, 4, 3, null], [3, null, 1, null, 2, 1, null, 3],
  [2, 3, null, 5, null, 4, 3, null], [4, null, 3, null, 2, null, 0, 2], [5, null, 4, 3, null, 4, null, 2], [1, null, 3, null, 4, null, 5, null],
];
/** Who plays in each part, and how loud. */
const PARTS = {
  sparse: { pluck: 0.8, snap: 0.6 },
  groove: { tune: 0.8, pluck: 0.7, bass: 1, snap: 0.8, shaker: 0.6 },
  full: { tune: 1, high: 0.4, pluck: 0.8, bass: 1.1, snap: 1, shaker: 0.9 },
  tiptoe: { bass: 0.7, wood: 0.8 },
  warm: { tune: 0.6, soft: 1, bass: 0.6 },
  end: {},
};

export function makeMusic(n, rate, bpm, parts) {
  const sides = [new Float32Array(n), new Float32Array(n)];
  const eighth = 30 / bpm;
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const add = (at, seconds, loud, where, f) => {
    const start = Math.round(at * rate);
    const [l, r] = [Math.cos(((where + 1) * Math.PI) / 4) * loud, Math.sin(((where + 1) * Math.PI) / 4) * loud];
    for (let i = 0; i < seconds * rate && start + i < n; i++) {
      const v = f(i / rate) * Math.min(1, i / 60);
      sides[0][start + i] += v * l;
      sides[1][start + i] += v * r;
    }
  };
  const marimba = (at, note, loud, where = 0.2) => add(at, 0.9, 0.2 * loud, where, (t) => (Math.sin(TAU * hz(note) * t) * Math.exp(-6 * t) + 0.22 * Math.sin(TAU * hz(note) * 3.98 * t) * Math.exp(-22 * t)));
  const pluck = (at, note, loud, where = -0.3) => add(at, 0.5, 0.09 * loud, where, (t) => [1, 2, 3, 4].reduce((sum, k) => sum + (Math.sin(TAU * hz(note) * k * t) / k) * Math.exp(-(7 + 5 * k) * t), 0));
  const soft = (at, note, loud, seconds) => add(at, seconds, 0.05 * loud, 0, (t) => Math.sin(TAU * hz(note) * t) * Math.min(1, t * 5) * Math.min(1, (seconds - t) * 4) * (1 + 0.1 * Math.sin(TAU * 4.5 * t)));
  const bass = (at, note, loud) => add(at, 0.45, 0.3 * loud, 0, (t) => (Math.sin(TAU * hz(note) * t) + 0.3 * Math.sin(TAU * hz(note) * 2 * t)) * Math.exp(-5 * t));
  const noise = (width) => {
    let [low, band] = [0, 0];
    return (hzNow) => {
      const f = 2 * Math.sin((Math.PI * hzNow) / rate);
      low += f * band;
      band += f * (rnd() - low - width * band);
      return band;
    };
  };
  const snap = (at, loud) => { const air = noise(0.5); add(at, 0.12, 0.28 * loud, 0.15, (t) => air(2300) * Math.exp(-55 * t)); };
  const shake = (at, loud) => { const air = noise(0.9); add(at, 0.06, 0.09 * loud, 0.4, (t) => air(7000) * Math.exp(-70 * t)); };
  const wood = (at, note, loud) => add(at, 0.1, 0.13 * loud, -0.2, (t) => Math.sin(TAU * hz(note) * t) * Math.exp(-55 * t));

  let ended = false;
  for (let k = 0; k * eighth < n / rate; k++) {
    const at = k * eighth;
    const [, name] = parts.findLast(([from]) => from <= at + 1e-6) ?? parts[0];
    const p = PARTS[name];
    if (!p) throw new Error(`No music part called "${name}". There are: ${Object.keys(PARTS).join(", ")}`);
    const bar = Math.floor(k / 8);
    const step = k % 8;
    const chord = CHORDS[bar % 4];
    if (name === "end") {
      // One last chord that rings, once.
      if (!ended) {
        [36, 48, 55, 60, 64, 67, 72].forEach((note, i) => add(at + i * 0.03, 4.5, 0.11, (i - 3) / 8, (t) => Math.sin(TAU * hz(note) * t) * Math.exp(-0.9 * t) + 0.15 * Math.sin(TAU * hz(note) * 4 * t) * Math.exp(-9 * t)));
        ended = true;
      }
      continue;
    }
    ended = false;
    const tune = TUNES[bar % 8][step];
    if (p.tune && tune !== null) marimba(at, SCALE[tune], p.tune);
    if (p.high && tune !== null && step % 2 === 0) marimba(at, SCALE[tune] + 12, p.high * 0.5, -0.4);
    if (p.pluck && (name === "sparse" ? [0, 3, 6].includes(step) : step % 2 === 1)) chord.forEach((note, i) => (name === "sparse" ? i === [0, 1, 2][step / 3] : true) && pluck(at + i * 0.008, note + 12, p.pluck * (name === "sparse" ? 1.9 : 1)));
    if (p.bass && [0, 3, 4, 7].includes(step)) bass(at, chord[step === 4 ? 2 : 0] - (chord[0] > 45 ? 12 : 0), p.bass * (step % 4 ? 0.6 : 1));
    if (p.snap && (step === 2 || step === 6)) snap(at, p.snap);
    if (p.shaker) shake(at, p.shaker * (step % 2 ? 1 : 0.6));
    if (p.wood) wood(at, step % 2 ? 84 : 79, p.wood * (step % 4 ? 0.6 : 1));
    if (p.soft && step === 0) chord.forEach((note) => soft(at, note + 12, p.soft, eighth * 8));
  }
  return sides;
}
