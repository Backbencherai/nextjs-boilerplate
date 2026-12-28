import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector3 } from "three";
import { rgb } from "../bunch/colours";
import type { Thread } from "../bunch/loose";
import { near, Nears } from "../bunch/near";
import { random } from "../bunch/pack";
import { still, type Air, type Now } from "../story/air";
import type { Free4, Home } from "./home";

/* One big balloon in front of the sky, and what is written on it can be changed. The one before flies off, the next one comes from below. */
export const COLOURS = ["#E4173A", "#F7468A", "#FF7322", "#2F86E4", "#12A39C", "#F23A5C", "#FFAA1F", "#8A63D6", "#FF86B4", "#FF6B5E"];
const FONT = 'Kalam, "Noto Sans", "Noto Sans Devanagari", "Noto Sans Gujarati", "Noto Sans Bengali", "Noto Naskh Arabic", "Noto Sans CJK SC", system-ui, sans-serif', R = .15;
/** all ways to break these words into k lines, the most even one */
function split(g: CanvasRenderingContext2D, words: string[], k: number): string[] {
  const n = words.length, w = (a: number, b: number) => g.measureText(words.slice(a, b).join(" ")).width, best = Array.from({ length: k + 1 }, () => Array<number>(n + 1).fill(Infinity)), cut = Array.from({ length: k + 1 }, () => Array<number>(n + 1).fill(0)); best[0][0] = 0;
  for (let q = 1; q <= k; q++) for (let b = q; b <= n; b++) for (let a = q - 1; a < b; a++) { const c = Math.max(best[q - 1][a], w(a, b)); if (c < best[q][b]) { best[q][b] = c; cut[q][b] = a; } }
  const out: string[] = []; for (let q = k, b = n; q > 0; b = cut[q][b], q--) out.unshift(words.slice(cut[q][b], b).join(" ")); return out;
}
/** white ink, as large as it fits onto something round */
export function ink(c: HTMLCanvasElement, text: string) {
  const g = c.getContext("2d")!, z = c.width, r = z * .455; g.fillStyle = "#000"; g.fillRect(0, 0, z, z); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 100px ${FONT}`; const words = text.trim().split(/\s+/); let best = { px: 0, l: [text] };
  for (let k = 1; k <= Math.min(4, words.length); k++) { const l = split(g, words, k), w = l.map((q) => g.measureText(q).width / 100); let px = z * .30; for (; px > 12; px *= .97) if (l.every((_, i) => { const y = Math.abs(i - (k - 1) / 2) * px * 1.04 + px * .34; return y < r && w[i] * px < 2 * Math.sqrt(r * r - y * y); })) break; if (px > best.px * 1.04) best = { px, l }; }
  g.font = `700 ${best.px}px ${FONT}`; best.l.forEach((q, i) => g.fillText(q, z / 2, z / 2 + (i - (best.l.length - 1) / 2) * best.px * 1.04));
}
type One = { c: HTMLCanvasElement; t: CanvasTexture; n: Nears; y: number; v: number; go: boolean };
export class Saying {
  free: Free4 = [70, 300, 0, 0]; private fr: Free4 | null = null; private two: One[]; private i = 0; private talk = 0; private kick = 0; private born = -9; private T = 0; private far: { x: number; y: number; z: number; r: number; c: [number, number, number]; v: number; p: number }[] = []; private thread: Thread = { a: new Vector3(), b: new Vector3(), sag: 0, w: .0011, c: [.95, .92, .86] };
  constructor(private air: Air, private home: Home, size = 1024) {
    this.two = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = size; const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; const n = new Nears(t, 1, 72, 76); n.u.uWhite.value = 3.4; n.u.uRich.value = .42; n.list.push(near({ r: R, ink: 1, on: false })); air.scene.add(n.mesh); return { c, t, n, y: -5, v: 0, go: false }; });
    const rnd = random(77); for (let i = 0; i < 17; i++) { const z = 2.4 + rnd() * 6.5; this.far.push({ x: (rnd() * 2 - 1) * (.45 + z * .40), y: rnd(), z, r: .13 + .05 * rnd(), c: rgb(COLOURS[i % COLOURS.length]), v: .035 + .05 * rnd(), p: rnd() * 6 }); }
  }
  /** another one. now: it is blown up right here instead of coming from below */
  say(text: string, colour: string, now = false) {
    const old = this.two[this.i]; if (old.n.list[0].on && !now) { old.go = true; old.v = 0; } this.i = 1 - this.i; const o = this.two[this.i], b = o.n.list[0]; ink(o.c, text); o.t.needsUpdate = true; b.c = colour; b.on = true; o.go = false; o.v = 0; o.y = now ? 0 : -5.2; b.fill = now ? .13 : 1; this.born = now ? this.T : -9;
  }
  pop() { const b = this.two[this.i].n.list[0]; if (!b.on) return; this.air.scraps.burst(b.at.clone(), R * 1.15, rgb(b.c), this.air.time); b.on = false; }
  /** it trembles a little with every word */
  speak() { this.talk = 1; }
  /** a push from a finger, to the side (-1 to 1) */
  push(x: number) { this.kick += x; }
  private p = 0; private q = 0;
  at(t: number, dt: number): Now {
    const A = this.air, n = still(), S = A.stage, H = S.cssH, W = S.cssW; this.T = t; this.home.light(n, dt); n.palace = n.bunch = false; n.wind = .3; A.threads.list.length = 0; A.loose.list.length = 0; if (A.puffs) A.puffs.list.length = 0;
    this.fr ??= [...this.free]; const slow = 1 - Math.exp(-dt * 6); this.free.forEach((q, i) => { this.fr![i] += (q - this.fr![i]) * slow; }); const [top, low, left, right] = this.fr, px = Math.max(40, Math.min((H - top - low) / (2.95 * R), (W - left - right) / (2.5 * R))), a = (-13 * Math.PI) / 180, s0 = -((left + (W - right)) / 2 - W / 2) / px, c = (top + (H - low)) / 2 - H / 2, ex = [Math.cos(a), 0, Math.sin(a)], f = [Math.sin(a), 0, -Math.cos(a)];
    n.view = { az: -13, el: 3, x: s0 * ex[0], y: -.13 * R + c / px, z: s0 * ex[2], w: .01, h: (H / px) * (W / H < .9 ? .90 : .92), fov: 36, room: 0, roll: 0 };
    // a push swings out slowly
    this.q += (-26 * this.p - 2.6 * this.q + this.kick / Math.max(dt, .001) * .9) * dt; this.p += this.q * dt; this.kick = 0; this.talk *= Math.exp(-dt * 3.2);
    this.two.forEach((o, i) => {
      const b = o.n.list[0], mine = i === this.i; if (b.on) {
        if (o.go) { o.v += 9 * dt; o.y += o.v * dt; if (o.y > 5) { b.on = false; o.go = false; } } else { o.v += (-34 * o.y - 9.5 * o.v) * dt; o.y += o.v * dt; }
        if (mine && b.fill < 1) b.fill = Math.min(1, .13 + .87 * Math.min(1, (t - this.born) / .42) ** .8); const w = mine ? this.p * .22 : 0, z = this.talk * (mine ? 1 : 0); b.r = R * (1 + .022 * z * Math.sin(t * 34)); b.up.set((w + .035 * Math.sin(t * .9 + i) + .02 * z * Math.sin(t * 27)) * ex[0], 1, (w + .035 * Math.sin(t * .9 + i)) * ex[2]); b.at.set((w * .5 + .03 * Math.sin(t * .7 + i)) * R * ex[0], (o.y + .03 * Math.sin(t * 1.3 + i)) * R, (w * .5 + .03 * Math.sin(t * .7 + i)) * R * ex[2]); b.turn = -a + .05 * Math.sin(t * .6);
        if (mine) { const neck = new Vector3(0, -1.47, 0).applyMatrix4(Nears.matrix(b)); this.thread.a.copy(neck); this.thread.b.set(neck.x - b.up.x * R * 1.6 - .012 * Math.sin(t), neck.y - R * 3, neck.z); this.thread.sag = .010 * Math.sin(t * 1.4); A.threads.list.push(this.thread); }
      } o.n.update();
    });
    for (const q of this.far) { const span = 1.2 + q.z * 1.5, y = ((q.y + (t * q.v) / span) % 1) * span - span / 2, x = q.x + .05 * Math.sin(t * .4 + q.p); A.loose.list.push({ x: x * ex[0] + f[0] * q.z, y, z: x * ex[2] + f[2] * q.z, r: q.r, c: q.c, ax: .10 * Math.sin(t * .6 + q.p), ay: 1, az: .05 }); } return n;
  }
  close() { for (const o of this.two) { this.air.scene.remove(o.n.mesh); o.n.mesh.geometry.dispose(); o.t.dispose(); } this.air.threads.list.length = 0; this.air.loose.list.length = 0; this.air.threads.update(); this.air.loose.update(); }
}
