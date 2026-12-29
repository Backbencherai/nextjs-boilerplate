import { random } from "../../lib/random";
import { dim, seen } from "../booth/card";
import { canvas, ready, SHOW } from "../draw";
import { lines } from "../sheet";

/* How it is meant: a drawing in the glass. A hand holds a phone up, and the words on it are the right way round, because this is a
   mirror. */
type G = CanvasRenderingContext2D;
/** as large as it fits: letters of this face, broken into lines */
export function sized(g: G, text: string, w: number, h: number, most: number, face = `400 #px ${SHOW}`, step = 1.12) { let s = most, l: string[] = []; for (; s > 9; s *= .96) { g.font = face.replace("#", String(s)); l = lines(g, text, w); if (l.length * s * step <= h && l.every((q) => g.measureText(q).width <= w)) break; } return { s, l }; }
/** something without an edge */
const soft = (g: G, W: number, H: number, k: number, draw: (g: G) => void) => { const [c, q] = canvas(Math.round(W / k), Math.round(H / k)); q.scale(c.width / W, c.height / H); draw(q); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, W, H); };
export async function asSeen(text: string, wide: boolean): Promise<HTMLCanvasElement> {
  await ready(); const { c, g, W, H } = dim(wide), u = (H / 1040) * (wide ? 1.30 : 1.36), px = W * .5, py = H * (wide ? .47 : .445), pw = 236 * u, ph = 474 * u;
  // the back of a hand and an arm, in the dark behind it; the light of the words falls on them
  soft(g, W, H, 8, (q) => { const arm = () => { q.lineCap = "round"; q.lineWidth = 126 * u; q.beginPath(); q.moveTo(px + 120 * u, H + 90 * u); q.quadraticCurveTo(px + 104 * u, py + ph * .78, px + 26 * u, py + ph * .30); q.stroke(); q.beginPath(); q.ellipse(px + 14 * u, py + ph * .20, 128 * u, 112 * u, .2, 0, 7); q.fill(); }; q.fillStyle = q.strokeStyle = "#2a150b"; arm(); q.globalCompositeOperation = "source-atop"; const f = q.createRadialGradient(px, py + ph * .1, pw * .4, px, py + ph * .1, ph * .86); f.addColorStop(0, "#a8683a"); f.addColorStop(.5, "#5b321b"); f.addColorStop(1, "#1c0e08"); q.fillStyle = f; q.fillRect(0, 0, W, H); });
  const o = seen(c, 1), q = o.getContext("2d")!, r = random(7), round = (x: number, y: number, w: number, h: number, k: number) => { q.beginPath(); q.roundRect(x, y, w, h, k); };
  q.save(); q.translate(px, py); q.rotate(.055); q.shadowColor = "rgba(255,176,84,.8)"; q.shadowBlur = 130 * u; q.fillStyle = "#1a0e08"; round(-pw / 2, -ph / 2, pw, ph, 34 * u); q.fill(); q.shadowBlur = 0; q.strokeStyle = "#8a6a42"; q.lineWidth = 3.5 * u; q.stroke(); round(-pw / 2 + 9 * u, -ph / 2 + 9 * u, pw - 18 * u, ph - 18 * u, 27 * u); const f = q.createRadialGradient(0, ph * .2, 0, 0, 0, ph * .62); f.addColorStop(0, "#4a1d08"); f.addColorStop(.6, "#1d0a04"); f.addColorStop(1, "#0b0402"); q.fillStyle = f; q.fill();
  // the words, and a flame below them
  const { s, l } = sized(q, text, pw - 40 * u, ph * .56, 64 * u); q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#fff4d6"; q.shadowColor = "#ffab4a"; for (const b of [26, 8]) { q.shadowBlur = b * u; l.forEach((t, i) => q.fillText(t, 0, -ph * .10 + (i - (l.length - 1) / 2) * s * 1.12)); }
  const fy = ph * .37, fh = 74 * u; q.shadowColor = "#ff9a30"; q.shadowBlur = 40 * u; const e = q.createLinearGradient(0, fy, 0, fy - fh); e.addColorStop(0, "#ff9a2e"); e.addColorStop(.4, "#fff3c4"); e.addColorStop(1, "#ffb04a"); q.fillStyle = e; q.beginPath(); q.moveTo(0, fy - fh); q.bezierCurveTo(fh * .30, fy - fh * .5, fh * .24, fy, 0, fy); q.bezierCurveTo(-fh * .24, fy, -fh * .30, fy - fh * .5, 0, fy - fh); q.fill(); q.shadowBlur = 0;
  // fingers round the edge: four on one side, the thumb on the other
  const finger = (x: number, y: number, w: number, h: number, a: number, side: number) => { q.save(); q.translate(x, y); q.rotate(a); q.beginPath(); q.moveTo(side * w * .5, -h * .52); q.bezierCurveTo(-side * w * .1, -h * .56, -side * w * .46, -h * .46, -side * w * .5, 0); q.bezierCurveTo(-side * w * .46, h * .46, -side * w * .1, h * .56, side * w * .5, h * .52); q.closePath(); const m = q.createLinearGradient(-side * w * .5, 0, side * w * .5, 0); m.addColorStop(0, "#e0a673"); m.addColorStop(.34, "#a5683c"); m.addColorStop(.8, "#4a2814"); m.addColorStop(1, "rgba(42,21,11,.0)"); q.fillStyle = m; q.shadowColor = "rgba(0,0,0,.75)"; q.shadowBlur = 8 * u; q.fill(); q.shadowBlur = 0; const n = q.createLinearGradient(0, -h * .5, 0, h * .5); n.addColorStop(0, "rgba(255,214,160,.30)"); n.addColorStop(.4, "rgba(255,200,140,0)"); n.addColorStop(1, "rgba(20,6,0,.42)"); q.fillStyle = n; q.fill(); q.restore(); };
  for (let i = 0; i < 4; i++) finger(pw * .5 + (8 + r() * 5 + (i === 3 ? 7 : 0)) * u, ph * (.015 + i * .083), (62 - i * 3) * u, (38 - i * 1.6) * u, -.10 + i * .05, 1); finger(-pw * .5 - 2 * u, ph * .17, 92 * u, 47 * u, -.62, -1); q.restore(); return o;
}
