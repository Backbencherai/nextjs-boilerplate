import { Vector3, type PerspectiveCamera } from "three";
import type { Rig } from "../engine/rig";
import type { V3 } from "../shape/kit";
import type { Part } from "../shape/parts";

/* What a finger finds, and what she sees when she tilts the phone. Points of the screen go from -1 to 1, up is positive. */
export type Answer = { /** name, how loud, how much later */ play?: [string, number, number?][]; /** time goes on by so many screens */ push?: number; /** what the touched thing says */ told?: { text: string; sub: string } };

/** from the eye through a point of the screen */
export function look(cam: PerspectiveCamera, x: number, y: number): { at: V3; d: V3 } {
  const a = cam.position, d = new Vector3(x, y, .5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(a).normalize(); return { at: [a.x, a.y, a.z], d: [d.x, d.y, d.z] };
}
/** the middle of every part in its own space, so that it is found again wherever the part flies */
export const cores = (parts: Part[]): V3[] => parts.map(({ rest: m, mid: p }) => { const s = m[0] ** 2 + m[1] ** 2 + m[2] ** 2 || 1, q = [p[0] - m[9], p[1] - m[10], p[2] - m[11]]; return [(m[0] * q[0] + m[1] * q[1] + m[2] * q[2]) / s, (m[3] * q[0] + m[4] * q[1] + m[5] * q[2]) / s, (m[6] * q[0] + m[7] * q[1] + m[8] * q[2]) / s]; });
/** the part under the finger. Small ones are easier to hit than they look, large ones give way to them */
export function nearest(rig: Rig, core: V3[], cam: PerspectiveCamera, x: number, y: number, ok: (p: Part) => boolean = () => true) {
  const v = new Vector3(), up = cam.projectionMatrix.elements[5]; let best = -1, least = 1.15;
  rig.parts.forEach((p, i) => { const k = rig.data[i * 16 + 13]; if (k < .1 || !ok(p)) return; v.set(...rig.at(i, core[i])).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; if (z < .15) return; const r = (p.size * k * up) / z; v.applyMatrix4(cam.projectionMatrix); const d = Math.hypot((v.x - x) * cam.aspect, v.y - y) / (r + .045) + z * .012; if (d < least) { least = d; best = i; } });
  return best;
}
/** the eye moves a little to the side, and what is sharp stays where it is: like looking around something that is really there */
export function peek(cam: PerspectiveCamera, lean: readonly number[], k: number, sharp: number) {
  const dx = lean[0] * k * sharp * .11, dy = -lean[1] * k * sharp * .075; if (Math.abs(dx) + Math.abs(dy) < 1e-5) return; const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements;
  cam.position.x += e[0] * dx + e[4] * dy; cam.position.y += e[1] * dx + e[5] * dy; cam.position.z += e[2] * dx + e[6] * dy; p[8] -= (p[0] * dx) / sharp; p[9] -= (p[5] * dy) / sharp; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
}
