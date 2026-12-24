import { decode, file } from "../engine/assets";
import { crop, photos } from "../photos";
import { penMap } from "./planets";

/* The maps that are drawn by hand: a world sewn like a chaniya, a world of airmail paper, a world of photos. */
const dice = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
type G = CanvasRenderingContext2D;
const disc = (g: G, x: number, y: number, r: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const flower = (g: G, x: number, y: number, r: number, n: number, a: string, b: string) => { g.fillStyle = a; for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832; g.beginPath(); g.ellipse(x + Math.cos(t) * r * .62, y + Math.sin(t) * r * .62, r * .42, r * .22, t, 0, 7); g.fill(); } disc(g, x, y, r * .26, b); };

export function garbaMap(w = 2048) {
  const C = { red: "#c4152f", pink: "#e01f7c", blue: "#1b3fb5", gold: "#ffb91a", green: "#0d8a55", cream: "#fff1d6", violet: "#5b1c8f", orange: "#f2641b" };
  const row = (g: G, h: number, y0: number, y1: number, base: string, f: (x: number, y: number, s: number, i: number) => void, n: number) => { g.fillStyle = base; g.fillRect(0, y0 * h, w, (y1 - y0) * h + 1); const s = w / n, y = ((y0 + y1) / 2) * h; for (let i = 0; i < n; i++) f((i + .5) * s, y, s, i); };
  const mirrors: [number, number, number][] = [];
  const mirror = (g: G, x: number, y: number, r: number, a: string, b: string) => { flower(g, x, y, r * 1.75, 12, a, b); disc(g, x, y, r * 1.18, C.cream); const q = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); q.addColorStop(0, "#fff"); q.addColorStop(.55, "#c8d6e6"); q.addColorStop(1, "#7f92ab"); disc(g, x, y, r, q); mirrors.push([x, y, r]); };
  const line = (g: G, h: number, y: number, t: number, c: string) => { g.fillStyle = c; g.fillRect(0, (y - t / 2) * h, w, t * h); };
  return penMap(w, (g, _w, h) => {
    g.fillStyle = C.red; g.fillRect(0, 0, w, h); mirrors.length = 0;
    row(g, h, 0, .10, C.violet, (x, y, s) => disc(g, x, y + h * .02, s * .2, C.gold), 24); line(g, h, .10, .012, C.gold);
    row(g, h, .105, .19, C.pink, (x, y, s, i) => { g.fillStyle = i % 2 ? C.gold : C.cream; g.beginPath(); g.moveTo(x - s / 2, y + h * .040); g.lineTo(x, y - h * .036); g.lineTo(x + s / 2, y + h * .040); g.fill(); g.fillStyle = C.green; g.beginPath(); g.moveTo(x - s / 4, y + h * .040); g.lineTo(x, y); g.lineTo(x + s / 4, y + h * .040); g.fill(); }, 28); line(g, h, .193, .010, C.gold);
    row(g, h, .198, .335, C.blue, (x, y, s, i) => (i % 2 ? mirror(g, x, y, s * .17, C.pink, C.gold) : flower(g, x, y, s * .42, 8, C.gold, C.red)), 24); line(g, h, .338, .008, C.cream); line(g, h, .348, .008, C.green);
    row(g, h, .352, .44, C.red, (x, y, s, i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (Math.abs(a) + Math.abs(b) < 2) { disc(g, x + a * s * .2, y + b * h * .022, h * .0062, C.cream); disc(g, x + a * s * .2, y + b * h * .022, h * .0028, C.red); } if (i % 2) disc(g, x + s / 2, y, h * .006, C.gold); }, 48); line(g, h, .444, .010, C.gold);
    row(g, h, .449, .605, C.green, (x, y, s, i) => (i % 2 ? mirror(g, x, y, s * .20, C.orange, C.gold) : (flower(g, x, y, s * .50, 10, C.pink, C.cream), flower(g, x, y, s * .26, 8, C.gold, C.red))), 20); line(g, h, .609, .010, C.gold);
    row(g, h, .614, .70, C.orange, (x, y, s, i) => { g.strokeStyle = i % 2 ? C.cream : C.violet; g.lineWidth = h * .010; g.beginPath(); g.moveTo(x - s / 2, y + h * .028); g.lineTo(x, y - h * .028); g.lineTo(x + s / 2, y + h * .028); g.stroke(); disc(g, x, y + h * .018, h * .008, C.red); }, 40); line(g, h, .703, .008, C.cream);
    row(g, h, .707, .84, C.violet, (x, y, s, i) => (i % 2 ? mirror(g, x, y, s * .16, C.gold, C.red) : flower(g, x, y, s * .42, 8, C.orange, C.cream)), 22); line(g, h, .843, .010, C.gold);
    row(g, h, .848, .93, C.pink, (x, y, s) => { g.fillStyle = C.gold; g.beginPath(); g.moveTo(x - s / 2, y - h * .036); g.lineTo(x, y + h * .036); g.lineTo(x + s / 2, y - h * .036); g.fill(); }, 28); row(g, h, .93, 1, C.red, (x, y, s) => disc(g, x, y - h * .012, s * .2, C.gold), 24);
  }, (g) => { for (const [x, y, r] of mirrors) disc(g, x, y, r * 1.02, "#fff"); g.fillStyle = "#555"; });
}

export function mailMap(w = 2048) {
  const r = dice(17), red = "#d63a3f", blue = "#2f57b8", ink = "#33415e";
  return penMap(w, (g, _w, h) => {
    g.fillStyle = "#f3e6cb"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${r() < .5 ? "150,120,80" : "255,250,240"},${.05 + r() * .12})`; g.lineWidth = .6 + r(); const x = r() * w, y = r() * h, a = r() * 6.28, l = 6 + r() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .5); g.stroke(); }
    // letters over letters: envelopes, stamps, postmarks, lines of ink
    for (let i = 0; i < 34; i++) {
      const x = r() * w, y = h * (.15 + .7 * r()), s = h * (.11 + .09 * r()), a = (r() - .5) * .9; for (const dx of [-w, 0, w]) { if (x + dx < -s * 2 || x + dx > w + s * 2) continue; g.save(); g.translate(x + dx, y); g.rotate(a); g.shadowColor = "rgba(60,40,20,.45)"; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = ["#fbf3e0", "#f7dfd6", "#e4ecf7", "#fdf6d9", "#eadff0"][i % 5]; g.fillRect(-s, -s * .62, s * 2, s * 1.24); g.shadowColor = "transparent";
        const k = 22, e = s * .10; for (let j = 0; j < k; j++) { g.fillStyle = j % 2 ? red : blue; const p = -s + (j / k) * s * 2; for (const yy of [-s * .62, s * .62 - e]) { g.beginPath(); g.moveTo(p + e * .4, yy); g.lineTo(p + e * .4 + s / k * 1.1, yy); g.lineTo(p + s / k * 1.1, yy + e); g.lineTo(p, yy + e); g.fill(); } }
        g.fillStyle = [red, "#e88b2d", "#2a8a6a", blue][i % 4]; g.fillRect(s * .52, -s * .42, s * .34, s * .40); g.fillStyle = "#fff"; g.font = `${s * .30}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("\u2665\uFE0E", s * .69, -s * .21);
        g.strokeStyle = "rgba(40,50,90,.55)"; g.lineWidth = s * .018; for (const q of [.20, .15]) { g.beginPath(); g.arc(s * .36, -s * .16, s * q, 0, 7); g.stroke(); } for (let j = 0; j < 3; j++) { g.beginPath(); for (let u = 0; u < 9; u++) g.lineTo(s * (-.10 + u * .035), -s * (.25 - j * .06) + Math.sin(u * 1.6) * s * .018); g.stroke(); }
        g.strokeStyle = ink; g.lineWidth = s * .02; for (let j = 0; j < 3; j++) { g.beginPath(); const q = .5 + r() * .45; for (let u = 0; u < 40; u++) g.lineTo(-s * .78 + (u / 40) * s * q, s * (.02 + j * .16) + Math.sin(u * 1.9 + j) * s * .03 * Math.sin(u * .7 + 1)); g.stroke(); } g.restore(); }
    }
    for (const y of [.035, .965]) { const e = h * .05, n = 72; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? red : blue; g.fillRect((i / n) * w, (y - .025) * h, w / n - 3, e); } }
  });
}

/** all the photos, side by side around a world */
export async function photoMap(w = 2048) {
  const rows: [number, number, number][] = [[.5, .235, 10], [.5 - .222, .19, 8], [.5 + .222, .19, 8]], h = w / 2, all = photos.filter((p) => !["055", "050", "051", "052"].includes(p)), pics: { im: ImageBitmap | HTMLImageElement; id: string; x: number; y: number; w: number; h: number }[] = []; let k = 0;
  for (const [mid, tall, n] of rows) for (let i = 0; i < n; i++) { const id = all[k++ % all.length], gap = w * .0055; pics.push({ im: null as never, id, x: ((i + (n === 8 ? .5 : 0)) / n) * w + gap / 2, y: (mid - tall / 2) * h + gap / 2, w: w / n - gap, h: tall * h - gap }); }
  for (const p of pics) p.im = await decode(await file(`/photos/${p.id}.webp`));
  const real = (p: { y: number; w: number; h: number }) => (p.w * Math.cos((.5 - (p.y + p.h / 2) / h) * Math.PI)) / p.h;
  const t = penMap(w, (g) => {
    g.fillStyle = "#07070f"; g.fillRect(0, 0, w, h); const r = dice(9); for (let i = 0; i < 900; i++) { const y = r() < .5 ? r() * .17 : 1 - r() * .17; disc(g, r() * w, y * h, .6 + r() * 1.6, `rgba(255,${180 + r() * 70},${150 + r() * 80},${.3 + r() * .7})`); }
    for (const p of pics) { const [x, y, cw, ch] = crop(p.id, real(p)); g.shadowColor = "#ffb48c"; g.shadowBlur = 14; g.fillStyle = "#ffcaa4"; g.fillRect(p.x - 1.5, p.y - 1.5, p.w + 3, p.h + 3); g.shadowBlur = 0; for (const dx of [0, -w]) if (p.x + dx + p.w > 0) g.drawImage(p.im, x * p.im.width, y * p.im.height, cw * p.im.width, ch * p.im.height, p.x + dx, p.y, p.w, p.h); }
  });
  pics.forEach((p) => "close" in p.im && p.im.close()); return t;
}
