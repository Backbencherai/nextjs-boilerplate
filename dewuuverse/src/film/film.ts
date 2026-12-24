import { signal } from "@preact/signals";
import { film as says, plot, universe, type Say, type Scene } from "../content";
import { Mesh, Points, type Object3D } from "three";
import type { Stage, World } from "../engine/stage";
import { END, IGNITE, NIGHT, RING } from "../space/birth";
import type { Home } from "../places/home";
import { FILM, LAND_END, LEADER, type Landing, TOUCH, UP } from "../roof/landing";
import { clamp, ease } from "../space/view";

/* The film: seven scenes, one flight, from the first light to a roof in the night. */
export type Cue = { at: number; sound?: string; k?: number; buzz?: number | number[]; song?: number; over?: number };
export type Moving = World & { ready?: Promise<unknown>; tick(t: number, dt: number): void; warm?(): Promise<unknown>; /** something for this moment is still missing: time waits for it */ lacks?(t: number): boolean };
export type Part = { id: Scene; world?: Moving; length: number; /** seconds in which it comes and goes */ in?: number; out?: number; says: Say[]; cues: Cue[]; /** age of the universe: at which second how many years */ age: [number, number][] };
const Y = 31557600, BIL = 1e9;

export type Hang = { id: string; hold: number };
/** how long one looks at every photo of the light halls */
export const hang = (ids: string[]): Hang[] => ids.map((id, i) => ({ id, hold: i === 0 ? 2.9 : i === ids.length - 1 ? 2.3 : 1.72 }));

/** everything a world needs goes to the graphics chip before anybody looks at it */
export async function warm(stage: Stage, w: Moving) {
  const { gl } = stage, v = stage.main.viewport, was: [Object3D, boolean, boolean][] = []; await w.ready; await w.warm?.(); gl.setRenderTarget(stage.main); const wait = gl.compileAsync(w.scene, w.cam); gl.setRenderTarget(null); await wait;
  w.scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; if (o instanceof Mesh || o instanceof Points) o.frustumCulled = false; });
  v.set(0, 0, 4, 4); gl.setRenderTarget(stage.main); try { gl.render(w.scene, w.cam); } finally { gl.setRenderTarget(null); v.set(0, 0, stage.width, stage.height); for (const [o, a, b] of was) { o.visible = a; o.frustumCulled = b; } }
}

export class Film {
  parts: Part[]; i = 0; t = 0; private last = -1;
  readonly say = signal<(Say & { key: string }) | null>(null); readonly clock = signal(""); readonly over = signal(false); readonly paused = signal(false); readonly waiting = signal(false); readonly names = signal(false);
  readonly ok = new Set<Scene>();
  constructor(private stage: Stage, private make: Record<Scene, () => Moving>, list: Hang[], private cue: (c: Cue) => void) {
    const n = list.length; let h = 0; const passes: Cue[] = []; list.forEach((q, i) => { if (i < n - 1) passes.push({ at: h + q.hold * .70, sound: "pass", k: .8, buzz: 6 }); h += q.hold; });
    this.parts = [
      { id: "dawn", length: 20.8, out: .8, says: says.dawn, age: [[0, 1e-9], [.7, 1 / Y], [2.4, 180 / Y], [4.2, 380e3], [9, 9e6], [16, 120e6], [20.8, 420e6]], cues: [{ at: 0, sound: "bang", buzz: [400, 60, 240, 80, 120] }, { at: 4.9, sound: "name", song: .5, over: 6 }, { at: 12.4, sound: "stars" }] },
      { id: "galaxies", length: 21.2, in: .9, out: .5, says: says.galaxies, age: [[0, .6 * BIL], [21.2, 5.2 * BIL]], cues: [{ at: 1.2, sound: "meet" }, { at: 7.2, sound: "stars" }, { at: 9.7, sound: "heart", buzz: [18, 90, 14] }, { at: 11.2, sound: "heart", k: .8, buzz: [16, 90, 12] }, { at: 12.7, sound: "stars", k: .8 }, { at: 18.4, sound: "fly", k: 1.4 }] },
      { id: "hole", length: 9.2, says: says.hole, age: [[0, 5.4 * BIL], [4.6, 5.6 * BIL], [9.2, 6 * BIL]], cues: [{ at: .1, sound: "hole", song: .28, over: 3 }, { at: 8.3, buzz: 60 }] },
      { id: "hall", length: h, out: .7, says: says.hall.map((s, i) => (n < 9 && i ? { ...s, at: Math.min(s.at, h - 4.4 + (i - 1) * 9) } : s)).filter((s) => s.at + 2 < h), age: [[0, 6 * BIL], [h * .25, 8.4 * BIL], [h * .45, 6.9 * BIL], [h * .7, 9 * BIL], [h, 9.1 * BIL]], cues: [{ at: 0, song: .55, over: 2 }, ...passes] },
      { id: "birth", length: plot.roof ? END : 30.6, out: plot.roof ? undefined : 1, says: says.birth, age: [[0, 9.14 * BIL], [IGNITE, 9.2 * BIL], [RING, 10.8 * BIL], [21, 13.2 * BIL], [NIGHT, 13.8 * BIL], [END, 13.8 * BIL]], cues: [{ at: .2, sound: "dust" }, { at: IGNITE, sound: "ignite", buzz: [50, 40, 24] }, { at: 5.2, sound: "worlds" }, { at: RING - .4, sound: "words" }, { at: 19.4, sound: "fly" }, { at: NIGHT + 1.1, sound: "lights", buzz: [12, 640, 12] }, { at: 29, sound: "wind", song: .35, over: 3 }] },
      { id: "landing", length: LAND_END, says: says.landing, age: [[0, 13.8 * BIL], [FILM, 13.8 * BIL]], cues: [{ at: .55, sound: "thunder" }, { at: 1.75, sound: "thunder", k: .8 }, { at: 2.75, sound: "thunder", k: .6 }, { at: .1, sound: "wind", k: .8 }, { at: TOUCH - 3, sound: "night" }, { at: LEADER, sound: "beep" }, { at: LEADER + .05, sound: "reel" }, { at: LEADER + 1, sound: "beep" }, { at: LEADER + 2, sound: "beep" }, { at: FILM, song: .7, over: 2.5 }, { at: FILM + 1.4, sound: "still", buzz: [20, 80, 14] }, { at: UP, sound: "rise" }] },
      { id: "away", length: 9.2, in: 1.1, says: says.away, age: [], cues: [{ at: .2, sound: "fly", k: 1.2 }, { at: 2.2, sound: "stars" }] },
    ];
    if (!plot.roof) this.parts = this.parts.filter((p) => p.id !== "landing");
  }
  get part() { return this.parts[this.i]; }
  world(id: Scene) { const p = this.parts.find((q) => q.id === id)!; return (p.world ??= this.make[id]()); }
  /** builds one scene and has everything ready for it */
  async prepare(id: Scene) { if (this.ok.has(id)) return; await warm(this.stage, this.world(id)); this.ok.add(id); }
  /** which second of the whole film */
  get total() { return this.parts.reduce((a, p) => a + p.length, 0); }
  get past() { return this.parts.slice(0, this.i).reduce((a, p) => a + p.length, 0) + this.t; }
  go(i: number, t = 0) { this.i = i; this.t = t; this.last = t - 1e-6; this.over.value = false; this.enter(); }
  start() { this.i = 0; this.t = 0; this.last = -1; this.enter(); }
  private enter() { if (this.part.id === "away") { const h = this.part.world as Home; h.sys.clock = 0; h.put("earth", "near"); } if (this.part.id !== "landing") (this.parts.find((p) => p.id === "landing")?.world as Landing | undefined)?.leave(); }

  /** one picture. dt in seconds; 0 draws the same moment again */
  tick(dt: number) {
    let p = this.part; if (this.over.value) return; const live = !this.paused.value && !this.waiting.value; if (live && !p.world!.lacks?.(this.t + dt)) this.t += dt;
    if (this.t >= p.length) { const q = this.parts[this.i + 1]; if (!q) { this.t = p.length; this.over.value = true; return; } if (!this.ok.has(q.id)) { this.t = p.length - .001; this.waiting.value = true; } else { this.t = Math.min(.05, this.t - p.length); this.i++; this.last = -1; p = q; this.enter(); } }
    if (this.waiting.value && this.parts[this.i + 1] && this.ok.has(this.parts[this.i + 1].id)) this.waiting.value = false;
    const t = this.t; if (p.id === "away" && this.last < 1.2 && t >= 1.2) (p.world as Home).go(null, "above", 7.6);
    if (p.id === "away") (p.world as Home).thin = p.says.some((s) => t < s.at + s.for - .4);
    p.world!.tick(t, live ? dt : 0);
    if (live) for (const c of p.cues) if (c.at > this.last && c.at <= t) this.cue(c); this.last = t;
    const s = p.says.find((q) => t >= q.at && t < q.at + q.for); if ((s?.text ?? "") !== (this.say.value?.text ?? "")) this.say.value = s ? { ...s, key: `${p.id}${s.at}` } : null;
    this.names.value = p.id === "galaxies" && t > .8 && t < 3.3; this.tell(p, t);
  }
  /** the first and the last moments of a scene are dark */
  fade() { const p = this.part, t = this.t; return (p.in ? ease(t, 0, p.in) : 1) * (p.out ? 1 - ease(t, p.length - p.out, p.length - .02) : 1); }
  draw() { this.stage.draw(this.part.world!, this.fade()); }

  private said = 0;
  private tell(p: Part, t: number) {
    const now = performance.now(); if (now - this.said < 90) return; this.said = now; const a = p.age; if (!a.length) { if (this.clock.value) this.clock.value = ""; return; }
    if (p.id === "landing" && t >= FILM + 1.3) { this.clock.value = universe.since; return; } let i = 0; while (i < a.length - 2 && t > a[i + 1][0]) i++; const [t0, y0] = a[i], [t1, y1] = a[i + 1], k = clamp((t - t0) / (t1 - t0)); this.clock.value = age(Math.exp(Math.log(y0) + (Math.log(y1) - Math.log(y0)) * k));
  }
}
/** years, the way one would say it */
export function age(y: number) {
  const s = y * Y; if (s < 1) return `${s.toFixed(3)} seconds old`; if (s < 90) return `${Math.round(s)} seconds old`; if (s < 5400) return `${Math.round(s / 60)} minutes old`; if (y < 1) return `${Math.max(1, Math.round(y * 365))} days old`; const round = (v: number) => { const m = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / m) * m; };
  if (y < 1e6) return `${round(y).toLocaleString("en-US")} years old`; if (y < 1e9) return `${round(y / 1e6)} million years old`; return `${(y / 1e9).toFixed(1)} billion years old`;
}
