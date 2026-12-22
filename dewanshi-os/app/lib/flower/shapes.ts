import { TOTAL, mulberry } from "./words";
import { HOMES, isLand } from "../../data/world";

/* ──────────────────────────────────────────────────────────────
   Other things the same 22,000 words can turn into.
   Two texels a word: where it is and how tall; then which way it
   faces (yaw, pitch), how it leans, and how far it is stretched.
   ────────────────────────────────────────────────────────────── */

export const TW = 256;
export const TH = Math.ceil(TOTAL / TW);
/** a smooth body under the words, so a shape reads as solid */
export type Solid = { pos: Float32Array; nor: Float32Array; idx: Uint16Array; col: [number, number, number]; rim: [number, number, number] };
/** `home`: most of the words are not needed for it and stay in the flower */
export type Shape = { at: Float32Array; dir: Float32Array; solid?: Solid; home?: boolean };

type P3 = [number, number, number];
const blank = (): Shape => ({ at: new Float32Array(TW * TH * 4), dir: new Float32Array(TW * TH * 4) });
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** write one word: its middle, the way it faces, and the way it reads */
function set(s: Shape, i: number, p: P3, n: P3, along: P3, h: number, stretch = 1) {
  const yaw = Math.atan2(n[0], n[2]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, n[1])));
  const r0: P3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const u0 = cross(n, r0);
  s.at.set([p[0], p[1], p[2], h], i * 4);
  s.dir.set([yaw, pitch, Math.atan2(dot(along, u0), dot(along, r0)), stretch], i * 4);
}

/** the words in a shuffled order, so a shape is filled evenly while they fly */
function shuffled(seed: number) {
  const r = mulberry(seed);
  const o = Uint32Array.from({ length: TOTAL }, (_, i) => i);
  for (let i = TOTAL - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = o[i];
    o[i] = o[j];
    o[j] = t;
  }
  return o;
}

/** find the row height that uses up every word */
function squeeze(lo: number, hi: number, steps: number, tooSmall: (h: number) => boolean) {
  for (let k = 0; k < steps; k++) {
    const m = (lo + hi) / 2;
    if (tooSmall(m)) lo = m;
    else hi = m;
  }
  return hi;
}

/** a flat page written edge to edge: what their photo is printed on */
export function page(w: number, h: number, phrase: Float32Array, aspect: Float32Array): Shape {
  const s = blank();
  const order = shuffled(14);
  const asp = (i: number) => aspect[phrase[i * 4]];
  const lay = (row: number, write: boolean) => {
    let k = 0;
    const rows = Math.max(1, Math.floor(h / (row * 0.7)));
    for (let j = 0; j < rows; j++) {
      const from = k;
      let used = 0;
      while (k < TOTAL && used + row * asp(order[k]) < w * 1.04) used += row * asp(order[k++]);
      if (!write) {
        if (k >= TOTAL) return true;
        continue;
      }
      // stretch the row a touch so both edges line up
      const f = w / used;
      let x = -w / 2;
      for (let q = from; q < k; q++) {
        const ww = row * asp(order[q]) * f;
        set(s, order[q], [x + ww / 2, h / 2 - (j + 0.5) * (h / rows), 0], [0, 0, 1], [1, 0, 0], row, f);
        x += ww;
      }
    }
    if (write) for (; k < TOTAL; k++) set(s, order[k], [0, 0, -0.02], [0, 0, 1], [1, 0, 0], 0);
    return false;
  };
  lay(squeeze(0.003, 0.2, 16, (m) => lay(m, false)) * 1.002, true);
  return s;
}

/* ── a heart you can turn around ── */

const heartF = (x: number, y: number, z: number) => {
  // the classic heart surface, a little rounder at the front; y is depth, z is up
  // (written with cube roots so it has a clean slope everywhere, even across the middle)
  return x * x + 2.35 * y * y + z * z - 1 - z * Math.cbrt(x * x + 0.34 * y * y);
};
function heartAt(th: number, ph: number, size: number): { p: P3; n: P3 } {
  const sn = Math.sin(th);
  const d: P3 = [Math.cos(ph) * sn, Math.sin(ph) * sn, Math.cos(th)];
  let lo = 0;
  let hi = 1.7;
  for (let k = 0; k < 20; k++) {
    const m = (lo + hi) / 2;
    if (heartF(d[0] * m, d[1] * m, d[2] * m) > 0) hi = m;
    else lo = m;
  }
  const [x, y, z] = [d[0] * lo, d[1] * lo, d[2] * lo];
  const e = 2e-3;
  const n = unit([heartF(x + e, y, z) - heartF(x - e, y, z), heartF(x, y, z + e) - heartF(x, y, z - e), heartF(x, y + e, z) - heartF(x, y - e, z)]);
  return { p: [x * size, (z - 0.12) * size, y * size], n };
}

export function heart(size: number, phrase: Float32Array, aspect: Float32Array): Shape {
  const s = blank();
  const order = shuffled(214);
  const asp = (i: number) => aspect[phrase[i * 4]];
  // sample the surface once: rows from the top to the point, all the way round
  const NT = 132;
  const NP = 168;
  const grid: { p: P3; n: P3 }[][] = [];
  for (let i = 0; i <= NT; i++) {
    const row: { p: P3; n: P3 }[] = [];
    for (let j = 0; j <= NP; j++) row.push(heartAt(0.0001 + (i / NT) * (Math.PI - 0.0002), (j / NP) * Math.PI * 2, size));
    grid.push(row);
  }
  // how far it is from the top to each row, measured along the front
  const down: number[] = [0];
  for (let i = 1; i <= NT; i++) {
    let sum = 0;
    for (let j = 0; j < NP; j++) {
      const a = grid[i][j].p;
      const b = grid[i - 1][j].p;
      sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
    down.push(down[i - 1] + sum / NP);
  }
  const lay = (row: number, write: boolean) => {
    let k = 0;
    const pitch = row * 0.6;
    let i = 0;
    for (let y = pitch / 2; y < down[NT]; y += pitch) {
      while (i < NT - 1 && down[i + 1] < y) i++;
      const f = (y - down[i]) / (down[i + 1] - down[i] || 1);
      const at = (j: number) => {
        const a = grid[i][j];
        const b = grid[i + 1][j];
        return { p: a.p.map((v, q) => v + (b.p[q] - v) * f) as P3, n: a.n.map((v, q) => v + (b.n[q] - v) * f) as P3 };
      };
      const len = [0];
      const pts = [at(0)];
      for (let j = 1; j <= NP; j++) {
        pts.push(at(j));
        const a = pts[j].p;
        const b = pts[j - 1].p;
        len.push(len[j - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
      }
      const all = len[NP];
      let x = 0;
      let j = 0;
      while (true) {
        if (k >= TOTAL) return true;
        const w = row * asp(order[k]);
        if (x + w > all) break;
        if (write) {
          const mid = x + w / 2;
          while (j < NP - 1 && len[j + 1] < mid) j++;
          const g = (mid - len[j]) / (len[j + 1] - len[j] || 1);
          const a = pts[j];
          const b = pts[j + 1];
          const n = unit([a.n[0] + (b.n[0] - a.n[0]) * g, a.n[1] + (b.n[1] - a.n[1]) * g, a.n[2] + (b.n[2] - a.n[2]) * g]);
          // the row runs clockwise from above, so read it the other way round
          const t = unit([a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]]);
          set(s, order[k], [a.p[0] + (b.p[0] - a.p[0]) * g, a.p[1] + (b.p[1] - a.p[1]) * g, a.p[2] + (b.p[2] - a.p[2]) * g], n, t, row);
        }
        x += w;
        k++;
      }
    }
    if (write) for (; k < TOTAL; k++) set(s, order[k], [0, 0, 0], [0, 0, 1], [1, 0, 0], 0);
    return false;
  };
  lay(squeeze(0.008, 0.12, 13, (m) => lay(m, false)), true);

  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const step = 3;
  const cols = NP / step;
  for (let i = 0; i <= NT; i += step)
    for (let j = 0; j <= NP; j += step) {
      const { p, n } = grid[i][j];
      pos.push(p[0] - n[0] * 0.012, p[1] - n[1] * 0.012, p[2] - n[2] * 0.012);
      nor.push(...n);
      if (i < NT && j < NP) {
        const a = (i / step) * (cols + 1) + j / step;
        idx.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    }
  s.solid = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx), col: [0.46, 0.02, 0.12], rim: [1, 0.4, 0.52] };
  return s;
}

/* ── forever: one road that passes over itself and never ends ── */

/** a point on the road, and which way it goes there */
function roadAt(t: number, half: number, lift: number) {
  const at = (q: number): P3 => {
    const k = 1 + Math.sin(q) ** 2;
    return [(half * Math.cos(q)) / k, (half * 1.18 * Math.sin(q) * Math.cos(q)) / k, lift * Math.sin(q)];
  };
  const a = at(t - 0.004);
  const b = at(t + 0.004);
  const along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  // sideways, flat on the page, so the tube never twists
  const side = unit([-along[1], along[0], 0]);
  return { c: at(t), along, side, over: cross(along, side) };
}

export function infinity(half: number, phrase: Float32Array, aspect: Float32Array): Shape {
  const s = blank();
  const order = shuffled(117);
  const asp = (i: number) => aspect[phrase[i * 4]];
  const thick = half * 0.19;
  const NT = 300;
  const road = Array.from({ length: NT + 1 }, (_, i) => roadAt((i / NT) * Math.PI * 2, half, thick * 1.14));
  const ring = (i: number, ang: number, r: number) => {
    const { c, side, over } = road[i];
    const n: P3 = [side[0] * Math.cos(ang) + over[0] * Math.sin(ang), side[1] * Math.cos(ang) + over[1] * Math.sin(ang), side[2] * Math.cos(ang) + over[2] * Math.sin(ang)];
    return { p: [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r] as P3, n };
  };
  const lay = (row: number, write: boolean) => {
    let k = 0;
    const lines = Math.max(6, Math.round((2 * Math.PI * thick) / (row * 0.6)));
    for (let j = 0; j < lines; j++) {
      // start each line somewhere else, so the ends don't make a seam
      const ang = (j / lines) * Math.PI * 2;
      const from = (j * 97) % NT;
      const pts = Array.from({ length: NT + 1 }, (_, i) => ring((from + i) % NT, ang, thick));
      const len = [0];
      for (let i = 1; i <= NT; i++) len.push(len[i - 1] + Math.hypot(pts[i].p[0] - pts[i - 1].p[0], pts[i].p[1] - pts[i - 1].p[1], pts[i].p[2] - pts[i - 1].p[2]));
      const all = len[NT];
      let x = 0;
      let i = 0;
      while (true) {
        if (k >= TOTAL) return true;
        const w = row * asp(order[k]);
        if (x + w > all) break;
        if (write) {
          const mid = x + w / 2;
          while (i < NT - 1 && len[i + 1] < mid) i++;
          const g = (mid - len[i]) / (len[i + 1] - len[i] || 1);
          const a = pts[i];
          const b = pts[i + 1];
          const t = road[(from + i) % NT].along;
          // always readable from left to right, whichever way the road goes
          const dir: P3 = t[0] >= 0 ? t : [-t[0], -t[1], -t[2]];
          set(s, order[k], a.p.map((v, q) => v + (b.p[q] - v) * g) as P3, unit(a.n.map((v, q) => v + (b.n[q] - v) * g) as P3), dir, row);
        }
        x += w;
        k++;
      }
    }
    if (write) for (; k < TOTAL; k++) set(s, order[k], [0, 0, 0], [0, 0, 1], [1, 0, 0], 0);
    return false;
  };
  lay(squeeze(0.008, 0.12, 12, (m) => lay(m, false)), true);

  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const A = 150;
  const B = 24;
  for (let i = 0; i <= A; i++)
    for (let j = 0; j <= B; j++) {
      const { p, n } = ring((i * 2) % NT, (j / B) * Math.PI * 2, thick * 0.965);
      pos.push(...p);
      nor.push(...n);
      if (i < A && j < B) {
        const a = i * (B + 1) + j;
        idx.push(a, a + 1, a + B + 1, a + 1, a + B + 2, a + B + 1);
      }
    }
  s.solid = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx), col: [0.46, 0.02, 0.12], rim: [1, 0.4, 0.52] };
  return s;
}

/* ── the world, written in its own languages ── */

export function globe(size: number, phrase: Float32Array, aspect: Float32Array): Shape {
  const s = blank();
  const n = aspect.length;
  // which words we have of each language
  const pool: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < TOTAL; i++) pool[phrase[i * 4]].push(i);
  const rad = Math.PI / 180;
  const xyz = (lat: number, lon: number): P3 => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const homes = HOMES.map((h) => {
    const o: P3[] = [];
    for (let k = 0; k < h.length; k += 2) o.push(xyz(h[k], h[k + 1]));
    return o;
  });
  const each = TOTAL / n;
  const used = new Float32Array(n);
  const lay = (row: number, write: boolean) => {
    used.fill(0);
    let count = 0;
    const pitch = row * 0.6;
    const rows = Math.floor((Math.PI * size) / pitch);
    for (let j = 0; j < rows; j++) {
      const lat = 90 - ((j + 0.5) / rows) * 180;
      if (lat < -80) break;
      const c = Math.cos(lat * rad);
      const round = 2 * Math.PI * size * c;
      let x = 0;
      while (x < round) {
        const lon = (x / round) * 360 - 180;
        if (!isLand(lat, lon)) {
          x += row * 0.8;
          continue;
        }
        const p = xyz(lat, lon);
        let best = 0;
        let cost = 1e9;
        for (let q = 0; q < n; q++) {
          if (used[q] >= pool[q].length) continue;
          let d = 9;
          for (const hm of homes[q]) d = Math.min(d, 2 - 2 * dot(p, hm));
          const v = Math.sqrt(d) * (1 + (used[q] / each) * 1.6) + (((q * 37 + j * 11 + count * 7) % 97) / 97) * 0.035;
          if (v < cost) {
            cost = v;
            best = q;
          }
        }
        if (cost > 1e8) return true;
        const w = row * aspect[best];
        if (write) {
          const mid = ((x + w / 2) / round) * 360 - 180;
          const m = xyz(lat, mid);
          const east: P3 = [Math.cos(mid * rad), 0, -Math.sin(mid * rad)];
          set(s, pool[best][used[best]], [m[0] * size, m[1] * size, m[2] * size], m, east, row);
        }
        used[best]++;
        count++;
        x += w;
      }
    }
    if (write) for (let q = 0; q < n; q++) for (let k = used[q]; k < pool[q].length; k++) set(s, pool[q][k], [0, 0, 0], [0, 0, 1], [1, 0, 0], 0);
    return false;
  };
  lay(squeeze(0.01, 0.045, 7, (m) => lay(m, false)), true);

  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const A = 48;
  const B = 72;
  for (let i = 0; i <= A; i++)
    for (let j = 0; j <= B; j++) {
      const p = xyz(90 - (i / A) * 180, (j / B) * 360 - 180);
      pos.push(p[0] * size * 0.988, p[1] * size * 0.988, p[2] * size * 0.988);
      nor.push(...p);
      if (i < A && j < B) {
        const a = i * (B + 1) + j;
        idx.push(a, a + B + 1, a + 1, a + 1, a + B + 1, a + B + 2);
      }
    }
  s.solid = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx), col: [0.13, 0.03, 0.075], rim: [1, 0.42, 0.56] };
  return s;
}

/** any lettering, filled with rows of words. `some`: use only this many, the rest stay where they are */
export function lettering(
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  cw: number,
  ch: number,
  worldW: number,
  phrase: Float32Array,
  aspect: Float32Array,
  some = TOTAL,
  deep = 0.05
): Shape {
  const s = blank();
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  draw(g, cw, ch);
  const px = g.getImageData(0, 0, cw, ch).data;
  const order = shuffled(6);
  const k0 = worldW / cw;
  const asp = (i: number) => aspect[phrase[i * 4]];
  const r = mulberry(8);
  const lay = (row: number, write: boolean) => {
    let k = 0;
    const pitch = row * 0.6;
    for (let y = pitch / 2; y < ch; y += pitch) {
      const yy = Math.min(ch - 1, Math.floor(y));
      let x = 0;
      while (x < cw) {
        while (x < cw && px[(yy * cw + x) * 4 + 3] < 128) x++;
        const x0 = x;
        while (x < cw && px[(yy * cw + x) * 4 + 3] >= 128) x++;
        const run = x - x0;
        if (run < 2) continue;
        let used = 0;
        while (used < run * 0.98) {
          if (k >= some) return true;
          const id = order[k];
          const w = Math.min(row * asp(id), run - used);
          if (write) {
            const z = (r() < 0.75 ? 1 : -1) * deep + (r() - 0.5) * deep * 0.4;
            set(s, id, [(x0 + used + w / 2 - cw / 2) * k0, (ch / 2 - y) * k0, z], [0, 0, 1], [1, 0, 0], Math.min(row, (w / asp(id)) * 1.6) * k0, Math.min(1, w / (Math.min(row, (w / asp(id)) * 1.6) * asp(id))));
          }
          used += w;
          k++;
        }
      }
    }
    if (write) for (; k < TOTAL; k++) set(s, order[k], [0, 0, 0], [0, 0, 1], [1, 0, 0], some < TOTAL ? -1 : 0);
    return false;
  };
  lay(squeeze(2, 90, 14, (m) => lay(m, false)), true);
  return s;
}
