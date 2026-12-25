import { ShapeUtils } from "three/src/extras/ShapeUtils.js";
import { Vector2 } from "three/src/math/Vector2.js";

/* The workbench. Every wheel, screw, petal and pearl is turned, cut or bent here from numbers, when the page opens.
   Units: the heart is about two wide. y is up, z looks at her. Nothing is loaded from anywhere. */

export type V2 = [number, number];
export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const unit = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** the same dice on every phone */
export function dice(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** what a surface is made of; the shader knows how each of them looks (see engine/jewel.ts) */
export const K = { gold: 0, turned: 1, rose: 2, steel: 3, grain: 4, stripes: 5, blue: 6, ruby: 7, pearl: 8, enamel: 9, words: 10, white: 11, stone: 12, dark: 13, straight: 14, paper: 15, print: 16, lamp: 17, glass: 18, wood: 19, milled: 20, blade: 21, digit: 22, lace: 23, photo: 24, wax: 25, hide: 26, cell: 27, leaf: 28 } as const;
export type Kind = (typeof K)[keyof typeof K];

/** a movement: three columns and a place */
export type M = [number, number, number, number, number, number, number, number, number, number, number, number];
export const still: M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const place = (x = 0, y = 0, z = 0): M => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
export function turn(axis: V3, a: number, at: V3 = [0, 0, 0]): M {
  const [x, y, z] = unit(axis), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c, at[0], at[1], at[2]];
}
export const scaled = (sx: number, sy = sx, sz = sx): M => [sx, 0, 0, 0, sy, 0, 0, 0, sz, 0, 0, 0];
export const go = (m: M, p: V3): V3 => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];
export const way = (m: M, p: V3): V3 => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
/** first b, then a */
export function after(a: M, b: M): M { const x = way(a, [b[0], b[1], b[2]]), y = way(a, [b[3], b[4], b[5]]), z = way(a, [b[6], b[7], b[8]]), t = go(a, [b[9], b[10], b[11]]); return [...x, ...y, ...z, ...t] as M; }
/** a frame whose z looks along d */
export function facing(d: V3, at: V3 = [0, 0, 0], up: V3 = [0, 1, 0]): M { const z = unit(d); let x = cross(up, z); if (Math.hypot(...x) < 1e-4) x = [1, 0, 0]; x = unit(x); const y = cross(z, x); return [...x, ...y, ...z, ...at] as M; }

/** corners, directions, a place on the surface, what it is made of, which part it belongs to */
export class Geo {
  P: number[] = []; N: number[] = []; U: number[] = []; K: number[] = []; G: number[] = []; F: number[] = [];
  kind: number = 0; part = 0; m: M = still; private flip = false;
  get n() { return this.K.length; }
  v(p: V3, n: V3, u = 0, v = 0) {
    const q = this.m === still ? p : go(this.m, p), d = this.m === still ? n : unit(way(this.m, n));
    this.P.push(q[0], q[1], q[2]); this.N.push(d[0], d[1], d[2]); this.U.push(u, v); this.K.push(this.kind); this.G.push(this.part); return this.K.length - 1;
  }
  tri(a: number, b: number, c: number) { if (this.flip) this.F.push(a, c, b); else this.F.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }
  /** everything made inside f is moved by m (and made of k) */
  with(m: M, f: () => void, k?: number) {
    const was = this.m, kind = this.kind, fl = this.flip; this.m = was === still ? m : after(was, m); if (k !== undefined) this.kind = k;
    const d = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[3] * (m[1] * m[8] - m[2] * m[7]) + m[6] * (m[1] * m[5] - m[2] * m[4]); if (d < 0) this.flip = !fl;
    f(); this.m = was; this.kind = kind; this.flip = fl; return this;
  }
  of(k: number, f: () => void) { const was = this.kind; this.kind = k; f(); this.kind = was; return this; }
}

/** a bent sheet; f gives the place for u and v from 0 to 1. Its front is where du x dv points */
export function sheet(g: Geo, nu: number, nv: number, f: (u: number, v: number) => V3, o: { uv?: (u: number, v: number) => V2; flip?: boolean; round?: boolean } = {}) {
  const at: number[] = [], e = 1e-3, s = o.flip ? -1 : 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), a = o.round ? f(u + e, v) : f(Math.min(1, u + e), v), b = o.round ? f(u - e, v) : f(Math.max(0, u - e), v), c = f(u, Math.min(1, v + e)), d = f(u, Math.max(0, v - e));
    let n = cross(sub(a, b), sub(c, d)); const l = Math.hypot(...n); n = l < 1e-12 ? [0, 0, 1] : [(n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s];
    const q = o.uv ? o.uv(u, v) : ([u, v] as V2); at.push(g.v(p, n, q[0], q[1]));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1; if (o.flip) g.quad(at[a], at[d], at[c], at[b]); else g.quad(at[a], at[b], at[c], at[d]); }
}

/** turned on a lathe around y. The profile runs from bottom to top, outside on its right. Corners sharper than `edge` stay sharp */
export function lathe(g: Geo, profile: V2[], seg = 32, o: { edge?: number; from?: number; to?: number } = {}) {
  const edge = o.edge ?? .6, a0 = o.from ?? 0, a1 = o.to ?? TAU, n = profile.length, dirs: V2[] = [];
  for (let i = 0; i < n - 1; i++) { const dx = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = Math.hypot(dx, dy) || 1; dirs.push([dy / l, -dx / l]); }
  let len = 0;
  for (let i = 0; i < n - 1; i++) {
    const A = profile[i], B = profile[i + 1], d = dirs[i], mid = (q: V2 | undefined): V2 => { if (!q || Math.acos(clamp(q[0] * d[0] + q[1] * d[1], -1, 1)) > edge) return d; const x = q[0] + d[0], y = q[1] + d[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const na = mid(dirs[i - 1]), nb = mid(dirs[i + 1]), l = Math.hypot(B[0] - A[0], B[1] - A[1]), row = (q: V2, m: V2, v: number) => { const r: number[] = []; for (let k = 0; k <= seg; k++) { const t = a0 + ((a1 - a0) * k) / seg, c = Math.cos(t), s = Math.sin(t); r.push(g.v([q[0] * c, q[1], q[0] * s], [m[0] * c, m[1], m[0] * s], k / seg, v)); } return r; };
    const a = row(A, na, len), b = row(B, nb, len + l); len += l;
    for (let k = 0; k < seg; k++) { if (A[0] > 1e-6) g.tri(a[k], b[k], a[k + 1]); if (B[0] > 1e-6) g.tri(a[k + 1], b[k], b[k + 1]); }
  }
}
/** the same, but its axis is z (like a wheel lying on the table in front of her) */
export const disc = (g: Geo, profile: V2[], seg = 32, o: { edge?: number } = {}) => g.with([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0], () => lathe(g, profile, seg, o));

const area = (p: V2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const ccw = (p: V2[], want: boolean) => (area(p) > 0 === want ? p : [...p].reverse());
/** the directions to the outside at every corner (material on the left of the line) */
function sides(p: V2[]) {
  const n = p.length, e: V2[] = p.map((a, i) => { const b = p[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
  return p.map((_, i) => { const a = e[(i + n - 1) % n], b = e[i], c = a[0] * b[0] + a[1] * b[1], k = 1 / Math.max(.35, 1 + c); return { a, b, off: [(a[0] + b[0]) * k, (a[1] + b[1]) * k] as V2, sharp: c < .8 }; });
}
/** cut out of a plate that lies in x and y, from z0 to z1, with polished edges all around */
export function plate(g: Geo, outline: V2[], holes: V2[][], z0: number, z1: number, bevel = .004, o: { face?: number; edge?: number; back?: boolean; uv?: (x: number, y: number) => V2 } = {}) {
  const loops = [ccw(outline, true), ...holes.map((h) => ccw(h, false))], uv = o.uv ?? ((x: number, y: number) => [x, y] as V2), info = loops.map(sides);
  const face = (z: number, up: boolean) => {
    const pts = loops.map((l, i) => l.map((p, j) => new Vector2(p[0] - info[i][j].off[0] * bevel, p[1] - info[i][j].off[1] * bevel))), tris = ShapeUtils.triangulateShape(pts[0], pts.slice(1));
    g.of(o.face ?? g.kind, () => { const at = pts.flat().map((p) => { const t = uv(p.x, p.y); return g.v([p.x, p.y, z], [0, 0, up ? 1 : -1], t[0], t[1]); }); for (const [a, b, c] of tris) { const A = pts.flat()[a], B = pts.flat()[b], C = pts.flat()[c], s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0 === up; if (s) g.tri(at[a], at[b], at[c]); else g.tri(at[a], at[c], at[b]); } });
  };
  face(z1, true); if (o.back !== false) face(z0, false);
  g.of(o.edge ?? g.kind, () => loops.forEach((l, i) => {
    const n = l.length, I = info[i], ring = (z: number, inset: number, up: number) => l.map((p, j) => { const s = I[j], x = p[0] - s.off[0] * inset, y = p[1] - s.off[1] * inset, t = uv(x, y); const one = (d: V2) => { const h = Math.hypot(1, up); return g.v([x, y, z], [d[0] / h, d[1] / h, up / h], t[0], t[1]); }; if (s.sharp) return [one(s.a), one(s.b)]; const m = Math.hypot(...s.off) || 1; const q = one([s.off[0] / m, s.off[1] / m]); return [q, q]; });
    const band = (a: number[][], b: number[][]) => { for (let j = 0; j < n; j++) { const k = (j + 1) % n; g.quad(a[j][1], a[k][0], b[k][0], b[j][1]); } };
    band(ring(z1 - bevel, 0, 1), ring(z1, bevel, 1)); if (o.back !== false) band(ring(z0, bevel, -1), ring(z0 + bevel, 0, -1)); band(ring(o.back === false ? z0 : z0 + bevel, 0, 0), ring(z1 - bevel, 0, 0));
  }));
}

/** a wire along a path; r may change along it (t from 0 to 1) */
export function wire(g: Geo, path: V3[], r: number | ((t: number) => number), n = 8, o: { closed?: boolean; flat?: number; up?: V3; caps?: boolean } = {}) {
  const c = path.length, R = typeof r === "number" ? () => r : r, T = path.map((_, i) => unit(o.closed ? sub(path[(i + 1) % c], path[(i + c - 1) % c]) : sub(path[Math.min(c - 1, i + 1)], path[Math.max(0, i - 1)])));
  let x: V3 = o.up ? unit(cross(o.up, T[0])) : unit(cross(Math.abs(T[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0], T[0])); const X: V3[] = [];
  for (let i = 0; i < c; i++) { if (o.up) { const q = cross(o.up, T[i]); if (Math.hypot(...q) > 1e-3) x = unit(q); } else { const d = dot(x, T[i]); x = unit(sub(x, [T[i][0] * d, T[i][1] * d, T[i][2] * d])); } X.push(x); }
  if (o.closed && !o.up) { const y = cross(T[0], X[0]), d = dot(x, T[0]), e = unit(sub(x, [T[0][0] * d, T[0][1] * d, T[0][2] * d])), tw = Math.atan2(dot(e, y), dot(e, X[0])); for (let i = 0; i < c; i++) { const a = (-tw * i) / c, Y = cross(T[i], X[i]); X[i] = unit(add([X[i][0] * Math.cos(a), X[i][1] * Math.cos(a), X[i][2] * Math.cos(a)], Y, Math.sin(a))); } }
  const rows: number[][] = [], f = o.flat ?? 1; let len = 0;
  for (let i = 0; i <= (o.closed ? c : c - 1); i++) {
    const k = i % c, y = cross(T[k], X[k]), q = R(i / (o.closed ? c : c - 1)), row: number[] = []; if (i) len += Math.hypot(...sub(path[k], path[(i - 1) % c]));
    for (let j = 0; j <= n; j++) { const a = (j / n) * TAU, ca = Math.cos(a), sa = Math.sin(a), d = add([X[k][0] * ca, X[k][1] * ca, X[k][2] * ca], y, sa * f), m = unit(add([X[k][0] * ca * f, X[k][1] * ca * f, X[k][2] * ca * f], y, sa)); row.push(g.v(add(path[k], d, q), m, j / n, len)); }
    rows.push(row);
  }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) g.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  if (!o.closed && o.caps !== false) for (const e of [0, 1]) {
    const k = e ? c - 1 : 0, d: V3 = e ? T[k] : [-T[k][0], -T[k][1], -T[k][2]], mid = g.v(path[k], d), y = cross(T[k], X[k]), q = R(e), at: number[] = [];
    for (let j = 0; j <= n; j++) { const a = (j / n) * TAU; at.push(g.v(add(path[k], add([X[k][0] * Math.cos(a), X[k][1] * Math.cos(a), X[k][2] * Math.cos(a)], y, Math.sin(a) * f), q), d)); }
    for (let j = 0; j < n; j++) if (e) g.tri(mid, at[j], at[j + 1]); else g.tri(mid, at[j + 1], at[j]);
  }
}

/** a ball, or an egg */
export function ball(g: Geo, r: number, seg = 16, rings = 10, o: { sy?: number; from?: number; to?: number } = {}) {
  const sy = o.sy ?? 1, a = o.from ?? 0, b = o.to ?? 1, rows: number[][] = [];
  for (let j = 0; j <= rings; j++) { const t = Math.PI * (a + ((b - a) * j) / rings), y = -Math.cos(t), s = Math.sin(t), row: number[] = []; for (let i = 0; i <= seg; i++) { const q = (i / seg) * TAU, n = unit([s * Math.cos(q), y / sy, s * Math.sin(q)]); row.push(g.v([r * s * Math.cos(q), r * sy * y, r * s * Math.sin(q)], n, i / seg, j / rings)); } rows.push(row); }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { if (j || a > 0) g.tri(rows[j][i], rows[j + 1][i], rows[j][i + 1]); if (j < rings - 1 || b < 1) g.tri(rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]); }
}

/** round corners for a polygon: every corner sharper than `edge` becomes a small arc */
export function round(p: V2[], r: number, edge = .5, n = 4): V2[] {
  const c = p.length, out: V2[] = [];
  for (let i = 0; i < c; i++) {
    const A = p[(i + c - 1) % c], B = p[i], C = p[(i + 1) % c], ax = A[0] - B[0], ay = A[1] - B[1], bx = C[0] - B[0], by = C[1] - B[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), t = Math.PI - Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1));
    if (t < edge) { out.push(B); continue; }
    const q = Math.min(r, la * .48, lb * .48), a: V2 = [B[0] + (ax / la) * q, B[1] + (ay / la) * q], b: V2 = [B[0] + (bx / lb) * q, B[1] + (by / lb) * q];
    for (let k = 0; k <= n; k++) { const s = k / n, u = (1 - s) * (1 - s), v = 2 * s * (1 - s), w = s * s; out.push([a[0] * u + B[0] * v + b[0] * w, a[1] * u + B[1] * v + b[1] * w]); }
  }
  return out;
}
export const circle = (r: number, n = 48, x = 0, y = 0): V2[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
export const arc = (r: number, a: number, b: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [r * Math.cos(t), r * Math.sin(t)]; });
