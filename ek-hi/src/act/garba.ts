import { Vector3 } from "three";
import { garba } from "../content";
import { light } from "../engine/light";
import { tex } from "../engine/tex";
import { forTiles, photo, ratio } from "../photos";
import type { Air } from "../story/air";
import { above, type Box, type Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { DYE } from "../world/cloth";
import { face } from "../world/slab";
import { LONG } from "../world/table";
import { Tiles, type Tile } from "../world/tiles";
import { DX, DZ } from "./carpet";

/* The last night of garba, seen the way the moon saw it: circles in circles, and in the middle of all of them the two of
   them. Every tile that falls lights a lamp. */
const IN = .74, OUT = 2.36, DISC = .655;
export class Garba {
  readonly rings: Tiles; readonly disc: Tiles; readonly here = new Vector3(); private last = 0; private end = 0; ready = false; area: Box | null = null; /** how many lamps burn */ lit = 0;
  constructor(readonly air: Air, x: number, z: number) {
    this.here.set(x, 0, z); const row: Tile[] = [], step = light ? .098 : .078, n = Math.floor((OUT - IN) / step), cols = [0, 2, 4, 1, 3, 2]; for (let r = 0; r <= n; r++) { const R = IN + r * step, m = Math.round((2 * Math.PI * R) / .026), dir = r % 2 ? 1 : -1, arcs = 3, one = m / arcs; for (let k = 0; k < m; k++) { const f = r * .37 + (dir * k * 2 * Math.PI) / m, at = r * 13 + (k % one); this.last = Math.max(this.last, at); row.push({ x: R * Math.cos(f), z: R * Math.sin(f), a: f + (dir * Math.PI) / 2, at, u: (cols[r % cols.length] + .5) / 6, v: .5 }); } }
    this.rings = new Tiles(row.length, .01, air.grain); this.rings.fill(row.length, (i) => row[i]); const c = document.createElement("canvas"); c.width = 6; c.height = 1; const g = c.getContext("2d")!; [DYE.yellow, DYE.pink, DYE.red, "#16A79B", "#FFE2A8", DYE.violet].forEach((q, i) => { g.fillStyle = q; g.fillRect(i, 0, 1, 1); }); const pat = (cv: HTMLCanvasElement) => { const t = face(cv); t.generateMipmaps = false; t.minFilter = t.magFilter = 1003 as typeof t.magFilter; return t; }; this.rings.u.uPat.value = pat(c); this.last += LONG;
    const D: Tile[] = [], q = Math.ceil(DISC / DX); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const px = i * DX, pz = -j * DZ; if (Math.hypot(px, pz) > DISC) continue; const at = j + q + 5 * Math.abs(i / q); this.end = Math.max(this.end, at); D.push({ x: px, z: pz, a: -Math.PI / 2, at, u: .5, v: .5 }); } this.disc = new Tiles(D.length, .01, air.grain); this.disc.fill(D.length, (i) => D[i]); const e = document.createElement("canvas"); e.width = e.height = 1; const h = e.getContext("2d")!; h.fillStyle = "#F7EEDC"; h.fillRect(0, 0, 1, 1); this.disc.u.uPat.value = pat(e); this.end += LONG * .7;
    this.rings.u.uGlow.value.set(4.6, .05); for (const t of [this.rings, this.disc]) { t.move(x, z); t.visible = false; air.scene.add(t.mesh); }
  }
  async load() { const t = await tex(forTiles(garba.photo), { mips: true, sharp: 6 }), r = ratio(garba.photo), u = this.disc.u, R = DISC + DX; this.air.stage.gl.initTexture(t); u.uPic.value = t; u.uPicK.value = 1; u.uClear.value = 1; /* the circle shows as much of it as fits, with both faces */ const hw = r < 1 ? R : R * r, hl = r < 1 ? R / r : R, free = hl - R, top = photo(garba.photo).top ?? .12; u.uPicBox.value.set(0, free - 2 * free * Math.min(1, top / Math.max(.001, 1 - r)), hw, hl); this.ready = true; }
  private spark = 0; /** she has touched them: all lamps flare up */ flash() { this.spark = 1; }
  show(on: boolean) { this.rings.visible = on; this.disc.visible = on; if (!on) { this.area = null; this.air.ground.u.uLamp.value.w = 0; } }
  at(p: number, l: Look, aspect: number) {
    const w = clamp((p - .17) / .52), x = this.here.x, z = this.here.z; this.spark *= .93; this.rings.u.uGlow.value.x = 4.6 + 7 * this.spark; this.rings.u.uWave.value = p < .17 ? -1 : mix(0, this.last, w); this.disc.u.uWave.value = p < .54 ? -1 : mix(0, this.end, clamp((p - .54) / .19)); this.lit = w; l.a = "dusk"; l.b = "night"; l.t = smooth(0, .24, p); const moon = smooth(.10, .26, p); l.moon = moon; l.sun = l.t > .5 ? [mix(-6, -9, smooth(.1, .6, p)), 15] : null; l.mirror = 1; l.glit = .5;
    const low = Math.sin(0), wide = clamp((aspect - .7) / .9), up = smooth(.26, .60, p), s = l.shot; void low; const box: Box = aspect < .8 ? [.02, .10, .98, .76] : aspect < 1.12 ? [.10, .08, .90, .78] : [.03, .08, .54, .92]; l.wet = mix(.95, .62, up); const near = smooth(.70, .90, p), r = mix(OUT, DISC * mix(1.34, 1.26, wide), near); above(l, aspect, x, z, r, r, box, mix(24, 85, up), mix(34, 32, up));
    // at first only the moon, and its path on the water
    const come = 1 - smooth(.0, .30, p); if (come > 0) { s.at.set(mix(s.at.x, x, come), mix(s.at.y, .55, come), mix(s.at.z, z + 7.5, come)); s.to.set(mix(s.to.x, x, come), mix(0, .9, come), mix(z, z - 2, come)); s.fov = mix(s.fov, 44, come); s.shiftX *= 1 - come; s.shiftY *= 1 - come; } l.reach = l.wide = 2.6; l.deep = 20; l.shadow = .7; l.sway = .09; const lamp = this.air.ground.u.uLamp.value; lamp.set(x, z, mix(1.2, 2.9, w), .85 * smooth(0, .5, w));
    if (p > .52) { const d = s.at.distanceTo(s.to), t = Math.tan((s.fov * Math.PI) / 360), h = DISC / (d * t), v = h / aspect; this.area = [(s.shiftX - v + 1) / 2, (1 - s.shiftY - h) / 2, (s.shiftX + v + 1) / 2, (1 - s.shiftY + h) / 2]; } else this.area = null;
  }
}
