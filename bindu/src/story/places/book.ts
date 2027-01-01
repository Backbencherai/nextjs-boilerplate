import { Vector3 } from "three";
import { main } from "../../content";
import { bitmap } from "../../engine/assets";
import { crop, photo, ratio } from "../../photos";
import { work } from "../../world/kit";
import { PRINT, Thing, drawn } from "../../world/things";
import { paper } from "../../world/mandala";
import { FEET, SHAPES, type Shape } from "../../world/toys";
import { LAC as L, type Piece } from "../../world/wood";
import { Place } from "../place";
import { ease, easeOut, mix, ramp, type Script } from "../script";
import { frame, type View } from "../view";

/* A fairy tale that has lost its full stop. */
const W = 34, H = 42, PX = 36;
/** how high a page lies, from the fold (0) to its edge (1) */
const hill = (u: number) => .95 + 4.1 * Math.pow(Math.max(0, u), .45) * Math.pow(Math.max(0, 1 - u), .9);
export const LINES = ["and they", "lived", "happily", "ever after"];
export class Book extends Place {
  private pages: Thing[] = []; private end = new Vector3(); private cover!: Thing;
  protected async make() {
    const { shared } = this.s.t, prof: [number, number][] = [[-W, .5], [W, .5]]; for (let i = 0; i <= 20; i++) { const u = 1 - i / 20; prof.push([u * W, hill(u) - .03]); } for (let i = 1; i <= 20; i++) { const u = i / 20; prof.push([-u * W, hill(u) - .03]); }
    const shape = work((w) => { w.box(W * 2 + 2.4, .5, H + 1.8, .12, 0); w.saw(prof, H, .02, 4, 4); }); this.cover = new Thing(shape, shared, [L.indigo, L.indigo, L.indigo], [26, 1.2], { frag: PRINT, more: { uPic: { value: null }, uSize: { value: [1, 1, 1, 0] } } });
    const pic = main.book, r = Math.min(1.53, ratio(pic)), im = await bitmap(`/photos/${pic}.webp`, false), ink = "#2b1d16"; const left = drawn(W * PX, H * PX, (g) => { g.scale(PX, PX); this.sheet(g); const w = r > 1.1 ? 27 : 18.6, h = w / r, x = (W - w) / 2 - .6, y = r > 1.1 ? 8.2 : 6.9, c = crop(pic, r); g.save(); g.shadowColor = "rgba(60,40,20,.25)"; g.fillStyle = "#fbf6ea"; g.fillRect(x - .5, y - .5, w + 1, h + 1); g.restore(); g.drawImage(im, c[0] * im.width, c[1] * im.height, c[2] * im.width, c[3] * im.height, x, y, w, h); g.fillStyle = ink; g.textAlign = "center"; g.font = "1.5px Mansalva"; g.fillText(photo(pic).note, W / 2 - .6, y + h + 3, W - 5); g.font = "1.1px Young"; g.fillText("the last page but one", W / 2 - .6, 4.4); }); im.close();
    const size = 5.15, x0 = 4.0, y0 = 11.4, step = 6.9; let ex = 0; const right = drawn(W * PX, H * PX, (g) => { g.scale(PX, PX); this.sheet(g); g.fillStyle = ink; g.font = `${size}px Young`; g.textBaseline = "alphabetic"; LINES.forEach((l, i) => g.fillText(l, x0, y0 + i * step)); ex = x0 + g.measureText(LINES[3]).width; });
    const put = (side: number, pic: typeof left) => { const s = work((w) => w.page((u, v) => { const x = side < 0 ? (u - 1) * W : u * W; return [x, hill(Math.abs(x) / W), (0.5 - v) * H]; }, 28, 4)), t = new Thing(s, shared, [8, 8, 8], null, { frag: PRINT, more: { uPic: { value: pic }, uSize: { value: [1, 1, 1, 0] } } }); return t; };
    this.pages = [put(-1, left), put(1, right)]; const X = ex + .95; this.end.copy(this.at(X, hill(X / W), -H / 2 + y0 + 3 * step - .55)); for (const t of [this.cover, ...this.pages]) { t.at.copy(this.o); t.put(); this.s.t.add(t); this.own(t); }
    // somebody is listening
    const who: [Shape, number, number, number, [number, number, number]][] = [["girl", 41, -9, 1.9, [L.pink, L.plum, L.coffee]], ["man", 45.5, -4.4, 1.75, [L.cream, L.orange, L.turmeric]], ["boy", 41.2, .6, 1.95, [L.sky, L.indigo, L.black]], ["lady", 46, 5.4, 1.7, [L.indigo, L.turmeric, L.black]], ["bird", 40.6, 8.6, 2.1, [L.lemon, L.orange, L.teal]], ["girl", -41, 2, -1.9, [L.turmeric, L.teal, L.black]], ["man", -44, -4, -1.7, [L.mint, L.indigo, L.pink]]];
    for (const k of new Set(who.map((q) => q[0]))) { const l = who.filter((q) => q[0] === k).map(([, x, z, a, c]): Piece => ({ x: this.o.x + x, z: this.o.z + z, turn: -a, s: 1.25, c, at: .2 + Math.abs(z) * .05, hop: 5, from: [this.o.x + x * 1.5, this.o.z + z + 6] })), m = this.s.t.lot(SHAPES[k](this.s.fine), l, FEET[k], { clock: this.clock }); this.own(m); }
  }
  private sheet(g: CanvasRenderingContext2D) { g.fillStyle = "#f3e8d2"; g.fillRect(0, 0, W, H); }
  papers(i: number) { this.s.t.floor.sheet(i, { x: this.o.x + 2, z: this.o.z - 3, w: 62, h: 40, turn: -.035, color: paper(L.mint), up: .07 }); }
  /** height of the page below this spot */
  private y(x: number) { return hill(Math.min(1, Math.abs(x - this.o.x) / W)); }
  private book = (v: View) => { frame(v, { mid: this.at(this.tall ? -15 : 0, 2, -1), w: this.tall ? 38 : 74, h: this.tall ? 34 : 46, pitch: .92, yaw: 0, top: this.tall ? .30 : .20, bottom: .1, fov: 30 }, this.s.aspect()); v.reach = 56; v.tall = 8; v.open = .35; };
  private word = (v: View) => { const k = this.tall; frame(v, { mid: this.end.clone().add(new Vector3(k ? -12.6 : 3.5, 0, k ? -7 : -6)), w: k ? 33 : 46, h: k ? 20 : 27, pitch: .86, yaw: -.10, top: k ? .30 : .24, bottom: .12, fov: 28 }, this.s.aspect()); v.sharp.copy(this.end); v.reach = 48; v.tall = 8; v.open = .55; };
  *play(): Script {
    const { p, crew, say, cue } = this.s, e = this.end; crew.go(this.book, 2.0);
    // over the picture, and along the sentence
    yield p.hop(this.o.x - 24, this.y(this.o.x - 24), this.o.z + 17, 4.5, .6); yield .35; const go = (x: number, z: number, T: number) => { const a = p.foot.clone(); return p.act(T, (k) => { const q = ease(k); p.foot.x = mix(a.x, x, q); p.foot.z = mix(a.z, z, q); p.foot.y = this.y(p.foot.x); }); };
    yield go(this.o.x - 9, this.o.z + 16.5, 1.0); say({ line: "As a full stop?" }); crew.go(this.word, 2.1); yield go(this.o.x + 5, this.o.z + 17.5, 1.1); yield go(e.x - 3.4, e.z + 5.2, .9);
    // it makes itself small
    const r = p.r; yield p.act(.55, (k) => { p.r = mix(r, .56, easeOut(k)); }); cue("small"); yield .1; yield p.hop(e.x, e.y, e.z, 3, .52); cue("full"); yield 1.5; say({ line: "Too final." }); yield .5; yield p.hop(e.x, e.y, e.z, .5, .22); yield p.hop(e.x, e.y, e.z, .7, .24); yield .5; yield p.act(.5, (k) => { p.r = mix(.56, r, 1 + 1.9 * (ramp(k, 0, 1) - 1) ** 3 + .9 * (ramp(k, 0, 1) - 1) ** 2); }); cue("big"); yield .6;
  }
  leave() { this.s.p.r = 1.1; }
}
