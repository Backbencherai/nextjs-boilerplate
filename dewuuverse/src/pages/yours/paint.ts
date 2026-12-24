import { shade } from "../../engine/hue";
import { head, ready } from "../moon/make";

/* Pictures for a universe that travels in a link. The photos in it are very small, so they are drawn again
   with points of light, about as many as there are I love yous in here. */
export const W = 800, H = 1000;
type G = CanvasRenderingContext2D;
const sheet = (w: number, h: number): [HTMLCanvasElement, G] => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: false })!]; };
const dice = (n: number) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rest = () => new Promise((r) => setTimeout(r));
export const blobOf = (c: HTMLCanvasElement, q = .9) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));

/** a photo, drawn with points of light */
export async function starlight(pic: Blob, seed = 7): Promise<HTMLCanvasElement> {
  const b = await createImageBitmap(pic), w = b.width, h = b.height, [s, q] = sheet(w, h); q.drawImage(b, 0, 0); b.close(); const px = q.getImageData(0, 0, w, h).data;
  // bigger in small steps, so that no squares are left
  let src = s; while (src.width < W) { const k = Math.min(1.5, W / src.width), [n, g] = sheet(src.width * k, src.height * k); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, n.width, n.height); src = n; if (k < 1.001) break; }
  const [c, g] = sheet(W, H); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H), o = d.data, L = new Float32Array(W * H * 3), r = dice(seed), cols = 150, cell = W / cols, line = cell * .866, rows = Math.ceil(H / line); await rest();
  const at = (x: number, y: number, k: number) => { const u = Math.min(w - 1.001, Math.max(0, (x / W) * w - .5)), v = Math.min(h - 1.001, Math.max(0, (y / H) * h - .5)), i = u | 0, j = v | 0, p = u - i, t = v - j, m = (j * w + i) * 4 + k, n = w * 4; return (px[m] * (1 - p) + px[m + 4] * p) * (1 - t) + (px[m + n] * (1 - p) + px[m + n + 4] * p) * t; };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const x = (i + (j % 2 ? .5 : 0) + (r() - .5) * .34) * cell, y = (j + .5 + (r() - .5) * .34) * line, R = at(x, y, 0), B = at(x, y, 1), C = at(x, y, 2), l = (R * .3 + B * .59 + C * .11) / 255, star = r() < .012 ? 1.7 : 1, rad = cell * (.42 + .42 * Math.sqrt(l)) * star, n = Math.ceil(rad * 1.7), k = 1.12 + (star > 1 ? .9 : 0) + (r() - .5) * .3;
    for (let b_ = -n; b_ <= n; b_++) { const Y = Math.round(y) + b_; if (Y < 0 || Y >= H) continue; for (let a = -n; a <= n; a++) { const X = Math.round(x) + a; if (X < 0 || X >= W) continue; const e = Math.exp(-((X - x) ** 2 + (Y - y) ** 2) / (rad * rad) * 1.5) * k, m = (Y * W + X) * 3; L[m] += R * e; L[m + 1] += B * e; L[m + 2] += C * e; } }
    if (i === cols && j % 60 === 59) await rest();
  }
  for (let i = 0, m = 0; i < o.length; i += 4, m += 3) { const X = ((i >> 2) % W) / W - .5, Y = ((i >> 2) / W) / H - .5, v = 1 - .5 * Math.max(0, Math.hypot(X, Y) * 1.5 - .55); for (let k = 0; k < 3; k++) { const t = (o[i + k] * .40 + L[m + k] * .60) * v; o[i + k] = t > 215 ? 215 + (t - 215) * .5 : t; } }
  g.putImageData(d, 0, 0); return c;
}

function dust(g: G, w: number, h: number, n: number, u: number, seed: number) { const r = dice(seed); g.save(); for (let i = 0; i < n; i++) { g.globalAlpha = .2 + r() * .75; g.fillStyle = r() > .7 ? "#ffd9b0" : "#e3eaff"; g.beginPath(); g.arc(r() * w, r() * h, (.7 + Math.pow(r(), 8) * 4.4) * u, 0, 7); g.fill(); } g.restore(); }
const heartAt = (t: number) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as const;

/** a title as a picture of its own: big letters, and one thing from the sky. kind: 0 to 5 */
export async function wordArt(title: string, look: number, kind: number, w = W): Promise<HTMLCanvasElement> {
  await ready(); const [c, g] = sheet(w, w * 1.25), k = w / W, H_ = (s: string) => shade(s, look); g.scale(k, k); let f: CanvasGradient; kind %= 6;
  if (kind === 0) {      // the first morning over a dark world
    f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, "#070822"); f.addColorStop(.42, H_("#2a1a5e")); f.addColorStop(.64, H_("#8a2a68")); f.addColorStop(.80, H_("#f0605a")); f.addColorStop(.90, H_("#ffb27a")); g.fillStyle = f; g.fillRect(0, 0, W, H); dust(g, W, H * .66, 420, 1, 5);
    const y = 838, R = 1500; f = g.createRadialGradient(400, y, 4, 400, y, 330); f.addColorStop(0, "#fffaf0"); f.addColorStop(.10, "#fff1d8"); f.addColorStop(.3, H_("#ffc08a90")); f.addColorStop(1, H_("#ff8a6a00")); g.fillStyle = f; g.fillRect(0, 400, W, 600);
    g.fillStyle = "#10071f"; g.beginPath(); g.arc(400, y + R, R, 0, 7); g.fill(); g.lineWidth = 5; f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, H_("#ff8a6a00")); f.addColorStop(.5, "#fffaf0"); f.addColorStop(1, H_("#ff8a6a00")); g.strokeStyle = f; g.stroke();
  } else if (kind === 1) {   // a heart that somebody found among the stars
    f = g.createRadialGradient(400, 640, 40, 400, 560, 760); f.addColorStop(0, "#24357f"); f.addColorStop(.6, "#101a4a"); f.addColorStop(1, "#070a24"); g.fillStyle = f; g.fillRect(0, 0, W, H); dust(g, W, H, 620, 1, 13);
    g.strokeStyle = "#a9c4ff3d"; g.lineWidth = 1.6; for (const r of [150, 262, 374, 486]) { g.beginPath(); g.arc(400, 690, r, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.beginPath(); g.moveTo(400 + Math.cos(a) * 150, 690 + Math.sin(a) * 150); g.lineTo(400 + Math.cos(a) * 486, 690 + Math.sin(a) * 486); g.stroke(); }
    const p = Array.from({ length: 15 }, (_, i) => { const [x, y] = heartAt((i / 15) * 6.2832 + .12); return [400 + x * 12.6, 676 + y * 12.6, [1, .55, .8, .5, .7, .95, .5, .75, 1, .6, .5, .85, .6, .7, .5][i]]; }); g.strokeStyle = "#ffe1a6"; g.lineWidth = 3; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
    for (const [x, y, s] of p) { f = g.createRadialGradient(x, y, 0, x, y, 46 * s); f.addColorStop(0, "#ffffff"); f.addColorStop(.16, "#fff1cf"); f.addColorStop(.34, H_("#ffb07a66")); f.addColorStop(1, H_("#ffb07a00")); g.fillStyle = f; g.fillRect(x - 50, y - 50, 100, 100); }
  } else if (kind === 2) {   // a world with a ring, printed in two colours
    g.fillStyle = H_("#ff7565"); g.fillRect(0, 0, W, H); g.fillStyle = H_("#ff8f7c"); g.beginPath(); g.arc(400, 690, 420, 0, 7); g.fill(); g.fillStyle = H_("#ffab97"); g.beginPath(); g.arc(400, 690, 312, 0, 7); g.fill();
    const ring = (front: boolean) => { g.save(); g.translate(400, 700); g.rotate(-.24); g.strokeStyle = "#1a1230"; for (const [r, l] of [[352, 20], [304, 9]]) { g.lineWidth = l; g.beginPath(); g.ellipse(0, 0, r, r * .23, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke(); } g.restore(); };
    ring(false); g.save(); g.beginPath(); g.arc(400, 690, 208, 0, 7); g.clip(); g.fillStyle = "#fff1df"; g.fillRect(180, 470, 440, 440); g.translate(400, 690); g.rotate(-.24); [["#ffd3b5", -130, 40], ["#ffb27a", -62, 30], ["#e8505b", 34, 26], ["#ffd3b5", 96, 52]].forEach(([q, y, h]) => { g.fillStyle = H_(q as string); g.fillRect(-260, y as number, 520, h as number); }); g.restore(); ring(true); g.fillStyle = "#1a1230"; g.beginPath(); g.arc(672, 520, 26, 0, 7); g.fill();
  } else if (kind === 4) {   // a comet on its way
    f = g.createLinearGradient(0, 0, 300, H); f.addColorStop(0, "#0d0a2e"); f.addColorStop(.5, H_("#4a1f78")); f.addColorStop(1, H_("#c23f74")); g.fillStyle = f; g.fillRect(0, 0, W, H); dust(g, W, H, 460, 1, 21);
    const r = dice(9), X = 250, Y = 812; g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (let i = 0; i < 90; i++) { const a = -.66 + (r() - .5) * .24, l = 260 + r() * 560, s = (r() - .5) * 60, x = X + Math.sin(a) * -s, y = Y + Math.cos(a) * s; f = g.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); f.addColorStop(0, H_("#ffd9a855")); f.addColorStop(.4, H_("#ff8a6a26")); f.addColorStop(1, H_("#c23b8f00")); g.strokeStyle = f; g.lineWidth = 1.5 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    f = g.createRadialGradient(X, Y, 0, X, Y, 170); f.addColorStop(0, "#ffffff"); f.addColorStop(.14, "#fff3dc"); f.addColorStop(.3, H_("#ffb27a90")); f.addColorStop(1, H_("#ff8a6a00")); g.fillStyle = f; g.fillRect(X - 180, Y - 180, 360, 360); g.restore();
  } else if (kind === 5) {   // one month of moons
    g.fillStyle = H_("#ffc668"); g.fillRect(0, 0, W, H); g.fillStyle = H_("#ffd68c"); g.beginPath(); g.arc(400, 1010, 470, 0, 7); g.fill(); g.fillStyle = H_("#ff7565"); g.beginPath(); g.arc(400, 1010, 196, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.03 + (i / 6) * .94), x = 400 + Math.cos(a) * 318, y = 948 + Math.sin(a) * 446, R = 50, p = i <= 3 ? .06 + (i / 3) * .94 : 1 - ((i - 3) / 3) * .94, right = i <= 3; g.fillStyle = "#1a1230"; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = "#fff6e6"; g.beginPath(); g.arc(x, y, R - 4, -Math.PI / 2, Math.PI / 2, !right); g.ellipse(x, y, Math.abs(1 - 2 * p) * (R - 4), R - 4, 0, Math.PI / 2, -Math.PI / 2, right === p < .5); g.fill(); }
  } else {                   // two worlds that share one way, drawn with a compass
    g.fillStyle = "#fff3e2"; g.fillRect(0, 0, W, H); const r = dice(3); for (let i = 0; i < 700; i++) { g.fillStyle = r() < .5 ? "#1a12300a" : "#ff6f610f"; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
    g.strokeStyle = "#1a123066"; g.lineWidth = 2.2; for (const q of [112, 190, 272, 360]) { g.setLineDash(q === 272 ? [] : [3, 9]); g.beginPath(); g.ellipse(400, 690, q, q * .74, -.16, 0, 7); g.stroke(); } g.setLineDash([]);
    f = g.createRadialGradient(386, 672, 6, 400, 690, 62); f.addColorStop(0, H_("#ffd9a8")); f.addColorStop(1, H_("#ff6f61")); g.fillStyle = f; g.beginPath(); g.arc(400, 690, 60, 0, 7); g.fill(); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; g.strokeStyle = H_("#ff6f61"); g.lineWidth = 4; g.beginPath(); g.moveTo(400 + Math.cos(a) * 74, 690 + Math.sin(a) * 74); g.lineTo(400 + Math.cos(a) * (i % 2 ? 84 : 94), 690 + Math.sin(a) * (i % 2 ? 84 : 94)); g.stroke(); }
    const on = (a: number, q = 272) => { const x = Math.cos(a) * q, y = Math.sin(a) * q * .74, s = Math.sin(-.16), e = Math.cos(-.16); return [400 + x * e - y * s, 690 + x * s + y * e]; }; [[-.58, 40, "#2f57b8", "#a9c4ff"], [-.24, 34, H_("#e8505b"), H_("#ffc2b0")]].forEach(([a, q, dark, light]) => { const [x, y] = on(a as number); f = g.createRadialGradient(x - 12, y - 14, 3, x, y, q as number); f.addColorStop(0, light as string); f.addColorStop(1, dark as string); g.fillStyle = f; g.beginPath(); g.arc(x, y, q as number, 0, 7); g.fill(); }); const [mx, my] = on(2.5, 360); g.fillStyle = "#1a1230"; g.beginPath(); g.arc(mx, my, 13, 0, 7); g.fill();
  }
  const t = head(g, title || "Us", 676, 326, 116, "700 #px Unbounded, \"Noto Sans Devanagari\", sans-serif", 1.08); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = kind === 0 || kind === 4 ? "#fff3e2" : kind === 1 ? "#ffe1a6" : "#1a1230"; const y0 = 222 - ((t.l.length - 1) * t.s * 1.08) / 2 + t.s * .36; t.l.forEach((l, i) => g.fillText(l, W / 2, y0 + i * t.s * 1.08)); return c;
}
/** what the stars draw when there is no photo: a heart of light with two letters in it */
export async function heartSign(a: string, b: string, look: number) {
  await ready(); const [c, g] = sheet(1100, 860), first = (s: string) => Array.from(s.trim())[0]?.toUpperCase() ?? "", way = () => { g.beginPath(); for (let i = 0; i <= 120; i++) { const [x, y] = heartAt((i / 120) * 6.2832); if (i) g.lineTo(550 + x * 23, 420 + y * 23); else g.moveTo(550 + x * 23, 420 + y * 23); } g.closePath(); };
  g.fillStyle = "#04050c"; g.fillRect(0, 0, 1100, 860); g.lineJoin = "round"; const f = g.createLinearGradient(200, 100, 900, 780); f.addColorStop(0, shade("#ffb27a", look)); f.addColorStop(.5, shade("#ff5f6d", look)); f.addColorStop(1, shade("#c23b8f", look));
  for (const [l, k] of [[92, .10], [64, .16], [40, .5]] as const) { g.globalAlpha = k; g.strokeStyle = f; g.lineWidth = l; way(); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = "#fff1df"; g.lineWidth = 15; way(); g.stroke();
  g.fillStyle = "#fff1df"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = shade("#ff7a6a", look); g.shadowBlur = 40; g.font = '700 190px Unbounded, "Noto Sans Devanagari", sans-serif'; const text = `${first(b)}+${first(a)}`, wide = g.measureText(text).width; if (wide > 470) g.font = `700 ${(190 * 470) / wide}px Unbounded, "Noto Sans Devanagari", sans-serif`; g.fillText(text, 550, 392); return c;
}
/** a place that is still free */
export async function free(look: number) { const c = await wordArt("To be continued", look, 1); const g = c.getContext("2d")!; g.fillStyle = "#070a2499"; g.fillRect(0, 440, W, 560); dust(g, W, H, 260, 1, 29); return c; }
/** how far away things are: people in the middle are closer than the edges. Words stay flat */
export function depth(round: boolean) { const [c, g] = sheet(64, 80); g.fillStyle = "#737373"; g.fillRect(0, 0, 64, 80); if (round) { const f = g.createRadialGradient(32, 46, 8, 32, 46, 58); f.addColorStop(0, "#c8c8c8"); f.addColorStop(.45, "#a0a0a0"); f.addColorStop(1, "#404040"); g.fillStyle = f; g.fillRect(0, 0, 64, 80); } return c; }
