/** The noises, at the times of scenes.js: [when, what, how loud (1), how high (1), where: -1 left to 1 right]. */
const each = (from, step, n, what, loud = 1, up = 0) => Array.from({ length: n }, (_, i) => [from + i * step, what, loud, 1 + up * i]);

export const CUES = [
  // The full Mac, the paid apps, "Nah."
  ...each(0.06, 0.25, 7, "pop", 0.32, 0.04), [0.02, "boing", 0.6, 0.8, -0.5],
  [0.5, "thud", 0.8, 1, 0.1], [0.75, "thud", 0.8, 1.08, 0.3], [1, "thud", 0.9, 1.16, 0.5], [1.27, "swish", 0.5], [1.5, "tick", 0.5, 0.6],
  [2.12, "whoosh", 1, 1.1, 0.3], [2.2, "boom", 0.9, 1, 0.1], [2.5, "squeak", 0.8, 1.2, 0.8], [2.78, "swish", 0.7],
  // The box.
  [3.05, "whoosh", 0.6, 0.8, 0.4], [3.5, "thud", 1.1, 0.9, 0.4], [3.52, "boom", 0.5], [3.75, "pop", 0.7], [3.95, "meow", 0.7, 1, 0.3], [4.25, "swish", 0.7],
  // Scan, see, clean.
  [4.62, "scrub", 0.8], [4.8, "scrub", 0.8, 1.15], ...each(5, 0.25, 3, "pop", 0.65, 0.12), [5.68, "swish", 0.5, 1, 0.4], [6, "tap", 1.2, 1, 0.4], [6.02, "boom", 0.7], [6.05, "whoosh", 0.9], [6.27, "win", 0.75], [6.78, "swish", 0.7],
  // The shelves: a hit every time.
  ...each(7.02, 0.05, 8, "plop", 0.2, 0.07), [7.5, "whoosh", 0.8, 1, -0.6],
  ...each(7.75, 0.1875, 4, "thud", 0.7, 0.08), ...each(7.76, 0.1875, 4, "pop", 0.5, 0.1), [8.42, "whoosh", 0.8, 1.1, 0.6],
  ...each(8.6, 0.1875, 4, "thud", 0.7, 0.08), ...each(8.61, 0.1875, 4, "pop", 0.5, 0.1), [9.26, "swish", 0.7],
  // One window after the other.
  [9.55, "whoosh", 0.6, 0.9, 0.4], [10.08, "swish", 0.9], [10.25, "thud", 0.6, 1.2, 0.5], [10.83, "swish", 0.9, 1.1], [11, "thud", 0.6, 1.3, 0.5], [11.15, "ding", 0.4], [11.54, "swish", 0.7],
  // Open source: every line under the glass, then three stamps.
  [11.85, "whoosh", 0.7], [12, "boom", 0.6], [12.5, "pop", 0.6], [12.35, "swish", 0.6], [12.95, "scrub", 0.6], [13.05, "ding", 0.5], ...each(13.25, 0.25, 3, "thud", 0.9, 0.1), ...each(13.26, 0.25, 3, "tap", 0.8, 0.1), [14.52, "swish", 0.7],
  // The end card, and one last try.
  [14.75, "boom", 0.6], [14.9, "pop", 0.6], [15.25, "win", 0.7], ...each(15.5, 0.09, 5, "pop", 0.45, 0.1), ...each(15.75, 0.12, 4, "key", 0.8),
  [16.42, "whoosh", 0.7, 1.2, 0.5], [16.5, "boom", 0.7, 1.1, 0.5], [16.62, "squeak", 0.6, 1.3, 0.8], [17, "meow", 0.75, 1.06, 0.2],
];
