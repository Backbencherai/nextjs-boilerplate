import { LONG } from "../world/table";

/* What a finger draws becomes rows of tiles. All lengths in tiles: one from each to the next. */
export type Spot = { x: number; z: number; /** which way the row goes here */ a: number; /** which row */ k: number; /** when the wave comes, counted in tiles */ at: number; /** it comes from the other side */ back: boolean; /** when it was put down */ set: number };
/** a finger pulls the row behind it like a toy on a string: that takes the shaking out. ROOM: as much as every tile needs, REACH: how far one falls */
const PULL = .75, ROOM = .94, REACH = 1.9, NEVER = 1e9;
export class Lines {
  spots: Spot[] = []; /** every step, also those where there was no room: x, z, x, z */ paths: number[][] = []; last = 0; private pen: number[] | null = null; private to = [0, 0]; private row: Spot[] = [];
  constructor(readonly most: number) {}
  get full() { return this.spots.length >= this.most; }
  get drawing() { return !!this.pen; }
  begin(x: number, z: number) { this.pen = [x, z]; this.to = [x, z]; this.row = []; this.paths.push([]); }
  /** the finger is here now. Gives how many tiles are new */
  go(x: number, z: number, set: () => number) { const n0 = this.spots.length, p = this.pen; if (!p) return 0; const [u, v] = this.to, n = Math.ceil(Math.hypot(x - u, z - v) / .4); for (let i = 1; i <= n; i++) { const a = u + ((x - u) * i) / n, b = v + ((z - v) * i) / n, d = Math.hypot(a - p[0], b - p[1]); if (d > PULL) { p[0] += (a - p[0]) * (1 - PULL / d); p[1] += (b - p[1]) * (1 - PULL / d); this.step(p[0], p[1], set); } } this.to = [x, z]; return this.spots.length - n0; }
  end(set: () => number) { if (!this.pen) return; if (this.paths[this.paths.length - 1].length) this.step(this.to[0], this.to[1], set); else this.paths.pop(); this.pen = null; }
  /** only one */
  dot(x: number, z: number, set: () => number) { this.row = []; this.paths.push([x, z]); this.put(x, z, set, .9); }
  /** a whole row at once */
  add(l: number[], set: () => number) { if (l.length < 4) return this.dot(l[0], l[1], set); this.begin(l[0], l[1]); for (let i = 2; i < l.length; i += 2) this.go(l[i], l[i + 1], set); this.end(set); }
  /** exactly these steps, as they came with a link */
  same(l: number[], set: () => number) { this.row = []; this.paths.push(l); for (let i = 0; i < l.length; i += 2) this.put(l[i], l[i + 1], set, .9); }
  private step(x: number, z: number, set: () => number) { const q = this.paths[this.paths.length - 1]; if (!q.length) { q.push(x, z); this.put(x, z, set); return; } let a = q[q.length - 2], b = q[q.length - 1], d = Math.hypot(x - a, z - b); while (d >= 1) { a += (x - a) / d; b += (z - b) / d; q.push(a, b); this.put(a, b, set); d = Math.hypot(x - a, z - b); } }
  private put(x: number, z: number, set: () => number, a = 0) {
    if (this.full) return; for (const s of this.spots) if (Math.abs(s.x - x) < ROOM && Math.abs(s.z - z) < ROOM && Math.hypot(s.x - x, s.z - z) < ROOM) return;
    const row = this.row, p = row[row.length - 1], o = row[row.length - 2], s: Spot = { x, z, a: p ? Math.atan2(z - p.z, x - p.x) : a, k: this.paths.length, at: NEVER, back: false, set: set() }; if (p) p.a = o ? Math.atan2(z - o.z, x - o.x) : s.a; row.push(s); this.spots.push(s);
  }
  /** which one is here, or -1 */
  near(x: number, z: number, r: number) { let m = -1, d = r; this.spots.forEach((s, i) => { const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; m = i; } }); return m; }
  /** who falls when, if this one is pushed. Every tile takes along whoever stands in front of it, also in another row. Whoever nobody reaches is pushed later */
  order(from = 0, both = false) {
    const S = this.spots, n = S.length, C = 2, cell = new Map<number, number[]>(), id = (i: number, j: number) => (i + 2048) * 4096 + j + 2048, open: number[] = [], done = new Uint8Array(n); this.last = 0; if (!n) return;
    S.forEach((s, i) => { s.at = NEVER; s.back = false; const k = id(Math.floor(s.x / C), Math.floor(s.z / C)), c = cell.get(k); if (c) c.push(i); else cell.set(k, [i]); });
    const hit = (i: number, t: number, dx: number, dz: number) => { const s = S[i]; if (!s || done[i] || t >= s.at) return; if (s.at === NEVER) open.push(i); s.at = t; s.back = dx * Math.cos(s.a) + dz * Math.sin(s.a) < -.05; };
    const run = () => { while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (S[open[i]].at < S[open[m]].at) m = i; const i = open[m], s = S[i], b = s.back ? -1 : 1, c = Math.cos(s.a) * b, e = Math.sin(s.a) * b, X = Math.floor(s.x / C), Z = Math.floor(s.z / C); open[m] = open[open.length - 1]; open.pop(); done[i] = 1; this.last = Math.max(this.last, s.at);
      // the next one of its own row, even if another row goes through between them
      const j = i + b, q = S[j]; if (q && q.k === s.k) { const dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz); if (d < 3.4) hit(j, s.at + d, dx, dz); }
      for (let u = X - 1; u <= X + 1; u++) for (let v = Z - 1; v <= Z + 1; v++) for (const j of cell.get(id(u, v)) ?? []) { if (done[j]) continue; const q = S[j], dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz); if (d <= REACH && dx * c + dz * e > .5 * d) hit(j, s.at + Math.max(.7, d), dx, dz); }
    } };
    const f = S[from], c = Math.cos(f.a), e = Math.sin(f.a); hit(from, 0, c, e); if (both && S[from - 1]?.k === f.k) hit(from - 1, 1, -c, -e); run(); for (let i = 0; i < n; i++) if (!done[i]) { hit(i, this.last + 5, Math.cos(S[i].a), Math.sin(S[i].a)); run(); } this.last += LONG * .5;
  }
  /** middle x, z, half width, half height of all of it */
  box(): [number, number, number, number] { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of this.spots) { a = Math.min(a, s.x); c = Math.max(c, s.x); b = Math.min(b, s.z); d = Math.max(d, s.z); } return a > c ? [0, 0, 1, 1] : [(a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2]; }
}
/** all steps as few numbers: where every row begins, and then only how much it turns */
export function pack(paths: number[][], ...head: number[]): Uint8Array {
  const o = [...head], two = (v: number) => { const q = Math.max(-32768, Math.min(32767, Math.round(v))) & 65535; o.push(q >> 8, q & 255); };
  for (const p of paths) { two(p[0] * 8); two(p[1] * 8); two(p.length / 2 - 1); let x = Math.round(p[0] * 8) / 8, z = Math.round(p[1] * 8) / 8, was = 0; for (let i = 2; i < p.length; i += 2) { const a = Math.round((Math.atan2(p[i + 1] - z, p[i] - x) / (2 * Math.PI)) * 256) & 255, r = (a * 2 * Math.PI) / 256; o.push((a - was) & 255); was = a; x += Math.cos(r); z += Math.sin(r); } } return new Uint8Array(o);
}
export function unpack(b: Uint8Array, from: number, most: number): number[][] | null {
  const out: number[][] = [], two = (i: number) => { const q = (b[i] << 8) | b[i + 1]; return q > 32767 ? q - 65536 : q; }; let i = from, all = 0;
  while (i < b.length) { if (i + 6 > b.length) return null; let x = two(i) / 8, z = two(i + 2) / 8, a = 0; const n = two(i + 4), p = [x, z]; i += 6; if (n < 0 || i + n > b.length || (all += n + 1) > most * 2 || Math.abs(x) > 400 || Math.abs(z) > 400) return null; for (let k = 0; k < n; k++) { a = (a + b[i++]) & 255; const r = (a * 2 * Math.PI) / 256; x += Math.cos(r); z += Math.sin(r); p.push(x, z); } out.push(p); } return out.length ? out : null;
}
