import { type Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import { glass } from "../engine/lens";
import type { Stage } from "../engine/stage";
import { Garden } from "../world/garden";
import type { Look } from "./look";

/* The air of the garden: light, distance, sharpness. Whoever wants to show something puts it into `scene` and says in a Look
   how it is to be seen. */
const X = new Vector3(), Y = new Vector3(), D = new Vector3();
export class Air {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(32, 1, .02, 60); readonly garden = new Garden(); readonly g = glass(); time = 0; lean: number[] = [0, 0];
  /** what stands behind everything instead of the garden */ readonly skies: Partial<Record<"above" | "pond", { mesh: Mesh; see(cam: PerspectiveCamera, time: number): void }>> = {};
  constructor(readonly stage: Stage) { this.scene.add(this.garden.back); }
  draw(l: Look) {
    const { stage, cam, garden, g } = this, s = l.shot, u = garden.u; stage.time.value = this.time; if (!garden.has(l.a)) void garden.hour(l.a); if (!garden.has(l.b)) void garden.hour(l.b); garden.at(l.a, l.b, l.a === l.b ? 0 : l.t, l.sun, l.key);
    // a phone that is tilted moves the eye a little
    D.subVectors(s.to, s.at); const far = D.length(); X.set(-D.z, 0, D.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(X, D).normalize(); s.at.addScaledVector(X, this.lean[0] * l.sway * far).addScaledVector(Y, -this.lean[1] * l.sway * far * .6);
    const b = garden.b; b.uOpen.value = l.open; b.uTurn.value.set(l.turnX, l.turnY); b.uDisc.value.x = l.disc; b.uDisc.value.y = l.bright; b.uDim.value = l.dim; garden.back.visible = !l.high; for (const k of ["above", "pond"] as const) if (this.skies[k]) this.skies[k].mesh.visible = k === l.high;
    stage.shoot(cam, s); garden.see(cam, this.time);
    // the moon or the sun has to stand in a certain place of the picture: the garden behind is turned until it does
    if (l.lamp > 0) { const m = cam.matrixWorld.elements, d = u.uSun.value, z = -(d.x * m[8] + d.y * m[9] + d.z * m[10]); if (z > .15) { const k = Math.tan((cam.fov * Math.PI) / 360) * l.open, x = (d.x * m[0] + d.y * m[1] + d.z * m[2]) / z - l.lampX * k * cam.aspect, y = (d.x * m[4] + d.y * m[5] + d.z * m[6]) / z - l.lampY * k, t = b.uTurn.value; t.set(t.x + (x - t.x) * l.lamp, t.y + (y - t.y) * l.lamp); } } if (l.high) this.skies[l.high]?.see(cam, this.time); u.uFocus.value.set(l.focus, l.soft, 1, 1); g.grade.set(l.ev, l.sat, l.con); g.glow = l.glow; g.corners = l.corners; g.fade.set(l.over[0], l.over[1], l.over[2], l.k); stage.draw({ scene: this.scene, cam }, g);
  }
}
