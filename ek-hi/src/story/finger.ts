import { Vector3, type PerspectiveCamera } from "three";

/* What a finger finds. Points of the screen go from -1 to 1, up is positive. */
export type Answer = { /** name, how loud, how much later */ play?: [string, number, number?][]; /** a few words back */ told?: { text: string; sub?: string; /** this language is to be heard */ say?: number }; /** this tip is not needed any more */ knows?: boolean; shake?: number | number[]; /** a way into one of the rooms */ to?: string };
export type Ray = { at: Vector3; d: Vector3 };
export function ray(cam: PerspectiveCamera, x: number, y: number): Ray { const at = cam.position.clone(); return { at, d: new Vector3(x, y, .5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(at).normalize() }; }
/** how far along the ray this ball is hit, or -1. slack: a finger is wide, in parts of the distance */
export function ball(q: Ray, x: number, y: number, z: number, r: number, slack = .012) { const dx = x - q.at.x, dy = y - q.at.y, dz = z - q.at.z, t = dx * q.d.x + dy * q.d.y + dz * q.d.z; if (t < .1) return -1; const m = dx * dx + dy * dy + dz * dz - t * t, w = r + slack * t; return m < w * w ? t : -1; }
/** where the ray goes through a wall that looks to the front */
export function wall(q: Ray, z: number): Vector3 | null { const t = (z - q.at.z) / q.d.z; return t > 0 && Number.isFinite(t) ? q.at.clone().addScaledVector(q.d, t) : null; }
