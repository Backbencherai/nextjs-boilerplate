import { Quaternion, Vector3, type Curve } from "three";
import { R, type Dot } from "../world/dot";
import { clamp, ease } from "./script";

/* The actor. A ball has no face and no arms, but it can be heavy, curious, startled or proud: all of that is only when it
   squashes, how high it hops, and how long it waits before it does. */
type Move = { t: number; T: number; f: (k: number, dt: number) => void; end?: () => void };
export class Puppet {
  /** where its lowest point is when it does not jump */
  readonly foot = new Vector3(); air = 0; private s = 0; private v = 0; private m: Move | null = null; private was = new Vector3(); private axis = new Vector3(0, 1, 0); /** how fast it is right now, in centimetres a second */ speed = 0; r = R;
  /** somebody wants to hear it: what, and how hard */
  on: (what: "land" | "hop" | "bump", hard: number, x: number) => void = () => {};
  /** it breathes; it hops in place now and then because it waits for her */
  alive = 1; eager = false; private idle = 0; /** held by a finger: follows this point */ held: Vector3 | null = null; /** it does not roll while it is carried */ stiff = false; spin = 0;
  constructor(readonly dot: Dot) {}
  get at() { return this.dot.at; }
  get busy() { return this.m !== null; }
  /** how flat it is at the moment */
  get flat() { return this.s; }
  /** a push from above: it gives way and swings back */
  press(k: number) { this.v += k * 9; }
  place(x: number, y: number, z: number) { this.foot.set(x, y, z); this.was.set(x, y, z); this.air = 0; this.m = null; this.held = null; this.speed = 0; this.sync(0); return this; }
  private go(T: number, f: Move["f"], end?: () => void) { this.m = { t: 0, T, f, end }; return T; }
  stop() { this.m = null; }
  /** it has never been squashed in its life */
  round() { this.s = this.v = 0; return this; }
  /** a jump to another place. high: above the higher one of both */
  hop(x: number, y: number, z: number, high = 3, T = .5, o: { crouch?: number; soft?: number } = {}) {
    const a = this.foot.clone(), c = o.crouch ?? .11, top = Math.max(a.y, y) + high, up = top - a.y, down = top - y, k0 = Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(down)); let left = false;
    return this.go(T + c, (k) => { const t = k * (T + c); if (t < c) { this.s += (.30 - this.s) * .35; this.v = 0; return; } if (!left) { left = true; this.v = -5.5; this.on("hop", high, x); } const u = (t - c) / T, h = u < k0 ? top - up * (1 - u / k0) ** 2 : top - down * ((u - k0) / (1 - k0)) ** 2; this.foot.x = a.x + (x - a.x) * u; this.foot.z = a.z + (z - a.z) * u; this.foot.y = u < k0 ? a.y : y; this.air = h - this.foot.y; }, () => { this.foot.set(x, y, z); this.air = 0; const hard = Math.sqrt(down); this.v += Math.min(7.5, hard * 2.7) * (o.soft ?? 1); this.on("land", hard * (o.soft ?? 1), x); });
  }
  /** over the floor to another place */
  roll(x: number, z: number, T: number, how: (t: number) => number = ease, y = this.foot.y) { const a = this.foot.clone(); this.air = 0; return this.go(T, (k) => { const e = how(k); this.foot.set(a.x + (x - a.x) * e, a.y + (y - a.y) * e, a.z + (z - a.z) * e); }, () => this.foot.set(x, y, z)); }
  /** along a line in space (where its lowest point goes) */
  along(c: Curve<Vector3>, T: number, how: (t: number) => number = (t) => t, then?: () => void) { const p = new Vector3(); return this.go(T, (k) => { c.getPointAt(clamp(how(k)), p); this.foot.copy(p); this.air = 0; }, then); }
  /** anything else that moves it */
  act(T: number, f: (k: number, dt: number) => void, end?: () => void) { return this.go(T, f, end); }
  tick(dt: number) {
    const was = this.was.copy(this.foot).setY(this.foot.y + this.air).clone();
    if (this.held) { const p = this.held, k = 1 - Math.exp(-dt * 16); this.foot.x += (p.x - this.foot.x) * k; this.foot.y += (p.y - this.foot.y) * k; this.foot.z += (p.z - this.foot.z) * k; this.air = 0; }
    else if (this.m) { const m = this.m; m.t += dt; m.f(clamp(m.t / m.T), dt); if (m.t >= m.T && this.m === m) { this.m = null; m.end?.(); } }
    else if (this.eager) { this.idle += dt; if (this.idle > 2.6) { this.idle = 0; this.hop(this.foot.x, this.foot.y, this.foot.z, 1.5, .42); } } if (!this.eager) this.idle = 1.2;
    // a spring that is a little too soft
    const n = Math.max(1, Math.ceil(dt / .008)); for (let i = 0; i < n; i++) { const h = dt / n; this.v += (-this.s * 310 - this.v * 13) * h; this.s = clamp(this.s + this.v * h, -.34, .46); }
    const now = this.foot.clone().setY(this.foot.y + this.air), d = now.clone().sub(was); this.speed = dt > 0 ? d.length() / dt : 0; if (!this.stiff) this.dot.roll(d.x, d.z); if (this.spin) this.dot.turn.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.spin * dt)).normalize(); this.sync(dt);
  }
  private sync(_: number) { const s = this.s, u = this.dot.u; u.uSqueeze.value.set(this.axis.x, this.axis.y, this.axis.z, s); u.uBall.value.w = this.r; this.dot.at.set(this.foot.x, this.foot.y + this.air + this.r * (1 - s), this.foot.z); }
}
