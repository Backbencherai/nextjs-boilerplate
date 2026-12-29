import type { PerspectiveCamera } from "three";
import { Vector3 } from "three";

/** what happens when something is touched: sounds (which, how loud, when), a tremble, a place to go to */
export type Answer = { play?: [string, number?, number?][]; shake?: number | number[]; to?: string; /** she knows now how this goes */ knows?: boolean };
const V = new Vector3();
/** where a place of the garden is on the screen, -1 to 1 */
export const seen = (cam: PerspectiveCamera, at: Vector3) => { V.copy(at).project(cam); return [V.x, V.y] as const; };
/** where a finger meets a plane in front of the eye. x, y: -1 to 1 */
export function meets(cam: PerspectiveCamera, x: number, y: number, on: "z" | "y", at = 0, out = new Vector3()) { out.set(x, y, .5).unproject(cam).sub(cam.position).normalize(); const k = on === "z" ? (at - cam.position.z) / out.z : (at - cam.position.y) / out.y; if (!(k > 0)) return null; return out.multiplyScalar(k).add(cam.position); }
