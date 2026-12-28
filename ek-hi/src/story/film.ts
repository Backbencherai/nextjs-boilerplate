import { Vector3 } from "three";
import { Carpet } from "../act/carpet";
import { Fields, type Side } from "../act/fields";
import { Garba } from "../act/garba";
import { Last } from "../act/last";
import { Link } from "../act/link";
import { Name } from "../act/name";
import { LEAN, Pair } from "../act/pair";
import { Road } from "../act/road";
import { MANY, type Leg } from "../content";
import { LANGUAGES } from "../lib/languages";
import type { Air } from "./air";
import type { Answer } from "./finger";
import { ray } from "./finger";
import { above, between, dive, Look, type Box } from "./look";
import { clamp, ease, mix, smooth } from "./track";

/* The whole way, from the first word on the salt to the two tiles that hold each other. Seven pieces, measured in screens:
   scrolling moves the eye, and a day goes by with it. */
export const LEGS: { id: Leg; len: number; /** how fast it goes on by itself, screens per second */ pace: number }[] = [
  { id: "title", len: 2.6, pace: .30 }, { id: "road", len: 5.6, pace: .34 }, { id: "photos", len: 8.5, pace: .27 }, { id: "name", len: 3.6, pace: .27 }, { id: "garba", len: 4.6, pace: .27 }, { id: "last", len: 8.7, pace: .30 }, { id: "held", len: 3.2, pace: .30 },
];
export const START: number[] = []; export let TOTAL = 0; for (const l of LEGS) { START.push(TOTAL); TOTAL += l.len; }
export const leg = (id: Leg) => LEGS.findIndex((l) => l.id === id);
/** the last piece takes a deep breath before its end, while two words stand there: the eye hardly rises, then it goes up to the whole picture. p: how far she has scrolled in it, gives how far everything is */
export function breath(p: number) { const b = .924 + (p - .786) * .187, a = p < .85 ? p * 1.1757 : 1 - (1 - p) * .667, d = Math.sqrt((a - b) ** 2 + 2e-5); return clamp((a + b + (p < .85 ? -d : d)) / 2); }
/** what the little sign at the top counts */
export type Tag = { n: number; of?: number; unit: string };
/** where the words stand: under the picture, over it, beside it, or below on the left when the screen is wide */
export type Place = Side | "above" | "corner";
/** the far edge of the first carpet: from here the news goes on */
const EDGE = -2.86, ROAD = EDGE - 1.02;
/** the title: from when to when the wave runs, and when everything lies (seconds) */
export const WAVE = [2.25, 5.5], OPEN = 6.5;
/** a phone with little height, or one whose browser keeps its bars: 0 no, 1 yes. The words need the same room there, so the picture makes some */
export const short = (aspect: number) => (aspect < 1.12 ? clamp((aspect - .47) / .09) : 0);
/** where the two of them stand on the screen when the film is over */
export const pairBox = (aspect: number): Box => (aspect < .8 ? [.045, .16, .955, .70] : aspect < 1.12 ? [.12, .12, .88, .74] : [.20, .10, .80, .78]);
export class Film {
  readonly carpet: Carpet; link?: Link; road?: Road; fields?: Fields; name?: Name; garba?: Garba; last?: Last; pair?: Pair;
  /** so many pieces of the way are ready */ far = 0; /** a photo is here on the screen, nothing may lie on it */ area: Box | null = null; place: Place = "below"; tag: Tag | null = null; /** how many tiles fall in a second right now, 0 to 1 */ rattle = 0;
  private a = new Look(); private b = new Look(); private c = new Look(); private was = 0;
  constructor(readonly air: Air) { this.carpet = new Carpet(air); }
  /** the title, as soon as there is a moment; everything else while she is already looking. rest: what to wait for between two pieces */
  async begin(rest: () => Promise<void>) { const A = this.air; this.carpet.lay(A.stage.aspect, "title"); await rest(); this.link = new Link(A, EDGE, ROAD); this.road = new Road(A, ROAD); this.far = 1; await rest(); }
  async load(rest: () => Promise<void>) {
    const A = this.air; void A.hour("day"); this.far = 2; const f = new Fields(A, this.road!.end); this.fields = f; await rest(); await f.load(rest); this.far = 3; void A.hour("sunset"); const z = f.end - 12.4; this.name = new Name(A, 0, z); await rest(); await Promise.all([A.hour("sunset"), A.hour("dusk")]); this.far = 4;
    const g = new Garba(A, 0, z - 8.9); this.garba = g; await rest(); await g.load(); await A.hour("night"); await rest(); this.far = 5; const l = new Last(A, this.carpet, 0, z - 8.9 - 16.6); this.last = l; await l.load(A.stage.aspect); await rest(); this.pair = new Pair(A, 0, l.z - 19); await rest(); this.far = LEGS.length;
  }
  /** only what the rooms need. For looking at them while they are being built */
  async some(rest: () => Promise<void>) { this.road = new Road(this.air, ROAD); await rest(); this.pair = new Pair(this.air, 0, -60); await rest(); this.far = LEGS.length; }
  /** nothing of all this is to be seen */
  hide() { this.carpet.visible = false; this.link?.show(false); if (this.road) this.road.tiles.visible = false; this.fields?.show(false); this.name?.show(false); this.garba?.show(false); this.last?.show(false); this.pair?.show(false); this.area = null; this.tag = null; this.rattle = 0; }
  /** the carpet with the name of all this on it. up: how steeply one looks down; near: 1 as it should be */
  title(l: Look, aspect: number, el = 84, near = 1) { const c = this.carpet, z = EDGE + c.half.y; c.lay(aspect, "title"); c.tiles.move(0, z); c.tiles.u.uNot.value = -1; const box: Box = aspect < .8 ? [.055, .085, .945, Math.min(.745, 1 - (innerHeight < 700 ? 192 : innerWidth < 700 ? 211 : 309) / innerHeight)] : aspect < 1.12 ? [.16, .06, .84, .70] : [.15, .07, .85, .68]; above(l, aspect, 0, z, c.half.x, c.half.y, box, el, 30); if (near !== 1) { const s = l.shot; s.at.lerp(s.to, 1 - near); l.focus *= near; } l.soft = 0; l.sway = .08; }
  /** the white is over. Tiles rain down and stand, a wave runs through them and writes the name of all this. q: seconds; after OPEN it is the same picture as at the beginning of the way */
  open(q: number, l: Look, aspect: number, dt: number): Look {
    const c = this.carpet, k = clamp((q - WAVE[0]) / (WAVE[1] - WAVE[0])), e = ease.both(q / (OPEN - .3)); l.clean(); this.title(l, aspect, mix(58, 84, e), mix(.74, 1, e)); c.visible = true; c.tiles.u.uSet.value = q; c.tiles.u.uWave.value = q < WAVE[0] ? -1 : mix(0, c.last + 9, k * (1.10 - .10 * k)); if (this.road) this.road.tiles.visible = false; const n = this.link; if (n) { n.show(q > 1.2); n.wave = 0; }
    l.a = l.b = "dawn"; l.sun = [0, 9.5]; l.air = .5; l.white = 1 - smooth(.05, 1.0, q); this.place = "below"; this.tag = null; this.area = null; const run = k > 0 && k < 1 ? Math.sin(Math.PI * Math.min(1, k * 1.05 + .10)) ** .5 : 0; this.rattle += (run - this.rattle) * (1 - Math.exp(-dt * 14)); return l;
  }
  /** p: 0 to 1 within this piece; t: the clock; dt: since the last picture */
  at(i: number, p: number, dt: number): Look {
    const l = this.c.clean(), A = this.air, aspect = A.stage.aspect, id = LEGS[i].id, c = this.carpet, on = (k: Leg) => k === id, f2 = A.ground.u.uFeet2.value; for (const f of f2) f.y = 0; this.area = null; this.tag = null; this.place = "below"; let run = 0;
    // who is on the stage
    const early = i <= 1, final = i >= 5; if (!final) this.last?.show(false); else this.last?.show(on("last") || p < .5); if (early) { const show = on("title") || p < .3; c.visible = show; if (show && !on("title")) { c.lay(aspect, "title"); c.tiles.move(0, EDGE + c.half.y); c.tiles.u.uNot.value = -1; } c.tiles.u.uSet.value = 99; c.tiles.u.uWave.value = this.again ?? c.last + 9; } else if (!final) c.visible = false;
    this.link?.show(early && (on("title") || p < .4)); if (this.road) this.road.tiles.visible = i <= 1 || (on("photos") && p < .16); if (!on("photos") && !(on("name") && p < .3)) this.fields?.show(false); this.name?.show(on("name") || (on("garba") && p < .12) || (on("photos") && p > .97)); this.garba?.show(on("garba") || (on("name") && p > .62) || (on("last") && p < .14)); this.pair?.show(on("held") || (on("last") && p < .2 ? false : on("last"))); l.air = .5;
    if (on("title")) {
      this.place = p > .34 ? "above" : "below"; const down = smooth(.16, .62, p), go = smooth(.56, 1, p), T = this.a.clean(), B = this.b.clean(); this.title(T, aspect, mix(84, 76, down)); T.soft = 0; const s = B.shot, z = EDGE + c.half.y; s.at.set(.05, .34, mix(z, EDGE, .10) + .9); s.to.set(0, .0, EDGE - .5); s.fov = 42; s.shiftY = -.11 * short(aspect); B.soft = .42; B.blur = .034; B.focus = 1.5; B.mid.set(0, 0, EDGE + 1); B.reach = B.wide = 2.4; B.sway = .1; dive(l, T, B, down); if (go > 0 && this.road) { const M = this.a.clean(), R = this.b.clean(); between(M, l, l, 0); this.road.at(0, R, aspect); R.shot.shiftY -= .30 * short(aspect) * (1 - smooth(.80, 1, p)); between(l, M, R, go); } l.near();
      l.a = "dawn"; l.b = "day"; l.t = smooth(.22, .92, p); l.sun = l.t <= 0 ? [0, 9.5] : null; if (this.link) { const k = clamp((p - .50) / .49); this.link.wave = k; run = this.moving(k * 40, dt, 30); } if (this.road) this.road.tiles.u.uWave.value = -2;
    } else if (on("road")) {
      this.place = "corner"; this.road!.at(p, l, aspect); if (this.link) this.link.wave = 1; l.a = l.b = "day"; const n = Math.max(0, Math.min(LANGUAGES.length, Math.round(this.road!.n))); this.tag = { n, unit: "of 117 languages" }; run = this.moving(this.road!.n, dt, 26) * .5; if (this.fields && p > .8) this.fields.wait((p - .965) / .035);
    } else if (on("photos")) {
      const F = this.fields!, q = p * F.list.length, B = this.b.clean(); this.road!.at(1, B, aspect); const k = smooth(2.1, 4.8, q); F.at(q, l, aspect, B, dt); this.area = F.area; this.place = F.side; l.a = "day"; l.b = "sunset"; l.t = k; l.sun = [mix(-115, 0, k), mix(40, 30, k)]; run = this.moving(F.done, dt, 2.2);
    } else if (on("name")) {
      this.name!.at(p, l, aspect, short(aspect)); if (p < .16) { const m = this.a.clean(), q = this.b.clean(); between(m, l, l, 0); this.fields!.at(this.fields!.list.length - 1e-4, q, aspect, q, dt); l.a = l.b = "sunset"; const k = smooth(0, .16, p); between(l, q, m, k); l.shot.at.y += Math.sin(k * Math.PI) * .6; l.near(); this.area = p < .03 ? this.fields!.area : null; } this.place = "above";
    } else if (on("garba")) {
      const G = this.garba!; if (aspect >= 1.12) this.place = "right"; G.at(p, l, aspect); if (p < .10) { const m = this.a.clean(), q = this.b.clean(); between(m, l, l, 0); this.name!.at(1, q, aspect); between(l, q, m, smooth(0, .10, p)); l.near(); } this.area = G.area; const n = Math.round(G.lit * G.rings.count); if (p > .17 && p < .80) this.tag = { n, unit: "lamps" }; run = this.moving(G.lit * 10, dt, 3.4) * .55;
    } else if (on("last")) {
      const L = this.last!, w = p; p = breath(p); this.place = (w > .47 && w < .64) || w > .787 ? "above" : "below"; this.pair!.k = 0; this.pair!.fire = 0; this.pair!.at(dt); L.at(p, l, aspect, dt); if (p < .10) { const m = this.a.clean(), q = this.b.clean(); between(m, l, l, 0); this.garba!.at(1, q, aspect); between(l, q, m, smooth(0, .10, p)); l.near(); this.area = p < .02 ? this.garba!.area : null; } else this.area = L.area; if (p > .16) this.tag = { n: L.count, unit: "of 22,000" }; run = this.moving(L.count / 1000, dt, 9);
    } else {
      const L = this.last!, P = this.pair!, q = this.a.clean(), m = this.b.clean(); L.at(1, q, aspect, dt); const go = smooth(0, .36, p), fall = clamp((p - .44) / .15); P.k = fall < 1 ? fall * fall * (1.0 + .0 * fall) : 1; P.fire = smooth(.80, 1, p) * .0; P.at(dt); P.view(m, aspect, this.free(aspect), 0, 0, 1); between(l, q, m, go); l.near(); l.a = l.b = "dawn"; l.sun = [0, mix(9, 4.3, smooth(.05, .3, p))]; l.wet = 1.1 * smooth(.02, .30, p); l.glare = .42 * smooth(.42, .62, p); l.mirror = 1; l.air = .5; this.area = p < .03 ? L.area : null; this.tag = p < .1 ? { n: MANY, unit: "of 22,000" } : null; void LEAN;
    }
    this.rattle += (run - this.rattle) * (1 - Math.exp(-dt * 14)); return l;
  }
  /** where the two of them stand in the last picture: the same place as at home */
  free(aspect: number): Box { return pairBox(aspect); }
  /** the wave of the carpet runs once more, because she has touched it */ again: number | null = null;
  /** how fast something counts up, 0 to 1. Only forwards: nothing rattles when tiles stand up again */
  private moving(n: number, dt: number, full: number) { const v = Math.max(0, n - this.was) / Math.max(dt, .004) / full; this.was = n; return v > 40 ? 0 : clamp(v); }
  /** what a finger finds on the way. x, y: -1 to 1 */
  tap(x: number, y: number, i: number, p: number): Answer | null {
    const id = LEGS[i].id, q = ray(this.air.cam, x, y);
    if (id === "road" && this.road) { const k = this.road.under(q); if (k < 0) return null; const L = LANGUAGES[k]; return { play: [["hit", 6]], told: { text: L.text, sub: L.lang, say: k }, knows: true, shake: 8 }; }
    if (id === "photos" && this.fields && this.area) { const [a, b, c, d] = this.area, u = (x + 1) / 2, v = (1 - y) / 2; if (u > a && u < c && v > b && v < d && this.fields.again()) return { play: [["up", 1]], knows: true, shake: 10 }; return null; }
    if (id === "garba" && this.garba) { if (p < .2) return null; this.garba.flash(); return { play: [["dance", 1], ["dance", .8, .29]], knows: true, shake: [12, 60, 12] }; }
    if (id === "held" && this.pair && p > .62) { const k = this.pair.under(x, y); if (k < 0 || k > 1) return null; this.pair.push(k as 0 | 1); return { play: [["knock", 1]], shake: 14 }; }
    return null;
  }
}
void Vector3;
