import font from "./allure.json";

/* A pen that writes: letters made of single lines (EMS Allure by Sheldon B. Michaels, after Allura; SIL Open Font License).
   A text becomes one long way with the pen down on the paper, or up in the air between two lines. */
type P = [number, number];
type Glyph = [number, number[][]];
const G = font as unknown as Record<string, Glyph>, NO = G["?"];
// what the font has no letter for, but every phone writes by itself
G["'"] ??= [78, [[50, 284, 9, -16, -10, -17, -30, -44]]]; G["\u2026"] ??= [G["."][0] * 3, [0, 1, 2].flatMap((i) => G["."][1].map((l) => [l[0] + i * G["."][0], ...l.slice(1)]))];
const SAME: Record<string, string> = { "\u2019": "'", "\u2018": "'", "\u02bc": "'", "\u201a": ",", "\u2014": "\u2013", "\u2011": "-", "\u201e": "\u201c" };
const GAP = .37, plain = (a: string) => { const c = SAME[a] ?? a; return G[c] ?? G[c.normalize("NFD").replace(/[\u0300-\u036f]/g, "")] ?? null; };
/** can this text be written with the pen at all? */
export const writable = (s: string) => [...s].every((c) => /\s/.test(c) || !!plain(c));
const open = (g: Glyph) => g[1].map((l) => { const o: P[] = []; let x = 0, y = 0; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; o.push([x / 500, y / 500]); } return o; });
export const wideOf = (s: string) => [...s].reduce((w, c) => w + (c === " " ? GAP : (plain(c) ?? NO)[0] / 500), 0);
/** corners stay corners, everything else becomes round */
function soft(p: P[], step: number): P[] {
  if (p.length < 3) return p; const out: P[] = [p[0]], n = p.length, sharp = p.map((b, i) => { if (!i || i === n - 1) return true; const a = p[i - 1], c = p[i + 1], ax = b[0] - a[0], ay = b[1] - a[1], cx = c[0] - b[0], cy = c[1] - b[1]; return (ax * cx + ay * cy) / (Math.hypot(ax, ay) * Math.hypot(cx, cy) || 1) < .1; });
  for (let i = 0; i < n - 1; i++) { const b = p[i], c = p[i + 1], a = sharp[i] ? [2 * b[0] - c[0], 2 * b[1] - c[1]] : p[i - 1], d = sharp[i + 1] ? [2 * c[0] - b[0], 2 * c[1] - b[1]] : p[i + 2], k = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 1; j <= k; j++) { const t = j / k, f = (m: 0 | 1) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); out.push([f(0), f(1)]); } }
  return out;
}
/** a line of text: x and y is where it begins, size is the height of a capital letter times two */
export type Line = { text: string; x: number; y: number; size: number; /** at most this wide */ max?: number; align?: "left" | "center" | "right" };
/** how large every stroke was written, for the width of its line */
const sizes = new WeakMap<P[], number>();
export function strokes(lines: Line[]): P[][] {
  const out: P[][] = [];
  for (const l of lines) { let s = l.size; const w = wideOf(l.text); if (l.max && w * s > l.max) s = l.max / w; let x = l.x - (l.align === "right" ? w * s : l.align === "center" ? (w * s) / 2 : 0); for (const c of l.text) { if (c === " ") { x += GAP * s; continue; } const g = plain(c) ?? NO; for (const p of open(g)) { const q = soft(p, .012).map(([a, b]): P => [x + a * s, l.y + b * s]); sizes.set(q, s / .15); out.push(q); } x += (g[0] / 500) * s; } }
  return out;
}
export type Way = { /** when each point is reached (0 to 1) */ t: number[]; p: P[]; up: boolean[] };
/** strokes as a ribbon of ink, thick where the pen goes down and thin where it goes up, and the way of the pen */
export function ink(all: P[][], pen: { thin: number; thick: number }) {
  const P: number[] = [], S: number[] = [], F: number[] = [], way: Way = { t: [], p: [], up: [] }; let time = 0, last: P | null = null; const FAST = 2.6;
  for (const s of all) {
    const z = .46 + .54 * (sizes.get(s) ?? 1), o = { thin: pen.thin * z, thick: pen.thick * z };
    if (last) { const d = Math.hypot(s[0][0] - last[0], s[0][1] - last[1]); for (let k = 1; k <= 4; k++) { way.t.push(time + ((d / FAST) + .004) * (k / 4)); way.p.push([last[0] + (s[0][0] - last[0]) * (k / 4), last[1] + (s[0][1] - last[1]) * (k / 4)]); way.up.push(k < 4 && d > .004); } time += d / FAST + .004; }
    const n = s.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])); const L = len[n - 1] || 1e-3; let w0 = o.thin; const at: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q; const want = o.thin + (o.thick - o.thin) * Math.max(0, -dy - .15 * dx) ** 1.5; w0 += (want - w0) * .45; const end = Math.min(1, .45 + Math.min(len[i], L - len[i]) / (o.thick * 3)), w = n === 1 ? o.thick : w0 * end;
      at.push(P.length / 4); P.push(s[i][0] - dy * w, s[i][1] + dx * w, -1, w, s[i][0] + dy * w, s[i][1] - dx * w, 1, w); S.push(time + len[i], time + len[i]); way.t.push(time + len[i]); way.p.push(s[i]); way.up.push(false); if (i) F.push(at[i - 1], at[i - 1] + 1, at[i] + 1, at[i - 1], at[i] + 1, at[i]);
    }
    // round ends
    for (const [i, d] of [[0, -1], [n - 1, 1]] as [number, number][]) { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const q = Math.hypot(dx, dy) || 1; dx = (dx / q) * d; dy = (dy / q) * d; const w = P[at[i] * 4 + 3], c = P.length / 4, tt = time + len[i]; P.push(s[i][0], s[i][1], 0, w); S.push(tt); for (let k = 0; k <= 6; k++) { const r = -Math.PI / 2 + (k / 6) * Math.PI, x = dx * Math.cos(r) - dy * Math.sin(r), y = dy * Math.cos(r) + dx * Math.sin(r); P.push(s[i][0] + x * w, s[i][1] + y * w, 1, w); S.push(tt); if (k) F.push(c, c + k, c + k + 1); } }
    time += L; last = s[n - 1];
  }
  const T = time || 1; return { P: new Float32Array(P), S: new Float32Array(S.map((x) => x / T)), F, way: { ...way, t: way.t.map((x) => x / T) } };
}
/** where the pen is at this moment, and how high above the paper (0 to 1) */
export function penAt(w: Way, t: number) { const n = w.t.length; if (!n) return { x: 0, y: 0, up: 1 }; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (w.t[m] <= t) a = m; else b = m; } const k = Math.min(1, Math.max(0, (t - w.t[a]) / Math.max(1e-9, w.t[b] - w.t[a]))); return { x: w.p[a][0] + (w.p[b][0] - w.p[a][0]) * k, y: w.p[a][1] + (w.p[b][1] - w.p[a][1]) * k, up: (w.up[a] ? 1 - k : 0) + (w.up[b] ? k : 0) }; }
