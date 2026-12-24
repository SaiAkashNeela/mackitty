/** Small things the tools share. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The film's own folder: config.js, scenes.js, assets/ … */
export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const WORK = process.env.FILM_WORK ?? join(ROOT, "work");
export const mimes = { html: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf" };

export function ffmpeg(...a) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });
  if (r.error) throw new Error("ffmpeg isn't installed (apt-get install ffmpeg, or brew install ffmpeg)");
  if (r.status) throw new Error("ffmpeg failed");
}
/** Playwright from this folder, from the project around it, or installed for the whole machine. */
function playwright() {
  const require = createRequire(import.meta.url);
  for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
    try {
      return require(name);
    } catch { /* the next one */ }
  }
  throw new Error("Playwright isn't installed: npm install playwright && npx playwright install chromium");
}
export function launch() {
  const path = process.env.CHROMIUM_PATH ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
  return playwright().chromium.launch({ args: ["--disable-lcd-text"], ...(path ? { executablePath: path } : {}) });
}
/** Loudness (LUFS) and true peak (dBTP) of a file. */
export function loudness(file) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const end = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  return { loud: Number(/I:\s+(-?[\d.]+) LUFS/.exec(end)?.[1]), peak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(end)?.[1]) };
}
