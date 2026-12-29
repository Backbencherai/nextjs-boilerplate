import { Scene, Vector3, type PerspectiveCamera, type Texture } from "three";
import { grain } from "../engine/grain";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { HALL, Hall } from "../world/hall";

/* The great hall. It is there at the beginning and once more at the end. */
export class HallAct implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [HALL.w, HALL.top, HALL.d, .05]; hall!: Hall; relief!: Texture; readonly grain = grain();
  async load(e: Eye) { this.relief = await tex("/art/relief.webp", { mips: true, sharp: 8, repeat: true }); this.hall = new Hall(e.light, { relief: this.relief, grain: this.grain }); this.scene.add(this.hall.group); }
  /** all mirrors look around once, in full light */
  look(e: Eye) { const h = this.hall, on = [...h.lamps.on], f = e.light.uFire.value[0], was = f.clone(); f.set(0, 1.4, 1.6, .8); h.come(99); h.lamps.on.fill(1); h.tick(1); e.light.uRoom.value.set(...this.room); h.see(e.stage.gl, this.scene, new Vector3(0, 1.6, 2.4)); f.copy(was); on.forEach((v, i) => (h.lamps.on[i] = v)); h.tick(1); }
  tick(t: number, _dt: number, l: Look) { const p = this.hall.probe; p.u.uEnvAt.value.w = p.full / Math.max(.01, l.seen); this.hall.tick(t, l.wind); }
  before(stage: Stage, cam: PerspectiveCamera) { this.hall.below(stage, this.scene, cam); }
}
