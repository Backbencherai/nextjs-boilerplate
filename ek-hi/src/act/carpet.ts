import { Vector2, type Texture } from "three";
import { light } from "../engine/light";
import type { Air } from "../story/air";
import { clamp } from "../story/track";
import { cloth, DYE, title, type Dyes, type Weave } from "../world/cloth";
import { face } from "../world/slab";
import { LONG } from "../world/table";
import { Tiles } from "../world/tiles";

/* Twenty-two thousand tiles, standing like a cloth: one for every "I love you". 100 by 220 on a phone, 200 by 110 on a wide
   screen. First they write what this place is called; at the end they are a photograph. */
export const DX = .0258, DZ = .026, ALL = 22000;
const A: Weave = { c: ["red", "green", "blue", "ivory"], kind: "diamond" }, B: Weave = { c: ["ivory", "red", "yellow", "ivory"], kind: "heart" };
export class Carpet {
  readonly tiles: Tiles; W = 0; L = 0; private pats: Record<string, { std: Texture; ttl?: Texture }> = {}; private mode = ""; last = 0; /** half as wide and half as long as all of it */ readonly half = new Vector2();
  constructor(readonly air: Air, private dyes: Dyes = DYE) { this.tiles = new Tiles(ALL, .01, air.grain); this.tiles.visible = false; air.scene.add(this.tiles.mesh); }
  /** how they stand: on a tall or a wide screen, for the title or for the photograph */
  lay(aspect: number, what: "title" | "photo", pic?: Texture | null, box?: [number, number]) {
    const wide = aspect > 1, key = `${wide}${what}`; if (key === this.mode && !(what === "photo" && this.tiles.u.uPic.value !== pic)) return; this.mode = key; const [W, L] = wide ? [200, 110] : what === "title" ? [100, 220] : [125, 176], t = this.tiles; t.u.uClear.value = .45; this.W = W; this.L = L; this.half.set(W * DX / 2, L * DZ / 2);
    const p = (this.pats[key] ??= (() => { const c = cloth(W, L, what === "title" ? A : B, this.dyes), std = face(c); std.generateMipmaps = false; std.minFilter = std.magFilter = 1003 as Texture["magFilter"]; return { std, ttl: what === "title" ? face(title(W, L, c, wide ? (light ? 7 : 10) : light ? 8 : 11, wide ? ["एक ही"] : ["एक", "ही"], "one hi")) : undefined }; })());
    t.u.uPat.value = p.std; t.u.uPic.value = what === "title" ? p.ttl! : pic ?? null; t.u.uPicK.value = 1; if (what === "title") t.u.uPicBox.value.set(0, -.018, W * DX / 2, L * DZ / 2); else if (box) t.u.uPicBox.value.set(0, -.018, box[0], box[1]);
    const rnd = (n: number) => ((n * 7919) % 1009) / 1009, bend = (x: number) => (1 - Math.cos(clamp(x, -1, 1) * Math.PI * .5)) * (wide ? 9 : 14); let last = 0;
    t.fill(W * L, (n) => { const i = n % W, j = Math.floor(n / W), x = (i - (W - 1) / 2) * DX, z = -(j - (L - 1) / 2) * DZ, at = j + bend((i - (W - 1) / 2) / (W / 2)) + .6 * Math.sin(i * .9) + .8 * rnd(i + 3); last = Math.max(last, at); return { x, z, a: -Math.PI / 2, at, u: (i + .5) / W, v: (j + .5) / L, set: .12 + 1.05 * Math.hypot(x / this.half.x, z / this.half.y) / 1.415 + .35 * rnd(n) }; }); this.last = last + LONG * .55;
  }
  /** other colours */
  dye(dyes: Dyes) { if (dyes === this.dyes) return; this.dyes = dyes; for (const p of Object.values(this.pats)) { p.std.dispose(); p.ttl?.dispose(); } this.pats = {}; this.mode = ""; }
  drop() { this.visible = false; for (const p of Object.values(this.pats)) { p.std.dispose(); p.ttl?.dispose(); } this.air.scene.remove(this.tiles.mesh); this.tiles.drop(); }
  /** how many of them have fallen */
  get fallen() { return Math.round(clamp(this.tiles.u.uWave.value / (this.last - LONG * .55)) * ALL); }
  set visible(v: boolean) { this.tiles.visible = v; }
}
