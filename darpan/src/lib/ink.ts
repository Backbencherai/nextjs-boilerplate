/* ──────────────────────────────────────────────────────────────
   A signature small enough to travel in a link. What the finger drew is
   thinned out to the points that matter, written as tiny steps, and
   made smooth again on the other phone.
   ────────────────────────────────────────────────────────────── */

/** each stroke is x, y, thickness over and over, all as parts of the pad's width */
export type Ink = number[][];
export type Sig = { ink: Ink; typed?: boolean; at: number };
/** the two people on a paper: a signs on the left, b on the right */
export type Who = "a" | "b";
export type Signs = { a?: Sig; b?: Sig };

/** the pad is this much wider than it is tall, and so is the space on the paper */
export const PAD = 2.4;
const UNIT = 600;
const [THIN, THICK] = [0.0045, 0.0137];
/** a whole signature never takes more than this many bytes */
const MOST = 460;

type P = [number, number, number];

/** keeps only the points a line can't do without */
function thin(p: P[], tol: number): P[] {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const todo: [number, number][] = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [ax, ay] = p[a];
    const [dx, dy] = [p[b][0] - ax, p[b][1] - ay];
    const len = Math.hypot(dx, dy);
    let far = tol;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [ex, ey] = [p[i][0] - ax, p[i][1] - ay];
      const t = len > 1e-9 ? Math.max(0, Math.min(1, (ex * dx + ey * dy) / (len * len))) : 0;
      const d = Math.hypot(ex - dx * t, ey - dy * t);
      if (d > far) [far, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return p.filter((_, i) => keep[i]);
}

const width = (w: number) => Math.max(0, Math.min(15, Math.round(((w - THIN) / (THICK - THIN)) * 15)));

function pack(ink: Ink, tol: number): number[] {
  const out: number[] = [];
  const strokes = ink.filter((s) => s.length >= 3).slice(0, 60);
  out.push(strokes.length);
  for (const s of strokes) {
    const pts: P[] = [];
    for (let i = 0; i + 2 < s.length; i += 3) pts.push([s[i], s[i + 1], s[i + 2]]);
    const few = thin(pts, tol);
    // steps that are too long for one byte are cut in pieces
    const steps: [number, number, number][] = [];
    let [x, y] = [Math.round(few[0][0] * UNIT), Math.round(few[0][1] * UNIT)];
    const start = [x, y];
    for (const [px, py, pw] of few.slice(1)) {
      let [dx, dy] = [Math.round(px * UNIT) - x, Math.round(py * UNIT) - y];
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 127));
      for (let k = n; k > 0; k--) {
        const [sx, sy] = [Math.round(dx / k), Math.round(dy / k)];
        steps.push([sx, sy, width(pw)]);
        [dx, dy, x, y] = [dx - sx, dy - sy, x + sx, y + sy];
      }
    }
    const n = Math.min(steps.length, 1000);
    out.push(n >> 8, n & 255, start[0] >> 8, start[0] & 255, start[1] & 255, width(few[0][2]));
    for (let i = 0; i < n; i++) out.push(steps[i][0] & 255, steps[i][1] & 255);
    for (let i = 0; i < n; i += 2) out.push((steps[i][2] << 4) | (steps[i + 1]?.[2] ?? 0));
  }
  return out;
}

/** through every point, with round corners */
function smooth(p: P[]): number[] {
  if (p.length < 3) return p.flat();
  const out: number[] = [];
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.007));
    // how long each side is decides how far the curve may swing out
    const t = (u: P, v: P) => Math.max(1e-4, Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1])));
    const [t0, t1, t2] = [t(a, b), t(b, c), t(c, d)];
    for (let k = i ? 1 : 0; k <= n; k++) {
      const s = k / n;
      const v = [0, 1].map((j) => {
        const m1 = i ? (c[j] - b[j] + t1 * ((b[j] - a[j]) / t0 - (c[j] - a[j]) / (t0 + t1))) : c[j] - b[j];
        const m2 = i < p.length - 2 ? (c[j] - b[j] + t1 * ((d[j] - c[j]) / t2 - (d[j] - b[j]) / (t1 + t2))) : c[j] - b[j];
        return (2 * s ** 3 - 3 * s ** 2 + 1) * b[j] + (s ** 3 - 2 * s ** 2 + s) * m1 + (3 * s ** 2 - 2 * s ** 3) * c[j] + (s ** 3 - s ** 2) * m2;
      });
      out.push(+v[0].toFixed(4), +v[1].toFixed(4), +(b[2] + (c[2] - b[2]) * s).toFixed(5));
    }
  }
  return out;
}

function unpack(b: Uint8Array, from: number): { ink: Ink; to: number } {
  let i = from;
  const byte = () => {
    if (i >= b.length) throw new Error("cut off");
    return b[i++];
  };
  const step = () => (byte() << 24) >> 24;
  const ink: Ink = [];
  const strokes = byte();
  if (strokes > 60) throw new Error("not a signature");
  for (let s = 0; s < strokes; s++) {
    const n = (byte() << 8) | byte();
    if (n > 1000) throw new Error("not a signature");
    let x = (byte() << 8) | byte();
    let y = byte();
    const w = (q: number) => THIN + (q / 15) * (THICK - THIN);
    const pts: P[] = [[x / UNIT, y / UNIT, w(byte())]];
    for (let k = 0; k < n; k++) {
      x += step();
      y += step();
      pts.push([Math.min(1, Math.max(0, x / UNIT)), Math.min(1 / PAD, Math.max(0, y / UNIT)), THIN]);
    }
    for (let k = 0; k < n; k += 2) {
      const q = byte();
      pts[k + 1][2] = w(q >> 4);
      if (k + 1 < n) pts[k + 2][2] = w(q & 15);
    }
    ink.push(smooth(pts));
  }
  return { ink, to: i };
}

/** one or two signatures as bytes: what is there, when, and the lines */
export function packSigns(s: Signs): Uint8Array {
  const out: number[] = [1, (s.a ? 1 : 0) | (s.b ? 2 : 0) | (s.a?.typed ? 4 : 0) | (s.b?.typed ? 8 : 0)];
  for (const sig of [s.a, s.b]) {
    if (!sig) continue;
    const min = Math.floor(sig.at / 60000);
    out.push((min >>> 24) & 255, (min >>> 16) & 255, (min >>> 8) & 255, min & 255);
    if (sig.typed) continue;
    let tol = 0.0016;
    let ink = pack(sig.ink, tol);
    while (ink.length > MOST && tol < 0.02) ink = pack(sig.ink, (tol *= 1.35));
    out.push(...ink);
  }
  return Uint8Array.from(out);
}
export function unpackSigns(b: Uint8Array): Signs {
  if (b[0] !== 1 || b.length < 6) throw new Error("not a paper");
  const has = b[1];
  let i = 2;
  const s: Signs = {};
  for (const [who, bit, typed] of [
    ["a", 1, 4],
    ["b", 2, 8],
  ] as const) {
    if (!(has & bit)) continue;
    if (i + 4 > b.length) throw new Error("cut off");
    const at = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) * 60000;
    i += 4;
    if (has & typed) s[who] = { ink: [], typed: true, at };
    else {
      const r = unpack(b, i);
      i = r.to;
      s[who] = { ink: r.ink, at };
    }
  }
  return s;
}

/** the length of everything that was drawn: a dot is not a signature */
export const inkLength = (ink: Ink) => {
  let len = 0;
  for (const s of ink) for (let i = 3; i < s.length; i += 3) len += Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]);
  return len;
};
