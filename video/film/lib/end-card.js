/** The last card: the mark, the name, the web address, the email and the buttons, from config.js `end`. */
import { FILM } from "../config.js";
import { C, H, W, make, mix, part, put, say, spring, tell, tint } from "./engine.js";
import { confetti, fill } from "./draw.js";

/** Where the middle of the mark stands. */
export const MARK_Y = H / 2 - ((FILM.end.buttons ?? []).length ? 310 : 240);
/**
 * `from`: when the scene starts. All of it stands 1.7 seconds later; give it at least 4 more.
 * markAt: seconds after `from` that the mark is there, when the hero turns into it (its place is W / 2, MARK_Y, 210 wide).
 * extra(t, { back, front, top }): paints more, such as the joke of the opening coming back.
 */
export function endCard(from, { markAt = 0, extra = null } = {}) {
  return (world, type) => {
    const E = FILM.end;
    const small = W < H;
    const mid = W / 2;
    const mark = FILM.logo.onDark ? make(type, "o mark", 210, 210, `<img src="/${FILM.logo.onDark}" alt="">`) : null;
    const line = (text, size, color, weight = 700) => (text ? say(type, text, { size, color, weight, center: true }) : null);
    const L = { name: line(E.name, 104, "#fff"), line: line(E.line, 58, C.soft, 600), web: line(E.web, small ? 84 : 100, "#fff"), email: line(E.email, 54, C.warm, 600) };
    const buttons = (E.buttons ?? []).map(({ text, note, icon = FILM.logo.mark }) => {
      const n = make(type, `button${icon ? "" : " bare"}`, 0, 0, `${icon ? `<img src="/${icon}" alt="">` : ""}<div><b>${text}</b>${note ? `<small>${note}</small>` : ""}</div>`);
      Object.assign(n.style, { height: "132px", marginTop: "-66px" });
      return n;
    });
    // How wide each is, measured while it can be seen for a moment.
    const widths = buttons.map((n) => {
      n.style.display = "";
      const w = n.offsetWidth;
      n.style.display = "none";
      return w;
    });
    const y0 = MARK_Y - 90;
    return {
      from, to: FILM.length + 1,
      draw(t, { back: b, front: f, top }) {
        const q = t - from;
        fill(b, C.deep);
        const g = b.createRadialGradient(mid, H * 0.4, 0, mid, H * 0.4, Math.max(W, H) * 0.6);
        g.addColorStop(0, tint(C.main, 0.75));
        g.addColorStop(1, tint(C.main, 0));
        b.fillStyle = g;
        b.globalAlpha = markAt ? part(q, 0, markAt) : 1;
        b.fillRect(0, 0, W, H);
        b.globalAlpha = 1;
        if (mark) put(mark, { x: mid, y: y0 + 90, s: markAt ? (q < markAt ? 0 : 1 + 0.22 * Math.sin(Math.PI * part(q, markAt, 0.22))) : spring(q, 1.8, 6.5), rz: markAt ? 0 : 14 * (1 - spring(q, 1.6, 6)), ax: null });
        const row = (n, at, y, how) => n && tell(n, t, from + markAt + at * (markAt ? 0.8 : 1), 1e4, { x: mid, y: y0 + y, how });
        row(L.name, 0.35, 262, "slam");
        row(L.line, 0.6, 358, "pop");
        row(L.web, 0.85, 492, "slam");
        row(L.email, 1.1, 598, "pop");
        const gap = 44;
        const all = widths.reduce((sum, w) => sum + w, gap * (widths.length - 1));
        let x = mid - all / 2;
        buttons.forEach((n, i) => {
          const e = spring(q - 1.25 - i * 0.2, 1.8, 6.5);
          // Side by side, or under each other on a tall film.
          const [bx, by] = small ? [mid - widths[i] / 2, y0 + 740 + i * 170] : [x, y0 + 740];
          put(n, { x: bx, y: mix(H + 200, by, e), rz: (1 - e) * (i % 2 ? 10 : -10), ax: null, o: q > 1.2 + i * 0.2 ? 1 : 0 });
          x += widths[i] + gap;
        });
        // From both sides and behind the words, so that the address can always be read.
        for (const side of [-1, 1]) confetti(b, q - markAt - 0.35, mid + side * W * 0.42, H + 40, { n: 45, seed: 15 + side, up: 1900, out: 420, d: 2.6 });
        extra?.(t, { back: b, front: f, top });
      },
    };
  };
}
