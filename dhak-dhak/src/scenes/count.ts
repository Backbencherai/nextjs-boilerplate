import { Vector3, type Texture } from "three";
import { Rig } from "../engine/rig";
import type { Stage } from "../engine/stage";
import { aside, fit, lift, tallness, type View } from "../film/act";
import { look, type Answer } from "../film/finger";
import { ease, line, track } from "../film/track";
import { LANGUAGES } from "../lib/languages";
import { bent } from "../shape/pins";
import { after, clamp, mix, place, smooth, turn } from "../shape/kit";
import type { Model } from "../shape/pack";
import { Room, TABLE, type Hall } from "./room";
import { digits } from "./strip";
import type { Place } from "../home/gallery";
import { into } from "../home/place";
import { COMB, DRUM } from "../shape/drum-size";

/* Chamber one, ruby. It counts. */
export const TOTAL = 22000;
const TURN = line([[0, 0], [.10, .5], [.34, 2.6], [.52, 5.2], [.72, 9.2], [1, 11]]);
export class Count extends Room {
  private rig: Rig; private strip: Texture; /** which word she has touched, when, and which tooth it rings */ private word = { row: 0, col: 0, t: -99, tooth: -1 }; private more = 0; private shown = 0; private was = 0;
  constructor(stage: Stage, o: Hall & { drum: Model; words: Texture }) {
    super(stage, o, { gain: .62, env: 1.0, lamps: .6, pale: .45, key: .7, keyAt: [-1.7, 3.2, 2.7], foot: [.80, .52, .10, .85] }); this.now = { time: 0, door: 0, turn: 0, count: 0 };
    this.rig = new Rig(o.drum); this.rig.parts.forEach((p, i) => { this.rig.set(i, (p.rest = after(place(0, TABLE, 0), p.rest))); }); const u = this.light.u; u.uWords.value = o.words; u.uWordsOn.value = 1; u.uWordsAt.value.set(1, 1, 0, 0); this.strip = digits(); u.uPrint.value = this.strip; this.stand(this.rig); this.look = { ...this.look, exposure: 1.0 };
  }
  protected moment(p: number, t: number): View {
    const n = this.now, a = this.stage.aspect; n.time = t; n.turn = TURN(p) + t * .06; const dt = clamp(t - this.was, 0, .1); this.was = t; this.shown += (this.more - this.shown) * (1 - Math.exp(-dt * 7)); if (this.more - this.shown < .01) this.shown = this.more; n.count = Math.round((TOTAL * ease.both((p - .36) / .36) + this.shown) * 50) / 50; const w = this.word, q = t - w.t; this.light.u.uPick.value.set((w.col + .5) / 3, 1 - (w.row + .5) / DRUM.rows, q >= 0 && q < 5 ? 3.4 * Math.exp(-q * .9) * smooth(5, 3.6, q) : 0, 1); n.door = ease.both((p - .80) / .12);
    const [x, y, z, tx, ty, tz, wide, far, least] = this.path(p); return { at: new Vector3(x, y, z), to: new Vector3(tx, ty, tz), fov: fit(wide, far, a, least), shiftX: aside(p, a), shiftY: lift(a) };
  }
  /** the word under her finger. Every touch is one more time */
  tap(x: number, y: number, p: number, t: number): Answer | null {
    if (p > .86) return null; const { at, d } = look(this.cam, x, y), oy = at[1] - TABLE - DRUM.y, a = d[1] * d[1] + d[2] * d[2], b = oy * d[1] + at[2] * d[2], q = b * b - a * (oy * oy + at[2] * at[2] - DRUM.r ** 2); this.more++; const play: Answer["play"] = [["pluck", 1.3], ["digit", 1, .05]]; if (q <= 0) return { play };
    const k = (-b - Math.sqrt(q)) / a, X = at[0] + d[0] * k; if (k <= 0 || Math.abs(X) > DRUM.len / 2) return { play }; const f = (((Math.atan2(oy + d[1] * k, at[2] + d[2] * k) - this.now.turn) / (Math.PI * 2)) % 1 + 1) % 1, row = Math.floor(DRUM.rows * (1 - f)) % DRUM.rows, col = clamp(Math.floor((X / DRUM.len + .5) * 3), 0, 2);
    this.word = { row, col, t, tooth: clamp(Math.floor((X / (DRUM.len - .06) + .5) * COMB), 0, COMB - 1) }; const l = LANGUAGES[row * 3 + col]; return { play, told: l && { text: l.text, sub: l.lang } };
  }
  private made = -1; private way: (p: number) => number[] = () => [];
  private path(p: number) {
    const a = this.stage.aspect; if (a !== this.made) { this.made = a; const h = tallness(a), d = mix(2.75, 3.15, h); this.way = track([[-.1, 0, -.02, 4.6, 0, -.02, 1, 0, 1, 60], [0, 0, -.02, 4.3, 0, -.02, 0, 0, 1, 60], [.17, -.20, -.42, 1.80, .02, -.80, 0, .2, 1.8, 52], [.34, .12, -.50, 1.48, 0, -.84, 0, .3, 1.5, 50], [.54, .05, -.12, d, 0, -.66, 0, 1.34, d, 40], [.74, -.05, .05, d - .12, 0, -.60, 0, 1.34, d, 40], [.88, 0, .16, 1.5, 0, -.05, -3.9, .2, 1.6, 54], [1, 0, -.02, -3.93, 0, -.02, -8, 0, 1, 60], [1.1, 0, -.02, -5.2, 0, -.02, -9, 0, 1, 60]]); }
    return this.way(p);
  }
  update() {
    super.update(); const { turn: a, count } = this.now, r = this.rig;
    r.parts.forEach((p, i) => {
      if (p.tag === "drum") r.set(i, after(p.rest, turn([1, 0, 0], -a))); else if (p.tag === "gear") r.set(i, after(p.rest, turn([0, 0, 1], p.spin * a))); else if (p.tag === "crank") r.set(i, after(p.rest, turn([0, 0, 1], -a)));
      else if (p.tag === "tooth") { const t = bent(p.n, a), e = this.now.time - this.word.t, w = (t.free < 0 ? t.up * .055 : .05 * Math.exp(-t.free * 26) * Math.cos(t.free * 420)) + (p.n === this.word.tooth && e >= 0 && e < 2 ? .075 * Math.exp(-e * 3.4) * Math.cos(e * 80) : 0); r.set(i, after(p.rest, turn([1, 0, 0], w))); }
      else if (p.tag === "digit") { // a wheel only moves on while the one on its right goes from nine to zero
        const unit = 10 ** (4 - p.n), v = Math.floor(count / unit), low = count % unit, on = unit === 1 ? low % 1 : clamp((low - unit + 1) / 1); r.set(i, after(p.rest, turn([1, 0, 0], ((v % 10) + on * on * (3 - 2 * on)) * Math.PI / 5))); }
    }); r.done();
  }
  /** at home: the drum from close up. row and col may lie between two words, lit: how much the nearest one glows, n: what the wheels show */
  near(row: number, col: number, lit: number, t: number, R: Place, whole: boolean, n: number, sway = 0) {
    const now = this.now, up = .30, d = whole ? 2.5 : 1.75; Object.assign(now, { time: t, door: 0, turn: up - (1 - (row + .5) / DRUM.rows) * Math.PI * 2, count: n }); this.window.show(null); this.update();
    const x = ((col - 1) * DRUM.len) / 3 * (whole ? .22 : 1), y = TABLE + DRUM.y, s = Math.sin(up), c = Math.cos(up), v = into(this.stage, R, whole ? 1.74 : .52, whole ? 1.06 : .50, d); this.shoot({ at: new Vector3(x + sway, y + s * (DRUM.r + d), c * (DRUM.r + d)), to: new Vector3(x, y + s * DRUM.r, c * DRUM.r), fov: v.fov, shiftX: v.shiftX, shiftY: v.shiftY, sharp: d, lens: .75 });
    const k = ((Math.round(row) % DRUM.rows) + DRUM.rows) % DRUM.rows; this.light.u.uPick.value.set((Math.round(col) + .5) / 3, 1 - (k + .5) / DRUM.rows, lit, 0); return this;
  }
  /** the film gets it back */
  plain() { this.light.u.uPick.value.z = 0; }
  dispose() { super.dispose(); this.strip.dispose(); }
}
export { smooth };
