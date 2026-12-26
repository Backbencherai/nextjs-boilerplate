import { PerspectiveCamera, Scene, Vector3, type Texture } from "three";
import { now as enamel } from "../enamel";
import { studio } from "../engine/env";
import { jewel, Light } from "../engine/jewel";
import { Rig } from "../engine/rig";
import type { Look, Shot, Stage, World } from "../engine/stage";
import { HOLE } from "../shape/clock";
import { CLEFT, petalWay, TIP } from "../shape/heart";
import { after, clamp, cross, dice, go, mix, place, smooth, TAU, turn, unit, type M, type V3 } from "../shape/kit";
import type { Part } from "../shape/parts";
import { bladeAt, WIDE } from "../shape/iris";
import { DOOR, LID } from "../shape/locket";
import type { Model } from "../shape/pack";
import { Back } from "./back";
import { pane } from "./room";
import { Motes } from "./motes";
import { Sparks } from "./sparks";
import { cores, look, nearest } from "../film/finger";
import { ease } from "../film/track";

/** turns something around a point of the room */
const around = (axis: V3, a: number, p: V3): M => { const m = turn(axis, a), q = go(m, p); m[9] = p[0] - q[0]; m[10] = p[1] - q[1]; m[11] = p[2] - q[2]; return m; };
type Flight = { /** where it goes */ d: V3; axis: V3; a: number; /** when it leaves (0 to 1) */ late: number; /** petals open first */ hinge?: V3 };

/** how a part comes to its place when the heart puts itself together: when, how long, from where, how it tumbles, around the heart how far, and the last bit along its axle */
type Come = { at: number; for: number; from: V3; axis: V3; a: number; swirl: number; slide: V3; hinge?: V3 };
/** the moments of it, in seconds: the petals close, enamel runs over them, pearls, the chain catches it, and she may touch it */
export const MAKE = { bloom: 2.75, close: 4.15, shut: 5.0, melt: 4.75, pearls: 5.25, taut: 6.62, ready: 7.0, end: 9.5 };

const CRUMBS = new Set(["pearl", "stone", "bolt", "cog", "coil"]);
/* The heart on its chain, and the moment in which it opens and everything inside hangs in the air. */
export class Jewel implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(30, 1, .04, 60); look: Partial<Look> = { exposure: 1.12, glow: .12, cut: 1.6, vignette: .5, grain: .026 };
  readonly light: Light; readonly rig: Rig; readonly motes: Motes; readonly back: Back; private flights: Flight[]; private ways: Come[];
  /** hold: how far it is wound; out: 0 closed, 1 everywhere; beat: how much it swells right now; tick: how far the clockwork has turned; lid: the little photo swings open; sway: how much it swings on its chain */
  now = { time: 0, hold: 0, out: 0, open: 0, beat: 0, tick: 0, spin: 0, lid: 0, door: 0, sway: 1, heat: 0, still: 0, /** seconds since the first piece came flying (99: everything is in its place) */ make: 99, /** it swings on its chain, and it hangs a little lower */ kick: 0, drop: 0 };

  /** the heart itself */ readonly body; readonly window = pane(-.03, HOLE[1], DOOR * 1.04); readonly env;
  constructor(readonly stage: Stage, o: { heart: Model; words?: Texture; lid?: Texture }) {
    this.rig = new Rig(o.heart); this.light = new Light(stage); this.env = studio(stage.gl, stage.hdr); this.light.u.uEnv.value = this.env.texture; this.light.u.uEnvK.value = .44; this.light.u.uKeyCol.value.multiplyScalar(.72); this.light.u.uEnamel.value.set(...enamel.it.rgb);
    if (o.words) { this.light.u.uWords.value = o.words; this.light.u.uWordsOn.value = 1; } if (o.lid) this.light.u.uPrint.value = o.lid; this.scene.add((this.body = jewel(this.rig, this.light))); this.light.shadow(1024, 2.6); this.motes = new Motes(this.light.u.uLens, { dust: 190, sparks: 480 }); this.back = new Back(this.light.u.uEye); this.scene.add(this.motes.mesh, this.back.mesh, this.window.mesh, this.sparks.mesh); this.window.mesh.visible = false; this.flights = this.rig.parts.map((p, i) => this.plan(p, i)); this.ways = this.arrive(); this.lidAt = this.rig.parts.findIndex((p) => p.tag === "lid");
  }
  /* A piece that hangs in the air can be touched: it turns around itself, rings, and pushes the others a little, like a stone in water. */
  private hits: { i: number; t: number; at: V3; axis: V3; d: V3; n: number }[] = []; private core: V3[] = []; readonly sparks = new Sparks(130, 3.4, false);
  touch(x: number, y: number) {
    const t = this.now.time, c = this.cam; if (this.now.out < .3) return false; if (!this.core.length) this.core = cores(this.rig.parts); const i = nearest(this.rig, this.core, c, x, y, (p) => p.tag !== "blade" && p.tag !== "collar"); if (i < 0) return false;
    const e = c.matrixWorld.elements, a = Math.random() * TAU, C = Math.cos(a), S = Math.sin(a), at = this.rig.at(i, this.core[i]), r = this.rig.parts[i].size, d = unit([at[0] - c.position.x, at[1] - c.position.y, at[2] - c.position.z]);
    this.hits = [...this.hits.slice(-6), { i, t, at, axis: unit([e[0] * C + e[4] * S, e[1] * C + e[5] * S, e[2] * C + e[6] * S]), d, n: r > .3 ? 1 : 3 }]; const w = look(c, x, y), far = Math.hypot(at[0] - w.at[0], at[1] - w.at[1], at[2] - w.at[2]) - Math.min(.5, r * .5); if (this.rig.parts[i].tag !== "lid") this.sparks.fly(w.at[0] + w.d[0] * far, w.at[1] + w.d[1] * far, w.at[2] + w.d[2] * far, t, 42); return true;
  }
  private struck(i: number, m: M): M {
    const c = go(m, this.core[i]); for (const h of this.hits) {
      const q = this.now.time - h.t; if (q < 0 || q > 4.5) continue; if (h.i === i) { const s = .45 * Math.sin(Math.PI * clamp(q / 2.6) ** .55) * (1 - clamp(q / 2.6)); m = after(place(h.d[0] * s, h.d[1] * s, h.d[2] * s), after(around(h.axis, TAU * h.n * ease.out(q / 3.2, 3), c), m)); continue; }
      const v: V3 = [c[0] - h.at[0], c[1] - h.at[1], c[2] - h.at[2]], l = Math.hypot(...v), w = q * 6.5 - l * 3.6; if (l > 2.8 || w <= 0 || w > 18) continue; const s = (.12 * Math.exp(-l * .9 - w * .26) * Math.sin(w)) / (l || 1); m = after(place(v[0] * s, v[1] * s, v[2] * s), after(around(h.axis, s * l * 3, c), m));
    } return m;
  }
  private plan(p: Part, i: number): Flight {
    const r = dice(i * 7919 + 11), ball = (): V3 => unit([r() - .5, r() - .5, r() - .5]), tumble = (a: number) => ({ axis: ball(), a: (r() - .5) * 2 * a });
    switch (p.tag) {
      case "petal": { // straight away from the middle, the way it sat there: from every side one sees red enamel close by, and the words inside the far ones
        const w = petalWay(p.n), f = Math.atan2(w[0], w[2]), side = Math.abs(w[0]) / (Math.hypot(w[0], w[2]) || 1), up = p.n % 2 ? 1 : -1, front = w[2] > -.25, q = (front ? mix(1.30, 1.75, side) : mix(1.25, 1.62, side)) + r() * .12, h = up * (front ? 1.62 : mix(1.42, .62, side)) + (r() - .5) * .12;
        return { d: [Math.sin(f) * q, h, Math.cos(f) * q], axis: unit([.75 * up * Math.cos(f) + (r() - .5) * .5, .55 * (r() - .5), -.75 * up * Math.sin(f) + (r() - .5) * .5]), a: .30 + .32 * r(), late: .02 + r() * .05, hinge: unit(cross([0, 1, 0], w)) }; }
      case "crown": return { d: [.35, 1.75, .3], axis: [.6, .1, .8], a: .8, late: .04 };
      case "bail": return { d: [.1, 2.3, -.4], axis: ball(), a: 1.4, late: .02 };
      case "tip": return { d: [-.5, -1.35, .5], axis: [.8, .1, .5], a: -1.0, late: .05 };
      case "link": { const b = ball(); return { d: [b[0] * 1.1, .9 + p.n * .16 + b[1] * .4, b[2] * 1.1], axis: ball(), a: 1.5 + r() * 2, late: r() * .12 }; }
      case "blade": case "collar": case "lid": return { d: [0, 0, p.tag === "lid" ? .34 : .1], axis: [0, 0, 1], a: 0, late: .12 };
      case "plate": return { d: [0, 0, -.62], axis: [0, 1, 0], a: 0, late: .10 };
      case "ring": return { d: [0, 0, .1], axis: [0, 0, 1], a: .4, late: .12 };
      case "pearl": case "stone": case "bolt": case "cog": case "coil": { const b = ball(), q = 1.0 + 2.6 * Math.cbrt(r()); return { d: [b[0] * q, b[1] * q * .95, b[2] * q], ...tumble(3.2), late: .03 + r() * .16 }; }
      default: { // the clockwork comes apart along its axles, floor by floor
        const z = p.mid[2] - .02, s = z >= 0 ? 1 : -1; return { d: [p.mid[0] * (.62 + .4 * r()), p.mid[1] * (.62 + .4 * r()), s * (.22 + Math.abs(z) * 6.6) + (r() - .5) * .12], axis: unit([r() - .5, r() - .5, .5]), a: (r() - .5) * .9, late: .06 + r() * .08 }; }
    }
  }
  /** who comes when: first the plate, then the wheels from the inside to the outside, screws at the end; the picture; petals like a flower; crown and chain */
  private arrive(): Come[] {
    const inner = new Set(["plate", "ring", "wheel", "bridge", "anchor", "balance", "hair", "jewel", "screw"]), P = this.rig.parts, rank = P.map((p, i) => ({ i, k: (p.tag === "plate" ? -9 : p.tag === "ring" ? -8 : p.tag === "screw" || p.tag === "jewel" ? 1 + p.mid[2] : Math.abs(p.mid[2] - .01)) })).filter(({ i }) => inner.has(P[i].tag)).sort((a, b) => a.k - b.k).map((q) => q.i), place = new Map(rank.map((i, n) => [i, n / (rank.length - 1)]));
    return P.map((p, i) => {
      const r = dice(i * 6271 + 5), ball = (): V3 => unit([r() - .5, r() - .5, r() - .5]), far = (q: number): V3 => { const f = r() * TAU, w = 1.1 + 2.6 * r(); return [Math.cos(f) * w * q, Math.sin(f) * w * q * 1.1, mix(-2.5, 7.8, r()) * q]; };
      if (place.has(i)) { const k = place.get(i)!, small = p.tag === "screw" || p.tag === "jewel", s = p.mid[2] < -.02 ? -1 : 1; return { at: .10 + 2.35 * k ** .85, for: small ? .75 : 1.25 + .2 * r(), from: far(p.tag === "plate" ? .7 : 1), axis: small ? [0, 0, 1] : unit([r() - .5, r() - .5, .35]), a: small ? 14 * s : (r() > .5 ? 1 : -1) * (2.4 + 2.6 * r()), swirl: (r() - .3) * 2.4, slide: [0, 0, p.tag === "plate" ? 0 : s * (.13 + 1.1 * Math.abs(p.mid[2]))] }; }
      switch (p.tag) {
        case "petal": { const w = petalWay(p.n), order = p.n % 2 ? .5 + p.n * .04 : p.n * .05; return { at: MAKE.bloom - .85 + order * .55, for: 1.45, from: [w[0] * 5.5 + (r() - .5) * 2, -2.2 + r() * 1.5, w[2] * 5 + 1.5], axis: unit([r() - .5, 1, r() - .5]), a: (p.n % 2 ? 1 : -1) * 3.4, swirl: 1.7, slide: [0, 0, 0], hinge: unit(cross([0, 1, 0], w)) }; }
        case "blade": return { at: .75 + p.n * .05, for: 1.05, from: [Math.cos(p.n * .571) * 3.2, Math.sin(p.n * .571) * 3.2, 3], axis: [0, 0, 1], a: 5, swirl: 0, slide: [0, 0, .28] };
        case "collar": return { at: 1.35, for: 1.05, from: [.6, 1.6, 6], axis: [.2, 1, 0], a: 6, swirl: 0, slide: [0, 0, .30] };
        case "lid": return { at: 1.65, for: 1.5, from: [-3.6, 1.7, 1.9], axis: [.12, 1, .05], a: TAU * 1.5, swirl: 0, slide: [0, 0, .42] };
        case "crown": return { at: 5.0, for: .85, from: [0, 3.2, .4], axis: [0, 1, 0], a: 11, swirl: 0, slide: [0, .26, 0] };
        case "bail": return { at: 5.35, for: .62, from: [.2, 3, .3], axis: [0, 1, 0], a: 7, swirl: 0, slide: [0, .18, 0] };
        case "tip": return { at: 5.05, for: .8, from: [0, -3, .4], axis: [0, 1, 0], a: -9, swirl: 0, slide: [0, -.20, 0] };
        case "link": return { at: 5.62 + p.n * .046, for: .42, from: [(r() - .5) * .9, 2.8, (r() - .5) * .9], axis: ball(), a: 4, swirl: 0, slide: [0, .05, 0] };
        default: return { at: .02 + 1.9 * r(), for: 1.15 + .9 * r(), from: far(1), axis: ball(), a: 5 + 6 * r(), swirl: (r() - .35) * 3, slide: [0, 0, 0] };
      }
    });
  }
  /** when something heavy arrives, for the sound of it */
  get lands() { return this.rig.parts.flatMap((p, i) => ["plate", "ring", "wheel", "bridge", "balance"].includes(p.tag) ? [this.ways[i].at + this.ways[i].for * .96] : []); }
  /** where a part is on its way, and how hot it still is from landing */
  private coming(i: number, m: M, t: number): M {
    const c = this.ways[i], e = clamp((t - c.at) / c.for); if (e >= 1 && !c.hinge) return m; const p = this.rig.parts[i], k = (1 - clamp(e / .80)) ** 2.3, s = 1 - ease.both((e - .60) / .40);
    if (c.hinge) { const w = 1.10 * (1 - ease.both((t - MAKE.close - (p.n % 5) * .035) / (MAKE.shut - MAKE.close - .14))); if (w > 0) m = after(around(c.hinge, w, TIP), m); }
    if (k > 0) m = after(around(c.axis, c.a * k, p.mid), m); if (s > 0) m = after(place(c.slide[0] * s, c.slide[1] * s, c.slide[2] * s), m); return k > 0 ? after(turn([0, 1, 0], c.swirl * k), after(place(c.from[0] * k, c.from[1] * k, c.from[2] * k), m)) : m;
  }
  /** a tall screen has room above and below, a wide one at the sides */
  private room: V3 = [1, 1, 1]; get space(): V3 { return this.room; } private small = 1; private put: V3 = [0, 0, 0]; private at: V3 = [0, 0, 0]; private lidAt = -1;
  /** the whole heart, smaller and somewhere else */
  scale(k: number, at?: Vector3) { this.small = k; this.put = at ? [at.x, at.y, at.z] : [0, 0, 0]; }
  private pose(i: number, hang: M): M {
    const n = this.now, p = this.rig.parts[i], f = this.flights[i]; let m: M = p.rest;
    if (p.spin) m = after(m, turn([0, 0, 1], p.spin * n.tick)); else if (p.tag === "balance" || p.tag === "hair") m = after(m, turn([0, 0, 1], Math.sin(n.tick * 38) * (p.tag === "hair" ? .5 : 1.5) * (1 - n.still)));
    if (p.tag === "anchor") m = after(m, turn([0, 0, 1], Math.sin(n.tick * 38) * .16 * (1 - n.still)));
    if (p.tag === "blade") m = after(place(HOLE[0], HOLE[1], .012), bladeAt(p.n, DOOR, n.door));
    if (p.tag === "lid" && n.lid) m = after(m, around([0, 1, 0], -2.15 * n.lid, [-(LID.a + .062), 0, 0]));
    const e = clamp((n.out - f.late) / (1 - f.late)), gone = n.out > 0 ? Math.min(1, e) + Math.max(0, n.out - 1) : 0;
    if (f.hinge) { // a petal: it opens around the tip, then it lets go
      const w = .012 * n.beat + .055 * n.hold * n.hold + n.open + 1.02 * smooth(0, .5, gone); if (w) m = after(around(f.hinge, w, TIP), m);
    }
    if (gone > 0) m = after(place(f.d[0] * gone * this.room[0], f.d[1] * gone * this.room[1], f.d[2] * gone * this.room[2]), after(around(f.axis, f.a * gone, p.mid), m));
    if (n.make < 9) m = this.coming(i, m, n.make); else if (this.hits.length && n.out > .1) m = this.struck(i, m); return after(hang, m);
  }
  update() {
    const n = this.now, t = n.time, L = this.light, tall = clamp((1.25 - this.stage.aspect) / .7); this.room = [mix(1.12, .80, tall), mix(.86, 1.34, tall), mix(1.05, .92, tall)]; L.u.uDoor.value.set(DOOR, -WIDE * n.door, HOLE[0], HOLE[1]); L.u.uPhotoK.value = 1 / (this.look.exposure ?? 1);
    const beat = 1 + .028 * n.beat, shake = n.hold * n.hold * .0045;
    const free = 1 - smooth(0, .12, n.out), swing = Math.sin(t * .83) * .010 * n.sway * free + n.kick, turned = (Math.sin(t * .27) * .23 + Math.sin(t * .11 + 1) * .08) * n.sway * free + n.spin;
    // it hangs from a point high above; the chain only swings, the heart also turns
    const pivot: V3 = [0, 9, 0], sway = around([0, 0, 1], swing, pivot), quiver = place(Math.sin(t * 91) * shake, Math.sin(t * 77 + 1) * shake + n.drop, 0), k = this.small, far: M = [k, 0, 0, 0, k, 0, 0, 0, k, ...this.put], body = after(far, after(sway, after(quiver, after(turn([0, 1, 0], turned), [beat, 0, 0, 0, beat, 0, 0, 0, beat, 0, CLEFT[1] * (1 - beat) * .4, 0] as M)))), chain = k === 1 ? sway : after(far, sway);
    if (this.hits.length) this.hits = this.hits.filter((h) => t >= h.t && t - h.t < 4.5); const glad = (i: number) => this.hits.reduce((a, h) => a + (h.i === i ? .62 * Math.min(1, .16 / this.rig.parts[i].size) * Math.exp(-(t - h.t) * 2.2) : 0), 0); this.sparks.mesh.visible = this.hits.some((h) => t - h.t < 1.1); this.sparks.u.uTime.value = t; this.sparks.u.uPx.value = 1 / this.stage.height;
    const heat = n.heat + n.hold ** 2 * 1.9, made = n.make < 9, shut = made ? smooth(MAKE.close + .2, MAKE.shut, n.make) : 1, landed = (i: number) => { const c = this.ways[i], q = n.make - c.at - c.for * .97; return q > 0 && q < 1 ? .30 * Math.exp(-q * 6) : 0; };
    L.u.uString.value.set(n.make - MAKE.pearls, made ? 1 : 0); L.u.uMelt.value.set(made ? mix(-1.45, 1.9, ease.both((n.make - MAKE.melt) / 2.5)) : 9, made ? 1 - smooth(MAKE.ready - .3, MAKE.ready + 1.2, n.make) : 0); this.rig.parts.forEach((p, i) => {
      const top = p.tag === "link" || p.tag === "bail"; const m = this.pose(i, top ? chain : body); if (i === this.lidAt) { const q = go(m, p.mid); this.at = [q[0], q[1], q[2]]; } this.rig.set(i, m); this.rig.more(i, p.tag === "petal" || top || p.tag === "crown" || p.tag === "tip" ? (p.tag === "petal" ? n.heat * .25 + n.hold ** 2 * .10 : n.heat * .1) : heat + (made ? landed(i) : this.hits.length ? glad(i) : 0), made && CRUMBS.has(p.tag) && p.mid[2] > 0 ? 1 - smooth(.62, .86, (n.make - this.ways[i].at) / this.ways[i].for) * (1 - shut) : 1, made ? shut : 1 - smooth(.02, .4, n.out));
    });
    this.rig.done(); const u = this.motes.u; u.uTime.value = t; u.uOut.value = n.out > 0 ? ease.out(Math.min(1, n.out), 1.2) + Math.max(0, n.out - 1) : made ? .95 * (1 - ease.both(n.make / 4.4)) : 0; u.uPx.value = 1 / this.stage.height; u.uWide.value = .0185; u.uClear.value.set(...this.at, (n.out > .3 && n.lid < .5) || (made && n.make > 2.2) ? .36 : 0);
    L.u.uShadeK.value = made ? mix(.36, 1, shut) : mix(1, .36, clamp(n.out)); this.back.u.uTime.value = t; this.back.u.uGlow.value = made ? mix(.045, .10, smooth(MAKE.melt, MAKE.melt + 1.8, n.make)) : .10; L.turnEnv(Math.sin(t * .19) * .35 + .1 + (made ? 2.4 * (1 - ease.both((n.make - 5.2) / 2.6)) : 0));
  }
  shoot(s: Shot & { sharp?: number; lens?: number; near?: number }) { this.stage.shoot(this.cam, s); this.light.u.uLens.value.set(s.sharp ?? s.at.distanceTo(s.to), s.lens ?? 1.1, 1, 0); }
  /** the camera of the first page: always from the same distance, so that the still picture fits exactly */
  static first(aspect: number) {
    const wide = aspect > .8, half = wide ? 1.86 : Math.max(1.22 / aspect, 1.98), D = 8.6; return { at: new Vector3(0, .02, D), to: new Vector3(0, .02, 0), fov: (Math.atan(half / D) * 360) / Math.PI, shiftY: wide ? .10 : .24, sharp: D - .55, lens: 1.5 };
  }
  before() { this.light.before(this.cam.position); }
  dispose() { this.rig.dispose(); this.light.dispose(); this.env.dispose(); }
}
export { HOLE, TAU, mix };
