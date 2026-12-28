import { Vector3 } from "three";
import { us } from "../content";
import type { Air } from "../story/air";
import type { Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { WEAR } from "../world/cloth";
import { FONT } from "../world/faces";
import { face, Slab, srgb } from "../world/slab";

/* A tall tile with holes in it that look like nothing. But every evening the sun comes low enough, goes through them, and
   writes on the salt what they say. */
const W = 2.5, H = .94, T = .035;
/** the letters, upside down: the light turns them round again */
function holes(name: string) { const c = document.createElement("canvas"), w = (c.width = 1536), h = (c.height = Math.round((w * H) / W)), g = c.getContext("2d")!; g.translate(0, h); g.scale(1, -1); g.textAlign = "center"; g.textBaseline = "alphabetic"; let px = h * .86; const f = (q: number) => `${q}px ${FONT}, serif`; g.font = f(px); const wide = g.measureText(name).width; if (wide > w * .74) px *= (w * .74) / wide; g.font = f(px); const m = g.measureText(name), y = h * .50 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillStyle = "#000"; g.fillText(name, w / 2, y); return c; }
export class Name {
  readonly slab: Slab; readonly here = new Vector3(); private to = new Vector3();
  constructor(readonly air: Air, x: number, z: number, name = us.her, base = WEAR.sun) { this.here.set(x, 0, z); const a = face(holes(name)); this.slab = new Slab(W, H, T, { base, front: a, back: a, round: .012, grain: air.grain }); this.slab.u.uCut.value = 1; this.slab.group.position.copy(this.here); this.slab.sync(); air.scene.add(this.slab.group); this.slab.visible = false; }
  /** another name, another colour */
  say(name: string, base = WEAR.sun) { const t = face(holes(name)), u = this.slab.u; u.uArt.value.dispose(); u.uArt.value = u.uArt2.value = t; u.uBase.value = srgb(base); }
  drop() { this.show(false); this.slab.u.uArt.value.dispose(); this.air.scene.remove(this.slab.group); this.slab.drop(); }
  show(on: boolean) { this.slab.visible = on; if (on) { this.slab.sync(); const f = this.air.ground.u; f.uFeet.value[0].set(this.here.x, this.here.z, W / 2, T / 2); f.uFeet2.value[0].set(0, .8); } }
  /** p: 0 to 1 */
  at(p: number, l: Look, aspect: number, short = 0) {
    const s = l.shot, wide = clamp((aspect - .7) / .9), low = smooth(.10, .58, p), gone = smooth(.76, .93, p), el = mix(mix(30, 8.4, Math.pow(low, .55)), .4, gone); l.a = "sunset"; l.b = p < .15 ? "sunset" : "dusk"; l.t = smooth(.74, .96, p); l.sun = [0, Math.max(1.2, el)]; l.sunny = 1 - .8 * gone; l.shadow = 1 - gone;
    // the whole name has to fit between the edges of the screen
    s.fov = mix(36, 34, wide); const t = Math.tan((s.fov * Math.PI) / 360), up = mix(16, 15, wide) * Math.PI / 180, m = mix(1.7, 1.3, wide), top = .70 / Math.tan(8.4 * Math.PI / 180); // the letters lie nearer to us than the tile, so they look wider: they decide how far away we stand
    const d = Math.max((top + (W * .74 * .5 * mix(1.10, 1.7, wide)) / (t * aspect) - m) / Math.cos(up), mix(9, 7.4, wide)); const x = this.here.x, z = this.here.z;
    this.to.set(x, 0, z + m); s.to.copy(this.to); s.at.set(x, Math.sin(up) * d, z + m + Math.cos(up) * d); s.shiftY = mix(-.10 - .09 * short, -.16, wide); const fly = smooth(.80, 1, p); s.at.y = mix(s.at.y, .55, fly); s.at.z = mix(s.at.z, z - 1.4, fly * fly); s.to.y = mix(0, .75, fly); s.to.z = mix(s.to.z, z - 9, fly); l.focus = d; l.mid.set(x, .3, z + 3.0); l.reach = 1.5; l.wide = 1.9; l.deep = 30; l.sway = .05; l.wet = .95 * smooth(.66, .9, p); l.mirror = 1; l.glit = 1;
  }
}
