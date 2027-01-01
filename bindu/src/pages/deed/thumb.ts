/* A thumb on paper. Nobody's real one: it is grown from a number, the way nature does it. A field says which way the lines run
   (one loop, or a whorl), a few spots are sown, and the same small filter runs over them again and again until ridges stand
   there, with all the forks and endings real ones have. The same number always grows the same thumb, on every phone. */
export const W = 168, H = 270, STEPS = 46; const PERIODS = [6.5, 7.2, 7.9, 8.6], R = 5, SIGMA = 2.95, DIRS = 32, N = (R * 2 + 1) ** 2;
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** the same filter, turned into every direction, for lines that lie a little closer or wider */
const KERNELS = (() => {
  const k = new Float32Array(PERIODS.length * DIRS * N); PERIODS.forEach((period, n) => { for (let d = 0; d < DIRS; d++) { const a = (d / DIRS) * Math.PI, c = Math.cos(a), s = Math.sin(a), at = (n * DIRS + d) * N; let sum = 0, all = 0, top = 0; const e = (x: number, y: number) => Math.exp(-(x * x + y * y) / (2 * SIGMA * SIGMA)); for (let p = at, y = -R; y <= R; y++) for (let x = -R; x <= R; x++, p++) { k[p] = e(x, y) * Math.cos(((y * c - x * s) * 2 * Math.PI) / period); sum += k[p]; all += e(x, y); }
    for (let p = at, y = -R; y <= R; y++) for (let x = -R; x <= R; x++, p++) { k[p] -= (e(x, y) * sum) / all; top += Math.abs(k[p]); } for (let p = at; p < at + N; p++) k[p] *= 4.1 / top; } }); return k;
})();
const noise = (r: () => number, cell: number) => { const w = Math.ceil(W / cell) + 2, h = Math.ceil(H / cell) + 2, v = Float32Array.from({ length: w * h }, r); return (x: number, y: number) => { const X = x / cell, Y = y / cell, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), p = j * w + i; return (v[p] * (1 - u) + v[p + 1] * u) * (1 - t) + (v[p + w] * (1 - u) + v[p + w + 1] * u) * t; }; };

/** the outline: above 0 inside, 1 in the middle */
export const shape = (x: number, y: number) => { const u = Math.abs(x - W / 2) / (W / 2 - 5), v = (y - H / 2) / (H / 2 - 5); return 1 - (v < 0 ? u ** 2.3 + (-v) ** 2.4 : u ** (2.3 + v * 3) + v ** 6); };
export class Thumb {
  /** how many times the filter has run */ step = 0; private f = new Float32Array(W * H); private g = new Float32Array(W * H); private dir = new Uint16Array(W * H); private far = new Float32Array(W * H); private edge = new Float32Array(W * H); private wet = new Float32Array(W * H); private pore = new Float32Array(W * H);
  constructor(readonly seed: number) {
    const r = rng(seed), whorl = r() < .42, side = r() < .5 ? -1 : 1, cx = W / 2 + side * (r() * 7), cy = H * (.385 + r() * .05), lean = (r() - .5) * .10;
    // where the lines turn, and where three of them meet
    const loops: [number, number][] = whorl ? [[cx, cy - 7 - r() * 8], [cx + (r() - .5) * 16, cy + 9 + r() * 10]] : [[cx, cy]], deltas: [number, number][] = whorl ? [[cx - 61 - r() * 12, cy + 64 + r() * 16], [cx + 61 + r() * 12, cy + 64 + r() * 16]] : [[cx + side * (48 + r() * 16), cy + 66 + r() * 16]];
    const big = noise(r, 40), wide = noise(r, 27), fine = noise(r, 7), blot = noise(r, 19);
    for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
      let a = 0; for (const [u, v] of loops) a += Math.atan2(v - y, x - u); for (const [u, v] of deltas) a -= Math.atan2(v - y, x - u); a = -a / 2 + lean + (big(x, y) - .5) * .46; this.dir[p] = Math.min(PERIODS.length - 1, Math.floor(wide(x, y) * PERIODS.length)) * DIRS + ((Math.round((a / Math.PI) * DIRS) % DIRS) + DIRS) % DIRS;
      this.far[p] = Math.hypot((x - W / 2) / W, ((y - H * .44) / H) * .96) * 2; const rim = shape(x, y) + (fine(x, y) - .5) * .10 + (blot(x, y) - .5) * .13; this.edge[p] = rim; this.wet[p] = .62 * blot(x, y) + .38 * fine(x, y);
    }
    for (let i = 0; i < 300; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H), v = r() < .5 ? -1 : 1; this.f[y * W + x] = v; } for (let i = 0; i < 620; i++) { const x = 2 + r() * (W - 4), y = 2 + r() * (H - 4), s = .8 + r() * .5; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = Math.round(x) + a, Y = Math.round(y) + b; this.pore[Y * W + X] = Math.max(this.pore[Y * W + X] || 0, Math.exp(-((X - x) ** 2 + (Y - y) ** 2) / (s * s))); } }
  }
  /** one more round. It starts in the middle, where the finger touches first, and spreads while it is pressed */
  grow() {
    if (this.step >= STEPS) return false; const reach = .22 + 1.15 * Math.min(1, (this.step + 1) / (STEPS - 9)), { f, g, dir, far, edge } = this;
    for (let y = R; y < H - R; y++) for (let x = R, p = y * W + R; x < W - R; x++, p++) { if (far[p] > reach || edge[p] < -.34) { g[p] = 0; continue; } const k = dir[p] * N; let s = 0; for (let j = -R, q = p - R * W - R, i = k; j <= R; j++, q += W - R * 2 - 1) for (let n = -R; n <= R; n++, q++, i++) s += f[q] * KERNELS[i]; g[p] = s > 1 ? 1 : s < -1 ? -1 : s; }
    // spots that have not been reached yet wait
    for (let p = 0; p < W * H; p++) if (far[p] > reach) g[p] = f[p]; this.f = g; this.g = f; this.step++; return this.step < STEPS;
  }
  /** as ink: k times as large. cut: where the paper takes none (below 0), hard: how firmly it is pressed, 0 to 1 */
  ink(k: number, rgb: [number, number, number], cut: (x: number, y: number) => number = () => 1, hard = Math.min(1, this.step / (STEPS - 6))): ImageData {
    const w = Math.round(W * k), h = Math.round(H * k), out = new ImageData(w, h), d = out.data, { f, edge, wet, pore, far } = this, reach = .22 + 1.15 * Math.min(1, this.step / (STEPS - 9));
    for (let y = 0, o = 0; y < h; y++) { const Y = Math.min(H - 1.001, Math.max(0, (y + .5) / k - .5)), j = Math.floor(Y), b = Y - j; for (let x = 0; x < w; x++, o += 4) {
      const X = Math.min(W - 1.001, Math.max(0, (x + .5) / k - .5)), i = Math.floor(X), a = X - i, p = j * W + i, c0 = (1 - a) * (1 - b), c1 = a * (1 - b), c2 = (1 - a) * b, c3 = a * b; const at = (m: Float32Array) => m[p] * c0 + m[p + 1] * c1 + m[p + W] * c2 + m[p + W + 1] * c3; const q = at(wet), e = Math.min(at(edge), (reach - at(far)) * 1.6, cut(X, Y) + (q - .5) * .05); if (e <= 0) continue;
      // the ridges themselves are read more gently, or one would see the squares they were made of
      const a1 = 1 - a, b1 = 1 - b, u0 = (a1 * a1 * a1) / 6, u1 = (3 * a * a * a - 6 * a * a + 4) / 6, u3 = (a * a * a) / 6, u2 = 1 - u0 - u1 - u3, t0 = (b1 * b1 * b1) / 6, t1 = (3 * b * b * b - 6 * b * b + 4) / 6, t3 = (b * b * b) / 6, t2 = 1 - t0 - t1 - t3, row = (n: number) => { const z = p + n * W; return f[z - 1] * u0 + f[z] * u1 + f[z + 1] * u2 + f[z + 2] * u3; }, line = i < 1 || j < 1 || i > W - 3 || j > H - 3 ? at(f) : row(-1) * t0 + row(0) * t1 + row(1) * t2 + row(2) * t3;
      const press = Math.min(1, e * 2.6) * (.62 + .38 * hard), r = line * 1.25 + (press - .62) * .55 + (q - .5) * .50; let v = (r + .12) / .44; v = v < 0 ? 0 : v > 1 ? 1 : v; v = v * v * (3 - 2 * v); v *= 1 - .5 * at(pore) * (r > .25 ? 1 : 0); v *= Math.min(1, e * 6) * (.74 + .26 * q + .10 * press); d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = Math.max(0, Math.min(255, v * 250));
    } } return out;
  }
}
/** Two thumbs that cross at the tip make a heart. One of them, in its own measure: where its middle is, how far it leans, and where the other one's outer edge cuts it off */
export const LEAN = .77, APART = 34, TIP = (() => { const c = Math.cos(LEAN), s = Math.sin(LEAN), w = W / 2 - 6; return w * s + ((APART + w * c) / s) * c; })();
/** the left one; the right one is the same in a mirror */
export const cutOff = (x: number, y: number, right: boolean) => { const a = right ? LEAN : -LEAN, c = Math.cos(a), s = Math.sin(a), u = x - W / 2, v = y - H / 2, X = u * c - v * s + (right ? APART : -APART), Y = u * s + v * c, m = right ? -1 : 1; /* how far inside the line through the tip that runs up along the other one */ return ((-X * m) * Math.cos(LEAN) + (TIP - Y) * Math.sin(LEAN)) / 60; };
/** a thumb that has been pressed already; the page stays awake while it grows */
export async function grown(seed: number) { const t = new Thumb(seed); let at = performance.now(); while (t.grow()) if (performance.now() - at > 9) { await new Promise((r) => setTimeout(r, 0)); at = performance.now(); } return t; }
