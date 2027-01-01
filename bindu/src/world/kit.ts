import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three";

/* The carpenter. Everything in this world is turned on a lathe, sawn out of a board, or planed into a block, and every edge has been
   broken with a bit of sandpaper, because that is where wood catches the light.
   Every dot of a surface knows: which of the piece's colours it has (0, 1, 2), or 3 bare wood, 4 white, 5 black, 6 gold;
   how it was worked (0 turned, 1 sawn, 2 planed); and how far along the piece it lies. In centimetres. */
export type Tone = number;
type P2 = [number, number];
/** a move: where to, turned how (around x, y, z), how large (all around, or along x, y, z) */
export type At = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number | [number, number, number] };
export const TURNED = 0, SAWN = 1, PLANED = 2;

export class Work {
  /** how finely it is worked: 1 for what one sees from close up */
  constructor(readonly fine = 1) {}
  private f(n: number, least = 6) { return Math.max(least, Math.round(n * this.fine)); }
  p: number[] = []; n: number[] = []; w: number[] = []; i: number[] = [];
  private start() { return this.p.length / 3; }
  private dot(x: number, y: number, z: number, nx: number, ny: number, nz: number, tone: number, how: number, along: number) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.w.push(tone, how, along); return this.p.length / 3 - 1; }
  /** everything that f makes is moved together */
  move(at: At, f: (w: Work) => void) {
    const a = this.start(); f(this); const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 } = at, s = typeof at.s === "number" ? [at.s, at.s, at.s] : at.s ?? [1, 1, 1], cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const go = (v: number[]) => { let [X, Y, Z] = v; [X, Y] = [X * cz - Y * sz, X * sz + Y * cz]; [Y, Z] = [Y * cx - Z * sx, Y * sx + Z * cx]; [X, Z] = [X * cy + Z * sy, -X * sy + Z * cy]; return [X, Y, Z]; };
    for (let k = a; k < this.start(); k++) { const q = go([this.p[k * 3] * s[0], this.p[k * 3 + 1] * s[1], this.p[k * 3 + 2] * s[2]]), m = go([this.n[k * 3] / s[0], this.n[k * 3 + 1] / s[1], this.n[k * 3 + 2] / s[2]]), l = Math.hypot(m[0], m[1], m[2]) || 1; this.p[k * 3] = q[0] + x; this.p[k * 3 + 1] = q[1] + y; this.p[k * 3 + 2] = q[2] + z; this.n[k * 3] = m[0] / l; this.n[k * 3 + 1] = m[1] / l; this.n[k * 3 + 2] = m[2] / l; }
    return this;
  }
  /** turned on the lathe. line: [radius, height, how round this corner is, colour from here on] from the bottom up. n: how finely */
  turn(line: [number, number, number?, Tone?][], n = 20) { n = this.f(n);
    type Q = { r: number; y: number; nr: number; ny: number; t: number }; const out: Q[] = []; let tone = line[0][3] ?? 0;
    for (let k = 0; k < line.length - 1; k++) { if (line[k][3] !== undefined) tone = line[k][3]!;
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy) || 1e-6, nr = dy / l, ny = -dr / l, c0 = k > 0 ? line[k][2] ?? 0 : 0, c1 = k < line.length - 2 ? line[k + 1][2] ?? 0 : 0;
      const cut = (c: number, other: [number, number], here: [number, number], ux: number, uy: number) => { const ax = other[0] - here[0], ay = other[1] - here[1], al = Math.hypot(ax, ay) || 1, cos = Math.max(-.999, Math.min(.999, (ax * ux + ay * uy) / al)), half = Math.acos(cos) / 2; return Math.min(c / Math.tan(Math.max(.05, half)), al * .48, l * .48); };
      const a = c0 ? cut(c0, [line[k - 1][0], line[k - 1][1]], [r0, y0], dr / l, dy / l) : 0, b = c1 ? cut(c1, [line[k + 2][0], line[k + 2][1]], [r1, y1], -dr / l, -dy / l) : 0;
      out.push({ r: r0 + (dr * a) / l, y: y0 + (dy * a) / l, nr, ny, t: tone }, { r: r1 - (dr * b) / l, y: y1 - (dy * b) / l, nr, ny, t: tone });
      if (c1) { // the round corner: a soft bend from this edge to the next
        const [r2, y2] = line[k + 2], dr2 = r2 - r1, dy2 = y2 - y1, l2 = Math.hypot(dr2, dy2) || 1e-6, n2r = dy2 / l2, n2y = -dr2 / l2, b2 = cut(c1, [r0, y0], [r1, y1], dr2 / l2, dy2 / l2), S: P2 = [r1 - (dr * b) / l, y1 - (dy * b) / l], E: P2 = [r1 + (dr2 * b2) / l2, y1 + (dy2 * b2) / l2], turn = Math.acos(Math.max(-1, Math.min(1, nr * n2r + ny * n2y))), m = Math.max(1, Math.round((turn / .55) * this.fine)); let t2 = tone; for (let j = 1; j < m; j++) { const t = j / m; if (t > .5 && line[k + 1][3] !== undefined) t2 = line[k + 1][3]!; const u = 1 - t, x = u * u * S[0] + 2 * u * t * r1 + t * t * E[0], y = u * u * S[1] + 2 * u * t * y1 + t * t * E[1], ar = nr * u + n2r * t, ay = ny * u + n2y * t, al = Math.hypot(ar, ay) || 1; out.push({ r: x, y, nr: ar / al, ny: ay / al, t: t2 }); } } }
    // where the colour changes the edge is there twice
    const rings: Q[] = []; out.forEach((q, k) => { const b = out[k - 1]; if (b && b.t !== q.t && Math.hypot(b.r - q.r, b.y - q.y) > 1e-5) rings.push({ ...q, t: b.t }); rings.push(q); });
    const a = this.start(); let along = 0; rings.forEach((q, k) => { const b = rings[k - 1]; if (b) along += Math.hypot(b.r - q.r, b.y - q.y); for (let s = 0; s <= n; s++) { const f = (s / n) * Math.PI * 2, c = Math.cos(f), d = Math.sin(f); this.dot(q.r * c, q.y, q.r * d, q.nr * c, q.ny, q.nr * d, q.t, TURNED, along); } });
    for (let k = 0; k < rings.length - 1; k++) { if (Math.hypot(rings[k].r - rings[k + 1].r, rings[k].y - rings[k + 1].y) < 1e-5) continue; for (let s = 0; s < n; s++) { const u = a + k * (n + 1) + s, v = u + n + 1; if (rings[k].r > 1e-4) this.i.push(u, v, u + 1); if (rings[k + 1].r > 1e-4) this.i.push(u + 1, v, v + 1); } }
    return this;
  }
  /** a ball, or an egg. from, to: only a part of it (-1 the lowest, 1 the highest) */
  ball(r: number, y = 0, o: { n?: number; m?: number; tall?: number; from?: number; to?: number; tone?: Tone; tones?: [number, Tone][] } = {}) {
    const { tall = 1, from = -1, to = 1, tone = 0 } = o, n = this.f(o.n ?? 20), m = this.f(o.m ?? 12, 4), a0 = Math.asin(from), a1 = Math.asin(to), a = this.start(), at = (k: number) => a0 + ((a1 - a0) * k) / m; let along = 0;
    for (let k = 0; k <= m; k++) { const f = at(k), c = Math.cos(f), s = Math.sin(f), nl = Math.hypot(c, s / tall), t = (o.tones ?? []).reduce((b, [h, v]) => (s >= h ? v : b), tone); for (let q = 0; q <= n; q++) { const g = (q / n) * Math.PI * 2; this.dot(r * c * Math.cos(g), y + r * s * tall, r * c * Math.sin(g), (c / nl) * Math.cos(g), s / tall / nl, (c / nl) * Math.sin(g), t, TURNED, along); } along += (r * (a1 - a0)) / m; }
    for (let k = 0; k < m; k++) for (let q = 0; q < n; q++) { const u = a + k * (n + 1) + q, v = u + n + 1; if (k > 0 || from > -1) this.i.push(u, v, u + 1); if (k < m - 1 || to < 1) this.i.push(u + 1, v, v + 1); } return this;
  }
  /** planed: any block without hollows. corners, and for every side its corners counter-clockwise. c: how much of the edges was sanded away. tones: the colour of every side */
  block(v: [number, number, number][], sides: number[][], c: number, tones: Tone | Tone[] = 0, how = PLANED) {
    const at = new Map<string, number>(), edge = new Map<string, [number, number, number]>(), round = new Map<number, [number, number][]>();
    sides.forEach((f, k) => { const t = Array.isArray(tones) ? tones[k] ?? 0 : tones, A = v[f[0]], B = v[f[1]], C = v[f[2]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - B[0], C[1] - B[1], C[2] - B[2]], N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nl = Math.hypot(N[0], N[1], N[2]), m = f.length, ids: number[] = [];
      f.forEach((id, j) => { const P = v[id], dir = (o: [number, number, number]) => { const d = [o[0] - P[0], o[1] - P[1], o[2] - P[2]], l = Math.hypot(d[0], d[1], d[2]); return d.map((q) => q / l); }, a = dir(v[f[(j + m - 1) % m]]), b = dir(v[f[(j + 1) % m]]), sin = Math.sqrt(Math.max(.02, 1 - (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) ** 2)), k2 = c / sin; const q = this.dot(P[0] + (a[0] + b[0]) * k2, P[1] + (a[1] + b[1]) * k2, P[2] + (a[2] + b[2]) * k2, N[0] / nl, N[1] / nl, N[2] / nl, t, how, P[0]); ids.push(q); at.set(`${k}:${id}`, q); });
      for (let j = 1; j < m - 1; j++) this.i.push(ids[0], ids[j], ids[j + 1]); f.forEach((id, j) => { const nx = f[(j + 1) % m]; edge.set(`${id}:${nx}`, [k, id, nx]); (round.get(id) ?? round.set(id, []).get(id)!).push([k, nx]); }); });
    for (const [k, [f, a, b]] of edge) { const o = edge.get(k.split(":").reverse().join(":")); if (!o || f > o[0]) continue; const p = at.get(`${f}:${a}`)!, q = at.get(`${f}:${b}`)!, r = at.get(`${o[0]}:${b}`)!, s = at.get(`${o[0]}:${a}`)!; this.i.push(q, p, s, q, s, r); }
    for (const [id, l] of round) { // around every corner, from side to side
      const order: number[] = [l[0][0]]; let f = l[0][0], g = 0; while (order.length < l.length && g++ < 9) { const nx = sides[f][(sides[f].indexOf(id) + 1) % sides[f].length], e = edge.get(`${nx}:${id}`); if (!e) break; f = e[0]; if (f === order[0]) break; order.push(f); } const q = order.map((k) => at.get(`${k}:${id}`)!); for (let j = 1; j < q.length - 1; j++) this.i.push(q[0], q[j + 1], q[j]); }
    return this;
  }
  box(w: number, h: number, d: number, c = .08, tones: Tone | Tone[] = 0) { const x = w / 2, z = d / 2; return this.block([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, h, -z], [x, h, -z], [x, h, z], [-x, h, z]], [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], c, tones); }
  /** a roof: w wide, h high, d deep */
  roof(w: number, h: number, d: number, c = .08, tones: Tone | Tone[] = 0) { const x = w / 2, z = d / 2; return this.block([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [0, h, -z], [0, h, z]], [[0, 1, 2, 3], [3, 2, 5], [1, 0, 4], [2, 1, 4, 5], [0, 3, 5, 4]], c, tones); }
  /** sawn out of a board that lies in front of us (x, y), d thick. holes too. faces and edge can have different colours */
  saw(line: P2[], d: number, c = .08, face: Tone = 0, rim: Tone = 3, holes: P2[][] = [], back: Tone = face) {
    const all = [line, ...holes], V = (l: P2[]) => l.map(([x, y]) => new Vector2(x, y)); if (ShapeUtils.isClockWise(V(line))) line.reverse(); for (const h of holes) if (!ShapeUtils.isClockWise(V(h))) h.reverse();
    // every corner a little further in
    const ins = all.map((l) => l.map((p, k): P2 => { const a = l[(k + l.length - 1) % l.length], b = l[(k + 1) % l.length], u = norm(p[0] - a[0], p[1] - a[1]), w = norm(b[0] - p[0], b[1] - p[1]), m = norm(-(u[1] + w[1]), u[0] + w[0]), s = Math.max(.5, m[0] * -u[1] + m[1] * u[0]); return [p[0] + (m[0] * c) / s, p[1] + (m[1] * c) / s]; }));
    const tri = ShapeUtils.triangulateShape(V(ins[0]), ins.slice(1).map(V)), flat = ins.flat(); for (const side of [1, -1]) { const a = this.start(); for (const [x, y] of flat) this.dot(x, y, (side * d) / 2, 0, 0, side, side > 0 ? face : back, SAWN, x); for (const t of tri) side > 0 ? this.i.push(a + t[0], a + t[1], a + t[2]) : this.i.push(a + t[0], a + t[2], a + t[1]); }
    all.forEach((l, q) => { const m = l.length, I = ins[q]; let along = 0; const a = this.start(), soft = l.map((p, k) => { const o = l[(k + m - 1) % m], b = l[(k + 1) % m], u = norm(p[0] - o[0], p[1] - o[1]), w = norm(b[0] - p[0], b[1] - p[1]); return { u: [u[1], -u[0]] as P2, w: [w[1], -w[0]] as P2, sharp: u[0] * w[0] + u[1] * w[1] < .8 }; });
      for (let k = 0; k < m; k++) { const k2 = (k + 1) % m, p = l[k], b = l[k2], len = Math.hypot(b[0] - p[0], b[1] - p[1]), n0 = soft[k].sharp ? soft[k].w : norm(soft[k].u[0] + soft[k].w[0], soft[k].u[1] + soft[k].w[1]), n1 = soft[k2].sharp ? soft[k2].u : norm(soft[k2].u[0] + soft[k2].w[0], soft[k2].u[1] + soft[k2].w[1]), z = d / 2, row = (e: P2, i: P2, n: P2, s: number) => { this.dot(i[0], i[1], -z, 0, 0, -1, rim, SAWN, s); this.dot(e[0], e[1], -z + c, n[0], n[1], 0, rim, SAWN, s); this.dot(e[0], e[1], z - c, n[0], n[1], 0, rim, SAWN, s); this.dot(i[0], i[1], z, 0, 0, 1, rim, SAWN, s); }; row(p, I[k], n0, along); along += len; row(b, I[k2], n1, along); }
      for (let k = 0; k < m; k++) { const s = a + k * 8; for (let j = 0; j < 3; j++) this.i.push(s + j, s + j + 4, s + j + 5, s + j, s + j + 5, s + j + 1); } });
    return this;
  }
  /** a bent stick through some points */
  stick(pts: [number, number, number][], r: number | ((t: number) => number), o: { n?: number; tone?: Tone; caps?: boolean } = {}) {
    const { tone = 3 } = o, n = this.f(o.n ?? 10, 5), R = typeof r === "number" ? () => r : r, a = this.start(), m = pts.length; let along = 0, up: number[] = [0, 1, 0]; const d0 = sub3(pts[1], pts[0]); if (Math.abs(d0[1]) > .9 * Math.hypot(...d0)) up = [1, 0, 0]; const rim: number[][] = [];
    pts.forEach((p, k) => { const d = unit3(sub3(pts[Math.min(m - 1, k + 1)], pts[Math.max(0, k - 1)])), e = unit3(cross3(d, up)), f = cross3(e, d); up = f; if (k) along += Math.hypot(...sub3(p, pts[k - 1])); const q = R(k / (m - 1)); for (let s = 0; s <= n; s++) { const g = (s / n) * Math.PI * 2, c = Math.cos(g), b = Math.sin(g), N = [e[0] * c + f[0] * b, e[1] * c + f[1] * b, e[2] * c + f[2] * b]; this.dot(p[0] + N[0] * q, p[1] + N[1] * q, p[2] + N[2] * q, N[0], N[1], N[2], tone, TURNED, along); } if (k === 0 || k === m - 1) rim.push(d.map((v) => (k ? v : -v))); });
    for (let k = 0; k < m - 1; k++) for (let s = 0; s < n; s++) { const u = a + k * (n + 1) + s, v = u + n + 1; this.i.push(u, v, u + 1, u + 1, v, v + 1); }
    if (o.caps !== false) for (const e of [0, 1]) { const k = e ? m - 1 : 0, N = rim[e], c = this.dot(pts[k][0], pts[k][1], pts[k][2], N[0], N[1], N[2], tone, SAWN, 0), b = this.start(); for (let s = 0; s <= n; s++) { const q = (a + k * (n + 1) + s) * 3; this.dot(this.p[q], this.p[q + 1], this.p[q + 2], N[0], N[1], N[2], tone, SAWN, 0); } for (let s = 0; s < n; s++) e ? this.i.push(c, b + s + 1, b + s) : this.i.push(c, b + s, b + s + 1); } return this;
  }
  /** a sheet that is bent any way one likes, with a picture on it (tone 9): u from left to right, v from bottom to top */
  page(f: (u: number, v: number) => [number, number, number], nu: number, nv: number) { const a = this.start(), e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), du = sub3(f(u + e, v), f(u - e, v)), dv = sub3(f(u, v + e), f(u, v - e)), n = unit3(cross3(du, dv)); this.dot(p[0], p[1], p[2], n[0], n[1], n[2], 9, u, v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = a + j * (nu + 1) + i, r = q + nu + 1; this.i.push(q, q + 1, r, q + 1, r + 1, r); } return this; }
  /** any bent surface: u goes around (0 to 1), v along it. inside: the other side of it is the one that is seen */
  skin(f: (u: number, v: number) => [number, number, number], nu: number, nv: number, tone: Tone = 0, inside = false, how = TURNED) { nu = this.f(nu, 4); nv = this.f(nv, 2); const a = this.start(), e = 1e-3, s = inside ? -1 : 1; for (let j = 0; j <= nv; j++) { let along = 0; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, v0 = Math.max(0, v - e), v1 = Math.min(1, v + e), p = f(u, v), du = sub3(f(u + e, v), f(u - e, v)), dv = sub3(f(u, v1), f(u, v0)), n = unit3(cross3(du, dv)); if (!i && j) along = Math.hypot(...sub3(p, f(u, v - 1 / nv))); this.dot(p[0], p[1], p[2], n[0] * s, n[1] * s, n[2] * s, tone, how, v * 12 + along * 0); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = a + j * (nu + 1) + i, r = q + nu + 1; if (inside) this.i.push(q, r, q + 1, q + 1, r, r + 1); else this.i.push(q, q + 1, r, q + 1, r + 1, r); } return this; }
  done() { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute("work", new BufferAttribute(new Float32Array(this.w), 3)); g.setIndex(this.p.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(this.i), 1) : new BufferAttribute(new Uint16Array(this.i), 1)); return g; }
}
const norm = (x: number, y: number): P2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, sub3 = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit3 = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross3 = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const work = (f: (w: Work) => void, fine = 1) => { const w = new Work(fine); f(w); return w.done(); };
/** a drawn outline ("M0 0C1 2 3 4 5 6L7 8Z", only M L C Q Z, no spaces needed after letters) as points. fine: how many per curve */
export function outline(d: string, fine = 8, k = 1): P2[] {
  const out: P2[] = [], t = d.match(/[MLCQZ]|-?\d*\.?\d+/g) ?? []; let i = 0, c = "M", x = 0, y = 0; const num = () => Number(t[i++]) * k;
  while (i < t.length) { if (/[MLCQZ]/.test(t[i])) { c = t[i++]; if (c === "Z") break; } if (c === "M" || c === "L") { x = num(); y = num(); out.push([x, y]); } else if (c === "C") { const a = [num(), num(), num(), num(), num(), num()]; for (let j = 1; j <= fine; j++) { const s = j / fine, u = 1 - s; out.push([u * u * u * x + 3 * u * u * s * a[0] + 3 * u * s * s * a[2] + s * s * s * a[4], u * u * u * y + 3 * u * u * s * a[1] + 3 * u * s * s * a[3] + s * s * s * a[5]]); } x = a[4]; y = a[5]; } else if (c === "Q") { const a = [num(), num(), num(), num()]; for (let j = 1; j <= fine; j++) { const s = j / fine, u = 1 - s; out.push([u * u * x + 2 * u * s * a[0] + s * s * a[2], u * u * y + 2 * u * s * a[1] + s * s * a[3]]); } x = a[2]; y = a[3]; } }
  return out.filter((p, j) => { const q = out[(j + out.length - 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
}
