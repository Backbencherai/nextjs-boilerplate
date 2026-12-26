import { signal } from "@preact/signals";
import type { Mesh, Object3D, Points, WebGLRenderTarget } from "three";
import { says, tips, type Say } from "../content";
import type { Look, Stage, World } from "../engine/stage";
import { clamp, mix, smooth } from "../shape/kit";
import { DOOR } from "../shape/locket";
import type { Act } from "./act";
import { peek, type Answer } from "./finger";
import type { Name } from "./load";
import { DOOR as GATE } from "../scenes/room";

/* The journey through the heart. All of it happens between the first beat and the second one: scrolling moves time.
   Position is measured in screens. When nobody touches it for a moment, it goes on by itself. */
export type Id = "into" | Name | "back";
type Leg = { id: Id; /** how many screens */ len: number; /** screens per second when it goes by itself */ pace: number; /** how much larger everything is behind its door */ k: number };
export const LEGS: Leg[] = [
  { id: "into", len: 2.5, pace: .33, k: 1 / DOOR }, { id: "vein", len: 1.6, pace: .40, k: GATE.r }, { id: "count", len: 5.0, pace: .31, k: 1 }, { id: "laugh", len: 6.5, pace: .36, k: 1 / GATE.r }, { id: "lung", len: 2.0, pace: .40, k: GATE.r },
  { id: "dance", len: 6.0, pace: .34, k: 1 }, { id: "write", len: 5.6, pace: .26, k: 1 / GATE.r }, { id: "aorta", len: 1.6, pace: .40, k: 1 }, { id: "back", len: 2.8, pace: .42, k: 1 },
];
export const START = LEGS.map((_, i) => LEGS.slice(0, i).reduce((a, l) => a + l.len, 0)), TOTAL = LEGS.reduce((a, l) => a + l.len, 0);
/** the time between two sounds of a heart, and how much of it is over when the journey begins */
export const GAP = .3, HELD = .012;

/** everything a world needs goes to the graphics chip before anybody looks at it */
export async function warm(stage: Stage, w: World) {
  const { gl } = stage, was: [Object3D, boolean, boolean][] = []; gl.setRenderTarget(stage.main); const wait = gl.compileAsync(w.scene, w.cam); gl.setRenderTarget(null); await wait; const main = stage.main, v = main.viewport;
  w.scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; if ((o as Mesh).isMesh || (o as Points).isPoints) o.frustumCulled = false; }); w.before?.(stage);
  v.set(0, 0, 4, 4); gl.setRenderTarget(main); try { gl.render(w.scene, w.cam); } finally { gl.setRenderTarget(null); v.set(0, 0, main.width, main.height); for (const [o, a, b] of was) { o.visible = a; o.frustumCulled = b; } }
}

export class Film {
  pos = 0; i = 0; p = 0; private goal = 0; private speed = 0; private rest = 0; private wait = 0; private drift = 0; held = false;
  readonly acts: (Act | null)[] = LEGS.map(() => null);
  readonly say = signal<(Say & { key: string }) | null>(null); readonly chapter = signal<Id>("into"); readonly paused = signal(false); readonly waiting = signal(false); readonly moved = signal(false); /** she has just come in */ readonly fresh = signal(true);
  /** what a finger can do here, until she has done it, and what the touched thing says */
  readonly tip = signal<{ text: string; low?: boolean } | null>(null); readonly told = signal<{ text: string; sub: string; key: string } | null>(null); private known = new Set<string>(); private t = 0; private taps = 0; private hush = 0;
  /** how she holds the phone, or where the mouse is */
  lean: readonly number[] = [0, 0];
  /** sounds: this moment has just been passed */
  cue: (id: Id, from: number, to: number) => void = () => {};
  private portal?: WebGLRenderTarget;
  constructor(private stage: Stage) {}
  /** seconds since the first beat */
  get clock() { return HELD + (GAP - HELD) * clamp(this.pos / TOTAL); }
  get over() { return this.pos >= TOTAL - .002; }
  /** how far one can go: not beyond a door behind which nothing is built yet */
  private get limit() { const n = this.acts.findIndex((a) => !a); if (n < 0) return TOTAL; if (n === 0) return 0; const a = this.acts[n - 1]!; return START[n - 1] + (Math.min(1, a.opens) - .03) * LEGS[n - 1].len; }
  /** a finger or a wheel, in screens */
  push(d: number) { if (!d) return; if (this.paused.value) this.paused.value = false; const g = this.goal + d; this.goal = clamp(Math.max(this.pos - 1.4, Math.min(this.pos + 1.4, g)), 0, TOTAL); this.speed = 0; this.rest = 0; this.drift = 0; this.wait = d > 0 ? 1.7 : 5; if (Math.abs(d) > .002) this.moved.value = true; }
  fling(v: number) { this.speed = clamp(v, -4.2, 4.2); }
  /** a finger has touched the picture */
  tap(x: number, y: number): Answer | null {
    const r = this.acts[this.i]?.tap?.(x, y, this.p, this.t) ?? null; this.rest = 0; this.wait = Math.max(this.wait, 2.2); if (!r) return null; const tip = this.tipHere(); if (tip) this.known.add(tip.text); if (r.push) this.push(r.push);
    if (r.told) { this.told.value = { ...r.told, key: `told${++this.taps}` }; clearTimeout(this.hush); this.hush = window.setTimeout(() => (this.told.value = null), 2400); } return r;
  }
  private tipHere() { const p = this.p; return tips[LEGS[this.i].id]?.find((q) => p >= q.from && p < q.to); }
  jump(pos: number) { this.goal = this.pos = clamp(pos, 0, TOTAL); this.speed = 0; this.rest = 0; this.wait = 1.2; this.drift = 0; this.place(); }
  start() { this.jump(0); this.wait = 0; this.moved.value = false; this.i = 0; this.p = 0; }
  private place() { let i = LEGS.length - 1; while (i > 0 && this.pos < START[i]) i--; this.i = i; this.p = clamp((this.pos - START[i]) / LEGS[i].len); }
  /** by: what is allowed to move it on its own (0 while she reads the first lines) */
  tick(dt: number, by = 1) {
    const from = this.pos, leg = LEGS[this.i]; if (this.held) { this.rest = 0; this.drift = 0; } else this.rest += dt;
    if (this.speed) { this.goal += this.speed * dt; this.speed *= Math.exp(-dt / .42); if (Math.abs(this.speed) < .02) this.speed = 0; this.rest = 0; }
    const go = !this.paused.value && !this.held && by > 0 && this.rest > this.wait ? by : 0; this.drift += (go - this.drift) * (1 - Math.exp(-dt * 1.5)); this.goal += leg.pace * this.drift * dt;
    const limit = this.limit; this.waiting.value = this.goal > limit && limit < TOTAL; this.goal = clamp(this.goal, 0, limit); const gap = this.goal - this.pos, step = gap * (1 - Math.exp(-dt * 7.5)), most = 3.1 * dt; this.pos += clamp(step, -most, most); if (Math.abs(this.goal - this.pos) < 1e-4) this.pos = this.goal;
    const i = this.i, p = this.p; this.place(); if (this.pos > from && this.pos - from < .6) { if (this.i === i) this.cue(LEGS[i].id, p, this.p); else { this.told.value = null; this.cue(LEGS[i].id, p, 1.001); this.cue(LEGS[this.i].id, -.001, this.p); } }
    const id = LEGS[this.i].id, tip = this.tipHere(), hint = tip && !this.known.has(tip.text) ? tip : null; if (this.tip.value !== hint) this.tip.value = hint; if (this.chapter.value !== id) this.chapter.value = id; const fresh = this.p < .175; if (this.fresh.value !== fresh) this.fresh.value = fresh; const s = says[id].find((q) => this.p >= q.from && this.p < q.to), key = s ? `${id}${s.from}` : ""; if ((this.say.value?.key ?? "") !== key) this.say.value = s ? { ...s, key } : null;
  }
  /** what has to be drawn, together with the world behind the next door */
  view(t: number): World {
    const s = this.stage, a = this.acts[this.i]!, b = this.acts[this.i + 1], p = this.p; this.t = t; a.play(p, t); peek(a.cam, this.lean, this.i ? smooth(.02, .16, p) * (1 - smooth(.78, .94, p)) : 1 - smooth(.28, .56, p), a.sharp); if (!b || p < a.opens) { a.window.show(null); return a; }
    b.through(a.cam, a.exit, LEGS[this.i].k, t); const next = { ...b.look } as Look, now = { ...a.look } as Look, q = smooth(.80, 1, p), look: Look = { ...now, exposure: mix(now.exposure, next.exposure, q), glow: mix(now.glow, next.glow, q), cut: mix(now.cut, next.cut, q), vignette: mix(now.vignette, next.vignette, q) };
    const { gl } = s, w = s.width, h = s.height; if (!this.portal || this.portal.width !== w || this.portal.height !== h) { this.portal?.dispose(); this.portal = s.target(w, h, { samples: s.main.samples, depth: true }); }
    b.before?.(s); gl.setRenderTarget(this.portal); gl.clear(); gl.render(b.scene, b.cam); a.window.show(this.portal, next.exposure / look.exposure); return { scene: a.scene, cam: a.cam, before: (st) => a.before?.(st), look };
  }
  /** the second picture is only needed near a door */
  tidy() { if (this.portal && this.p < .5 && this.i > 0) { this.portal.dispose(); this.portal = undefined; } }
}
