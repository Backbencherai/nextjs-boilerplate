import { PerspectiveCamera, Vector3 } from "three";
import { glass, type Glass } from "../engine/lens";
import type { Stage } from "../engine/stage";
import { Carry } from "../world/carry";
import { Flames, tremble } from "../world/flame";
import { candlelight } from "../world/hall";
import type { Look } from "./look";
import { clamp } from "./track";

/* What is seen: one place, one eye, and the flame that she carries through all of them. */
const R = new Vector3(), U = new Vector3(), P = new Vector3();
export class Eye {
  readonly cam = new PerspectiveCamera(); readonly glass: Glass = glass(); readonly light = candlelight(); readonly carry = new Carry(); readonly flame: Flames; time = 0;
  /** how the phone is held, or where the mouse is */ lean = [0, 0];
  /** where the flame is in the room */ readonly fire = new Vector3();
  constructor(readonly stage: Stage) { this.flame = new Flames(1, this.light.uFocus, this.light.uDeep); this.cam.near = .03; this.cam.far = 60; }
  get aspect() { return this.stage.aspect; }
  /** everything is set up for this moment, but not drawn yet */
  pose(l: Look, dt: number) {
    const { stage, cam, light, carry, flame } = this, s = l.shot, act = l.act!, t = this.time; stage.time.value = t; cam.near = s.near ?? .03; cam.far = s.far ?? 60;
    R.copy(s.to).sub(s.at); const far = R.length(); R.cross(U.set(0, 1, 0)).normalize(); const k = l.sway * far * .12; P.copy(s.at).addScaledVector(R, this.lean[0] * k).addScaledVector(U, -this.lean[1] * k * .6); stage.shoot(cam, { ...s, at: P });
    // her flame hangs in the room at some distance, exactly where it is on the screen
    const y0 = carry.y - carry.size * .0, X = (carry.x / stage.cssW) * 2 - 1, Y = 1 - (y0 / stage.cssH) * 2, high = 2 * Math.tan((s.fov * Math.PI) / 360) * l.deep, size = (carry.size / stage.cssH) * high * l.size, w = l.burn * tremble(t); this.fire.set(X, Y, .5).unproject(cam).sub(cam.position); const dir = this.fire, z = -dir.dot(R.set(0, 0, 1).applyQuaternion(cam.quaternion)); dir.multiplyScalar(l.deep / Math.max(1e-4, z)).add(cam.position);
    flame.u.uT.value = t; flame.set(0, dir.x, dir.y, dir.z, size, carry.lean + l.wind, carry.bow + l.wind * .6, carry.tall * tremble(t, 2) * (.4 + .6 * clamp(l.burn)), l.burn); if (flame.mesh.parent !== act.scene) { act.scene.add(flame.mesh); flame.mesh.renderOrder = 9; }
    light.uFire.value[0].set(dir.x, dir.y + size * .45, dir.z, l.light * w); light.uSway.value.set(-(carry.lean + l.wind), 0, carry.tall, t); light.uRoom.value.set(...act.room); light.uFocus.value.set(l.focus, l.soft, 1, 1); light.uOpen.value.w = 0; light.uDay.value.set(l.sky, l.sun, l.low, l.drift); { const w = l.white, m = l.moonlit, c = (a: number, b: number, d: number) => { const s = a + (b - a) * w; return s + (d - s) * m; }; light.uBeam.value.set(c(1, 1, .36), c(.66, .90, .56), c(.33, .74, 1.0), l.blue); } act.tick?.(t, dt, l);
    const g = this.glass; g.grade.set(l.ev, l.sat, l.con); g.glow = l.glow; g.corners = l.corners; g.fade.set(l.over[0], l.over[1], l.over[2], l.k);
  }
  draw(l: Look, dt = 0) { this.pose(l, dt); const act = l.act!; this.stage.draw({ scene: act.scene, cam: this.cam, before: act.before ? (s) => act.before!(s, this.cam) : undefined }, this.glass); }
}
