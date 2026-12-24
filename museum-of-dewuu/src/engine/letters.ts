import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three";
import { json } from "./assets";

/* Big solid letters for any name: outlines from a font, cut out of metal with soft edges.
   An outline is a row of x, y, 1 (a point on the line) and x, y, 0 (the point that pulls a curve). */

type Font = Record<string, [number, number[][]]>;
type P2 = [number, number];
const CAP = 700;                       // height of a capital in the font

let font: Promise<Font> | null = null;
export const loadFont = () => (font ??= json<Font>("/art/letters.json"));

const area = (r: P2[]) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = (p: P2, r: P2[]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** an outline as a row of points; a curve gets as many as it needs so that no corner is bigger than `turn` */
function trace(o: number[], k: number, turn: number): P2[] {
  const n = o.length / 3, at = (i: number): P2 => [o[(i % n) * 3] * k, o[(i % n) * 3 + 1] * k], out: P2[] = [];
  for (let i = 0; i < n; i++) {
    if (!o[i * 3 + 2]) continue;
    const p = at(i); out.push(p); if (o[((i + 1) % n) * 3 + 2]) continue;
    const c = at(i + 1), q = at(i + 2), a = norm(c[0] - p[0], c[1] - p[1]), b = norm(q[0] - c[0], q[1] - c[1]), m = Math.ceil(Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / turn);
    for (let j = 1; j < m; j++) { const t = j / m, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]]); }
  }
  return out;
}

/** corners moved towards the metal by d */
function inset(r: P2[], d: number): P2[] {
  const n = r.length;
  return r.map((p, i) => {
    const a = r[(i + n - 1) % n], b = r[(i + 1) % n];
    const e0 = norm(p[0] - a[0], p[1] - a[1]), e1 = norm(b[0] - p[0], b[1] - p[1]);
    const n0: P2 = [-e0[1], e0[0]], n1: P2 = [-e1[1], e1[0]];
    const k = Math.max(0.45, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + ((n0[0] + n1[0]) / k) * d, p[1] + ((n0[1] + n1[1]) / k) * d];
  });
}
const norm = (x: number, y: number): P2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

export type Lettering = {
  geometry: BufferGeometry; width: number; height: number; middles: number[]; widths: number[];
  /** places where one can walk through a letter that is open at the top: the middle of the gap and its width */
  gaps: { x: number; w: number }[];
};

/** the word as one solid piece, standing on y = 0, in the middle of x = 0 */
export async function lettering(text: string, height: number, depth: number, bevel = height * 0.011, space = 0.02, turn = 0.24): Promise<Lettering> {
  const f = await loadFont(), k = height / CAP;
  const P: number[] = [], N: number[] = [], F: number[] = [], L: number[] = [];
  let x = 0;
  const middles: number[] = [], widths: number[] = [], gaps: { x: number; w: number }[] = [];
  const chars = [...text.toUpperCase()];
  chars.forEach((ch, index) => {
    if (ch === " ") { x += height * 0.42; middles.push(x); widths.push(0); return; }
    const g = f[ch];
    if (!g) return;
    const rings = g[1].map((r) => trace(r, k, turn));
    // which rings are holes
    const outer = rings.filter((r) => rings.filter((q) => q !== r && inside(r[0], q)).length % 2 === 0);
    for (const o of outer) {
      if (area(o) < 0) o.reverse();
      const holes = rings.filter((r) => !outer.includes(r) && inside(r[0], o));
      for (const h of holes) if (area(h) > 0) h.reverse();
      const all = [o, ...holes];
      const steps = 4;
      // the front, the rounded edge, the side, and the same again behind
      const flat = all.map((r) => inset(r, bevel));
      for (const s of [1, -1]) {
        const base = P.length / 3, z = (s * depth) / 2;
        flat.forEach((r) => r.forEach(([a, b]) => { P.push(a + x, b, z); N.push(0, 0, s); L.push(index); }));
        const tri = ShapeUtils.triangulateShape(flat[0].map((p) => new Vector2(...p)), flat.slice(1).map((r) => r.map((p) => new Vector2(...p))));
        for (const [a, b, c] of tri) { if (s > 0) F.push(base + a, base + b, base + c); else F.push(base + a, base + c, base + b); }
      }
      for (const r of all) {
        const n = r.length, inner = inset(r, bevel);
        for (let i = 0; i < n; i++) {
          const p = r[i], q = r[(i + 1) % n], a = r[(i + n - 1) % n], b = r[(i + 2) % n];
          const e = norm(q[0] - p[0], q[1] - p[1]), ea = norm(p[0] - a[0], p[1] - a[1]), eb = norm(b[0] - q[0], b[1] - q[1]);
          const out: P2 = [e[1], -e[0]], oa: P2 = [ea[1], -ea[0]], ob: P2 = [eb[1], -eb[0]];
          const soft = Math.cos(0.72);
          const na = e[0] * ea[0] + e[1] * ea[1] > soft ? norm(out[0] + oa[0], out[1] + oa[1]) : out;
          const nb = e[0] * eb[0] + e[1] * eb[1] > soft ? norm(out[0] + ob[0], out[1] + ob[1]) : out;
          const ins = [inner[i], inner[(i + 1) % n]];
          // rows from the back to the front: [how far in (0..1), z, slope towards the viewer]
          const rows: [number, number, number][] = [];
          for (let j = steps; j >= 0; j--) { const t = (j / steps) * (Math.PI / 2); rows.push([1 - Math.cos(t), -depth / 2 + bevel * (1 - Math.sin(t)), -Math.sin(t)]); }
          for (let j = 0; j <= steps; j++) { const t = (j / steps) * (Math.PI / 2); rows.push([1 - Math.cos(t), depth / 2 - bevel * (1 - Math.sin(t)), Math.sin(t)]); }
          const base = P.length / 3;
          for (const [d, z, s] of rows) {
            const c = Math.sqrt(1 - s * s);
            for (const [from, to, m] of [[p, ins[0], na], [q, ins[1], nb]] as [P2, P2, P2][]) {
              P.push(from[0] + (to[0] - from[0]) * d + x, from[1] + (to[1] - from[1]) * d, z);
              N.push(m[0] * c, m[1] * c, s); L.push(index);
            }
          }
          for (let j = 0; j < rows.length - 1; j++) { const v = base + j * 2; F.push(v, v + 1, v + 3, v, v + 3, v + 2); }
        }
      }
    }
    const cut = (y: number) => rings.flatMap((r) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length]; return p[1] > y !== q[1] > y ? [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])] : []; })).sort((a, b) => a - b);
    const low = cut(height * 0.62), top = cut(height * 0.97);
    for (let i = 1; i + 1 < low.length; i += 2) {
      const m = (low[i] + low[i + 1]) / 2, free = top.filter((v) => v < m).length % 2 === 0;
      if (free) gaps.push({ x: x + m, w: low[i + 1] - low[i] });
    }
    middles.push(x + (g[0] * k) / 2); widths.push(g[0] * k);
    x += g[0] * k + space * height;
  });
  const width = x - space * height;
  for (let i = 0; i < P.length; i += 3) P[i] -= width / 2;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3));
  geometry.setAttribute("letter", new BufferAttribute(new Float32Array(L), 1));
  geometry.setIndex(P.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(F), 1) : new BufferAttribute(new Uint16Array(F), 1));
  return { geometry, width, height, middles: middles.map((m) => m - width / 2), widths, gaps: gaps.map((g) => ({ x: g.x - width / 2, w: g.w })) };
}
