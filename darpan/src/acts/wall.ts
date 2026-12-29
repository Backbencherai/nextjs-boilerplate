import { Scene, type PerspectiveCamera } from "three";
import type { Stage } from "../engine/stage";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { HALL } from "../world/hall";
import { shafts } from "../world/shafts";
import { Wall } from "../world/wall";
import type { HallAct } from "./hall";

/* The wall at home. The great arch in it is the one from the hall, with the same small mirrors in it: whoever is looked at has them. */
export class WallAct implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [HALL.w, HALL.top, HALL.d, .05]; readonly wall: Wall; readonly sun: ReturnType<typeof shafts>; /** the light of the sky above the courtyard */ readonly open = [0, 0, 0];
  constructor(readonly eye: Eye, readonly hall: HallAct) { const h = hall.hall; this.wall = new Wall(eye.light, { relief: hall.relief, grain: hall.grain }, h.probe.u as never); this.scene.add(this.wall.group); this.sun = shafts(eye.light as never, hall.grain); this.sun.mesh.visible = false; this.sun.u.uAir.value = .8; this.scene.add(this.sun.mesh); }
  tick(t: number, _dt: number, l: Look) {
    const w = this.wall, m = this.hall.hall.mirror; if (m.mesh.parent !== this.scene) this.scene.add(m.mesh); m.pieces.u.uCome.value.set(0, 1.42, -HALL.deep, 99); this.room[0] = Math.max(HALL.w, w.plan.half + .3); this.eye.light.uRoom.value.x = this.room[0]; this.eye.light.uSway.value.y = .68; this.eye.light.uOpen.value.set(this.open[0], this.open[1], this.open[2], 1); w.dull.value = Math.min(1, l.sky / .15) * (1 - l.moonlit); this.hall.sees(l); this.sun.mesh.visible = l.sun > .02; this.sun.u.uFloor.value = w.low.value; w.tick(t, l.wind);
    const c = this.eye.cam.position, d = Math.max(1, c.z); w.niches.u.uLean.value.set(Math.max(-.12, Math.min(.12, (-(c.x - l.shot.at.x) / d) * 3.2)), Math.max(-.08, Math.min(.08, (-(c.y - l.shot.at.y) / d) * 3.2)));
  }
  before(_stage: Stage, _cam: PerspectiveCamera) {}
}
