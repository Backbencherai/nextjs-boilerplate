import { signal } from "@preact/signals";
import { says, shown, tips, type Leg, type Say } from "../content";
import { LEGS, START, TOTAL, type Film } from "./film";
import type { Answer } from "./finger";
import { clamp } from "./track";

/* Where she is on the way. Scrolling moves her; when nobody touches it for a moment, it goes on by itself.
   Position is measured in screens. */
/** what is said at this moment. A photo brings its own words */
function saying(id: Leg, p: number, waits: boolean): Say | undefined { if (id === "photos") { const q = p * shown.length, i = Math.floor(q - .5); if (i >= 0 && q - i < 1.05) return { from: (i + .5) / shown.length, to: (i + 1.05) / shown.length, text: shown[i].text, sub: shown[i].sub }; } return says[id].find((q) => p >= q.from && p < q.to && (!q.waits || waits)); }
export class Way {
  pos = 0; i = 0; p = 0; held = false; private goal = 0; private speed = 0; private rest = 0; private wait = 0; private drift = 0; private asked = 0;
  readonly say = signal<(Say & { key: string }) | null>(null); readonly tip = signal<string | null>(null); readonly told = signal<{ text: string; sub?: string; key: string } | null>(null); readonly leg = signal<Leg>("title");
  readonly paused = signal(false); readonly waiting = signal(false); readonly moved = signal(false); private known = new Set<string>(); private taps = 0; private hush = 0;
  /** this moment has just been passed */ cue: (id: Leg, from: number, to: number) => void = () => {}; /** the last tile falls */ fell: () => void = () => {};
  constructor(readonly film: Film) {}
  get over() { return this.pos >= TOTAL - .002; }
  /** the last tile stands there and waits: every gesture pushes it now */
  get asks() { return LEGS[this.i].id === "last" && !!this.film.last?.waits; }
  /** not further than what is already there */
  private get limit() { const n = this.film.far; return n >= LEGS.length ? TOTAL : n ? START[n] - .03 : 0; }
  /** a new gesture begins. The one she arrives with never pushes the last tile: she has to see it first. And while it falls, the gesture that pushed it moves nothing else */
  hand() { this.own = this.asked > .8; this.deaf = false; }
  private own = false; private deaf = false;
  /** a finger or a wheel, in screens */
  push(d: number) {
    if (!d || (this.deaf && d > 0)) return; if (this.paused.value) this.paused.value = false; if (d > 0 && this.asks && this.own) { this.nudge(d * 1.6); this.rest = 0; this.wait = 1; this.moved.value = true; return; }
    const g = this.goal + d; this.goal = clamp(Math.max(this.pos - 1.4, Math.min(this.pos + 1.4, g)), 0, TOTAL); this.speed = 0; this.rest = 0; this.drift = 0; this.wait = d > 0 ? 1.8 : 5; if (Math.abs(d) > .002) this.moved.value = true;
  }
  /** she pushes the last tile, in radians. A little is not enough, but she has already won */
  nudge(d: number) { const L = this.film.last; if (!L || L.since >= 0) return; L.push = clamp(L.push + d, 0, .3); this.pushed = 0; if (L.push > .15) this.tumble(); }
  private pushed = 0;
  /** it falls */
  tumble() { const L = this.film.last; if (!L || L.since >= 0) return; L.since = Math.sqrt(L.push / 1.5708) * .62; this.deaf = true; this.goal = this.pos; this.speed = 0; this.rest = 0; this.wait = 1.5; this.fell(); }
  fling(v: number) { if (!this.asks && !this.deaf) this.speed = clamp(v, -4, 4); }
  jump(pos: number) { this.goal = this.pos = clamp(pos, 0, TOTAL); this.speed = 0; this.rest = 0; this.wait = 1.2; this.drift = 0; this.place(); }
  start() { this.jump(0); this.own = this.deaf = false; this.wait = 1.9; this.moved.value = false; this.say.value = this.told.value = null; this.tip.value = null; this.film.last?.reset(); }
  /** a finger has touched the picture */
  tap(x: number, y: number): Answer | null {
    if (this.asks) { if (this.asked > .5) this.nudge(.2); return null; } const r = this.film.tap(x, y, this.i, this.p); this.rest = 0; this.wait = Math.max(this.wait, 2.4); if (!r) return null; const tip = this.here(); if (tip && r.knows) this.known.add(tip.text);
    if (r.told) { this.told.value = { ...r.told, key: `told${++this.taps}` }; clearTimeout(this.hush); this.hush = window.setTimeout(() => (this.told.value = null), 2600); } return r;
  }
  private here() { const p = this.p; return tips[LEGS[this.i].id]?.find((q) => p >= q.from && p < q.to && (!q.waits || this.asks)); }
  private place() { let i = LEGS.length - 1; while (i > 0 && this.pos < START[i]) i--; this.i = i; this.p = clamp((this.pos - START[i]) / LEGS[i].len); }
  /** by: 0 while it must not move by itself */
  tick(dt: number, by = 1) {
    const from = this.pos, l = LEGS[this.i], asks = this.asks; if (this.held) { this.rest = 0; this.drift = 0; } else this.rest += dt;
    if (this.speed) { this.goal += this.speed * dt; this.speed *= Math.exp(-dt / .42); if (Math.abs(this.speed) < .02) this.speed = 0; this.rest = 0; }
    // the last one waits for her, for a while; then it falls by itself. A small push swings back
    const L = this.film.last; if (asks && this.p > .672) { this.asked += dt; if (this.asked > 9) this.tumble(); } else if (!asks) this.asked = 0; if (asks && L) { this.pushed += dt; if (!this.held && this.pushed > .12) L.push *= Math.exp(-dt * 9); }
    const go = !this.paused.value && !this.held && this.rest > this.wait ? by : 0; this.drift += (go - this.drift) * (1 - Math.exp(-dt * 1.5)); this.goal += l.pace * this.drift * dt; const stop = START[START.length - 2] + LEGS[LEGS.length - 2].len * .693; if (asks && this.goal > stop) this.goal = Math.max(this.pos, stop);
    const limit = this.limit; this.waiting.value = this.goal > limit && limit < TOTAL; this.goal = clamp(this.goal, 0, Math.max(limit, 0)); const gap = this.goal - this.pos, step = gap * (1 - Math.exp(-dt * 6.5)), most = 2.7 * dt; this.pos += clamp(step, -most, most); if (Math.abs(this.goal - this.pos) < 1e-4) this.pos = this.goal;
    const i = this.i, p = this.p; this.place(); if (this.pos > from && this.pos - from < .6) { if (this.i === i) this.cue(LEGS[i].id, p, this.p); else { this.cue(LEGS[i].id, p, 1.001); this.cue(LEGS[this.i].id, -.001, this.p); } }
    const id = LEGS[this.i].id, tip = this.here(), hint = tip && !this.known.has(tip.text) ? tip.text : null; if (this.tip.value !== hint) this.tip.value = hint; if (this.leg.value !== id) { this.leg.value = id; this.told.value = null; } const s = saying(id, this.p, this.asks), key = s ? `${id}${s.from.toFixed(3)}` : ""; if ((this.say.value?.key ?? "") !== key) this.say.value = s ? { ...s, key } : null;
  }
}
export { TOTAL };
