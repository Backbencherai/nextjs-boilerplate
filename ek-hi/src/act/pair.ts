import { Vector3 } from "three";
import { us } from "../content";
import { ray } from "../story/finger";
import type { Air } from "../story/air";
import type { Box, Look } from "../story/look";
import { clamp } from "../story/track";
import { WEAR } from "../world/cloth";
import { FONT, heart } from "../world/faces";
import { Lamp } from "../world/lamp";
import { face, Slab, srgb } from "../world/slab";
import { U } from "../sky/mood";

/* Two tiles as tall as a house door and a half. Everything else has fallen; these two fell as well, but towards each other. */
const H = 3.4, T = .62, D = 1.5, G = 1.28, LAMP = 1.05;
/** how far each of them leans when they meet */
export const LEAN = Math.asin(G / H);
/** a name along the narrow side. up: it is read from below upwards */
function side(name: string, up: boolean, ink: string) {
  const w = 288, h = Math.round((w * H) / T), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = g.strokeStyle = ink; g.save(); g.translate(w / 2, h / 2); g.rotate(up ? -Math.PI / 2 : Math.PI / 2); g.textAlign = "center"; g.textBaseline = "alphabetic";
  let px = w * .80; const f = (q: number) => `${q}px ${FONT}, serif`; g.font = f(px); const wide = g.measureText(name).width, most = h * .74; if (wide > most) px *= most / wide; g.font = f(px); const m = g.measureText("Dewanshi"); g.fillText(name, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore();
  // a heart where they stand, a fine line where they meet
  heart(g, w / 2, h * .938, w * .13); g.fill(); g.fillRect(w * .16, h * .062, w * .68, h * .0035); g.beginPath(); g.arc(w / 2, h * .064, w * .030, 0, 7); g.fill(); return c;
}
export class Pair {
  readonly left: Slab; readonly right: Slab; readonly lamp = new Lamp(.27); readonly here = new Vector3(); /** 0: both stand, 1: they hold each other */ k = 1; /** how bright the lamp is */ fire = 0; private kick = [0, 0]; private speed = [0, 0]; /** something lies here on the screen, 0..1 */ area: Box | null = null;
  constructor(readonly air: Air, x: number, z: number, a = us.from, b = us.her, wear = WEAR) {
    this.here.set(x, 0, z); const one = (name: string, up: boolean, base: string) => { const t = face(side(name, up, wear.gold)); return new Slab(T, H, D, { base, gold: 1, front: t, back: t, round: .045, grain: air.grain }); };
    this.left = one(a, true, wear.a); this.right = one(b, false, wear.b); for (const s of [this.left, this.right]) { s.group.rotation.order = "ZYX"; air.scene.add(s.group); } air.scene.add(this.lamp.mesh, this.lamp.flame); this.lamp.place(x, 0, z + LAMP); this.show(false);
  }
  /** other names, other colours */
  say(a: string, b: string, wear = WEAR) { [[this.left, a, true, wear.a], [this.right, b, false, wear.b]].forEach((q) => { const [s, name, up, base] = q as [Slab, string, boolean, string], t = face(side(name, up, wear.gold)); s.u.uArt.value.dispose(); s.u.uArt.value = s.u.uArt2.value = t; s.u.uBase.value = srgb(base); }); }
  /** nobody needs them any more */
  drop() { this.show(false); for (const s of [this.left, this.right]) { s.u.uArt.value.dispose(); this.air.scene.remove(s.group); s.drop(); } this.air.scene.remove(this.lamp.mesh, this.lamp.flame); }
  show(on: boolean) { this.left.visible = this.right.visible = on; this.lamp.visible = on; if (!on) { this.area = null; U.uFire.value.w = 0; } }
  get visible() { return this.left.visible; }
  /** a finger has knocked: they tremble, and hold */
  push(which: 0 | 1, v = 1) { this.speed[which] += v * 1.1; this.speed[1 - which] -= v * .55; }
  private stand(dt: number) {
    for (const i of [0, 1]) { this.speed[i] += (-this.kick[i] * 420 - this.speed[i] * 7) * dt; this.kick[i] += this.speed[i] * dt * .5; }
    const lean = LEAN * this.k, { x, z } = this.here; [this.left, this.right].forEach((s, i) => { const dir = i ? 1 : -1, a = lean + clamp(this.kick[i], -.02, .02) * (this.k > .99 ? 1 : 0), c = Math.cos(a), n = Math.sin(a); s.group.rotation.z = dir * a; s.group.position.set(x + dir * (G + (T / 2) * c), (T / 2) * n, z); s.sync(); });
    const f = this.air.ground.u, half = T / 2 * Math.cos(lean); f.uFeet.value[2].set(x - G - half, z, half, D / 2); f.uFeet.value[3].set(x + G + half, z, half, D / 2); f.uFeet2.value[2].set(0, 1 - .3 * this.k); f.uFeet2.value[3].set(0, 1 - .3 * this.k); f.uFeet.value[1].set(x, z + LAMP, .2, .2); f.uFeet2.value[1].set(0, .8);
  }
  /** they are to be seen in this part of the screen. az, el: from where, degrees */
  view(l: Look, aspect: number, box: Box, az = 0, el = 0, near = 1) {
    const s = l.shot; s.fov = 34; const t = Math.tan(17 * Math.PI / 180), bw = box[2] - box[0], bh = box[3] - box[1], top = 3.55, low = -1.35, d = Math.max(1.98 / (t * aspect * bw), (top - low) / 2 / (t * bh)) * near + D / 2, a = az * Math.PI / 180, e = el * Math.PI / 180, eye = 1.12 + Math.sin(e) * d, mid = (top + low) / 2, { x, z } = this.here;
    s.at.set(x - Math.sin(a) * Math.cos(e) * d, eye, z + Math.cos(a) * Math.cos(e) * d); s.to.set(x, 1.12, z); s.near = .1; const cx = box[0] + box[2] - 1, cy = 1 - box[1] - box[3]; s.shiftX = cx; s.shiftY = cy - (mid - 1.12) / (d * t); l.focus = d; l.soft = 0; l.mid.set(x, 1.5, z); l.reach = 2.6; l.wide = 3.4; l.deep = 60; l.mirror = 1; l.sway = .045;
    const w = 1.95 / (d * t * aspect), h1 = (3.45 - mid) / (d * t), h0 = (-.1 - mid) / (d * t); this.area = [(cx - w + 1) / 2, (1 - cy - h1) / 2, (cx + w + 1) / 2, (1 - cy - h0) / 2]; return d;
  }
  at(dt: number) { this.stand(dt); const f = this.fire, u = this.lamp.u; this.left.u.uGlow.value = this.right.u.uGlow.value = .42 * f; u.uFire.value = f; this.lamp.visible = true; const flick = 1 + .05 * Math.sin(U.uTime.value * 9.1) + .04 * Math.sin(U.uTime.value * 14.7 + 1), g = this.air.ground.u.uLamp.value; U.uFire.value.set(this.here.x, .34, this.here.z + LAMP + .26, f * flick); if (f > .01) g.set(this.here.x, this.here.z + LAMP + .2, 1.5, 1.15 * f * flick); }
  /** which of them is under the finger: 0 left, 1 right, 2 the lamp, -1 nobody */
  under(x: number, y: number): number { const q = ray(this.air.cam, x, y), t = (this.here.z + D / 2 - q.at.z) / q.d.z; if (!(t > 0)) return -1; const px = q.at.x + q.d.x * t - this.here.x, py = q.at.y + q.d.y * t, m = LEAN * this.k; if (Math.hypot(px, py - .2) < .42) return 2; for (const i of [0, 1]) { const dir = i ? 1 : -1, foot = dir * G, u = (px - foot) * dir, a = u * Math.cos(m) + py * Math.sin(m), b = -u * Math.sin(m) + py * Math.cos(m); if (a > -.12 && a < T + .12 && b > -.1 && b < H + .1) return i; } return -1; }
}
