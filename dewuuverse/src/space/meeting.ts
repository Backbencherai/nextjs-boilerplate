/* Two galaxies meet. This is a real calculation: 22,000 stars, and every one of them feels both hearts of light.
   Nobody draws the long arms of stars, they come out by themselves, as they do up there. */
export const STARS = 22000;
const SOFT = .42, G = 1, STEP = .05;

export class Meeting {
  readonly P = new Float32Array(STARS * 3); private V = new Float32Array(STARS * 3);
  readonly side = new Uint8Array(STARS);
  /** both middles: position and speed */
  readonly a = new Float64Array(6); readonly b = new Float64Array(6);
  s = 0;
  constructor() { this.start(); }
  start() {
    const { P, V, a, b, side } = this; let q = 11; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
    a.set([-5.2, 2.6, .5, .52, -.02, -.04]); b.set([5.2, -2.6, -.5, -.52, .02, .04]); this.s = 0;
    const tilt = [[.62, .35], [-.75, .5]].map(([x, z]) => { const cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z); return (u: number, v: number, w: number) => { const y = v * cx - w * sx, k = v * sx + w * cx; return [u * cz - y * sz, u * sz + y * cz, k]; }; });
    for (let i = 0; i < STARS; i++) {
      const o = i & 1, c = o ? b : a, core = r() < .24, R = core ? .55 * Math.pow(r(), 1.3) : .35 + 2.35 * Math.pow(r(), .72), arm = core ? r() * 6.283 : (Math.floor(r() * 2) * Math.PI + Math.log(R + .25) * 2.6 + (r() + r() + r() - 1.5) * (.85 + .25 * r()));
      const h = (r() - .5) * (core ? .5 * (1 - R) + .1 : .10), v = Math.sqrt((G * R * R) / Math.pow(R * R + SOFT * SOFT, 1.5)) * (o ? 1 : 1);
      const p = tilt[o](Math.cos(arm) * R, Math.sin(arm) * R, h), w = tilt[o](-Math.sin(arm) * v, Math.cos(arm) * v, 0);
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = c[k] + p[k]; V[i * 3 + k] = c[k + 3] + w[k]; } side[i] = o;
    }
  }
  private step(h: number) {
    const { P, V, a, b } = this;
    // the two middles: they pull each other, and when they are close they slow down and stay together
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const d2 = dx * dx + dy * dy + dz * dz + .16, f = (G * 1.25) / (d2 * Math.sqrt(d2)), drag = .30 / (1 + d2 * .55);
    for (let k = 0; k < 3; k++) { const d = [dx, dy, dz][k], rel = b[k + 3] - a[k + 3]; a[k + 3] += (f * d + drag * rel) * h; b[k + 3] -= (f * d + drag * rel) * h; a[k] += a[k + 3] * h; b[k] += b[k + 3] * h; }
    const [ax, ay, az] = a, [bx, by, bz] = b, e = SOFT * SOFT;
    for (let i = 0; i < P.length; i += 3) {
      dx = ax - P[i]; dy = ay - P[i + 1]; dz = az - P[i + 2]; let q = dx * dx + dy * dy + dz * dz + e, m = (G * h) / (q * Math.sqrt(q));
      let x = dx * m, y = dy * m, z = dz * m; dx = bx - P[i]; dy = by - P[i + 1]; dz = bz - P[i + 2]; q = dx * dx + dy * dy + dz * dz + e; m = (G * h) / (q * Math.sqrt(q)); x += dx * m; y += dy * m; z += dz * m;
      P[i] += (V[i] += x) * h; P[i + 1] += (V[i + 1] += y) * h; P[i + 2] += (V[i + 2] += z) * h;
    }
  }
  /** goes on to moment s (starts again when s is earlier) */
  to(s: number) { if (s < this.s - 1e-6) this.start(); let moved = false; while (this.s + STEP <= s) { this.step(STEP); this.s += STEP; moved = true; } return moved; }
}
