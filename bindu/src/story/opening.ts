import { Vector3 } from "three";
import { PAPERS, RIM, mandala } from "../world/mandala";
import type { Table } from "../world/world";
import type { Puppet } from "./puppet";
import { easeIn, easeOut, ease, mix, ramp, smooth, type Script } from "./script";
import { frame, type Crew, type View } from "./view";

/* How the world comes into being. A dot lies on a sheet of paper, and somebody builds a whole world around it. Everything is in time:
   112 beats a minute, and every piece that lands is a note. */
export const BEAT = 60 / 112, STEP = BEAT / 4;
/** when the ring starts to land next to the avenue, and how long it takes to close on the other side */
const RING: [number, number][] = [[.95, 2.1], [3.1, 1.5], [5.1, 1.5], [6.1, 1.9], [7.5, 2.0], [8.9, 2.0], [10.3, 2.1], [11.7, 2.1], [12.9, 2.1]];
export const when = (ring: number, off: number, luck: number) => { const [a, l] = RING[ring], t = a + (ring ? off : 1 - off) * l + (ring ? luck * .30 : 0); return Math.round(t / (STEP / 2)) * (STEP / 2); };
export const OUT = -(RIM + 6.5), /** everything stands */ BUILT = 15.2;
export type Words = { /** small, above */ over?: string; line: string; under?: string; big?: boolean };
export type Say = (w: Words | null) => void;
export type Cue = (name: string, k?: number, x?: number) => void;

/* The song that the world plays while it builds itself: whoever lands plays the next key that fits. Four chords, a bar each;
   every ring has its own place on the keyboard, and the heavy ones sit on the left. */
const CHORDS = [[2, 6, 9], [11, 2, 6], [7, 11, 2], [9, 1, 4], [2, 6, 9], [7, 11, 2], [9, 1, 4]], ROOT = [38, 35, 43, 45, 42, 43, 45], LOW = [74, 69, 72, 57, 64, 52, 59, 66, 76];
type Hit = { t: number; ring: number; n: number; x: number };
export type Note = { t: number; name: "note" | "bass"; k: number; x: number };
function score(hits: Hit[]): Note[] {
  const out: Note[] = [], by = new Map<number, Hit[]>(); for (const h of hits) { const q = Math.round(h.t / STEP); (by.get(q) ?? by.set(q, []).get(q)!).push(h); }
  for (const [q, l] of by) { l.sort((a, b) => b.n - a.n); const bar = Math.min(CHORDS.length - 1, Math.floor(q / 16)), c = CHORDS[bar]; l.slice(0, 3).forEach((h, j) => { const keys: number[] = []; for (let m = LOW[h.ring]; m < LOW[h.ring] + 17; m++) if (c.includes(m % 12)) keys.push(m); const up = [0, 2, 1, 3, 2, 4, 3, 1][(q + h.ring) % 8] % keys.length; out.push({ t: q * STEP, name: "note", k: keys[up] + Math.min(.92, .26 + .13 * Math.sqrt(h.n)) * (j ? .6 : 1) * (q % 4 ? .8 : 1), x: h.x }); }); }
  for (let q = 16; q <= BUILT / STEP + .5; q += 8) { const bar = Math.min(ROOT.length - 1, Math.floor(q / 16)); out.push({ t: q * STEP, name: "bass", k: ROOT[bar] + (q % 16 ? 7 : 0) + (q % 16 ? .42 : .62), x: 0 }); } return out.sort((a, b) => a.t - b.t);
}

export class Opening {
  /** seconds since she touched the dot */
  readonly clock = { value: -9 }; readonly world; readonly bob = { value: [0, 5.2, 0, 0] as number[] };
  constructor(readonly t: Table, readonly p: Puppet, readonly crew: Crew, readonly aspect: () => number, readonly say: Say, readonly cue: Cue, fine = .6) { const hits = new Map<string, Hit>(); this.world = mandala(t, this.clock, (ring, off, luck) => { const at = when(ring, off, luck), key = `${Math.round(at / STEP)}|${ring}`, h = hits.get(key); if (h) h.n++; else hits.set(key, { t: at, ring, n: 1, x: (luck - .5) * 1.1 }); return at; }, fine, this.bob); this.notes = score([...hits.values()]); }
  readonly notes: Note[]; private heard = 0;
  get tall() { return this.aspect() < .9; }
  /** the same picture that the first page shows */
  first = (v: View) => { frame(v, { mid: new Vector3(0, 1.1, 0), w: this.tall ? 6.4 : 9, h: 6.4, pitch: .46, top: .34, bottom: .18 }, this.aspect()); v.reach = 15; v.tall = 6; v.open = .55; };
  /** it stands in the middle while the first ones arrive */
  private around = (v: View) => { const k = ease(ramp(this.clock.value, .3, 4.8)); frame(v, { mid: new Vector3(0, mix(1.1, 2.4, k), 0), w: mix(this.tall ? 6.4 : 9, this.tall ? 27 : 52, k), h: mix(6.4, 20, k), pitch: mix(.46, .52, k), yaw: mix(0, -.38, k), top: mix(.34, .16, k), bottom: mix(.18, .10, k), fov: mix(28, this.tall ? 44 : 32, k) }, this.aspect()); v.reach = mix(15, 34, k); v.tall = 9; v.open = mix(.55, .8, k); v.sharp.set(0, 1.5, mix(0, 2, k)); };
  /** low behind it, on the avenue */
  private behind = (v: View) => { const p = this.p.foot, t = this.clock.value, w = Math.sin(t * .55) * 1.6; v.fov = this.tall ? 56 : 34; const far = this.tall ? 20 : 15; v.at.set(p.x * .6 + w, (this.tall ? 7.2 : 4.5) + Math.sin(t * .4) * .5, p.z + far); v.to.set(p.x * .7 + w * .2, 2.7, p.z - 9); v.sharp.set(p.x, 1.4, p.z - .5); v.open = .85; v.sx = 0; v.sy = -.10; v.mid.set(0, 0, p.z - 20); v.reach = 46; v.tall = 10; };
  /** from high above: now one sees what it has become */
  private above = (v: View) => { const k = smooth(ramp(this.clock.value, 15.6, 21)); frame(v, { mid: new Vector3(0, 0, 0), w: 187, h: 187, pitch: Math.PI / 2 - .0006, top: this.tall ? .2 : .21, bottom: .03, fov: 30 }, this.aspect()); v.reach = 98; v.tall = 10; v.open = .04; v.ex = .215; v.roll = mix(-.16, .10, k); };
  /** and outside of it, all alone */
  alone = (v: View) => { const p = this.p.foot; v.fov = this.tall ? 40 : 28; const d = this.tall ? 17 : 19; v.at.set(p.x + 3.2, 3.9, p.z - d); v.to.set(p.x - .6, 3.0, p.z + 6); v.sharp.set(p.x, 1.1, p.z); v.open = this.tall ? .5 : .95; v.sx = 0; v.sy = this.tall ? -.13 : -.19; v.mid.set(0, 0, p.z + 34); v.reach = 56; v.tall = 10; };
  show(on: boolean) { this.world.show(on); this.unfold(on); }
  /** the coloured sheets come out from under each other, a little before the pieces that stand on them */
  unfold(on = true) { const t = this.clock.value; if (on && t > BUILT + 1 && this.whole) return; this.whole = on && t > BUILT + 1; this.world.papers(on, (i) => { const from = RING[PAPERS[i].ring][0] - (i === 8 ? .9 : i === 0 ? .2 : .75), k = ramp(t, from, from + .95); return k <= 0 ? 0 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2; }); }
  private whole = false;
  /** as it is when everything stands */
  stand() { this.clock.value = 60; this.whole = false; this.unfold(true); }
  tick(dt: number) { const t = (this.clock.value += dt); this.unfold(); if (t < .1) this.heard = 0; for (; this.heard < this.notes.length && this.notes[this.heard].t <= t; this.heard++) { const n = this.notes[this.heard]; if (t - n.t < .12) this.cue(n.name, n.k, n.x); } }

  *script(): Script {
    const { p, crew, say, cue, clock } = this, to = (t: number) => Math.max(0, t - clock.value); p.place(0, 0, 0); crew.go(this.first, 0); yield 0;
    // it wakes up
    say(null); yield .16; yield p.hop(0, 0, 0, 2.4, .5); crew.go(this.around, .4); yield to(1.25);
    p.roll(.9, -.5, .5); yield .7; p.roll(-.9, .3, .8); yield 1.0; yield p.hop(0, 0, .2, 1.0, .4); yield to(4.35); p.hop(0, 0, 0, 1.6, .45);
    // the dolls have closed the circle. There is one way out
    yield to(4.95); crew.go(this.behind, 2.2); p.roll(0, -25.5, 1.7, ease); yield to(6.6); p.roll(.5, -33, 1.0, easeOut); yield to(7.62);
    cue("startle"); yield p.hop(.3, 0, -35.2, 2.6, .5); yield .12; p.roll(0, -50, 1.5, ease); yield to(9.9); p.roll(-.6, -58.4, 1.15, easeOut); yield to(11.1); yield p.hop(-.2, 0, -60, 1.6, .42);
    p.roll(.4, -71, 1.35, ease); yield to(13.0); p.roll(0, -79, 1.0, easeOut); yield to(14.1); yield p.hop(0, 0, -81, 1.4, .4); p.roll(0, OUT, 1.5, easeOut); crew.go(this.above, 3.4); yield to(BUILT);
    // everything stands. One chord, and it nods
    yield to(17.1); say({ line: "Everything had its place." }); cue("whole"); yield () => { const t = clock.value, k = ramp(t, 17.1, 17.7) * (1 - ramp(t, 19.2, 20.2)); this.bob.value[0] = k * 1.7; return t > 20.2; };
    say(null); crew.go(this.alone, 2.7); yield 1.9; cue("alone"); say({ line: "One piece was left over." }); yield .9; yield p.hop(0, 0, OUT, .9, .4); p.roll(-1.2, OUT + 1, .9); yield 1.3; p.roll(0, OUT, .9); yield 1.3;
    say({ line: "Bindu", under: "A small dot is looking for its place.", big: true }); cue("title"); yield .8; p.eager = true;
  }
}
void easeIn;
