import type { Air } from "../story/air";
import { clamp } from "../story/track";
import { DYE } from "../world/cloth";
import { face } from "../world/slab";
import { LONG } from "../world/table";
import { Tiles } from "../world/tiles";

/* One row leaves the carpet, and its tiles get larger, until they are tall enough for the first word of the road. */
const D = .026, SIZES = [1.93, 3.72];
export class Link {
  readonly row: Tiles; readonly big: Tiles[] = []; private n: number;
  constructor(readonly air: Air, from: number, to: number) {
    const c = document.createElement("canvas"); c.width = 6; c.height = 1; const g = c.getContext("2d")!; [DYE.ivory, DYE.red, DYE.yellow, DYE.green, DYE.pink, DYE.blue].forEach((q, i) => { g.fillStyle = q; g.fillRect(i, 0, 1, 1); }); const pat = face(c); pat.generateMipmaps = false; pat.minFilter = pat.magFilter = 1003 as typeof pat.magFilter;
    // the last of the small ones stands just before the first of the larger ones
    const spot: number[] = []; let z = to; for (const s of [...SIZES].reverse()) { z += D * s * 1.55 + .012; spot.unshift(z); } const room = from - .022 - spot[0] - D * 1.3; this.n = Math.max(4, Math.floor(room / D)); const step = room / this.n;
    this.row = new Tiles(this.n + 1, .01, air.grain); this.row.fill(this.n + 1, (i) => ({ x: 0, z: from - .022 - i * step, a: -Math.PI / 2, at: i, u: ((i % 6) + .5) / 6, v: .5, set: 1.25 + i * .012 })); SIZES.forEach((s, i) => { const t = new Tiles(1, .01 * s, air.grain); t.fill(1, () => ({ x: 0, z: spot[i], a: -Math.PI / 2, at: 0, u: (i * 2 + 1.5) / 6, v: .5 })); this.big.push(t); }); for (const t of [this.row, ...this.big]) { t.u.uPat.value = pat; t.visible = false; air.scene.add(t.mesh); }
  }
  show(on: boolean) { this.row.visible = on; for (const b of this.big) b.visible = on; }
  /** 0: all stand, 1: all lie */
  set wave(k: number) { const a = clamp(k / .80), n = this.n + 1; this.row.u.uWave.value = a <= 0 ? -1 : a * n + LONG * clamp((k - .80) / .2) * .6; this.big.forEach((b, i) => { b.u.uWave.value = (k - (.80 + i * .10)) * 11; }); }
}
