import { Vector3 } from "three";
import type { Stage, World } from "../engine/stage";
import { ORBITS, WORLDS, type Id, type System } from "./system";
import { clamp, ease, flight, look, mix, pose, span, type Key } from "./view";

/* The film of the system: a cloud of dust, a sun, worlds, a ring that one can read, and then one of them is blue. */
export const IGNITE = 3.1, RING = 12.6, NIGHT = 26.5, FALL = 31.0, END = 32.4;
const BORN: Record<Id, number> = { sun: 0, garba: 5.0, moments: 5.5, earth: 5.9, moon: 6.6, rings: 5.4, letters: 6.4, laws: 6.9, yours: 7.3 };

export class Birth implements World {
  get scene() { return this.sys.scene; } get cam() { return this.sys.cam; } readonly look: { exposure: number; glow: number; cut: number; vignette: number; fade: number; grain: number; fadeColor: [number, number, number] } = { exposure: 1, glow: .42, cut: .8, vignette: .38, fade: 1, grain: .02, fadeColor: [0, 0, 0] };
  private go!: ReturnType<typeof flight>; private p = pose(); private night = new Vector3(); private shape = 0; readonly ready: Promise<void>;
  constructor(private stage: Stage, readonly sys: System) { this.ready = sys.ready; }
  private plan() {
    const { sys, stage } = this, tall = stage.aspect < .9, near1 = clamp((1.45 - stage.aspect) / .55); this.shape = stage.aspect; sys.clock = 0; const R = sys.where("rings"), E = sys.where("earth", 0, new Vector3()).clone(), r = R.clone(), v = (p: Vector3): [number, number, number] => [p.x, p.y, p.z], ang = (d: Vector3) => [Math.atan2(d.z, d.x), Math.asin(clamp(d.y / d.length(), -1, 1))] as const;
    const aR = Math.atan2(r.z, r.x), a0 = aR + 2.15, n = sys.ringPoint(0, 0, 1).sub(r).normalize(), P = (a: number, d: number, h = 0) => sys.ringPoint(a, d, h);
    // a place above the ring from which the words lie in front of the sunlit world
    const w0 = aR + Math.PI - .72, look1 = P(w0, 2.02), tan = P(w0 + .02, 2.02).sub(look1).normalize(), out = look1.clone().sub(r).normalize(), dir = (a: number, b: number, c: number) => ang(tan.clone().multiplyScalar(a).add(out.clone().multiplyScalar(b)).add(n.clone().multiplyScalar(c)));
    const near = (y: number, to: number) => to + Math.round((y - to) / 6.2832) * 0 + ((((y - to + Math.PI) % 6.283185) + 6.283185) % 6.283185) - Math.PI; let last = a0; const k = (t: number, to: Vector3, [y, p]: readonly [number, number], d: number, m?: Key[4] extends never ? never : { fov?: number; roll?: number; sx?: number; sy?: number }): Key => { last = near(y, last); return [t, v(to), last, p, d, m]; };
    // the dark side of the earth, with a thin morning at its edge
    const S = E.clone().multiplyScalar(-1).normalize(), side = new Vector3(0, 1, 0).cross(S).normalize(), c0 = S.clone().multiplyScalar(-.52).add(side.clone().multiplyScalar(-.80)).add(new Vector3(0, .24, 0)).normalize(); this.night.copy(c0);
    const day = S.clone().multiplyScalar(.55).add(side.clone().multiplyScalar(-.84)).add(new Vector3(0, .22, 0)).normalize(), e = ORBITS.earth.size, here = E.clone().add(c0.clone().multiplyScalar(e)), up = tall ? .16 : .06 + .06 * near1, wide = (d: number, square: number) => mix(d, square, near1);
    this.go = flight([
      k(0, new Vector3(0, 0, 0), [a0 - .75, .92], tall ? 150 : 120, { sy: up, roll: .22 }), k(IGNITE, new Vector3(0, 0, 0), [a0 - .5, .50], tall ? 92 : 72, { sy: up, roll: .16 }), k(6.3, r.clone().multiplyScalar(.30), [a0 - .22, .27], tall ? 58 : 46, { sy: up, roll: .08 }),
      k(9.2, r, [a0, .20], tall ? 23 : wide(15.5, 20), { sy: tall ? .18 : .06 + .11 * near1, roll: -.10 }), k(11.2, r, [a0 + .16, .25], tall ? 17.5 : wide(11.5, 15), { sy: tall ? .16 : .06 + .10 * near1, roll: -.12 }),
      k(13.6, P(w0, 2.0), dir(.0, .62, .62), 2.3, { fov: 50, sy: -.06 }), k(15.2, P(w0 + .02, 2.12), dir(.0, .84, .46), .74, { fov: 54, sy: -.10 }), k(18.2, P(w0 + .05, 2.16), dir(.10, .90, .36), .50, { fov: 56, sy: -.10 }), k(19.8, P(w0 + .08, 2.2, .1), dir(.25, .80, .75), 1.9, { fov: 54 }),
      k(22.2, E, ang(day), tall ? 6.6 : 4.8, { fov: 48, sy: up, roll: .10 }), k(NIGHT - 1, E, ang(c0.clone().add(day.clone().multiplyScalar(.16)).normalize()), tall ? 5.2 : 3.9, { fov: 44, sy: up, roll: .05 }), k(29, E, ang(c0), tall ? 4.3 : 3.35, { fov: 42, sy: up * .8 }), k(FALL, here, ang(c0), .55, { fov: 48 }), k(END, here, ang(c0), .10, { fov: 60 }),
    ]);
  }
  tick(t: number) {
    const { sys, stage: s, look: l } = this; sys.homely = false; sys.far = 0; if (this.shape !== s.aspect) this.plan(); sys.clock = 0; sys.turn = t; sys.lines = 0; sys.ringK = 1 - .60 * span(t, 11.8, 13.8, 18, 20.4);
    for (const id of WORLDS) sys.age[id] = id === "sun" ? 1 : id === "yours" ? .5 * clamp((t - BORN[id]) / 4) : clamp((t - BORN[id]) / (id === "rings" ? 5.6 : 4)); sys.dusty = clamp((t - 4.2) / 7.2); sys.dust(t < IGNITE ? .10 + .50 * ease(t, 0, 2.4) : 1 + 1.1 * Math.exp(-(t - IGNITE) * 1.5));
    const lit = t < IGNITE ? .16 + .20 * ease(t, .4, 2.6) : 1 + 2.2 * Math.exp(-(t - IGNITE) * 1.3); sys.sun.u.uLit.value = lit; sys.sun.group.scale.setScalar(ORBITS.sun.size * (t < IGNITE ? 1.18 - .34 * ease(t, 1.6, IGNITE) : .84 + .16 * ease(t, IGNITE, IGNITE + .5)));
    sys.turnEarth(this.night); const u = sys.balls.earth.u; u.uTwo.value = ease(t, NIGHT + 1.1, NIGHT + 2.3); u.uNear.value = .0075 * clamp(this.p.dist / 2, .05, 1) + .0002; u.uLamps.value = 1.1;
    look(s, sys.cam, this.go(t, this.p)); sys.cam.near = clamp((this.p.dist - 1.4) * .3, .006, .4); sys.cam.updateProjectionMatrix(); sys.cam.projectionMatrix.elements[8] = -this.p.sx; sys.cam.projectionMatrix.elements[9] = -this.p.sy; sys.cam.projectionMatrixInverse.copy(sys.cam.projectionMatrix).invert(); sys.place();
    l.glow = .42 + .5 * span(t, IGNITE - .1, IGNITE + .1, IGNITE + .5, IGNITE + 2.4); l.exposure = 1 + .5 * span(t, IGNITE - .05, IGNITE + .08, IGNITE + .2, IGNITE + 1.4); l.cut = .8; l.fade = ease(t, 0, 1.2) * (1 - ease(t, END - .8, END - .05)); l.fadeColor = [.10, .085, .13];
  }
  before() { this.sys.before(); }
  warm() { return this.sys.warm(); }
}
