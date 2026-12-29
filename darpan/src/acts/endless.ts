import { InstancedBufferGeometry, Mesh, Scene, type PerspectiveCamera, type RawShaderMaterial, type Texture } from "three";
import { row } from "../content";
import { light as small } from "../engine/light";
import type { Stage } from "../engine/stage";
import { crop } from "../photos";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { clamp, smooth } from "../story/track";
import { HALL } from "../world/hall";
import { PANE, pane } from "../world/pane";
import type { HallAct } from "./hall";

/** from when to when she walks past the pictures */
export const PASS = [.19, .88];
/** from one mirror to the next, in metres */
export const LONG = 4.86;
const NONE = [0, 99, 0, 0] as const;

/* Two mirrors face to face: behind the arch the same hall begins again, and behind that one once more, with the same lamps
   and the same flame. Every time the light has passed a mirror it is a little darker and a little greener. */
export class Endless implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [HALL.w, HALL.top, HALL.d, .05]; /** how far she has come, in rooms. The wall number 0 has the first photo in it */ gone = -2; /** where a photo is as large as it can be */ fit = 3; readonly pane; private readonly floors: Mesh[] = []; private readonly panes: Mesh[] = []; private pics: Texture[] = []; private z = 1; private n = 0; private own: Texture | null = null; private lent: Texture[] | null = null; /** the last one is repeated without an end */ private echo = false; readonly deep = small ? 6 : 7;
  constructor(readonly eye: Eye, readonly hall: HallAct) {
    const h = hall.hall, deep = eye.light.uDeep.value, all = h.pieces.count, g = h.pieces.mesh.geometry as InstancedBufferGeometry; this.pane = pane(eye.light as never, { relief: hall.relief, grain: hall.grain });
    const once = (m: Mesh, k: number, order: number, before?: () => void) => { const q = new Mesh(m.geometry, m.material); q.frustumCulled = false; q.renderOrder = order; q.onBeforeRender = (_r, _s, _c, _g, mat) => { deep.set(k * LONG, k ? LONG : 99, k + this.z / LONG - .35, 0); before?.(); (mat as RawShaderMaterial).uniformsNeedUpdate = true; }; q.onAfterRender = () => { deep.set(...NONE); g.instanceCount = all; }; this.scene.add(q); return q; };
    for (let k = 0; k < this.deep; k++) {
      once(h.walls, k, k); once(h.pieces.mesh, k, k, () => { const wide = this.eye.aspect > .8; g.instanceCount = k < 2 && wide ? all : k < 2 ? h.cove : k < 4 ? h.front : Math.round(h.front * .45); }); this.floors.push(once(h.floor, k, k)); once(h.lamps.bowls, k, k);
      const p = new Mesh(this.pane.g, this.pane.m); this.panes.push(once(p, k, 100 - 4 * k, () => this.dress(k))); once(h.lamps.flames.mesh, k, 101 - 4 * k); if (k) once(eye.flame.mesh, k, 102 - 4 * k);
    }
  }
  photos(list: Texture[]) { this.pics = list; this.echo = !!row[row.length - 1].echo; this.pane.photo(list[0], [0, 0, 1, 1]); }
  /** the same picture in every arch, without an end. null: the photos again */
  only(t: Texture | null) { this.own = t; if (t) this.pane.photo(t, [0, 0, 1, 1]); }
  /** these hang between them for a while, whole. null: the right ones again */
  lend(list: Texture[] | null) { this.lent = list; }
  /** the photo in the arch number k from here: it comes, it stays, it opens */
  private dress(k: number) { const far = this.n + k, last = this.pics.length - 1, again = !this.lent && this.echo && far >= last, j = again ? last : far, d = this.z + k * LONG, u = this.pane.u.uShow.value; if (this.own) this.pane.photo(this.own, [0, 0, 1, 1]); else if (this.lent?.[j]) this.pane.photo(this.lent[j], [0, 0, 1, 1]); else if (!this.lent && this.pics[j]) this.pane.photo(this.pics[j], crop(row[j].id, PANE.w / PANE.h)); else return; const f = this.fit; u.x = this.own || again ? 1 : smooth(f + 3.4, f + 2.9, d); u.w = this.own || again ? .92 : .92 * smooth(f + 3.1, f + 1.2, d); u.y = clamp((f * .84 - d) / (f * .44)); u.z = this.eye.time; }
  /** where the eye is now: metres in front of the next wall */
  place() { const Z = this.fit - (this.gone - .5) * LONG; this.n = Math.ceil(-Z / LONG); this.z = Z + this.n * LONG; if (this.z <= 0) { this.z += LONG; this.n++; } return this.z; }
  tick(t: number, dt: number, l: Look) { this.hall.tick(t, dt, l); this.panes.forEach((p, k) => { const j = this.n + k, d = this.z + k * LONG; const again = !this.lent && this.echo && j >= this.pics.length - 1; p.visible = (!!this.own || again || (j >= 0 && j < (this.lent ?? this.pics).length)) && d < this.fit + (this.own || again ? LONG * 6 : 3.4) && d > .12; }); this.eye.flame.mesh.renderOrder = 200; }
  before(stage: Stage, cam: PerspectiveCamera) { this.hall.hall.below(stage, this.scene, cam, this.floors, LONG * this.deep); }
}
