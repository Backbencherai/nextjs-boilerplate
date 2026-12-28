import { Vector3 } from "three";
import { shown, type Fall } from "../content";
import { light } from "../engine/light";
import { tex } from "../engine/tex";
import { forTiles, ratio } from "../photos";
import type { Air } from "../story/air";
import { above, between, Look, type Box } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { cloth, DYE, type Weave } from "../world/cloth";
import { face } from "../world/slab";
import { LONG } from "../world/table";
import { Tiles, type Tile } from "../world/tiles";
import { DX, DZ } from "./carpet";

/* Five cloths of standing tiles. A wave goes through each of them, and what is left is a photograph. Between them runs a
   single row that carries the news from one to the next. */
const WEAVES: Weave[] = [{ c: ["yellow", "red", "green", "ivory"], kind: "diamond" }, { c: ["blue", "yellow", "red", "ivory"], kind: "bird" }, { c: ["pink", "ivory", "blue", "ivory"], kind: "chevron" }, { c: ["green", "ivory", "yellow", "ivory"], kind: "flower" }, { c: ["red", "yellow", "ivory", "ivory"], kind: "check" }, { c: ["violet", "yellow", "pink", "ivory"], kind: "heart" }];
type One = Fall & { tiles: Tiles; x: number; z: number; hw: number; hl: number; last: number; from: Vector3; to: Vector3; ready: boolean };
const RUN: [number, number] = [.20, .60], HEAD = .366;
export type Side = "below" | "left" | "right";
export class Fields {
  readonly list: One[] = []; readonly thread: Tiles; private marks: number[] = [0]; private a = new Look(); private b = new Look(); /** where the photo is on the screen now, and where its words go */ area: Box | null = null; side: Side = "below"; readonly end: number; i = 0; q = 0;
  constructor(readonly air: Air, start: Vector3) {
    /* before a wide one there is more salt: on a tall screen its words stand below it, and what came before must be out of the picture by then */ const many = light ? 2300 : 3500, room = (id: string | undefined, a: number, b: number) => (id && ratio(id) > 1 ? b : a); let z = start.z - room(shown[0]?.id, 2.5, 3.5); const row: Tile[] = []; let from = start.clone();
    shown.forEach((f, i) => {
      const r = ratio(f.id), W = Math.round(Math.sqrt(many * r * DZ / DX)), L = Math.round(many / W), hw = W * DX / 2, hl = L * DZ / 2, b = this.list[i - 1], x = /* the row goes straight up along both of them */ b?.how === "down" ? b.x - b.hw + hw : (i % 2 ? .28 : -.28) + (i === 0 ? start.x * .5 : 0); z -= hl; const t = new Tiles(W * L, .01, air.grain), w = WEAVES[i % WEAVES.length], pat = face(cloth(W, L, w)); pat.generateMipmaps = false; pat.minFilter = pat.magFilter = 1003 as typeof pat.magFilter; t.u.uPat.value = pat; t.u.uPicBox.value.set(0, 0, hw, hl); t.u.uClear.value = .45;
      const rnd = (n: number) => ((n * 7919) % 1009) / 1009; let last = 0; t.fill(W * L, (n) => {
        const c = n % W, j = Math.floor(n / W), px = (c - (W - 1) / 2) * DX, pz = -(j - (L - 1) / 2) * DZ, u = c / (W - 1), v = j / (L - 1); let a = -Math.PI / 2, at = 0;
        if (f.how === "up") at = j + 9 * u + 5 * Math.sin(u * 6.3); else if (f.how === "right") { a = 0; at = c + 11 * Math.abs(v - .5) * 2; } else if (f.how === "left") { a = Math.PI; at = W - 1 - c + 11 * Math.abs(v - .5) * 2; } else if (f.how === "down") { a = Math.PI / 2; at = L - 1 - j + 10 * (1 - u); } else at = j + u * W * .62;
        at += .7 * rnd(n + 5) + .8 * Math.sin((f.how === "right" || f.how === "left" ? j : c) * 1.3); last = Math.max(last, at); return { x: px, z: pz, a, at, u: (c + .5) / W, v: (j + .5) / L };
      });
      // where the news comes in, and where it leaves: always at the sides, so that nothing ever lies where the words are
      const P = (sx: number, sz: number) => new Vector3(x + sx * hw, 0, z + sz * hl), [to, out] = f.how === "right" ? [P(-1, 0), P(1, -.84)] : f.how === "left" ? [P(1, 0), P(-1, -.84)] : f.how === "down" ? [P(1, -1), P(-1, 1)] : [P(-1, 1), P(1, -1)]; t.move(x, z); t.visible = false; air.scene.add(t.mesh);
      // the lane runs beside both photos. From the road the row goes over to it at once, long before the place where the first words are
      const side = Math.sign(to.x - x), lane = b ? Math.max(side * b.x + b.hw, side * x + hw) + .30 : side * x + hw + .30, way: [number, number][] = b ? [[from.x, from.z], [side * lane, from.z - .22], ...(b.how === "down" ? [[side * lane, b.z] as [number, number]] : []), [side * lane, mix(b.z - b.hl, z + hl, .5)]] : [[from.x, from.z], [mix(from.x, side * lane, .30), from.z - .32], [side * lane, from.z - 1.12]]; if (f.how === "down") way.push([side * lane, z], [side * (lane - .06), z - hl - .12], [to.x, to.z - .02]); else way.push([side * lane, to.z + .22], [to.x, to.z]);
      const at = (k: number) => { const n = way.length - 1, q = Math.min(n - 1e-6, k * n), i = Math.floor(q), f = q - i, g = (j: number) => way[Math.max(0, Math.min(n, j))], [A, B, C, D] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map((e) => .5 * (2 * B[e] + (C[e] - A[e]) * f + (2 * A[e] - 5 * B[e] + 4 * C[e] - D[e]) * f * f + (3 * B[e] - A[e] - 3 * C[e] + D[e]) * f * f * f)); }; const base = this.marks[i]; let len = 0, [ox, oz] = at(0), next = .035, n = 0; for (let k = .0004; k <= 1; k += .0004) { const [qx, qz] = at(k), d = Math.hypot(qx - ox, qz - oz); len += d; if (len >= next) { row.push({ x: qx, z: qz, a: Math.atan2(qz - oz, qx - ox), at: base + n, u: (n % 6 + .5) / 6, v: .5 }); n++; next += .026; } ox = qx; oz = qz; } this.marks.push(base + n + LONG);
      this.list.push({ ...f, tiles: t, x, z, hw, hl, last: last + LONG * .6, from: to, to: out, ready: false }); from = out; z -= hl + room(shown[i + 1]?.id, 1.45, 3.2);
    }); this.end = z;
    this.thread = new Tiles(row.length, .01, air.grain); this.thread.fill(row.length, (i) => row[i]); const c = document.createElement("canvas"); c.width = 6; c.height = 1; const g = c.getContext("2d")!; [DYE.ivory, DYE.red, DYE.yellow, DYE.green, DYE.pink, DYE.blue].forEach((q, i) => { g.fillStyle = q; g.fillRect(i, 0, 1, 1); }); const pat = face(c); pat.generateMipmaps = false; pat.minFilter = pat.magFilter = 1003 as typeof pat.magFilter; this.thread.u.uPat.value = pat; this.thread.visible = false; air.scene.add(this.thread.mesh);
  }
  /** the photographs, one after another */
  async load(rest: () => Promise<void>) { for (const f of this.list) { const t = await tex(forTiles(f.id), { mips: true, sharp: 6, ...(light ? { wide: 700 } : {}) }); this.air.stage.gl.initTexture(t); f.tiles.u.uPic.value = t; f.tiles.u.uPicK.value = 1; f.ready = true; await rest(); } }
  show(on: boolean) { if (!on) { for (const f of this.list) f.tiles.visible = false; this.thread.visible = false; this.area = null; } }
  /** where a photo goes, and where its words */
  private box(i: number, aspect: number): [Box, Side] { const f = this.list[i], r = f.hw / f.hl, left = i % 2 === 0; if (aspect < .8) return [[.07, .105, .93, r > 1 ? .56 : .715], "below"]; if (aspect < 1.12) return [[.14, .10, .86, .74], "below"]; const w = r > 1 ? .465 : .44; return [left ? [.07, .12, .07 + w, .88] : [.93 - w, .12, .93, .88], left ? "right" : "left"]; }
  private view(i: number, l: Look, aspect: number, el: number, near = 1) { const f = this.list[i], [b, side] = this.box(i, aspect), d = above(l, aspect, f.x, f.z, f.hw, f.hl, b, el, 30); if (near !== 1) { l.shot.at.lerp(l.shot.to, 1 - near); l.focus = d * near; } l.soft = 0; l.sway = .10; l.deep = 24; l.reach = l.wide = Math.max(1.6, Math.hypot(f.hw, f.hl) * 1.25); return side; }
  /** p: 0 to the number of photos; before: how the act before it ended */
  at(p: number, l: Look, aspect: number, before: Look, dt = 0) {
    const n = this.list.length, i = (this.i = Math.min(n - 1, Math.floor(p))), q = (this.q = clamp(p - i)), f = this.list[i], low = f.how === "down" ? 50 : 40;
    this.list.forEach((o, k) => { const on = o.ready && Math.abs(k - p + .5) < 1.7; o.tiles.visible = on; if (on) { const x = clamp((p - k - RUN[0]) / (RUN[1] - RUN[0])), v = p - k <= RUN[0] ? -1 : mix(0, o.last, x * (1.15 - .15 * x)); o.tiles.u.uWave.value = v; if (this.re && this.re.i === k) { const r = this.re; r.t += dt; const up = clamp(r.t / .55), w = clamp((r.t - .75) / 1.9); o.tiles.u.uWave.value = up < 1 ? mix(v, -1, up * up * (3 - 2 * up)) : mix(-1, o.last, w); if (w >= 1 || x < 1) this.re = null; } } }); this.thread.visible = true;
    // the news travels: from the middle of one act to the beginning of the next
    const m = Math.floor(p + 1 - RUN[1]), k = m ? clamp((p + 1 - RUN[1] - m) / (1 - RUN[1] + RUN[0])) : HEAD + (1 - HEAD) * clamp(p / RUN[0]); this.thread.u.uWave.value = m < 0 ? -1 : m >= n ? this.marks[n] : mix(this.marks[m], this.marks[m + 1], k);
    const here = this.a, there = this.b, go = smooth(0, .27, q); if (q < .27) { const side = this.view(i, there.clean(), aspect, low, .92); if (i === 0) between(l, before, there, go); else { this.view(i - 1, here.clean(), aspect, 87, .97); between(l, here, there, go); } const up = Math.sin(go * Math.PI) * .10; l.shot.at.y += up; this.side = go < .5 && i ? this.box(i - 1, aspect)[1] : side; }
    else { const k2 = smooth(.27, .62, q); this.side = this.view(i, l, aspect, mix(low, 87, k2), mix(.92, 1, k2) * mix(1, .97, smooth(.62, 1, q))); }
    this.area = q > .5 ? this.rect(i, aspect, l) : q < .12 && i ? this.rect(i - 1, aspect, l) : null;
  }
  private re: { i: number; t: number } | null = null;
  /** the photo she looks at stands up and falls into place once more */
  again() { if (this.re || !this.area) return false; const i = this.q > .5 ? this.i : this.i - 1; if (i < 0) return false; this.re = { i, t: 0 }; return true; }
  /** the first one can already be seen from the road. w: how far the news has got from there, 0 to 1. The rest of the row falls when she is on her way to the photo */
  wait(w: number) { const f = this.list[0]; f.tiles.visible = f.ready; f.tiles.u.uWave.value = -1; this.thread.visible = true; this.thread.u.uWave.value = w > 0 ? this.marks[1] * HEAD * w : -1; }
  /** how far all of them are: one for every photo */
  get done() { const w = (f: One) => clamp(f.tiles.u.uWave.value / f.last), k = this.i; return k + w(this.list[k]); }
  /** the photo as it lies on the screen */
  private rect(i: number, aspect: number, l: Look): Box { const f = this.list[i], s = l.shot, d = s.at.distanceTo(s.to), t = Math.tan((s.fov * Math.PI) / 360), w = f.hw / (d * t * aspect), h = f.hl / (d * t), x = s.shiftX + (f.x - s.to.x) / (d * t * aspect), y = s.shiftY - (f.z - s.to.z) / (d * t); return [(x - w + 1) / 2, (1 - y - h) / 2, (x + w + 1) / 2, (1 - y + h) / 2]; }
}
