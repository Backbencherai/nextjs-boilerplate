import { Matrix4, Quaternion, Vector3, type Texture } from "three";
import { few, mixed, rgb, type Mix } from "../bunch/colours";
import type { Free, Thread } from "../bunch/loose";
import { between, type Air, type Now, type View } from "../story/air";
import { framedBy, Paper, sizeOf, skin, tallOf } from "../story/paper";
import { plate, type Flight } from "../story/flight";
import { clamp } from "../story/track";
import type { Free4, Home } from "./home";

/* The same palace while somebody makes one for their own person: other names on the door, other colours, and one of their
   moments hanging in the sky. What is done with a finger below can be seen up here at once. */
export type What = "door" | "house" | "card" | "open";
type Frame = { az: number; el: number; x: number; y: number; z: number; w: number; h: number; fov: number };
const RAD = Math.PI / 180, SPOT = new Vector3(-15, 14, 35), AZ = -16;
const VIEW: Record<Exclude<What, "house">, Frame> = {
  door: { az: -5, el: 1, x: 0, y: 1.72, z: 1.65, w: 1.46, h: 1.32, fov: 38 }, open: { az: 0, el: 0, x: 0, y: 1.57, z: 1.6, w: 1.62, h: 2.40, fov: 40 },
  card: { az: AZ, el: 1, x: SPOT.x, y: SPOT.y + .38, z: SPOT.z, w: 1.24, h: 2.34, fov: 36 },
};
type Slot = { paper: Paper; map: Texture; y: number; v: number; go: boolean; s: number; b: Free[]; l: Thread[] };

export class Bench {
  what: What = "door"; free: Free4 = [70, 420, 0, 0]; private v: View | null = null; private names: Paper[] = []; private back?: Paper; private slots: Slot[] = []; private n = 0; private T = 0; private build = 99; private fill = 1; private kick = 0; private push = 0; private pushV = 0; private door = 0; private worn = false;
  constructor(private air: Air, private fly: Flight, private home: Home) { home.over = this.free; }
  /** the plates on the door */
  name(a: string, b: string) { const say = [a, b]; if (!this.names.length) for (const i of [0, 1]) { const p = new Paper(.44, .155, skin(plate(say[i])), { round: .022, gloss: .8 }, .3); this.names.push(p); this.air.scene.add(p.mesh); } else this.names.forEach((p, i) => { (p.u.uTex.value as Texture).dispose(); p.u.uTex.value = skin(plate(say[i])); }); }
  /** who stands behind it */
  behind(c: HTMLCanvasElement) { const q = tallOf(c, 720, .20, .07); if (!this.back) { this.back = new Paper(1.40, 1.40 / q.shape, q.map, { own: 1, gloss: 0 }, .1); this.back.mesh.visible = false; this.air.scene.add(this.back.mesh); } else { (this.back.u.uTex.value as Texture).dispose(); this.back.u.uTex.value = q.map; } }
  /** other colours: the palace builds itself once more with them, and the balloons are blown up again */
  paint(wall: Partial<Record<string, string>>) { this.worn = true; this.air.palace.repaint(wall); this.build = 0; }
  tie(mix: Mix) { this.worn = true; this.air.bunch.repaint(mix); this.fill = .35; }
  /** a moment on three balloons. same: only the words on it have changed */
  hang(c: HTMLCanvasElement, note: string, same: boolean) {
    const s = sizeOf(""), w = s.pw / s.ph, r = c.width / c.height, h = Math.min(1, r / w), map = skin(framedBy(c, [0, (1 - h) * .4, 1, h], note, s, 520)), old = this.slots[this.slots.length - 1]; if (same && old && !old.go) { old.map.dispose(); old.map = old.paper.u.uTex.value = map; return; } if (old) { old.go = true; old.v = .4; }
    const paper = new Paper(s.W, s.H, map, { bend: 1, round: .012, gloss: .6 }, (++this.n * .618) % 1), cols = few(["#E4173A", "#FFAA1F", "#F7468A", "#2F86E4", "#FF6B5E", "#12A39C"]).map(rgb); this.air.scene.add(paper.mesh);
    this.slots.push({ paper, map, y: -3.4, v: 0, go: false, s: this.n * 1.7, b: [0, 1, 2].map((i) => ({ x: 0, y: 0, z: 0, r: .17, c: cols[(this.n * 2 + i) % cols.length], ax: 0, ay: 1, az: 0 })), l: [0, 1, 2].map(() => ({ a: new Vector3(), b: new Vector3(), sag: .015, w: .0032, c: [.86, .80, .70] as const })) });
  }
  /** nothing hangs there any more */
  clear() { for (const s of this.slots) if (!s.go) { s.go = true; s.v = .4; } }
  /** a finger turns the palace, or pushes what hangs there */
  turn(dx: number, dy: number) { if (this.what === "card") this.kick += dx * 5; else if (this.what === "house") this.home.drag(dx, dy); }
  /** the view in which this piece of the world lies in the free part of the screen */
  private fit(f: Frame): View { const S = this.air.stage, W = S.cssW, H = S.cssH, [top, low, left, right] = this.free, px = Math.max(4, Math.min((H - top - low) / f.h, (W - left - right) / f.w)); return { az: f.az, el: f.el, x: f.x, y: f.y, z: f.z, w: .01, h: (H / px) * (W / H < .9 ? .90 : .92), fov: f.fov, room: 0, roll: 0, sx: (left - right) / W, sy: (low - top) / H }; }
  at(t: number, dt: number): Now {
    const A = this.air, n = this.home.at(t, dt), I = A.palace.s.info, to = this.what === "house" ? n.view : this.fit(VIEW[this.what]); this.T += dt; this.home.over = this.free; this.v = this.v && this.T > .1 ? between(this.v, to, 1 - Math.exp(-dt * 3.4)) : { ...to }; n.view = this.v;
    this.build = Math.min(99, this.build + dt * 3.3); n.build = this.build > A.palace.T + 1.5 ? 99 : this.build; this.fill += (1 - this.fill) * (1 - Math.exp(-dt * 4.2)); n.fill = this.fill; this.door += ((this.what === "open" ? 1 : 0) - this.door) * (1 - Math.exp(-dt * 2.2)); n.door = this.door; this.fly.bare();
    // the names hang on the two wings of the door
    this.names.forEach((p, i) => { const q = A.palace.part(i ? "leafR" : "leafL"); p.mesh.visible = n.build > 50; p.u.uM.value.copy(q); p.u.uM.value.multiply(M.makeTranslation(i ? -.335 : .335, 1.215, .048)); }); if (this.back) { const P = this.back; P.mesh.visible = this.door > .004 && n.build > 50; P.scale = 1.075; P.at.set(0, I.G0 - .08 + (P.h * 1.075) / 2, I.front - .235); P.place(); }
    this.pushV += (-this.push * 14 - this.pushV * 1.5) * dt + this.kick; this.kick = 0; this.push = clamp(this.push + this.pushV * dt, -1.2, 1.2); const L = A.loose.list, S = A.threads.list, a = AZ * RAD;
    this.slots = this.slots.filter((c) => {
      if (c.go) { c.v += 6 * dt; c.y += c.v * dt; } else { c.v += (-15 * c.y - 6.2 * c.v) * dt; c.y += c.v * dt; } if (c.y > 5) { this.drop(c); return false; }
      const P = c.paper, yaw = -a + .10 * Math.sin(t * .53 + c.s * 2) + this.push * .55, roll = .030 * Math.sin(t * .77 + c.s) + this.push * .28; P.at.set(SPOT.x, SPOT.y + c.y + .035 * Math.sin(t * .8 + c.s), SPOT.z); P.q.setFromAxisAngle(Y, yaw).multiply(Q.setFromAxisAngle(Z, roll)).multiply(Q.setFromAxisAngle(X, .04 * Math.sin(t * .9 + c.s))); P.place();
      const clip = W.set(0, P.h / 2 - .02, .01).applyQuaternion(P.q).add(P.at); c.b.forEach((b, i) => { const l = [.36, .42, .59][i], tx = [-.19, .19, .01][i] + .03 * Math.sin(t * .8 + c.s + i * 2), tz = [-.05, .02, -.16][i] + .03 * Math.cos(t * .7 + c.s + i), s = c.l[i]; b.x = clip.x + Math.cos(yaw) * tx + Math.sin(yaw) * tz; b.z = clip.z - Math.sin(yaw) * tx + Math.cos(yaw) * tz; b.y = clip.y + l; b.ax = b.x - clip.x; b.ay = l; b.az = b.z - clip.z; const q = (b.r * 1.5) / Math.hypot(b.ax, b.ay, b.az); s.a.copy(clip); s.b.set(b.x - b.ax * q, b.y - b.ay * q, b.z - b.az * q); L.push(b); S.push(s); }); return true;
    }); return n;
  }
  private drop(c: Slot) { this.air.scene.remove(c.paper.mesh); c.map.dispose(); c.paper.mesh.geometry.dispose(); }
  /** our own palace again. True when it had other colours in between */
  close(): boolean { for (const c of this.slots) this.drop(c); this.slots = []; for (const p of [...this.names, ...(this.back ? [this.back] : [])]) { this.air.scene.remove(p.mesh); (p.u.uTex.value as Texture).dispose(); p.mesh.geometry.dispose(); } if (this.worn) { this.air.palace.repaint(); this.air.bunch.repaint(mixed()); } this.air.loose.list.length = this.air.threads.list.length = 0; this.home.over = null; return this.worn; }
}
const M = new Matrix4(), W = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), Q = new Quaternion();
