import { PerspectiveCamera, Scene, Vector3, Matrix4, type Mesh, type Vector4 } from "three";
import { tex } from "../engine/tex";
import { grain } from "../engine/grain";
import { Dot, R } from "./dot";
import { Floor } from "./floor";
import { Sun } from "./sun";
import { Around } from "./things";
import { Lot, type Piece, type Uniforms } from "./wood";
import type { BufferGeometry, IUniform } from "three";
import type { Stage } from "../engine/stage";

/* Everything that lies and stands on the table. */
export type Art = { room: Awaited<ReturnType<typeof tex>>; leaves: Awaited<ReturnType<typeof tex>>; paper: Awaited<ReturnType<typeof tex>>; grain: ReturnType<typeof grain> };
export const art = async (): Promise<Art> => { const [room, leaves, paper] = await Promise.all([tex("/art/room.webp", { mips: true }), tex("/art/leaves.webp", { mips: true, repeat: true }), tex("/art/paper.webp", { mips: true, repeat: true, sharp: 8 })]); return { room, leaves, paper, grain: grain() }; };

export class Table {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(30, 1, .5, 900); readonly sun: Sun; readonly floor: Floor; readonly dot: Dot; readonly around: Around; readonly shared: Uniforms; /** how many sides of what the dot sees are new in every picture */ sees = 1;
  /** lamps that burn now: at most six. c: their light at a distance of one centimetre, soft: how large they are */
  lamps: { at: Vector3; c: Vector3; soft?: number }[] = [];
  /** what the sun looks at: the middle, how far around it, how high */
  readonly mid = new Vector3(); reach = 12; tall = 10;
  constructor(a: Art) {
    this.sun = new Sun(a); this.shared = { ...(this.sun.u as unknown as Uniforms), uGrain: { value: a.grain }, uFocus: { value: [60, 1, 1, 1] }, /** the same as the film has: exposure, colour, contrast */ uEye: { value: new Vector3(.2, 1.1, 1.25) }, /** light that comes out of a piece itself */ uGlow: { value: new Vector3() }, /** and the small lamps (tone 8) */ uLamp: { value: new Vector3(9, 5.6, 2.3) }, /** where all of them have been moved to */ uAll: { value: new Matrix4() } };
    this.floor = new Floor(this.shared, a.paper); this.scene.add(this.floor.mesh, this.floor.back); this.around = new Around(); this.dot = new Dot(this.shared, this.around.u); this.add(this.dot);
  }
  add(...l: { mesh: Mesh; cast?: Mesh; feet?: Mesh }[]) { for (const m of l) { this.scene.add(m.mesh); if (m.cast) this.sun.casters.add(m.cast); if (m.feet) this.sun.feet.add(m.feet); } }
  drop(...l: { mesh: Mesh; cast?: Mesh; feet?: Mesh }[]) { for (const m of l) { m.mesh.removeFromParent(); m.cast?.removeFromParent(); m.feet?.removeFromParent(); } }
  lot(shape: BufferGeometry, list: Piece[], foot: [number, number], o: { clock?: IUniform<number>; bob?: IUniform; both?: boolean; all?: IUniform } = {}) { const l = new Lot(shape, list, this.shared, { foot, ...o }); this.add(l); return l; }
  before(stage: Stage) { this.dot.apply(); const u = this.sun.u, l = this.lamps; u.uLitN.value = Math.min(6, l.length); for (let i = 0; i < u.uLitN.value; i++) { u.uLit.value[i].set(l[i].at.x, l[i].at.y, l[i].at.z, l[i].soft ?? 5); u.uLitC.value[i].copy(l[i].c); } (this.sun.u.uDotAt.value as Vector4).copy(this.dot.u.uBall.value); this.floor.look(this.cam); this.sun.wind(stage.time.value); this.sun.take(stage.gl, this.mid, this.reach, this.tall); if (this.sees) this.around.take(stage.gl, this.scene, [this.dot.mesh, this.floor.mesh, this.floor.back], this.dot.at, this.shared.uFocus, this.sees); }
}
export { R };
