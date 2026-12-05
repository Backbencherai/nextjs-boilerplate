/*
 * Sky Island: the world both planes fly over, generated the same way on both phones (no download, no server).
 * A 16 km island: beaches and a harbour town in the south, the airport on the plain, forested hills,
 * and a snowy mountain range in the north, with a lighthouse islet off the east coast.
 * Units are metres; +x east, +z south, +y up.
 */

/* ───────── seeded 2D simplex noise ───────── */
function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rand = mulberry;

function makeNoise(seed: number) {
  const r = mulberry(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const G = [1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 0, 1, 0, -1];
  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;
  return (x: number, y: number) => {
    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * G2;
    const x0 = x - (i - t);
    const y0 = y - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = 1 - i1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;
    let n = 0;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 > 0) {
      const g = (perm[ii + perm[jj]] & 7) * 2;
      t0 *= t0;
      n += t0 * t0 * (G[g] * x0 + G[g + 1] * y0);
    }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 > 0) {
      const g = (perm[ii + i1 + perm[jj + j1]] & 7) * 2;
      t1 *= t1;
      n += t1 * t1 * (G[g] * x1 + G[g + 1] * y1);
    }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 > 0) {
      const g = (perm[ii + 1 + perm[jj + 1]] & 7) * 2;
      t2 *= t2;
      n += t2 * t2 * (G[g] * x2 + G[g + 1] * y2);
    }
    return 70 * n; // about -1..1
  };
}
const nA = makeNoise(7);
const nB = makeNoise(19);
const nC = makeNoise(41);
const fbm = (n: (x: number, y: number) => number, x: number, y: number, oct: number) => {
  let a = 0.5;
  let f = 1;
  let s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * n(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};
const ridged = (x: number, y: number, oct: number) => {
  let a = 0.5;
  let f = 1;
  let s = 0;
  let w = 1;
  for (let i = 0; i < oct; i++) {
    let v = 1 - Math.abs(nB(x * f, y * f));
    v *= v * w;
    w = Math.min(1, v * 2);
    s += v * a;
    f *= 2.1;
    a *= 0.5;
  }
  return s;
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ───────── the island's layout ───────── */
export const SIZE = 16000;
export const HALF = SIZE / 2;
export const AIRPORT = { x: -1100, z: 1500, len: 1500, wid: 34, h: 14, heading: 0 }; // runway along +x (heading east)
export const TOWN = { x: 1250, z: 2350, r: 900 };
export const PEAK = { x: 200, z: -2900 };
export const ISLET = { x: 5600, z: 3300, r: 520 };
export const LIGHTHOUSE = { x: ISLET.x + 180, z: ISLET.z + 120 };
export const HARBOUR = { x: 1350, z: 3350 };
/** Sky Island Zoo: a flat round park in the low basin south-west of the town. */
export const ZOO = { x: -550, z: 3200, r: 380, h: 18 };
export const inZoo = (x: number, z: number, pad = 0) => Math.hypot(x - ZOO.x, z - ZOO.z) < ZOO.r + pad;

/* ───────── the railway's line on the map (heights come later, in rail.ts) ───────── */
const RAIL_PTS: [number, number][] = [
  [-1600, 1905], [-1150, 1905], [-700, 1906], [-300, 1914], [100, 1936], [450, 1966], [720, 2075], [850, 2310],
  [815, 2600], [620, 2860], [320, 3010], [0, 2985], [-260, 2840], [-550, 2768], [-880, 2772],
];
export const STATIONS = [
  { name: "Airport", x: -1150, z: 1905 },
  { name: "Town Centre", x: 850, z: 2330 },
  { name: "Zoo", x: -560, z: 2768 },
];
export type RailPath = { x: Float32Array; z: Float32Array; n: number; step: number; len: number; hash: Map<number, number[]> };
let railCache: RailPath | null = null;
/** The track's centre line, resampled every 2 m (a Catmull-Rom spline through the surveyed points). */
export function railPath(): RailPath {
  if (railCache) return railCache;
  const P = RAIL_PTS;
  const dense: [number, number][] = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  dense.push(P[P.length - 1]);
  // equal 2 m steps along the curve
  const step = 2;
  const xs: number[] = [dense[0][0]];
  const zs: number[] = [dense[0][1]];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    const [ax, az] = dense[i - 1];
    const [bx, bz] = dense[i];
    const seg = Math.hypot(bx - ax, bz - az);
    let at = step - carry;
    while (at <= seg) {
      xs.push(ax + ((bx - ax) * at) / seg);
      zs.push(az + ((bz - az) * at) / seg);
      at += step;
    }
    carry = seg - (at - step);
  }
  const n = xs.length;
  const hash = new Map<number, number[]>();
  for (let i = 0; i < n; i += 4) {
    const key = Math.floor(xs[i] / 64) * 4096 + Math.floor(zs[i] / 64);
    (hash.get(key) ?? hash.set(key, []).get(key)!).push(i);
  }
  railCache = { x: Float32Array.from(xs), z: Float32Array.from(zs), n, step, len: (n - 1) * step, hash };
  return railCache;
}
/** Distance (m) from a point to the railway on the map, and the nearest sample along it. */
export function railNear(x: number, z: number, reach = 64): { d: number; i: number } {
  const r = railPath();
  const cx = Math.floor(x / 64);
  const cz = Math.floor(z / 64);
  let best = 1e9;
  let bi = -1;
  const span = Math.ceil(reach / 64);
  for (let a = -span; a <= span; a++)
    for (let b = -span; b <= span; b++) {
      const l = r.hash.get((cx + a) * 4096 + cz + b);
      if (!l) continue;
      for (const i of l)
        for (let k = Math.max(0, i - 3); k <= Math.min(r.n - 1, i + 3); k++) {
          const d = Math.hypot(r.x[k] - x, r.z[k] - z);
          if (d < best) (best = d), (bi = k);
        }
    }
  return { d: best, i: bi };
}

/** Signed distance to the airport's flattened rectangle (runway, taxiway and apron). */
function airportD(x: number, z: number) {
  const dx = Math.abs(x - AIRPORT.x) - AIRPORT.len / 2 - 140;
  const dz = Math.abs(z - (AIRPORT.z + 70)) - 235; // runway, taxiways, apron, terminal and tower
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
}

/** Land-ness: > 0 on the island. Irregular coast with bays and capes. */
function land(x: number, z: number) {
  const ex = (x - 200) / 6400;
  const ez = (z + 300) / 4700;
  const r = Math.sqrt(ex * ex + ez * ez);
  const coast = fbm(nA, x * 0.00022, z * 0.00022, 4) * 0.42 + fbm(nC, x * 0.0011, z * 0.0011, 2) * 0.06;
  const main = 1 - r + coast;
  const islet = 1 - Math.hypot(x - ISLET.x, z - ISLET.z) / ISLET.r + nC(x * 0.004, z * 0.004) * 0.15;
  return Math.max(main, islet * 0.6);
}

/** The ground height at any point, in metres above sea level (negative under the sea). */
export function heightAt(x: number, z: number) {
  const c = land(x, z);
  let h: number;
  if (c < 0) {
    h = c * 260; // the sea floor shelves away
  } else {
    // coastal shelf: beaches stay low and wide
    const coastal = 2.6 + c * 40 + Math.pow(Math.max(0, c - 0.06), 1.5) * 380;
    const hills = (fbm(nA, x * 0.0008 + 11, z * 0.0008 - 7, 5) * 0.5 + 0.5) * 210 * smooth(0.05, 0.35, c);
    const md = Math.hypot((x - PEAK.x) / 3800, (z - PEAK.z) / 1700);
    const mountMask = Math.exp(-md * md * 1.6);
    const mount = ridged(x * 0.00042, z * 0.00042, 6) * 2200 * mountMask * smooth(0.12, 0.35, c);
    h = coastal + hills + mount;
    // the beach slope is gentle right at the waterline
    h = h < 6 ? h * smooth(-0.02, 0.05, c) + c * 20 : h;
  }
  // the town sits on gentle ground by the harbour
  const td = Math.hypot(x - TOWN.x, z - TOWN.z) / TOWN.r;
  if (td < 1.3 && h > -4) h = mix(Math.max(3.5, 6 + (h - 6) * 0.18), h, smooth(0.75, 1.3, td));
  // the zoo is a level park (flat a full terrain cell past its fence)
  const zd = Math.hypot(x - ZOO.x, z - ZOO.z);
  if (zd < ZOO.r + 420 && h > -10) h = mix(ZOO.h, h, smooth(ZOO.r + 70, ZOO.r + 420, zd));
  // the airport is perfectly flat
  const ad = airportD(x, z);
  // (dead flat for a full terrain cell past the edge, so the drawn ground never pokes through the concrete)
  if (ad < 520) h = mix(AIRPORT.h, h, smooth(70, 520, ad));
  return h;
}

/* ───────── baked terrain grid (what's drawn is exactly what you collide with) ───────── */
export interface Grid {
  n: number;
  step: number;
  h: Float32Array;
}
let gridCache: Grid | null = null;
export function grid(n: number): Grid {
  if (gridCache && gridCache.n === n) return gridCache;
  const h = new Float32Array((n + 1) * (n + 1));
  const step = SIZE / n;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) h[j * (n + 1) + i] = heightAt(-HALF + i * step, -HALF + j * step);
  gridCache = { n, step, h };
  return gridCache;
}

/** Ground height as drawn (bilinear across the grid). Off the map: open sea. */
export function groundAt(g: Grid, x: number, z: number) {
  const fx = (x + HALF) / g.step;
  const fz = (z + HALF) / g.step;
  if (fx < 0 || fz < 0 || fx >= g.n || fz >= g.n) return -200;
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const u = fx - i;
  const v = fz - j;
  const w = g.n + 1;
  const a = g.h[j * w + i];
  const b = g.h[j * w + i + 1];
  const c = g.h[(j + 1) * w + i];
  const d = g.h[(j + 1) * w + i + 1];
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
export function slopeAt(g: Grid, x: number, z: number) {
  const e = g.step;
  const dx = groundAt(g, x + e, z) - groundAt(g, x - e, z);
  const dz = groundAt(g, x, z + e) - groundAt(g, x, z - e);
  return 1 / Math.sqrt(1 + (dx * dx + dz * dz) / (4 * e * e)); // = up-component of the normal
}
export const onRunway = (x: number, z: number) => Math.abs(x - AIRPORT.x) < AIRPORT.len / 2 + 30 && Math.abs(z - AIRPORT.z) < AIRPORT.wid / 2 + 8;
export const nearAirport = (x: number, z: number, pad = 0) => airportD(x, z) < pad;
export const inTown = (x: number, z: number, pad = 1) => Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.r * pad;

/* ───────── what grows where ───────── */
export function forestAt(x: number, z: number, h: number, up: number) {
  if (h < 7 || h > 1150 || up < 0.72) return 0;
  if (nearAirport(x, z, 260) || inTown(x, z, 1.05) || inZoo(x, z, 60)) return 0;
  const n = fbm(nC, x * 0.0011 + 3, z * 0.0011 - 5, 4) * 0.5 + 0.5;
  const band = smooth(7, 40, h) * (1 - smooth(800, 1150, h));
  return Math.max(0, Math.min(1, (n - 0.36) * 3.2)) * band;
}

/** Splat weights for the ground textures: sand, grass, forest floor, rock (snow is whatever is left). */
/** The real season's snow line: low in winter, high in summer (by hemisphere). */
export function snowLineFor(date = new Date(), lat = 28) {
  const m = (date.getUTCMonth() + (lat < 0 ? 6 : 0)) % 12;
  return [820, 860, 1000, 1150, 1300, 1420, 1450, 1450, 1350, 1200, 1000, 880][m];
}
export function splatAt(x: number, z: number, h: number, up: number, line = 1080): [number, number, number, number] {
  const n = nA(x * 0.004, z * 0.004);
  const snowLine = line + n * 120;
  const snow = smooth(snowLine - 60, snowLine + 90, h) * smooth(0.3, 0.6, up);
  const rock = Math.max(1 - smooth(0.68, 0.86, up), smooth(line - 250, line + 50, h + n * 80)) * (1 - snow);
  const sand = (1 - smooth(3.2, 7.5, h + n * 1.5)) * (1 - rock - snow);
  const forest = smooth(0.12, 0.5, forestAt(x, z, h, up)) * (1 - sand - rock - snow);
  const grass = Math.max(0, 1 - sand - rock - snow - forest);
  return [sand, grass, forest, rock];
}

/* ───────── trees ───────── */
export type Tree = { x: number; y: number; z: number; s: number; r: number; kind: 0 | 1 | 2 }; // 0 conifer, 1 broadleaf, 2 palm
export function trees(g: Grid, spacing: number): Tree[] {
  const out: Tree[] = [];
  const r = mulberry(1234);
  for (let z = -HALF + spacing; z < HALF - spacing; z += spacing)
    for (let x = -HALF + spacing; x < HALF - spacing; x += spacing) {
      const tx = x + (r() - 0.5) * spacing * 0.9;
      const tz = z + (r() - 0.5) * spacing * 0.9;
      const rr = r();
      const h = groundAt(g, tx, tz);
      if (h < 2.5 || inZoo(tx, tz, 40) || railNear(tx, tz).d < 26) continue;
      const up = slopeAt(g, tx, tz);
      const beach = h < 7 && h > 2.8 && up > 0.95 && !nearAirport(tx, tz, 200);
      if (beach) {
        if (rr < 0.055) out.push({ x: tx, y: h, z: tz, s: 0.8 + r() * 0.5, r: r() * 6.28, kind: 2 });
        continue;
      }
      const f = forestAt(tx, tz, h, up);
      // scattered trees in the fields too, so the farmland isn't bare
      const p = f > 0 ? 0.15 + f * 0.7 : h < 300 && up > 0.9 && !nearAirport(tx, tz, 160) && !inTown(tx, tz, 0.95) ? 0.025 : 0;
      if (rr >= p) continue;
      const conifer = h > 260 || nB(tx * 0.002, tz * 0.002) > 0.15;
      out.push({ x: tx, y: h, z: tz, s: (0.75 + r() * 0.6) * (h > 700 ? 0.8 : 1), r: r() * 6.28, kind: conifer ? 0 : 1 });
    }
  return out;
}

/* ───────── the town ───────── */
export type Building = { x: number; z: number; w: number; d: number; h: number; rot: number; kind: "tower" | "facade" | "house"; color: number; v: number; tile: boolean };
/**
 * The town's buildings, modelled in Blender (scratchpad generator: apartments with balconies, sunshades, AC boxes and
 * shopfronts; flat-roofed and tile-roofed houses; glass towers). Order matches the meshes in /models/town/town.glb
 * and the cells of its baked ambient-occlusion atlas. w/d: footprint (m), h: roof height (m) above the ground.
 */
export const VARIANTS: readonly { n: string; k: Building["kind"]; w: number; d: number; h: number; tile?: boolean }[] = [
  { n: "apt_a", k: "facade", w: 20, d: 15, h: 15.5 },
  { n: "apt_b", k: "facade", w: 24, d: 17, h: 21.7 },
  { n: "apt_c", k: "facade", w: 22, d: 14, h: 12.9 },
  { n: "apt_d", k: "facade", w: 26, d: 20, h: 27.9 },
  { n: "apt_e", k: "facade", w: 17, d: 17, h: 18.6 },
  { n: "apt_f", k: "facade", w: 26, d: 22, h: 37.2 },
  { n: "apt_g", k: "facade", w: 20, d: 16, h: 16.0 },
  { n: "house_a", k: "house", w: 11, d: 10, h: 6.2 },
  { n: "house_b", k: "house", w: 9, d: 13, h: 9.3 },
  { n: "house_c", k: "house", w: 12, d: 10, h: 6.2, tile: true },
  { n: "house_d", k: "house", w: 13, d: 11, h: 9.8 },
  { n: "house_e", k: "house", w: 10, d: 9, h: 3.1, tile: true },
  { n: "tower_a", k: "tower", w: 26, d: 26, h: 68.4 },
  { n: "tower_b", k: "tower", w: 30, d: 24, h: 98.8 },
  { n: "tower_c", k: "tower", w: 28, d: 20, h: 45.6 },
  { n: "tower_d", k: "tower", w: 24, d: 24, h: 121.6 },
];
export type Lamp = [number, number, number];
export function town(g: Grid) {
  const r = mulberry(99);
  const rv = mulberry(7); // (its own stream, so choosing models doesn't reshuffle the layout)
  const b: Building[] = [];
  const lamps: Lamp[] = [];
  const roads: { x: number; z: number; len: number; rot: number }[] = [];
  const blocks: { x: number; z: number; core: boolean }[] = [];
  const rot = 0.18;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const W = (lx: number, lz: number) => ({ x: TOWN.x + lx * cos - lz * sin, z: TOWN.z + lx * sin + lz * cos });
  const block = 95;
  const span = 9;
  for (let bj = -span; bj <= span; bj++)
    for (let bi = -span; bi <= span; bi++) {
      const lx = bi * block;
      const lz = bj * block;
      const c = W(lx, lz);
      const d = Math.hypot(c.x - TOWN.x, c.z - TOWN.z) / TOWN.r;
      if (d > 1 || groundAt(g, c.x, c.z) < 3) continue;
      blocks.push({ x: c.x, z: c.z, core: d < 0.45 });
      // two to four buildings per block, taller towards the centre
      const lots = d < 0.35 ? 2 : 4;
      for (let k = 0; k < lots; k++) {
        const ox = lots === 2 ? (k - 0.5) * 38 : ((k % 2) - 0.5) * 38;
        const oz = lots === 2 ? (r() - 0.5) * 12 : (Math.floor(k / 2) - 0.5) * 38;
        const p = W(lx + ox, lz + oz);
        if (groundAt(g, p.x, p.z) < 3.2) continue;
        if (r() < 0.12 + d * 0.2) continue; // little parks and gaps
        if (railNear(p.x, p.z).d < 42) continue; // the railway viaduct runs through here
        const core = d < 0.3;
        const tall = core ? 45 + r() * 85 * (1 - d * 2) : d < 0.6 ? 14 + r() * 26 : 6 + r() * 7;
        const kind: Building["kind"] = core && r() < 0.65 ? "tower" : d < 0.62 ? "facade" : "house";
        const wob = kind === "house" ? (r() - 0.5) * 0.3 : 0;
        r(), r(); // (were the old random footprints)
        const color = r();
        // the model of this kind whose height is nearest, with a little luck; its front (shops, entrance) faces the street
        let v = 0;
        let best = 1e9;
        VARIANTS.forEach((m, i) => {
          if (m.k !== kind) return;
          const dd = Math.abs(m.h - tall) * (0.6 + rv() * 0.8);
          if (dd < best) (best = dd), (v = i);
        });
        const m = VARIANTS[v];
        const front = lots === 4 ? (oz < 0 ? Math.PI : 0) : rv() < 0.5 ? Math.PI : 0;
        b.push({ x: p.x, z: p.z, w: m.w, d: m.d, h: m.h, rot: rot + wob + front, kind, color, v, tile: !!m.tile });
      }
    }
  // street grid with lamps every 30 m
  for (let k = -span; k <= span; k++) {
    for (const along of [0, 1]) {
      const off = (k + 0.5) * block;
      const mid = along ? W(off, 0) : W(0, off);
      roads.push({ x: mid.x, z: mid.z, len: block * (span * 2 + 1), rot: along ? rot + Math.PI / 2 : rot });
      for (let s = -span * block; s <= span * block; s += 30) {
        const p = along ? W(off + 7, s) : W(s, off + 7);
        const d = Math.hypot(p.x - TOWN.x, p.z - TOWN.z) / TOWN.r;
        if (d > 0.98) continue;
        const y = groundAt(g, p.x, p.z);
        if (y < 3) continue;
        lamps.push([p.x, y + 7, p.z]);
      }
    }
  }
  return { b, lamps, roads, rot, blocks };
}

/* ───────── the scenic route: heart rings to fly through together ───────── */
export type Ring = { id: number; x: number; y: number; z: number; yaw: number; r: number; name: string };
export function rings(g: Grid): Ring[] {
  const pts: [number, number, number, string][] = [
    [AIRPORT.x + 1400, 120, AIRPORT.z, "Runway gate"],
    [TOWN.x, 160, TOWN.z - 200, "Over the town"],
    [HARBOUR.x + 300, 60, HARBOUR.z + 250, "Harbour lights"],
    [3600, 90, 2800, "Turquoise bay"],
    [LIGHTHOUSE.x - 60, 140, LIGHTHOUSE.z - 220, "The lighthouse"],
    [4600, 220, 600, "East cliffs"],
    [3400, 520, -1700, "Pine ridge"],
    [1600, 1500, -2700, "Snow peak"],
    [PEAK.x - 600, 1350, PEAK.z + 200, "Mountain pass"],
    [-2600, 900, -2600, "Glacier"],
    [-4800, 380, -1100, "West forest"],
    [-5400, 120, 900, "Sunset point"],
    [-3600, 80, 2900, "Coral coast"],
    [-1600, 260, 2600, "Lagoon"],
  ];
  return pts.map(([x, y, z, name], i) => {
    const [nx, , nz] = pts[(i + 1) % pts.length];
    const [px, , pz] = pts[(i - 1 + pts.length) % pts.length];
    const ground = groundAt(g, x, z);
    return { id: i, x, z, y: Math.max(y, ground + 70), yaw: Math.atan2(nx - px, nz - pz), r: 34, name };
  });
}

export const spawnSpot = (seat: "a" | "b") => ({ x: AIRPORT.x - AIRPORT.len / 2 + 60, z: AIRPORT.z + (seat === "a" ? -8 : 8) });
