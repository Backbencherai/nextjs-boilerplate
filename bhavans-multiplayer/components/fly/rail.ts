/*
 * The Sky Island Railway: an elevated double-track line, Airport → Town Centre → Zoo, with tunnels where the
 * hills are too high. Heights, tunnels, stations and the timetable are all worked out here from the map alone,
 * so both phones agree exactly where every train is (they run on the shared server clock).
 */
import { STATIONS, heightAt, railPath } from "./world";

export const DECK = 1.7; // depth of the concrete box girder under the rails
export const GAUGE = 1.435;
export const TRACK_OFF = 2.6; // each track's centre, either side of the line's centre
export const CAR_LEN = 22;
export const CARS = 4;
export const PLATFORM = 150; // platform length (m)

export type Rail = {
  n: number;
  step: number;
  len: number;
  x: Float32Array;
  z: Float32Array;
  y: Float32Array; // rail head height
  ground: Float32Array; // highest ground across the formation
  tx: Float32Array; // unit tangent
  tz: Float32Array;
  tunnel: Uint8Array;
  stations: { name: string; s: number }[];
  tunnels: [number, number][]; // [from, to] sample indices
};

let cache: Rail | null = null;
export function rail(): Rail {
  if (cache) return cache;
  const p = railPath();
  const { n, step } = p;
  const tx = new Float32Array(n);
  const tz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2);
    const b = Math.min(n - 1, i + 2);
    const dx = p.x[b] - p.x[a];
    const dz = p.z[b] - p.z[a];
    const l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l;
    tz[i] = dz / l;
  }
  // the ground: centre line and the highest point across the 14 m formation
  const g0 = new Float32Array(n);
  const gmax = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const nx = -tz[i];
    const nz = tx[i];
    let m = -1e9;
    for (let o = -10; o <= 10; o += 5) m = Math.max(m, heightAt(p.x[i] + nx * o, p.z[i] + nz * o));
    g0[i] = heightAt(p.x[i], p.z[i]);
    gmax[i] = m;
  }
  // stations sit on the line at their nearest point
  const stations = STATIONS.map((st) => {
    let bi = 0;
    let bd = 1e9;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(p.x[i] - st.x, p.z[i] - st.z);
      if (d < bd) (bd = d), (bi = i);
    }
    return { name: st.name, s: bi * step, i: bi };
  });
  // the line's grade: the ground smoothed over ±240 m, carried 7 m up on the viaduct, gentle slopes only
  const W = Math.round(240 / step);
  const smoothArr = (src: Float32Array) => {
    const out = new Float32Array(n);
    let acc = 0;
    let cnt = 0;
    for (let i = -W; i < n + W; i++) {
      const add = i + W;
      if (add < n && add >= 0) (acc += src[add]), cnt++;
      const rem = i - W - 1;
      if (rem >= 0 && rem < n) (acc -= src[rem]), cnt--;
      if (i >= 0 && i < n) out[i] = acc / Math.max(1, cnt);
    }
    return out;
  };
  let y = smoothArr(smoothArr(Float32Array.from(g0, (v) => Math.max(v, 2))));
  for (let i = 0; i < n; i++) y[i] += 7.5;
  // level through the stations
  for (const st of stations) {
    const half = Math.round((PLATFORM / 2 + 40) / step);
    let lvl = 0;
    for (let k = st.i - half; k <= st.i + half; k++) lvl = Math.max(lvl, y[Math.max(0, Math.min(n - 1, k))]);
    for (let k = -half * 3; k <= half * 3; k++) {
      const i = st.i + k;
      if (i < 0 || i >= n) continue;
      const w = Math.abs(k) <= half ? 1 : 1 - (Math.abs(k) - half) / (half * 2);
      const ww = w * w * (3 - 2 * w);
      y[i] = lvl * ww + y[i] * (1 - ww);
    }
  }
  // grade limit (3.5 %), both ways
  const gstep = 0.035 * step;
  for (let i = 1; i < n; i++) y[i] = Math.min(Math.max(y[i], y[i - 1] - gstep), y[i - 1] + gstep);
  for (let i = n - 2; i >= 0; i--) y[i] = Math.min(Math.max(y[i], y[i + 1] - gstep), y[i + 1] + gstep);
  y = Float32Array.from(y);
  // where the hill pokes up through the girder: a short hump is ridden over, a real hill gets a tunnel
  const tunnel = new Uint8Array(n);
  const tunnels: [number, number][] = [];
  let i = 0;
  while (i < n) {
    if (gmax[i] <= y[i] - DECK - 0.4) {
      i++;
      continue;
    }
    let j = i;
    let worst = 0;
    while (j < n && gmax[j] > y[j] - DECK - 0.4) worst = Math.max(worst, gmax[j] - y[j]), j++;
    if (worst > 7) {
      const a = Math.max(0, i - 6);
      const b = Math.min(n - 1, j + 6);
      for (let k = a; k <= b; k++) tunnel[k] = 1;
      tunnels.push([a, b]);
    }
    i = j + 1;
  }
  cache = { n, step, len: p.len, x: p.x, z: p.z, y, ground: gmax, tx, tz, tunnel, stations: stations.map(({ name, s }) => ({ name, s })), tunnels };
  return cache;
}

/** Where a point at distance s along the line (and `off` metres to its right) is. */
export function railAt(s: number, off = 0, out = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false }) {
  const r = rail();
  const f = Math.max(0, Math.min(r.n - 1.001, s / r.step));
  const i = Math.floor(f);
  const u = f - i;
  const tx = r.tx[i] * (1 - u) + r.tx[i + 1] * u;
  const tz = r.tz[i] * (1 - u) + r.tz[i + 1] * u;
  const l = Math.hypot(tx, tz) || 1;
  out.tx = tx / l;
  out.tz = tz / l;
  out.x = r.x[i] * (1 - u) + r.x[i + 1] * u - out.tz * off;
  out.z = r.z[i] * (1 - u) + r.z[i + 1] * u + out.tx * off;
  out.y = r.y[i] * (1 - u) + r.y[i + 1] * u;
  out.grade = (r.y[i + 1] - r.y[i]) / r.step;
  out.tunnel = !!r.tunnel[u < 0.5 ? i : i + 1];
  return out;
}

/* ───────── the timetable ───────── */
const VMAX = 26; // m/s (94 km/h)
const ACC = 0.65; // m/s²
const DWELL = 24; // s at each platform
type Leg = { from: number; to: number; t0: number; dur: number } | { at: number; t0: number; dur: number; station: number };

function legTime(d: number) {
  const ta = VMAX / ACC;
  const da = 0.5 * ACC * ta * ta;
  if (d >= 2 * da) return 2 * ta + (d - 2 * da) / VMAX;
  return 2 * Math.sqrt(d / ACC);
}
function legPos(d: number, t: number) {
  const ta = VMAX / ACC;
  const da = 0.5 * ACC * ta * ta;
  const T = legTime(d);
  if (d >= 2 * da) {
    if (t < ta) return { s: 0.5 * ACC * t * t, v: ACC * t };
    if (t < T - ta) return { s: da + (t - ta) * VMAX, v: VMAX };
    const r = T - t;
    return { s: d - 0.5 * ACC * r * r, v: ACC * r };
  }
  const h = T / 2;
  if (t < h) return { s: 0.5 * ACC * t * t, v: ACC * t };
  const r = T - t;
  return { s: d - 0.5 * ACC * r * r, v: ACC * r };
}

let plan: { legs: Leg[]; cycle: number } | null = null;
function timetable() {
  if (plan) return plan;
  const st = rail().stations.map((x) => x.s);
  const order = [0, 1, 2, 1]; // Airport → Town → Zoo → Town → (Airport)
  const legs: Leg[] = [];
  let t = 0;
  for (let k = 0; k < order.length; k++) {
    const a = order[k];
    const b = order[(k + 1) % order.length];
    legs.push({ at: st[a], t0: t, dur: DWELL, station: a });
    t += DWELL;
    const dur = legTime(Math.abs(st[b] - st[a]));
    legs.push({ from: st[a], to: st[b], t0: t, dur });
    t += dur;
  }
  plan = { legs, cycle: t };
  return plan;
}

export type TrainState = { s: number; v: number; dir: 1 | -1; station: number; next: number; eta: number };
/** Train k (0 or 1) at world time `ms`: where it is along the line, how fast, which way, and the next stop. */
export function trainAt(k: number, ms: number, out: TrainState = { s: 0, v: 0, dir: 1, station: -1, next: 0, eta: 0 }): TrainState {
  const { legs, cycle } = timetable();
  let t = (ms / 1000 + k * cycle * 0.5) % cycle;
  if (t < 0) t += cycle;
  let idx = 0;
  for (let i = 0; i < legs.length; i++) if (legs[i].t0 <= t) idx = i;
  const L = legs[idx];
  if ("at" in L) {
    // waiting at a platform; it faces where it will go next
    const nx = legs[(idx + 1) % legs.length] as { from: number; to: number };
    out.s = L.at;
    out.v = 0;
    out.dir = nx.to > nx.from ? 1 : -1;
    out.station = L.station;
    out.next = L.station;
    out.eta = L.t0 + L.dur - t;
  } else {
    const d = Math.abs(L.to - L.from);
    const p = legPos(d, t - L.t0);
    out.dir = L.to > L.from ? 1 : -1;
    out.s = L.from + p.s * out.dir;
    out.v = p.v;
    out.station = -1;
    const st = rail().stations;
    out.next = st.findIndex((x) => Math.abs(x.s - L.to) < 1);
    out.eta = L.t0 + L.dur - t;
  }
  return out;
}
/** Which side of the line each train runs on (they share the viaduct, one track each). */
export const trackOf = (k: number) => (k === 0 ? TRACK_OFF : -TRACK_OFF);
