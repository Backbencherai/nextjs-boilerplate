import { Vector3, type PerspectiveCamera } from "three";
import type { Shot, World } from "../engine/stage";
import { clamp, mix, smooth } from "../shape/kit";
import type { pane } from "../scenes/room";
import type { Answer } from "./finger";

export type View = Shot & { /** what is sharp */ sharp?: number; lens?: number };
/* One piece of the journey. p goes from 0 (she comes in through a door) to 1 (she leaves through the next one), t are real seconds. */
export interface Act extends World {
  /** where she comes in, and the door she leaves through */
  readonly entry: Vector3; readonly exit: Vector3; readonly window: ReturnType<typeof pane>;
  /** from here on the next world is seen through the door */
  readonly opens: number;
  play(p: number, t: number): void;
  /** how far away it is sharp */
  readonly sharp: number;
  /** a finger has touched it. x and y from -1 to 1 */
  tap?(x: number, y: number, p: number, t: number): Answer | null;
  /** it is seen from the world before, through its door. k: how much larger everything is here */
  through(from: PerspectiveCamera, door: Vector3, k: number, t: number): void;
}
/** 1 on a phone held upright, 0 on a wide screen */
export const tallness = (aspect: number) => clamp((1.12 - aspect) / .6);
/** the angle at which something this wide just fits, but never less than `least` */
export const fit = (wide: number, far: number, aspect: number, least: number) => Math.max(least, (Math.atan(wide / 2 / (aspect * far)) * 360) / Math.PI);
/** on a wide screen the machine stands a little to the right, and the words have the left side for themselves */
export const aside = (p: number, aspect: number) => .30 * clamp((aspect - 1.15) / .5) * smooth(.10, .24, p) * (1 - smooth(.80, .92, p));
export const lift = (aspect: number) => .10 * tallness(aspect);
/** the eye of the next world, when it is looked at through a door */
export function follow(cam: PerspectiveCamera, from: PerspectiveCamera, door: Vector3, entry: Vector3, k: number) {
  cam.position.copy(from.position).sub(door).multiplyScalar(k).add(entry); cam.quaternion.copy(from.quaternion); cam.fov = from.fov; cam.aspect = from.aspect; cam.updateProjectionMatrix(); const a = cam.projectionMatrix.elements, b = from.projectionMatrix.elements; a[8] = b[8]; a[9] = b[9]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
}
export { mix, clamp, smooth };
