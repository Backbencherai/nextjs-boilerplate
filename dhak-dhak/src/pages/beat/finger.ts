/* Finds a pulse in the light that comes through a fingertip: with every beat a little more blood is in it, and it gets a little darker. */
export type Seen = { /** beats a minute, 0 when nobody knows yet */ bpm: number; /** how sure it is, 0 to 1 */ sure: number };
const HZ = 30, LONG = 9;
/** the same signal in even steps, without its slow drift and without the fastest noise */
export function clean(t: number[], v: number[], from: number, to: number): Float32Array {
  const n = Math.floor((to - from) * HZ), a = new Float32Array(n); for (let i = 0, k = 0; i < n; i++) { const x = from + i / HZ; while (k < t.length - 2 && t[k + 1] < x) k++; const q = (x - t[k]) / Math.max(1e-4, t[k + 1] - t[k]); a[i] = v[k] + (v[k + 1] - v[k]) * Math.min(1, Math.max(0, q)); }
  const mean = (s: Float32Array, r: number) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { m += s[j]; c++; } o[i] = m / c; } return o; };
  const slow = mean(mean(a, 13), 13), b = a.map((x, i) => x - slow[i]), c = mean(b, 2);
  // one jerk of the finger must not count more than a beat
  const size = [...c].map(Math.abs).sort((x, y) => x - y)[Math.floor(n * .8)] || 1; return c.map((x) => Math.max(-2.2, Math.min(2.2, x / size)));
}
export function rate(s: Float32Array): Seen {
  const n = s.length, lo = Math.floor(HZ * 60 / 185), hi = Math.min(Math.ceil(HZ * 60 / 42), n - 40), r: number[] = []; let mid = 0; for (const x of s) mid += x / n;
  for (let l = lo - 1; l <= hi + 1; l++) { let a = 0, b = 0, c = 0; for (let i = 0; i + l < n; i++) { const p = s[i] - mid, q = s[i + l] - mid; a += p * q; b += p * p; c += q * q; } r[l] = a / Math.sqrt(b * c || 1); }
  const peaks: [number, number][] = []; for (let l = lo; l <= hi; l++) if (r[l] > .12 && r[l] >= r[l - 1] && r[l] > r[l + 1]) { const d = (r[l - 1] - r[l + 1]) / (2 * (r[l - 1] - 2 * r[l] + r[l + 1]) || 1); peaks.push([l + d, r[l]]); }
  if (!peaks.length) return { bpm: 0, sure: 0 }; const most = Math.max(...peaks.map((p) => p[1]));
  // two rounds look like one long one, so the shortest that fits nearly as well is right
  const [l, k] = peaks.find((p) => p[1] > most * .56)!; return { bpm: (HZ * 60) / l, sure: k };
}
export class Finger {
  private t: number[] = []; private r: number[] = []; private g: number[] = []; private last: number[] = []; /** how long the finger has been lying still */ since = 0; on = false; /** the newest value, about -1 to 1, for the line on the page */ now = 0; private low = 0; private size = 1;
  /** the middle colour of one picture of the camera (0 to 255) at this second */
  add(t: number, r: number, g: number, b: number) {
    const on = r > 42 && r > 1.45 * g && r > 1.45 * b; if (!on) { this.on = false; this.t = []; this.r = []; this.g = []; this.last = []; this.now *= .8; return; } if (!this.on) { this.on = true; this.since = t; this.low = r; }
    this.t.push(t); this.r.push(r); this.g.push(g); while (t - this.t[0] > LONG + 1) { this.t.shift(); this.r.shift(); this.g.shift(); }
    const x = r > 250 ? g : r; this.low += (x - this.low) * .06; const d = this.low - x; this.size = Math.max(Math.abs(d), this.size * .985, .05); this.now += (Math.max(-1, Math.min(1, d / this.size)) - this.now) * .6;
  }
  /** how much of the time it needs has passed, 0 to 1 */
  part(t: number) { return this.on ? Math.min(1, (t - this.since - .6) / (LONG - .6)) : 0; }
  /** the pulse, as soon as three looks in a row agree */
  find(t: number): Seen {
    if (!this.on || t - this.since < 5.5) return { bpm: 0, sure: 0 }; const from = Math.max(this.t[0], this.since + .8, t - LONG), a = rate(clean(this.t, this.r, from, t)), b = rate(clean(this.t, this.g, from, t)), s = a.sure >= b.sure ? a : b; if (s.sure < .50) { this.last = []; return { bpm: 0, sure: s.sure }; }
    this.last.push(s.bpm); if (this.last.length > 3) this.last.shift(); const lo = Math.min(...this.last), hi = Math.max(...this.last); return this.last.length === 3 && hi - lo < 5 ? { bpm: this.last.reduce((p, q) => p + q, 0) / 3, sure: s.sure } : { bpm: 0, sure: s.sure };
  }
}
/** a pulse from taps: times in seconds */
export function tapped(t: number[]): number { const d = t.slice(1).map((x, i) => x - t[i]).filter((x) => x > .3 && x < 1.6).sort((a, b) => a - b); return d.length < 5 ? 0 : 60 / d[d.length >> 1]; }
