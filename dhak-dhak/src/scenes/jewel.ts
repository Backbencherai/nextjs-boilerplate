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
import { ease } from "../film/track";

/** turns something around a point of the room */
const around = (axis: V3, a: number, p: V3): M => { const m = turn(axis, a), q = go(m, p); m[9] = p[0] - q[0]; m[10] = p[1] - q[1]; m[11] = p[2] - q[2]; return m; };
type Flight = { /** where it goes */ d: V3; axis: V3; a: number; /** when it leaves (0 to 1) */ late: number; /** petals open first */ hinge?: V3 };

/* The heart on its chain, and the moment in which it opens and everything inside hangs in the air. */
export class Jewel implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(30, 1, .04, 60); look: Partial<Look> = { exposure: 1.12, glow: .12, cut: 1.6, vignette: .5, grain: .026 };
  readonly light: Light; readonly rig: Rig; readonly motes: Motes; readonly back: Back; private flights: Flight[];
  /** hold: how far it is wound; out: 0 closed, 1 everywhere; beat: how much it swells right now; tick: how far the clockwork has turned; lid: the little photo swings open; sway: how much it swings on its chain */
  now = { time: 0, hold: 0, out: 0, open: 0, beat: 0, tick: 0, spin: 0, lid: 0, door: 0, sway: 1, heat: 0, still: 0 };

  /** the heart itself */ readonly body; readonly window = pane(-.03, HOLE[1], DOOR * 1.04); readonly env;
  constructor(readonly stage: Stage, o: { heart: Model; words?: Texture; lid?: Texture }) {
    this.rig = new Rig(o.heart); this.light = new Light(stage); this.env = studio(stage.gl, stage.hdr); this.light.u.uEnv.value = this.env.texture; this.light.u.uEnvK.value = .44; this.light.u.uKeyCol.value.multiplyScalar(.72); this.light.u.uEnamel.value.set(...enamel.it.rgb);
    if (o.words) { this.light.u.uWords.value = o.words; this.light.u.uWordsOn.value = 1; } if (o.lid) this.light.u.uPrint.value = o.lid; this.scene.add((this.body = jewel(this.rig, this.light))); this.light.shadow(1024, 2.6); this.motes = new Motes(this.light.u.uLens, { dust: 190, sparks: 480 }); this.back = new Back(this.light.u.uEye); this.scene.add(this.motes.mesh, this.back.mesh, this.window.mesh); this.window.mesh.visible = false; this.flights = this.rig.parts.map((p, i) => this.plan(p, i)); this.lidAt = this.rig.parts.findIndex((p) => p.tag === "lid");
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
    return after(hang, m);
  }
  update() {
    const n = this.now, t = n.time, L = this.light, tall = clamp((1.25 - this.stage.aspect) / .7); this.room = [mix(1.12, .80, tall), mix(.86, 1.34, tall), mix(1.05, .92, tall)]; L.u.uDoor.value.set(DOOR, -WIDE * n.door, HOLE[0], HOLE[1]); L.u.uPhotoK.value = 1 / (this.look.exposure ?? 1);
    const beat = 1 + .028 * n.beat, shake = n.hold * n.hold * .0045;
    const free = 1 - smooth(0, .12, n.out), swing = Math.sin(t * .83) * .010 * n.sway * free, turned = (Math.sin(t * .27) * .23 + Math.sin(t * .11 + 1) * .08) * n.sway * free + n.spin;
    // it hangs from a point high above; the chain only swings, the heart also turns
    const pivot: V3 = [0, 9, 0], sway = around([0, 0, 1], swing, pivot), quiver = place(Math.sin(t * 91) * shake, Math.sin(t * 77 + 1) * shake, 0), k = this.small, far: M = [k, 0, 0, 0, k, 0, 0, 0, k, ...this.put], body = after(far, after(sway, after(quiver, after(turn([0, 1, 0], turned), [beat, 0, 0, 0, beat, 0, 0, 0, beat, 0, CLEFT[1] * (1 - beat) * .4, 0] as M)))), chain = k === 1 ? sway : after(far, sway);
    const heat = n.heat + n.hold ** 2 * 1.9; this.rig.parts.forEach((p, i) => {
      const top = p.tag === "link" || p.tag === "bail"; const m = this.pose(i, top ? chain : body); if (i === this.lidAt) { const q = go(m, p.mid); this.at = [q[0], q[1], q[2]]; } this.rig.set(i, m); this.rig.more(i, p.tag === "petal" || top || p.tag === "crown" || p.tag === "tip" ? (p.tag === "petal" ? n.heat * .25 + n.hold ** 2 * .10 : n.heat * .1) : heat, 1, 1 - smooth(.02, .4, n.out));
    });
    this.rig.done(); const u = this.motes.u; u.uTime.value = t; u.uOut.value = n.out > 0 ? ease.out(Math.min(1, n.out), 1.2) + Math.max(0, n.out - 1) : 0; u.uPx.value = 1 / this.stage.height; u.uWide.value = .0185; u.uClear.value.set(...this.at, n.out > .3 && n.lid < .5 ? .36 : 0);
    L.u.uShadeK.value = mix(1, .36, clamp(n.out)); this.back.u.uTime.value = t; L.turnEnv(Math.sin(t * .19) * .35 + .1);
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
