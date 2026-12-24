import { Euler, Vector3 } from "three";
import type { Stage, World } from "../engine/stage";
import { order, type WorldId } from "../content";
import { FRONT, ORBITS, type System } from "../space/system";
import { OUT } from "../space/words";
import { clamp, ease, mix, type Pose, pose, turn } from "../space/view";

/* The system as a place to live in: seen from above, or from close to one of its worlds. */
export type Spot = { id: WorldId; x: number; y: number; /** half of its width and height on the screen, with its ring */ w: number; h: number; /** how far a ring leans (0: a plain disc) */ r: number; seen: boolean };
export type How = "above" | "near" | "page" | "close" | "in";
const V = new Vector3(), W = new Vector3(), UP = new Vector3(0, 1, 0), TAN = Math.tan((50 * Math.PI) / 360), copy = (a: Pose, b: Pose) => { a.to.copy(b.to); a.yaw = b.yaw; a.pitch = b.pitch; a.dist = b.dist; a.fov = b.fov; a.roll = b.roll; a.sx = b.sx; a.sy = b.sy; };
/** which way the flat side of the ring looks */
const FLAT = new Vector3(0, 1, 0).applyEuler(new Euler(ORBITS.rings.tilt * .55, 0, ORBITS.rings.tilt));

export class Home implements World {
  get scene() { return this.sys.scene; } get cam() { return this.sys.cam; }
  readonly look: { exposure: number; glow: number; cut: number; vignette: number; fade: number; grain: number; fadeColor: [number, number, number] } = { exposure: 1, glow: .42, cut: .8, vignette: .34, fade: 1, grain: .02, fadeColor: [.10, .085, .13] };
  at: WorldId | null = null; how: How = "above"; readonly ready: Promise<void>;
  /** the finger at a world: turns the view, springs back when it lets go */
  pull = { yaw: 0, pitch: 0, held: false }; /** closer or farther, from two fingers or the wheel */ zoom = 1; /** things are quieter */ slow = false; /** something is written over the orbits: they step back */ thin = false;
  readonly spots: Spot[] = order.map((id) => ({ id, x: 0, y: 0, w: 0, h: 0, r: 0, seen: false }));
  private from = pose(); private now = pose(); private aim_ = pose(); private k = 1; private long = 2.4; private far0 = 1; private bump = 0; private drift = 0; private pace = .011;
  /** a place wants its own view: it may move the eye after everything else */ own: ((dt: number) => void) | null = null; /** things that live on a world */ extra: ((dt: number) => void) | null = null; /** the sun has been touched */ flare = 0; /** where the words of a place begin, in pixels from the top */ floor = 0; private pulse = 0; /** the two lights beat like hearts, twice */ blink() { this.pulse = 2.52; }
  constructor(private stage: Stage, readonly sys: System) { this.ready = sys.ready; }
  get arrived() { return this.k; } get moving() { return this.k < 1; } get tall() { return this.stage.aspect < .9; }

  /** from above, everything fits between the line at the top and the words at the bottom */
  private fit = { key: "", dist: 200, sx: 0, sy: 0 };
  private above(p: Pose) {
    const { cssW: w, cssH: h, aspect: a } = this.stage, tall = a < .9, flat = h < 520, long = clamp((a - .45) / .11), key = `${w}x${h}`, q = this.fit; p.to.set(0, 0, 0); p.yaw = FRONT; p.pitch = tall ? mix(.52, .62, long) : flat ? .40 : .50; p.roll = tall ? mix(1.32, 1.24, long) : flat ? -.05 : -.10;
    if (q.key !== key) {
      const side = tall ? 14 : 40, x0 = side, x1 = w - side, y0 = tall ? 74 : flat ? 20 : 64, e = [Math.cos(p.pitch), Math.sin(p.pitch)], c = Math.cos(p.roll), s = Math.sin(p.roll); let y1 = h - (tall ? 136 : flat ? 24 : 40), d = 170, sx = 0, sy = 0;
      /** a world on its way around: where its middle is and how big it is, in halves of the screen's height (and width) */
      const seen = (R: number, z0: number, g: number) => { const X = Math.cos(g) * R, Z = Math.sin(g) * R, dx = X - e[0] * d, dy = -e[1] * d, z = -dx * e[0] - dy * e[1], u = -Z, v = -dx * e[1] + dy * e[0]; return [(u * c + v * s) / (z * TAN * a), (v * c - u * s) / (z * TAN), z0 / (z * TAN)]; };
      // on wide screens the sentences stand in the two lower corners, and no world may ever pass over them: the system moves up until that is true
      const words = tall ? [] : flat ? [[0, 214, h - 72], [w - 330, w, h - 72]] : [[0, 296, h - 108], [w - 372, w, h - 100]];
      for (let m = 0; m < 16; m++) {
        for (let n = 0; n < 14; n++) {
          let l = 9, r = -9, b = 9, t = -9; for (let i = 0; i < 64; i++) { const [x, y, o] = seen(ORBITS.yours.up[1], ORBITS.yours.up[2], (i / 64) * 6.28319); l = Math.min(l, x - o / a); r = Math.max(r, x + o / a); b = Math.min(b, y - o); t = Math.max(t, y + o); }
          d *= Math.pow(Math.max((r - l) / (((x1 - x0) / w) * 2), (t - b) / (((y1 - y0) / h) * 2)), .9); sx = (x0 + x1) / w - 1 - (l + r) / 2; sy = 1 - (y0 + y1) / h - (b + t) / 2;
        }
        let deep = 0; if (words.length) for (const id of ["letters", "laws", "yours"] as const) for (let i = 0; i < 120; i++) { const [x, y, o] = seen(ORBITS[id].up[1], ORBITS[id].up[2], (i / 120) * 6.28319), X = ((x + sx) * .5 + .5) * w, Y = (.5 - (y + sy) * .5) * h; for (const [from, till, top] of words) deep = Math.max(deep, (o * h) / 2 + 8 - Math.hypot(Math.max(0, X - till, from - X), Math.max(0, top - Y))); }
        if (deep <= 0) break; y1 -= deep * .8 + 1;
      }
      this.fit = { key, dist: d, sx, sy };
    }
    p.dist = this.fit.dist; p.sx = this.fit.sx; p.sy = this.fit.sy; return p;
  }
  /** where the eye belongs for a world */
  private aim(p: Pose, id = this.at, how = this.how) {
    p.fov = 50; p.roll = p.sx = p.sy = 0; if (!id) return this.above(p);
    const a = this.stage.aspect, tall = a < .9, sys = this.sys, P = sys.where(id, sys.clock, V), o = ORBITS[id]; p.to.copy(P); const sun = Math.atan2(-P.z, -P.x), wide = id === "rings" ? (tall ? 1.95 : 2.35) : id === "sun" ? 1.75 : 1.06, fit = (part: number) => (o.size * wide) / (TAN * Math.min(1, a) * part);
    // from these sides no other world gets behind the words
    p.yaw = sun + (id === "garba" ? 1 : id === "moments" ? 1.3 : .95); p.pitch = id === "garba" ? .13 : .18; if (id === "sun") { p.yaw = (tall ? .78 : 6.12) + FRONT + sys.phase + this.drift * .3; p.pitch = tall ? .18 : .26; }
    if (id === "rings") {
      // from a little above its ring, with the light from one side
      const S = W.copy(P).negate().normalize(), n = FLAT, X = S.sub(n.clone().multiplyScalar(S.dot(n))).normalize().clone(), Z = n.clone().cross(X), el = tall ? .40 : .34, d = X.multiplyScalar(Math.cos(el) * Math.cos(.95)).add(Z.multiplyScalar(Math.cos(el) * Math.sin(.95))).add(n.clone().multiplyScalar(Math.sin(el)));
      p.yaw = Math.atan2(d.z, d.x); p.pitch = Math.asin(d.y); const right = d.clone().negate().cross(UP).normalize(), up = right.clone().cross(d.clone().negate()); p.roll = (tall ? -.52 : -.34) - Math.atan2(n.dot(right), n.dot(up));
    }
    if (id === "moon") { sys.where("earth", sys.clock, W); p.yaw = Math.atan2(P.z - W.z, P.x - W.x) - .52; p.pitch = .10; }
    if (id === "earth") { const c = night(P); p.yaw = Math.atan2(c.z, c.x); p.pitch = Math.asin(c.y); }
    if (how === "in") { p.dist = o.size * (id === "moments" ? 1.35 : 1.6); return p; }
    // the free sky: the world gets as much of it as the words leave, whether they stand under it or beside it (the same limits as in home.css and ground.css)
    const { cssW: w, cssH: h } = this.stage, side = w >= 900 && h >= 560, low = h <= 520 && w > h, top = low ? 22 : 66, put = (e: number, x: number, y: number) => { p.dist = (o.size * wide * h) / (2 * TAN * e); p.sx = (2 * x) / w - 1; p.sy = 1 - (2 * y) / h; };
    if (how === "page") { if (side) put(Math.min(.25 * Math.min(w, h), .176 * w), .22 * w, .48 * h); else { const sky = (["moon", "laws", "yours"].includes(id) ? .30 : .37) * h - top, e = Math.min(.31 * w, sky * .70); put(e, w / 2, top + Math.max(e * .96, sky * .44)); } }
    else if (how === "close" && id === "rings") { p.dist = fit(tall ? .98 : .66); p.sy = tall ? .24 : .16; }
    else if (how === "close") { const half = ((this.floor || h * .64) - 12 - top) / 2, up = w < h; if (id === "garba") put(Math.min(.35 * w, up ? h : (low ? .23 : .28) * h, half * 1.03), w / 2, top + half * (up ? .92 : 1)); else put(Math.min(.49 * w, up ? h : .33 * h, half * 1.4), w / 2, top + half); }
    else if (side || low) { const x0 = side ? w * .47 + 20 : w * .44 + 44, x1 = w - 24, e = Math.min(.34 * h, (x1 - x0) / 2, low ? (h - 84) / 2 : h); put(e, clamp(.67 * w, x0 + e, x1 - e), low ? (h - 60) / 2 + 4 : h / 2); }
    else { const half = (h - 312 - top) / 2; put(id === "rings" ? Math.min(.46 * w, half * 1.18) : Math.min(.40 * w, half * .97), w / 2, top + half); }
    return p;
  }
  /** flies to a world, or up to where one sees all of them */
  go(id: WorldId | null, how: How = id ? "near" : "above", seconds?: number) {
    if (id === this.at && how === this.how && this.k >= 1) return; const f = this.from, same = id === this.at; copy(f, this.now); this.far0 = this.sys.far; this.at = id; this.how = how; this.aim(this.aim_); this.pull.yaw *= .5; this.pull.pitch *= .5; this.zoom = 1;
    const far = f.to.distanceTo(this.aim_.to); this.bump = same ? 0 : clamp(Math.log(1 + far / Math.max(4, Math.min(f.dist, this.aim_.dist))) * .55, 0, 1.7); this.long = seconds ?? (same ? 1.1 : id && f.dist < 80 ? 2.5 + Math.min(1, far * .012) : 2.6); this.k = 0;
  }
  /** without a flight */
  put(id: WorldId | null, how: How = id ? "near" : "above") { this.at = id; this.how = how; this.k = 1; this.sys.homely = true; this.sys.far = id ? 0 : 1; this.aim(this.now); }

  /** the place under a finger, as an angle around the sun */
  private under(x: number, y: number) { const c = this.cam; V.set((x / this.stage.cssW) * 2 - 1, 1 - (y / this.stage.cssH) * 2, .5).unproject(c).sub(c.position); const k = -c.position.y / V.y; if (!(k > 0)) return null; const X = c.position.x + V.x * k, Z = c.position.z + V.z * k; return Math.hypot(X, Z) < 8 ? null : Math.atan2(Z, X); }
  /** the finger turns the whole system like a record */
  spin(x0: number, y0: number, x1: number, y1: number, dt: number) { const a = this.under(x0, y0), b = this.under(x1, y1); if (a === null || b === null) return; const d = clamp(turn(a, b), -.35, .35); this.sys.phase += d; this.pace = clamp(mix(this.pace, d / Math.max(.008, dt), .35), -3, 3); }

  tick(t: number, dt: number) {
    const { sys, stage: s, now: n, pull } = this; sys.homely = true; sys.turn += dt; this.drift = .10 * Math.sin(t * .05); if (!pull.held || this.at) { this.pace += ((this.at ? .004 : .012) * (this.slow ? .2 : 1) - this.pace) * (1 - Math.exp(-dt * 1.3)); sys.phase += this.pace * dt; } else this.pace *= Math.exp(-dt * 9);
    this.k = Math.min(1, this.k + dt / this.long); const x = this.k, k = x * x * x * (x * (x * 6 - 15) + 10), arc = Math.sin(Math.PI * k), f = this.from; sys.far = mix(this.far0, this.at ? 0 : 1, k); const to = this.aim(this.aim_);
    if (this.k >= 1) copy(n, to); else { n.to.copy(f.to).lerp(to.to, k); n.yaw = f.yaw + turn(f.yaw, to.yaw) * k; n.pitch = mix(f.pitch, to.pitch, k) + arc * this.bump * .26; n.dist = Math.exp(mix(Math.log(f.dist), Math.log(to.dist), k) + arc * this.bump); n.roll = f.roll + turn(f.roll, to.roll) * k; n.sx = mix(f.sx, to.sx, k); n.sy = mix(f.sy, to.sy, k); n.fov = mix(f.fov, to.fov, k); }
    if (!pull.held) { const r = Math.exp(-dt * 3.2); pull.yaw *= r; pull.pitch *= r; }
    const yaw = n.yaw + pull.yaw, pitch = clamp(n.pitch + pull.pitch, -1.3, 1.45), c = sys.cam; c.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(n.dist * this.zoom).add(n.to);
    c.up.copy(UP); c.fov = n.fov; c.aspect = s.aspect; c.near = clamp(n.dist * .02, .006, 1); c.far = 900; c.lookAt(n.to); c.rotateZ(n.roll); c.updateProjectionMatrix(); c.projectionMatrix.elements[8] = -n.sx; c.projectionMatrix.elements[9] = -n.sy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
    sys.dusty = 1; sys.ringK += ((this.how === "close" && this.at === "rings" ? .42 : 1) - sys.ringK) * (1 - Math.exp(-dt * 2)); sys.lines = mix(sys.lines, this.at ? (this.how === "near" ? .55 : .25) : this.thin ? .16 : 1, 1 - Math.exp(-dt * 2)); for (const id of order) sys.age[id] = 1; sys.mark(this.at); this.flare *= Math.exp(-dt * 1.7); sys.sun.u.uLit.value = 1 + this.flare * .9; sys.sun.group.scale.setScalar(sys.size("sun") * (1 + .05 * this.flare)); this.look.glow = .42 + .35 * this.flare;
    const e = sys.balls.earth.u, on = this.at === "earth" ? ease(this.k, .55, 1) : 0; sys.turnEarth(this.at === "earth" || (this.moving && e.uTwo.value) ? night(sys.where("earth", sys.clock, V)) : null); this.pulse = Math.max(0, this.pulse - dt); const b = (2.52 - this.pulse) % 1.26, up = this.pulse > 0 ? 1 + 3.4 * (Math.exp(-(((b - .10) * 11) ** 2)) + .75 * Math.exp(-(((b - .36) * 10) ** 2))) : 1; e.uTwo.value = this.at === "earth" ? on * up : Math.max(0, Math.min(1, e.uTwo.value as number) - dt * 1.5); e.uNear.value = .0075; e.uLamps.value = 1.1; for (const id of order) { const q = sys.balls[id]?.u.uAmb; if (q) q.value = .20 * sys.far; }
    if (this.own) { sys.place(); this.own(dt); } sys.place(); this.extra?.(dt); this.find();
  }
  /** where the worlds are on the screen */
  private find() {
    const { stage: s, sys } = this, c = sys.cam, f = Math.tan((c.fov * Math.PI) / 360); c.matrixWorldInverse.copy(c.matrixWorld).invert(); W.copy(FLAT).transformDirection(c.matrixWorldInverse); const rw = OUT * Math.sqrt(1 - W.x * W.x), rh = OUT * Math.sqrt(1 - W.y * W.y);
    for (const p of this.spots) { const w = sys.at[p.id], z = -V.copy(w).applyMatrix4(c.matrixWorldInverse).z; V.copy(w).project(c); p.x = (V.x * .5 + .5) * s.cssW; p.y = (.5 - V.y * .5) * s.cssH; const r = ((sys.size(p.id) / (z * f)) * s.cssH) / 2, ring = p.id === "rings"; p.w = r * (ring ? Math.max(1, rw) : 1); p.h = r * (ring ? Math.max(1, rh) : 1); p.r = ring ? clamp((W.x * W.y * OUT * OUT) / (rw * rh), -.98, .98) : 0; p.seen = z > 0 && p.x > -40 && p.x < s.cssW + 40 && p.y > -40 && p.y < s.cssH + 40; }
  }
  /** the world under a finger */
  hit(x: number, y: number): WorldId | null { let best: WorldId | null = null, d = 1e9; for (const p of this.spots) if (p.seen) { const q = Math.hypot((p.x - x) / Math.max(27, p.w + 8), (p.y - y) / Math.max(27, p.h + 8)); if (q < 1 && q < d) { d = q; best = p.id; } } return best; }
  before() { this.sys.before(); }
}
/** the side of the earth where it is night, with a thin morning at its edge */
export function night(E: Vector3) { const S = E.clone().multiplyScalar(-1).normalize(), side = new Vector3(0, 1, 0).cross(S).normalize(); return S.clone().multiplyScalar(-.34).add(side.multiplyScalar(.94)).add(new Vector3(0, .24, 0)).normalize(); }
