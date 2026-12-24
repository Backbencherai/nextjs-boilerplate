import { PAD, type Ink } from "../../lib/ink";

type G = CanvasRenderingContext2D;
export const HAND = 'Kalam, "Segoe Print", cursive';
/** light on the night sky: gold and rose */
export const PEN = { a: "#ffd591", b: "#ff9fb4" };

/** upto is how much of it is written: 1 is all */
export function drawInk(g: G, ink: Ink, x: number, y: number, w: number, color: string, upto = 1) {
  let left = upto >= 1 ? Infinity : Math.round(ink.reduce((a, s) => a + s.length / 3, 0) * upto);
  g.save(); g.translate(x, y); g.scale(w, w); g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = color;
  for (const s of ink) {
    if (left <= 0) break;
    const all = s.length / 3, n = Math.min(all, left); left -= all;
    if (n < 2) { g.beginPath(); g.arc(s[0], s[1], s[2] * 0.7, 0, 7); g.fill(); continue; }
    let px = s[0], py = s[1];
    for (let i = 1; i < n; i++) {
      const ax = s[i * 3 - 3], ay = s[i * 3 - 2], bx = s[i * 3], by = s[i * 3 + 1], last = i === n - 1, mx = last ? bx : (ax + bx) / 2, my = last ? by : (ay + by) / 2;
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(ax, ay, mx, my); g.lineWidth = s[i * 3 + 2]; g.stroke(); px = mx; py = my;
    }
  }
  g.restore();
}

/** a name in handwriting, for somebody who would rather type */
export function handName(g: G, name: string, x: number, y: number, w: number, color: string, upto = 1) {
  g.save();
  if (upto < 1) { g.beginPath(); g.rect(x, y - w * 0.1, w * upto, w * 0.7); g.clip(); }
  g.translate(x + w / 2, y + (w / PAD) * 0.68); g.rotate(-0.09); g.fillStyle = g.strokeStyle = color; g.textAlign = "center"; g.textBaseline = "alphabetic";
  let px = w * 0.24; g.font = `400 ${px}px ${HAND}`;
  const tw = g.measureText(name).width; if (tw > w * 0.86) g.font = `400 ${(px *= (w * 0.86) / tw)}px ${HAND}`;
  const half = Math.min(tw, w * 0.86) / 2; g.fillText(name, 0, 0);
  g.lineWidth = w * 0.009; g.lineCap = "round"; g.beginPath(); g.moveTo(-half * 0.8, px * 0.27); g.bezierCurveTo(-half * 0.2, px * 0.12, half * 0.5, px * 0.12, half * 1.04, px * 0.2); g.stroke();
  g.restore();
}
