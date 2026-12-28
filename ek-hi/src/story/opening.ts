import { Matrix4, Vector3 } from "three";
import type { Thread } from "../bunch/loose";
import { near, Nears, type Near } from "../bunch/near";
import { MANY } from "../content";
import type { Puff } from "../sky/puffs";
import type { Shot } from "../engine/stage";
import { aim, still, TITLE, type Air, type Now, type View } from "./air";
import { edge } from "./meadow";
import { Crumbs } from "./crumbs";
import { clamp, line, smooth, track } from "./track";

/* The beginning. One balloon is filled by hand. Then all the others come, a palace builds itself on an empty meadow, and flies away.
   s: seconds since the first balloon was full. */
export const AT = { stream: 2.3, cut: 6.75, chalk: 7.7, build: 9.7, bunch: 14.9, tie: 17.6, tight: 19.0, tear: 19.7, lift: 20.2, white: 23.1, blue: 23.7, title: 24.7, end: 27.2 };
const K: Exclude<keyof View, "sx" | "sy">[] = ["az", "el", "x", "y", "z", "w", "h", "fov", "room", "roll", "fit"], v = (az: number, el: number, x: number, y: number, z: number, w: number, h: number, fov = 44, room = 1, roll = 0): View => ({ az, el, x, y, z, w, h, fov, room, roll });
const way = (rows: [number, View][]) => { const f = track(rows.map(([t, q]) => [t, ...K.map((k) => (k === "w" || k === "h" ? Math.log(q[k]) : q[k] ?? 0))])); return (t: number): View => { const a = f(t), o = {} as View; K.forEach((k, i) => (o[k] = k === "w" || k === "h" ? Math.exp(a[i]) : a[i])); return o; }; };
/** what the very first picture shows: one balloon */
const SPOT = new Vector3(0, 1.30, 11.2), BIG = .17; export const FIRST = v(0, -4, 0, SPOT.y - .035, SPOT.z, .47, .60, 34, 1);
const eye = way([
  [AT.cut, v(-15, 7.5, .2, 1.2, .3, 10.2, 7.2)], [AT.build, v(-10, 6.5, .1, 1.7, .2, 9.6, 7.4)], [AT.build + 4.2, v(4, 4, 0, 3.5, 0, 10.0, 9.8)], [AT.bunch + .4, v(9, 2.6, 0, 5.0, 0, 11, 13.2)], [AT.tie + .3, v(5, 1.8, 0, 9.0, 0, 12.4, 31)], [AT.tight - .2, v(6, 1.8, 0, 8.6, 0, 12.2, 30)], [AT.tear + .15, v(17, 5, 0, .9, 1.2, 9.6, 8.2)], [AT.lift + .9, v(12, 1.5, 0, .2, .8, 9.8, 9.2)], [AT.lift + 2.3, v(-4, -5, 0, 6.6, 0, 11.6, 28)], [AT.white + .2, v(-11, -6, 0, 7.8, 0, 11.8, 30)], [AT.title, { ...TITLE, az: -12, el: 0 }], [AT.end, TITLE],
]);
const counted = (s: number) => clamp((s - AT.stream - .15) / 4.0);
/** what the counter shows */
export const number = (s: number) => (s < AT.stream ? 1 : Math.max(1, Math.round(MANY * counted(s) ** 2.7)));

export class Opening {
  /** the one that passes so close that nothing else can be seen */ private big: Near = near({ r: 1.15, c: "#E1122F", fill: 1, ink: 1, on: false }); private eye: Shot = { at: new Vector3(), to: new Vector3(), fov: 40 };
  private where = { k: 0, up: 0 };
  readonly one: Near = near({ r: BIG, c: "#E1122F", ink: 0, fill: .1 }); private crumbs = new Crumbs(); private clouds: Puff[] = []; private thread: Thread = { a: new Vector3(), b: new Vector3(), sag: 0, w: .0011, c: [.92, .88, .80] }; readonly end = AT.end;
  constructor(private air: Air) { air.nears.list.push(this.one, this.big); air.scene.add(this.crumbs.mesh); let q = 3; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; for (let i = 0; i < 46; i++) this.clouds.push({ x: (r() * 2 - 1) * 24, y: r() * 60, z: -20 + r() * 42, s: 10 + r() * 16, k: [0, 1, 2, 3][Math.floor(r() * 4)], a: 1, flip: r() < .5, near: 7 }); }
  /** before: how much breath is in it (0 to 1), and how hard somebody is blowing right now */
  wait(fill: number, blow: number, t: number, to?: { k: number; up: number }): Now {
    if (to) { const q = this.where, k = q.k ? .09 : 1; q.k += (to.k - q.k) * k; q.up += (to.up - q.up) * k; }
    const n = still(), b = this.one; n.a = n.b = "first"; n.mist = 1; n.palace = n.bunch = false; n.wind = .10; n.sunny = 0; n.drop = 0; n.build = 0; n.soft = .024; n.view = { ...FIRST }; const f = .13 + .87 * fill; b.on = true; b.fill = f; b.ink = smooth(.25, .8, f); b.r = BIG * (this.where.k || 1);
    const w = .012 * blow * Math.sin(t * 47), soft = 1 - .7 * f; b.up.set(Math.sin(t * .9) * .05 * soft + w, 1, .10 * soft + w * .5); b.at.copy(SPOT); b.at.x += b.up.x * .8 * b.r; b.at.y += .010 * Math.sin(t * 1.1) * f + this.where.up; b.turn = .06 * Math.sin(t * .7); return n;
  }
  play(s: number, t: number, dt: number): Now {
    const n = still(), b = this.one, A = this.air, L = A.puffs?.list; void dt; A.stream.mesh.visible = false; if (A.loose) A.loose.list.length = 0; A.threads.list.length = 0; this.crumbs.set(s - AT.tear); if (L) L.length = 0;
    // number one: it trembles, turns, and leaves
    if (s < AT.cut) {
      Object.assign(n, this.wait(1, 0, t)); const u = Math.max(0, s - .45), y = u * u * .115, k = Math.exp(-s * 3.2) * Math.sin(s * 26) * .10; b.on = y < 2.2; b.up.set(.10 * Math.sin(u * 2.2) + k, 1, .06 * Math.sin(u * 1.7)); b.at.set(SPOT.x + .05 * Math.sin(u * 1.3) * Math.min(1, u), b.at.y + y, SPOT.z - .10 * u); b.turn = .5 * Math.sin(u * .9);
      // the eye follows it a little, and then sees how far the meadow goes
      const look = smooth(.7, 3.4, s); n.view.el = -4 + 1.5 * look; n.view.y += .16 * look; n.view.w *= 1 + .9 * look; n.view.h *= 1 + .9 * look; n.view.fov = 34 + 8 * look; const up = smooth(1.7, 4.6, s); n.view.el -= 25 * up; n.view.y += 1.15 * up; n.soft = .024 * (1 - smooth(1.1, 3.0, s)); n.wind = .10 + .25 * look; if (s > AT.stream) { n.a = "first"; n.b = "dawn"; n.t = smooth(AT.stream, AT.cut, s); }
      // the thread it was tied with
      if (b.on && s > .25) { const M4 = Nears.matrix(b, M), neck = new Vector3(0, -1.47, 0).applyMatrix4(M4), long = .62 * smooth(.25, .8, s); this.thread.a.copy(neck); this.thread.b.set(neck.x - .05 * Math.sin(u * 1.9) - b.up.x * .3, neck.y - long, neck.z + .03 * Math.cos(u * 1.4)); this.thread.sag = -.02 * Math.sin(t * 2.4); A.threads.list.push(this.thread); }
    } else {
      b.on = false; n.a = n.b = "dawn"; n.mist = 1; n.wind = .15; n.view = eye(s); n.drop = 0; n.build = Math.max(.0001, s - AT.build); n.chalk = smooth(AT.chalk, AT.chalk + 1.5, s) * (1 - smooth(AT.build + 2.2, AT.build + 4, s)); n.sunny = .6;
      n.bunch = s > AT.bunch; n.rise = clamp((s - AT.bunch) / 3.6); n.show = clamp((s - AT.tie) / 1.0); n.ropes = clamp((s - AT.tie + .2) / .9); const tight = clamp((s - AT.tight) / .7); n.slack = (1 - tight * tight * (3 - 2 * tight)) * (.55 + .06 * Math.sin(t * 2.2)); n.deep = .7;
      const up = Math.max(0, s - AT.lift), k = s - AT.tear; n.drop = .9 * up ** 2.35 + (k > 0 ? .10 * smooth(0, .5, k) : 0); n.crack = clamp((s - AT.tear + .55) / 1.1); n.low = n.drop * (1 - smooth(1.15, 2.5, up)); n.cloud = 3.8; n.shake = k > 0 ? .9 * Math.exp(-Math.max(0, k - .8) * 1.5) * smooth(0, .25, k) : 0;  n.swing = .10 * Math.sin(t * 2.3) * smooth(0, 1.2, up); n.bell = k > 0 ? .7 * Math.exp(-k * .9) * Math.sin(k * 8) : 0;
      if (s > AT.white - 1.7) {
        const white = smooth(AT.white - 1.5, AT.white, s) * (1 - smooth(AT.blue, AT.blue + 1.15, s)); n.haze = white; n.foggy = white * .95; this.crumbs.u.uFoggy.value = white; if (s > AT.white + .15) { n.a = n.b = "day"; n.mist = 0; n.drop = 999; n.low = 0; n.cloud = 1.75 - .45 * smooth(AT.blue, AT.end, s); n.wind = .4; n.sunny = 1; } else { n.t = 0; }
        if (L) { const fast = line2(s), k2 = smooth(AT.white - 1.7, AT.white - .8, s) * (1 - smooth(AT.title - .1, AT.end - .3, s)); for (const c of this.clouds) L.push({ ...c, y: (((c.y - fast) % 60) + 60) % 60 - 30, a: k2 * .96 }); }
      }
      // dust, where the earth tears
      if (L && k > -.2 && k < 3.4) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + .2, e = edge(a), q = clamp((k + .2 - .02 * i) / 3.2); if (q > 0) L.push({ x: Math.sin(a) * e[0] * (1.02 + .5 * q), y: .1 + .9 * q - n.drop * .9, z: Math.cos(a) * e[1] * (1.02 + .5 * q) + .35, s: 1.6 + 3.4 * q + (i % 3) * .4, k: i % 2 ? 3 : 0, a: .42 * smooth(0, .12, q) * (1 - smooth(.35, 1, q)), flip: i % 3 === 0, near: 1 }); }
      if (s > AT.white + .15) n.build = 99;
    }
    // one passes right in front of the eye; behind it the meadow is a different place
    const w = (s - AT.cut) / .62; this.big.on = Math.abs(w) < 1; if (this.big.on) { const q = aim(n.view, A.stage.aspect, this.eye), f = q.to.clone().sub(q.at).normalize(), r = new Vector3().crossVectors(f, UP).normalize(), u = new Vector3().crossVectors(r, f); this.big.at.copy(q.at).addScaledVector(f, 1.42).addScaledVector(u, w * 3.3 + .12).addScaledVector(r, w * .25); this.big.up.copy(u).addScaledVector(r, -.10); this.big.turn = Math.atan2(-f.x, -f.z) + .15 * w; }
    // all the others
    A.stream.play(s - AT.stream, A.cam); A.stream.u.uFoggy.value = 1; return n;
  }
  leave() { this.one.on = this.big.on = false; this.crumbs.mesh.visible = false; this.air.stream.mesh.visible = false; }
}
/** how far the clouds have fallen: fast at first, then nearly still */
const speed = line([[AT.white - 1.7, 0], [AT.white - .6, 9], [AT.blue, 44], [AT.title, 66], [AT.end, 74]]); const line2 = (s: number) => speed(s); const M = new Matrix4(), UP = new Vector3(0, 1, 0);
