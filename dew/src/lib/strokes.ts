import { fromB64, sealed, toB64, unsealed } from "./b64";
import type { Who } from "./ink";

/* What a finger has written on misted glass, small enough to travel inside a link. Everything is measured in widths of the
   glass, so it looks the same on every phone. */
export type Note = { /** every stroke: x, y, x, y ... */ strokes: number[][]; /** half as wide as the finger */ r: number; who: Who | null };
const Q = 1000, MOST = 1500;
/** points in even steps along the line, a little smoother than the hand was */
export function even(s: number[], step: number): number[] {
  const n = s.length / 2; if (n < 2) return s.slice(0, 2); const out = [s[0], s[1]]; let x = s[0], y = s[1], left = step;
  for (let i = 1; i < n; i++) { let X = s[i * 2], Y = s[i * 2 + 1], d = Math.hypot(X - x, Y - y); while (d >= left) { x += ((X - x) * left) / d; y += ((Y - y) * left) / d; out.push(x, y); d = Math.hypot(X - x, Y - y); left = step; } left -= d; x = X; y = Y; }
  const m = out.length; if (Math.hypot(out[m - 2] - x, out[m - 1] - y) > step * .25) out.push(x, y); for (let i = 1; i < out.length / 2 - 1; i++) for (const c of [0, 1]) out[i * 2 + c] = out[i * 2 + c] * .6 + (out[i * 2 - 2 + c] + out[i * 2 + 2 + c]) * .2; return out;
}
export const long = (all: number[][]) => all.reduce((a, s) => { for (let i = 2; i < s.length; i += 2) a += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return a; }, 0);
export function pack(n: Note): string {
  const total = long(n.strokes), step = Math.max(.017, total / (MOST / 2)), b: number[] = [1 | (n.who === "a" ? 2 : n.who === "b" ? 4 : 0), Math.max(1, Math.min(255, Math.round(n.r * 2000)))], put = (v: number) => { let z = v < 0 ? -v * 2 - 1 : v * 2; while (z > 127) { b.push((z & 127) | 128); z >>= 7; } b.push(z); };
  for (const s of n.strokes.slice(0, 160)) { const e = even(s, step); if (!e.length) continue; let x = 0, y = 0; put(e.length / 2); for (let i = 0; i < e.length; i += 2) { const X = Math.round(e[i] * Q), Y = Math.round(e[i + 1] * Q); put(X - x); put(Y - y); x = X; y = Y; } }
  return sealed(toB64(Uint8Array.from(b)));
}
export function unpack(code: string): Note | null {
  try {
    const u = unsealed(code); if (!u || u.length > 9000) return null; const b = fromB64(u); if (!(b[0] & 1) || b.length < 5) return null; let i = 2; const get = () => { let v = 0, k = 0, c = 0; do { if (i >= b.length) throw 0; c = b[i++]; v |= (c & 127) << k; k += 7; } while (c > 127 && k < 28); return v & 1 ? -(v + 1) / 2 : v / 2; }, strokes: number[][] = [];
    while (i < b.length) { const n = get(); if (n < 1 || n > 4000) return null; const s: number[] = []; let x = 0, y = 0; for (let k = 0; k < n; k++) { x += get(); y += get(); if (Math.abs(x) > 9 * Q || Math.abs(y) > 9 * Q) return null; s.push(x / Q, y / Q); } strokes.push(s); }
    return strokes.length ? { strokes, r: Math.max(.004, b[1] / 2000), who: b[0] & 2 ? "a" : b[0] & 4 ? "b" : null } : null;
  } catch { return null; }
}
/** a soft curve through all points: x, y, and 1 where the finger comes down. every: how many steps from one point to the next */
export function dots(strokes: number[][], every = 5): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const s of strokes) { const n = s.length / 2, P = (i: number, c: number) => s[Math.max(0, Math.min(n - 1, i)) * 2 + c]; let on = 1; for (let i = 0; i < n - 1; i++) for (let k = 0; k < every; k++) { const t = k / every, u = t * t, v = u * t, f = (c: number) => .5 * (2 * P(i, c) + (P(i + 1, c) - P(i - 1, c)) * t + (2 * P(i - 1, c) - 5 * P(i, c) + 4 * P(i + 1, c) - P(i + 2, c)) * u + (3 * P(i, c) - P(i - 1, c) - 3 * P(i + 1, c) + P(i + 2, c)) * v); out.push([f(0), f(1), on]); on = 0; } out.push([P(n - 1, 0), P(n - 1, 1), on]); }
  return out;
}
/** the same writing, as large as it fits into this place. Never larger than a real finger would write */
export function laid(n: Note, b: { x: number; y: number; w: number; h: number }, most = 15) { const d = dots(n.strokes); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of d) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k = Math.min(b.w / (x1 - x0 + 2 * n.r), b.h / (y1 - y0 + 2 * n.r), most / n.r), cx = b.x + b.w / 2, cy = b.y + b.h / 2; return { r: Math.max(4, n.r * k), dots: d.map(([x, y, on]): [number, number, number] => [cx + (x - (x0 + x1) / 2) * k, cy + (y - (y0 + y1) / 2) * k, on]) }; }
