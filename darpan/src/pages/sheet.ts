import { random } from "../lib/random";

/* Sheets of paper on which something is written by hand. */
export const HAND = '"La Belle Aurore"', INK = "#46180f";
export const pens = () => document.fonts.load(`40px ${HAND}`).catch(() => []);
/** an old sheet with uneven edges, w by h dots, so much of it is left out all around */
export function paper(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 1, tone = ["#fbf1d9", "#f1e0bb", "#d9bf8c"]) {
  const r = random(700 + seed), e = Math.min(w, h) * .0042, path = new Path2D(), n = 46; const edge = (ax: number, ay: number, bx: number, by: number, first = false) => { const nx = by - ay, ny = -(bx - ax), l = Math.hypot(nx, ny); for (let i = first ? 0 : 1; i <= n; i++) { const t = i / n, k = i === n ? 0 : (r() - .5) * 2 * e; const px = ax + (bx - ax) * t + (nx / l) * k, py = ay + (by - ay) * t + (ny / l) * k; if (first && i === 0) path.moveTo(px, py); else path.lineTo(px, py); } }; edge(x, y, x + w, y, true); edge(x + w, y, x + w, y + h); edge(x + w, y + h, x, y + h); edge(x, y + h, x, y); path.closePath();
  g.save(); g.clip(path); const f = g.createRadialGradient(x + w * .46, y + h * .42, Math.min(w, h) * .1, x + w * .5, y + h * .5, Math.hypot(w, h) * .56); f.addColorStop(0, tone[0]); f.addColorStop(.72, tone[1]); f.addColorStop(1, tone[2]); g.fillStyle = f; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  for (let i = 0; i < 420; i++) { const px = x + r() * w, py = y + r() * h, l = (.01 + r() * .03) * w, a = r() * 6.283; g.strokeStyle = r() < .5 ? `rgba(120,84,36,${.03 + r() * .06})` : `rgba(255,252,240,${.06 + r() * .10})`; g.lineWidth = .6 + r() * 1.2; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l, py + Math.sin(a) * l, px + Math.cos(a + .7) * l * 1.6, py + Math.sin(a + .7) * l * 1.6); g.stroke(); }
  for (let i = 0; i < 9; i++) { const px = x + r() * w, py = y + r() * h, s = (.02 + r() * .06) * w, q = g.createRadialGradient(px, py, 0, px, py, s); q.addColorStop(0, "rgba(150,104,44,.07)"); q.addColorStop(1, "rgba(150,104,44,0)"); g.fillStyle = q; g.fillRect(px - s, py - s, s * 2, s * 2); }
  g.restore(); g.save(); g.strokeStyle = "rgba(255,248,226,.42)"; g.lineWidth = Math.max(1, e * .7); g.stroke(path); g.restore(); return path;
}
/** broken into lines that are not wider than this */
export function lines(g: CanvasRenderingContext2D, text: string, wide: number) { const out: string[] = []; for (const part of text.split("\n")) { let line = ""; for (const w of part.split(/\s+/)) { const next = line ? `${line} ${w}` : w; if (line && g.measureText(next).width > wide) { out.push(line); line = w; } else line = next; } out.push(line); } return out; }
/** as large as it can be in this field. Gives back where it ends */
export function write(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, wide: number, high: number, most: number, font = HAND, gap = 1.22) {
  let s = most, l: string[] = []; for (; s > 8; s *= .94) { g.font = `${s}px ${font}`; l = lines(g, text, wide); if (l.length * s * gap <= high && l.every((q) => g.measureText(q).width <= wide * 1.02)) break; } const H = l.length * s * gap; g.textAlign = "center"; g.textBaseline = "alphabetic"; l.forEach((q, i) => g.fillText(q, cx, cy - H / 2 + s * gap * (i + .74))); return { s, bottom: cy + H / 2 };
}
/** a heart drawn with a pen, in one go */
export function heart(g: CanvasRenderingContext2D, x: number, y: number, s: number) { g.beginPath(); g.moveTo(x - s * .02, y + s * .92); g.bezierCurveTo(x - s * .55, y + s * .42, x - s * 1.12, y - s * .02, x - s * .94, y - s * .52); g.bezierCurveTo(x - s * .78, y - s * .98, x - s * .16, y - s * .92, x + s * .01, y - s * .36); g.bezierCurveTo(x + s * .20, y - s * .96, x + s * .80, y - s * .94, x + s * .95, y - s * .46); g.bezierCurveTo(x + s * 1.06, y + s * .02, x + s * .50, y + s * .46, x + s * .04, y + s * .88); g.stroke(); }
/** a round brass head of a nail */
function pin(g: CanvasRenderingContext2D, x: number, y: number, r: number) { const s = g.createRadialGradient(x + r * .3, y + r * .5, r * .2, x + r * .3, y + r * .5, r * 1.9); s.addColorStop(0, "rgba(60,30,8,.55)"); s.addColorStop(1, "rgba(60,30,8,0)"); g.fillStyle = s; g.fillRect(x - r * 2, y - r * 2, r * 4.4, r * 4.4); const f = g.createRadialGradient(x - r * .34, y - r * .38, r * .06, x, y, r); f.addColorStop(0, "#fff3c9"); f.addColorStop(.3, "#e7b45a"); f.addColorStop(.8, "#9a6420"); f.addColorStop(1, "#5e3a10"); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
/** what somebody has written on the back of a photo. ratio: width by height */
export function backOf(text: string, ratio: number, seed: number, size = 820) {
  const c = document.createElement("canvas"), k = Math.sqrt(1 / ratio); c.width = Math.round(size / k); c.height = Math.round(size * k); const g = c.getContext("2d")!, { width: w, height: h } = c, m = Math.min(w, h) * .085, side = Math.min(w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(((seed * 7.3) % 1 - .5) * .022); g.translate(-w / 2, -h / 2); paper(g, m, m, w - 2 * m, h - 2 * m, seed);
  g.fillStyle = INK; g.save(); g.translate(w / 2, h * .46); g.rotate(-.028); const e = write(g, text, 0, 0, w - 2 * m - side * .16, h * .52, side * .128); g.strokeStyle = "#8d1c1c"; g.lineWidth = side * .0065; g.lineCap = g.lineJoin = "round"; heart(g, side * .01, Math.min(e.bottom + side * .085, h * .34), side * .036); g.restore(); const p = side * .020, q = m + side * .045; for (const [x, y] of [[q, q], [w - q, q], [q, h - q], [w - q, h - q]]) pin(g, x, y, p); g.restore(); return c;
}
