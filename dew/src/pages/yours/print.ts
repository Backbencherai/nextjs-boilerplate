import { decode, file } from "../../engine/assets";
import type { When } from "../../home/when";
import { random } from "../../lib/random";
import { HAND, heart, head, paper, ready, type G } from "../draw";

/* Pictures for somebody who has only brought words, or only small photos: a misted window with the garden behind it, and what a
   finger has written on it. Inside a drop, that is as good as a photo. */

/** where the light is in the soft picture of every hour (across, down), how white the mist is, how dark it is where somebody has wiped */
const HOUR: Record<When, { at: [number, number]; glow: string; mist: string; wiped: string }> = {
  dawn: { at: [.52, .42], glow: "rgba(255,176,170,.70)", mist: "rgba(255,238,240,.42)", wiped: "rgba(52,16,40,.60)" }, rise: { at: [.535, .44], glow: "rgba(255,214,120,.75)", mist: "rgba(250,252,232,.42)", wiped: "rgba(12,30,8,.60)" }, day: { at: [.55, .36], glow: "rgba(214,240,255,.62)", mist: "rgba(240,250,246,.44)", wiped: "rgba(2,28,24,.58)" },
  gold: { at: [.455, .44], glow: "rgba(255,176,70,.80)", mist: "rgba(255,238,204,.40)", wiped: "rgba(46,20,2,.60)" }, lights: { at: [.463, .53], glow: "rgba(255,150,60,.50)", mist: "rgba(196,186,190,.30)", wiped: "rgba(6,4,10,.62)" }, night: { at: [.456, .36], glow: "rgba(130,170,220,.60)", mist: "rgba(176,200,226,.34)", wiped: "rgba(2,6,16,.62)" },
};
/** the garden out of focus, in this shape */
async function garden(hour: When, W: number, H: number): Promise<HTMLCanvasElement> {
  const im = await decode(await file(`/garden/leaf-${hour}-b.webp`)), [c, g] = paper(W, H), [u, v] = HOUR[hour].at, h = im.height * .62, w = (h * W) / H; g.drawImage(im, Math.min(im.width - w, Math.max(0, u * im.width - w / 2)), Math.min(im.height - h, Math.max(0, v * im.height - h / 2)), w, h, 0, 0, W, H); if ("close" in im) im.close();
  // the light comes through
  const a = g.createRadialGradient(W / 2, H * .47, 0, W / 2, H * .47, Math.max(W, H) * .62); a.addColorStop(0, HOUR[hour].glow); a.addColorStop(1, "rgba(0,0,0,0)"); g.globalCompositeOperation = "screen"; g.fillStyle = a; g.fillRect(0, 0, W, H);
  if (hour === "lights") { const r = random(31), s = Math.min(W, H); for (let i = 0; i < 34; i++) { const x = r() * W, y = H * (.16 + .62 * r()), q = s * (.018 + .040 * r()), k = .35 + .5 * r(); g.fillStyle = `rgba(255,${Math.round(150 + 60 * r())},${Math.round(50 + 60 * r())},${k.toFixed(2)})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } } g.globalCompositeOperation = "source-over"; return c;
}
/** draw: what the finger does, with the colour it is given */
async function glass(W: number, H: number, hour: When, seed: number, draw: (g: G, colour: string) => void): Promise<HTMLCanvasElement> {
  const [clear, far] = await Promise.all([garden(hour, W, H), garden(hour, 40, Math.max(12, Math.round((40 * H) / W)))]), [c, g] = paper(W, H), r = random(seed), h = HOUR[hour], u = Math.min(W, H) / 640; g.drawImage(far, 0, 0, W, H); g.fillStyle = h.mist; g.fillRect(0, 0, W, H);
  // the breath is made of thousands of drops, a few of them large enough to be seen
  for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, q = (.7 + 2.5 * r() ** 4) * u; g.fillStyle = "rgba(255,255,255,.20)"; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = "rgba(16,34,26,.14)"; g.beginPath(); g.arc(x + q * .3, y + q * .45, q * .8, 0, 7); g.fill(); }
  const [m, k] = paper(W, H); draw(k, "#000"); const d = k.getImageData(0, 0, W, H).data;
  // the water it has pushed aside stands at the edge
  g.save(); g.translate(1.4 * u, 2.2 * u); draw(g, "rgba(255,255,255,.55)"); g.restore(); g.save(); g.translate(-1.2 * u, -1.6 * u); draw(g, "rgba(8,24,16,.22)"); g.restore();
  // and where there is too much of it, it runs
  const low: [number, number][] = []; for (let i = 0; i < 9; i++) { const x0 = Math.floor((.12 + i * .085) * W), x1 = Math.floor((.12 + (i + 1) * .085) * W); let best = 0, at = 0; for (let x = x0; x < x1; x += 2) for (let y = H - 2; y > best; y -= 2) if (d[(y * W + x) * 4 + 3] > 160) { best = y; at = x; break; } if (best) low.push([at, best]); }
  const ends: [number, number, number][] = []; k.fillStyle = "#000"; for (const [x, y] of low) { if (r() < .55) continue; const l = (16 + 62 * r()) * u, w = (2.4 + 1.4 * r()) * u; if (y + l > H * .93) continue; k.beginPath(); k.roundRect(x - w / 2, y - 4 * u, w, l, w / 2); k.fill(); ends.push([x, y + l, w * 1.25]); }
  k.globalCompositeOperation = "source-in"; k.drawImage(clear, 0, 0); k.fillStyle = h.wiped; k.globalCompositeOperation = "source-atop"; k.fillRect(0, 0, W, H); g.drawImage(m, 0, 0);
  for (const [x, y, q] of ends) { const f = g.createRadialGradient(x - q * .35, y - q * .4, 0, x, y, q * 1.05); f.addColorStop(0, "#fff"); f.addColorStop(.28, "rgba(255,255,255,.35)"); f.addColorStop(.8, "rgba(20,40,30,.45)"); f.addColorStop(1, "rgba(255,255,255,.5)"); g.fillStyle = f; g.beginPath(); g.ellipse(x, y, q, q * 1.18, 0, 0, 7); g.fill(); }
  return c;
}
/** words around a middle, as large as they can be, with the thickness of a finger */
function write(g: G, text: string, x: number, y: number, w: number, h: number, top: number, colour: string) { const t = head(g, text, w, h, top, `400 #px ${HAND}`, 1.04); g.font = t.f; g.fillStyle = g.strokeStyle = colour; g.lineJoin = g.lineCap = "round"; g.lineWidth = t.s * .045; const y0 = y - ((t.l.length - 1) * t.lh) / 2 + t.s * .30; t.l.forEach((l, i) => { g.fillText(l, x, y0 + i * t.lh); g.strokeText(l, x, y0 + i * t.lh); }); }
const line = (text: string) => document.fonts.load(`400 60px Line`, text).catch(() => {});

/** a few words on a window */
export async function worded(text: string, hour: When, seed = 5, S = 640) { await Promise.all([ready(), line(text)]); return glass(S, S, hour, seed, (g, c) => write(g, text || " ", S / 2, S / 2, S * .74, S * .50, S * .30, c)); }
/** both names next to each other, each of them in the middle of its own half: see `PAIR` */
export async function pair(a: string, b: string, W = 1200) { const H = W / PAIR.r; await Promise.all([ready(), line(a + b)]); return glass(W, H, "rise", 8, (g, c) => { write(g, a, W * PAIR.a[0], H / 2, W * .30, H * .30, W * .115, c); write(g, b, W * PAIR.b[0], H / 2, W * .30, H * .30, W * .115, c); g.strokeStyle = c; g.lineWidth = W * .0075; g.lineJoin = "round"; heart(g, W / 2, H / 2 + W * .004, W * .020); g.stroke(); }); }
export const PAIR = { r: 1.2, a: [.305, .5, .19], b: [.695, .5, .19], both: [.5, .5, .19, .175] } as const;
/** a heart in one line */
export async function love(hour: When, S = 640) { await ready(); return glass(S, S, hour, 21, (g, c) => { g.strokeStyle = c; g.lineWidth = S * .040; g.lineJoin = g.lineCap = "round"; heart(g, S / 2, S * .52, S * .27); g.stroke(); }); }

/** a small photo, large again. In small steps it stays smooth; then the edges come back, and a little grain hides the rest */
export async function smooth(b: Blob, w = 720): Promise<HTMLCanvasElement> {
  const im = await decode(b), W = Math.round(w), H = Math.round((w * im.height) / im.width); let src: CanvasImageSource = im, sw = im.width;
  while (sw * 1.6 < W) { const k = sw * 1.5, [c, g] = paper(k, (k * im.height) / im.width); g.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; }
  const [c, g] = paper(W, H), [s, k] = paper(W, H), n = Math.max(24, im.width * .42), [t, q] = paper(n, (n * im.height) / im.width); g.drawImage(src, 0, 0, W, H); q.drawImage(c, 0, 0, t.width, t.height); k.drawImage(t, 0, 0, W, H); if ("close" in im) im.close();
  const x = g.getImageData(0, 0, W, H), y = k.getImageData(0, 0, W, H).data, d = x.data, r = random(4); for (let i = 0; i < d.length; i += 4) { const z = (r() - .5) * 7; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + (d[i + j] - y[i + j]) * .62 + z; } g.putImageData(x, 0, 0); void s; return c;
}
export const blobOf = (c: HTMLCanvasElement, q = .92) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
