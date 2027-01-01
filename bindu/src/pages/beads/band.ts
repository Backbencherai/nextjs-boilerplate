import { Raycaster, Vector2, Vector3, Vector4, type IUniform, type Texture } from "three";
import { home, stage, table } from "../../app/director";
import { MOOD, tint } from "../../story/mood";
import { clamp, ease, easeOut, mix } from "../../story/script";
import { frame, view, type View } from "../../story/view";
import { work, type Work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { drawn, Thing } from "../../world/things";
import { FRAG, LAC as L, lac, type Lot } from "../../world/wood";
import type { Free, Scene } from "../parts";
import { HEART, MOST, SETS } from "./word";

/* A bracelet on its string. The beads hop out of the dish and onto it, and the dot sits in the middle and watches. When everything is
   on, it jumps into the gap and holds both ends: the one red bead. */
type V3 = [number, number, number];
type Bead = { pool: Pool; n: number; a: number; to: number; c: [number, number, number]; text: string; /** on its way: how far it is (below 0: it still waits) */ k: number; T: number; from: V3; high: number; out: boolean; /** jumps in place: since when (below 0: later) */ hop: number; up: number; note: number; flip: boolean; next: string | null; slot: number };
type Pool = "cube" | "ball" | "thin";
const R = 8.7, Y = 1.06, WIDE = { cube: 2.14, ball: 1.98, thin: .5 }, CLASP = 1.22, FLOOR = .44, TAU = Math.PI * 2, SIGN = 168;
/** a block with soft edges. h: half as wide, r: how soft */
const soft = (w: Work, h: number, r: number) => { const e = (t: number) => (t < .375 ? -h + (t / .375) * r : t > .625 ? h - ((1 - t) / .375) * r : (h - r) * ((t - .5) / .125)), q = h - r; for (const [n, a] of [[[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [1, 0, 0]]]) { const b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; w.skin((u, v) => { const s = e(u), t = e(v), p = [0, 1, 2].map((i) => n[i] * h + a[i] * s + b[i] * t), c = p.map((x) => clamp(x, -q, q)), d = p.map((x, i) => x - c[i]), l = Math.hypot(d[0], d[1], d[2]) || 1; return [c[0] + (d[0] / l) * r, c[1] + (d[1] / l) * r, c[2] + (d[2] / l) * r]; }, 8, 8, 0, false, 2); } };
/** the letter is laid into the lac of its upper side */
const INLAY = FRAG.replace("uniform vec3 uPal[17]", "uniform sampler2D uSign;uniform vec4 uInk;uniform vec3 uPal[17]").replace("base*=.96+.07*soil;", `base*=.96+.07*soil;if(vP.y>.86){float m=texture(uSign,vec2(vP.x,-vP.z)*${(1 / 2.14).toFixed(4)}+.5).r;base=mix(base,uInk.rgb*(.9+.2*streak),m);}`);
/** a letter, as large as it can be on a bead */
function sign(text: string): Texture { return drawn(SIGN, SIGN, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, SIGN, SIGN); g.fillStyle = "#fff"; const M = SIGN / 2; if (text === HEART) { const s = SIGN * .0034; g.translate(M, M + 2); g.scale(s, s); g.beginPath(); g.moveTo(0, 84); g.bezierCurveTo(-34, 54, -92, 14, -92, -34); g.bezierCurveTo(-92, -66, -68, -86, -43, -86); g.bezierCurveTo(-24, -86, -8, -76, 0, -58); g.bezierCurveTo(8, -76, 24, -86, 43, -86); g.bezierCurveTo(68, -86, 92, -66, 92, -34); g.bezierCurveTo(92, 14, 34, 54, 0, 84); g.fill(); return; } g.textAlign = "left"; g.textBaseline = "alphabetic"; const at = (s: number) => { g.font = `800 ${s}px Baloo, sans-serif`; return g.measureText(text); }; let s = 150, m = at(s); const w = () => m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = () => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min((SIGN * .66) / Math.max(1, w()), (SIGN * .60) / Math.max(1, h()), 1.25); s *= k; m = at(s); g.fillText(text, M - w() / 2 + m.actualBoundingBoxLeft, M - h() / 2 + m.actualBoundingBoxAscent); }); }

export class Band implements Scene {
  private cubes: { thing: Thing; pic: IUniform<Texture | null>; ink: IUniform<Vector4>; text: string }[] = []; private balls: Lot; private thins: Lot; private heap: Lot; private dish: Thing; private open: Thing; private shut: Thing; private beads = new Map<string, Bead>(); private gone: Bead[] = []; private spare: Record<Pool, number[]>; private signs = new Map<string, Texture>();
  private free: Free = [70, 250, 0, 0]; private area: Free | null = null; private v = view(); private ray = new Raycaster(); private laid = false; private late: [number, () => void][] = []; private set = 0; private grow = 1; private was = 0; private fresh = true;
  /** how far it has been turned by a finger */ private phi = 0; private vel = 0; private held: { a: number; phi: number; t: number; far: number } | null = null; private rest = 0; private seen = 0; private state: "open" | "tying" | "tied" = "open"; private near = 0;
  heard: (name: string, k?: number, x?: number) => void = () => {};
  constructor(set: number) {
    const t = table, cube = work((w) => soft(w, 1.07, .34)); this.set = this.was = set; const S = SETS[set];
    for (let i = 0; i < MOST; i++) { const pic: IUniform<Texture | null> = { value: null }, ink = { value: new Vector4() }, thing = new Thing(cube.clone(), t.shared, [L.cream], [1.0, 1.9], { frag: INLAY, more: { uSign: pic, uInk: ink } }); t.add(thing); this.cubes.push({ thing, pic, ink, text: "" }); } cube.dispose();
    const none = (n: number) => Array.from({ length: n }, () => ({ x: 0, z: 0, y: -6, s: .001, c: [L.wood] as [number] })), round = work((w) => w.move({ rz: Math.PI / 2 }, (q) => { for (const [from, to, tone, m] of [[-1, -.93, 2, 4], [-.93, -.19, 0, 9], [-.19, .19, 1, 4], [.19, .93, 0, 9], [.93, 1, 2, 4]]) q.ball(.98, 0, { n: 30, m, from, to, tone }); }));
    this.balls = t.lot(round, none(28), [.8, 1.7]); this.thins = t.lot(work((w) => w.move({ rz: Math.PI / 2 }, (q) => q.turn([[0, -.23], [.66, -.23, .15], [.66, .23, .15], [0, .23]], 24))), none(44), [.5, 1.2]); this.spare = { cube: this.cubes.map((_, i) => i).reverse(), ball: Array.from({ length: 28 }, (_, i) => 27 - i), thin: Array.from({ length: 44 }, (_, i) => 43 - i) };
    // what is left over lies in the dish around the dot, and some of it next to everything
    const lie: { x: number; z: number; y: number; turn: number; c: number[] }[] = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + .2; lie.push({ x: Math.sin(a) * 2.5, z: Math.cos(a) * 2.5, y: FLOOR + .98, turn: a + i * 1.3, c: [] }); } for (const [x, z, a] of [[-11.9, 6.8, .4], [-12.9, 4.9, 1.9], [12.3, -7.2, 2.4], [11.6, 8.3, 1.1], [13.4, 7.4, .2]]) lie.push({ x, z, y: .98, turn: a, c: [] }); this.heap = t.lot(round.clone(), lie.map((q, i) => ({ ...q, s: 1, c: this.tones(S.balls, i), at: -9 })), [.8, 1.7]); for (const l of [this.balls, this.thins, this.heap]) l.show(true);
    this.dish = new Thing(work((w) => w.turn([[0, 0], [2.3, 0, .12, 3], [2.7, .22, .1], [4.15, 1.22, .3, 0], [4.28, 1.52, .13], [3.92, 1.50, .1, 3], [2.5, .47, .4], [0, FLOOR]], 56)), t.shared, [L.cream], [3.4, 1.2]); t.add(this.dish);
    const g = CLASP / R, bow = (a0: number, a1: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * R, Y, Math.cos(a) * R]; }), end = (w: Work, l: V3[]) => { w.stick(bend(l, 22), .12, { n: 7, tone: 1 }); const q = l[l.length - 1]; w.move({ x: q[0], y: .30, z: q[2] }, (b) => b.ball(.30, 0, { n: 14, m: 9, tone: 2 })); };
    this.open = new Thing(work((w) => { w.stick(bow(-Math.PI + g, Math.PI - g, 110), .12, { n: 7, tone: 1, caps: false }); for (const s of [1, -1]) { const x = Math.sin(Math.PI - g) * R, z = Math.cos(Math.PI - g) * R; end(w, [[s * (x + .34), Y, z + .05], [s * x, Y, z], [s * (x - .25), .92, z - .5], [s * (x + .1), .5, z - 1.35], [s * (x + 1.1), .13, z - 2.2], [s * (x + 2.5), .13, z - 2.5]]); } }), t.shared, [L.cream, S.ink, S.thin], null);
    this.shut = new Thing(work((w) => { w.stick(bow(-Math.PI, Math.PI, 120), .12, { n: 7, tone: 1, caps: false }); for (const s of [1, -1]) end(w, [[0, Y, -R], [s * .35, .85, -R - .9], [s * .75, .32, -R - 1.55], [s * 1.5, .13, -R - 2.1], [s * 2.6, .13, -R - 2.1 - .3 * s]]); }), t.shared, [L.cream, S.ink, S.thin], null); t.add(this.open, this.shut);
    const { p } = home.value!; p.stop(); p.r = 1.06; p.eager = false; p.stiff = false; p.place(0, FLOOR, 0);
  }
  lay(free: Free) { this.free = free; }
  get tied() { return this.state === "tied"; }
  get busy() { return this.state === "tying" || this.late.length > 0 || [...this.beads.values()].some((b) => b.k < 1); }
  private tones(c: [number, number, number], i: number): [number, number, number] { return i % 2 ? [c[1], c[0], c[2]] : [c[0], c[2] === c[0] ? c[1] : c[i % 4 ? 2 : 1], c[2]]; }
  private wait(t: number, f: () => void) { this.late.push([t, f]); }
  /** what belongs where: letters in the middle of the front, round ones from there to the gap at the back */
  private plan(text: string[], set: number) {
    const S = SETS[set], out: { key: string; pool: Pool; a: number; c: [number, number, number]; text: string }[] = [], wide = text.map((c) => (c === " " ? WIDE.ball : WIDE.cube)), all = text.length ? wide.reduce((a, b) => a + b, 0) + (text.length + 1) * WIDE.thin : WIDE.thin; let s = -all / 2;
    const thin: [number, number, number] = [S.thin, S.thin, S.thin]; for (let i = 0; i <= text.length; i++) { out.push({ key: `t${i}`, pool: "thin", a: (s + WIDE.thin / 2) / R, c: thin, text: "" }); s += WIDE.thin; if (i === text.length) break; const blank = text[i] === " "; out.push({ key: `${blank ? "s" : "c"}${i}`, pool: blank ? "ball" : "cube", a: (s + wide[i] / 2) / R, c: blank ? [S.thin, S.ink, S.thin] : [L.cream, L.cream, L.cream], text: blank ? "" : text[i] }); s += wide[i]; }
    const rest = Math.PI * R - CLASP - all / 2, one = WIDE.ball + WIDE.thin, n = Math.max(0, Math.floor(rest / one)), step = n ? rest / n : 0, air = step - one; for (const side of [-1, 1]) for (let j = 0; j < n; j++) { const far = Math.PI * R - CLASP - step * j; out.push({ key: `b${side}.${j}`, pool: "ball", a: (side * (far - air / 2 - WIDE.ball / 2)) / R, c: this.tones(S.balls, j), text: "" }); if (j < n - 1) out.push({ key: `e${side}.${j}`, pool: "thin", a: (side * (far - step + WIDE.thin / 2)) / R, c: thin, text: "" }); } return out;
  }
  /** puts this on the string. What is there already moves over, what is new hops out of the dish */
  spell(text: string[], set: number) {
    const plan = this.plan(text, set), keep = new Set(plan.map((q) => q.key)), other = set !== this.set; if (other) { this.was = this.set; this.set = set; this.grow = 0; this.heard("paper", .7); const S = SETS[set]; for (const q of [this.open, this.shut]) q.how.value.set(L.cream, S.ink, S.thin, q.how.value.w); this.heap.list.forEach((_, i) => this.wait(.05 + i * .03, () => this.heap.set(i, { c: this.tones(SETS[this.set].balls, i) }))); }
    for (const [key, b] of this.beads) if (!keep.has(key)) { this.beads.delete(key); if (b.k < 0) { this.back(b); continue; } const at = this.at(b); b.from = [at[0], at[1], at[2]]; b.out = true; b.k = -Math.random() * .12; b.T = .5; b.high = 3.5; this.gone.push(b); }
    let fresh = 0; const order = [...plan].sort((a, b) => Math.abs(a.a) - Math.abs(b.a)); order.forEach((q, i) => {
      const b = this.beads.get(q.key); if (b) { b.to = q.a; if (q.pool === "cube") { if (b.text !== q.text) { b.next = q.text; b.hop = 0; b.up = 2.3; b.flip = true; this.heard("bead", i); } if (other) this.ink(b.n, .1 + Math.abs(q.a) * .16); } else if (b.c.some((c, k) => c !== q.c[k])) { const n = b.n, pool = q.pool, me = b; b.c = q.c; if (other) { b.hop = -.06 - Math.abs(q.a) * .16; b.up = .9; } this.wait(other ? .12 + Math.abs(q.a) * .16 : 0, () => (pool === "ball" ? this.balls : this.thins).set(n, { c: me.c })); } return; }
      const n = this.spare[q.pool].pop(); if (n === undefined) return; const w = Math.random() * TAU, r = 1.2 + Math.random() * 1.4, late = this.fresh ? .5 + fresh * .034 : fresh * .035; fresh++; const N: Bead = { pool: q.pool, n, a: q.a, to: q.a, c: q.c, text: q.text, k: -late, T: .52 + Math.random() * .1, from: [Math.sin(w) * r, FLOOR + 1.4, Math.cos(w) * r], high: 4.2 + Math.random() * 1.6, out: false, hop: 9, up: 1, note: i, flip: false, next: null, slot: 0 }; this.beads.set(q.key, N); if (q.pool === "cube") { this.show(n, q.text); this.ink(n, 0); } else (q.pool === "ball" ? this.balls : this.thins).set(n, { c: q.c });
    }); this.fresh = false;
  }
  private ink(n: number, late: number) { const f = () => { const c = lac(SETS[this.set].ink); this.cubes[n].ink.value.set(c.x, c.y, c.z, 1); }; if (late) this.wait(late, f); else f(); }
  private show(n: number, text: string) { const q = this.cubes[n]; if (q.text === text && q.pic.value) return; let s = this.signs.get(text); if (!s) this.signs.set(text, (s = sign(text))); q.pic.value = s; q.text = text; }
  private back(b: Bead) { this.spare[b.pool].push(b.n); if (b.pool === "cube") this.cubes[b.n].thing.show(false); else (b.pool === "ball" ? this.balls : this.thins).set(b.n, { s: .001, y: -6 }); }
  /** the dot jumps into the gap */
  tie(then?: () => void) { if (this.state !== "open") return; this.state = "tying"; const { p } = home.value!; p.stiff = false; p.hop(0, 0, -R, 6.5, .82); this.wait(.95, () => { this.state = "tied"; this.rest = 0; p.stiff = true; this.heard("string"); this.heard("block"); this.wave(.10); then?.(); }); }
  /** and out of it */
  loosen() { if (this.state !== "tied") return; this.state = "open"; this.vel = 0; this.phi -= Math.round(this.phi / TAU) * TAU; const { p } = home.value!; p.stiff = false; p.hop(0, FLOOR, 0, 6, .78); this.heard("string"); }
  /** once around, from the dot to the dot */
  wave(late = 0) { const l = [...this.beads.values()].filter((b) => b.k >= 1).sort((a, b) => a.a - b.a); l.forEach((b, i) => { b.hop = -late - i * .042; b.up = 1.5; }); for (let i = 0; i < l.length; i += 3) this.wait(late + i * .042, () => this.heard("bead", i / 3, Math.sin(l[i].a) * .6)); }
  /** where it is: x, y, z, turned how far, how large, rolled how far */
  private at(b: Bead): [number, number, number, number, number, number] {
    const a = b.a + this.phi, x = Math.sin(a) * R, z = Math.cos(a) * R; let y = Y, over = 0; if (b.hop >= 0 && b.hop < 1) { const u = b.hop; y += b.up * 4 * u * (1 - u); if (b.flip) over = -TAU * ease(u); } if (b.k >= 1 && !b.out) return [x, y, z, a, 1, over];
    const k = clamp(b.k), e = b.out ? k : easeOut(k) * .35 + k * .65, w = 4 * b.high * k * (1 - k); if (b.out) { const q = b.note * 2.4, tx = Math.sin(q) * 2, tz = Math.cos(q) * 2; return [mix(b.from[0], tx, e), mix(b.from[1], FLOOR + 1.6, e) + w, mix(b.from[2], tz, e), a + k * 3, 1 - clamp((k - .7) / .3) * .99, k * 5]; }
    return [mix(b.from[0], x, e), mix(b.from[1], Y, e) + w, mix(b.from[2], z, e), a + (1 - e) * 4, .35 + .65 * clamp(k * 4), (1 - e) * 5];
  }
  private point(x: number, y: number): [number, number] { this.ray.setFromCamera(new Vector2(x, y), table.cam); const { origin: o, direction: d } = this.ray.ray, k = (Y - o.y) / d.y; return [o.x + d.x * k, o.z + d.z * k]; }
  /** a finger on the screen (-1..1): it turns the bracelet, or only touches one bead */
  down(x: number, y: number) { const [a, b] = this.point(x, y); this.held = { a: Math.atan2(a, b), phi: this.phi, t: 0, far: 0 }; this.vel = 0; }
  move(x: number, y: number) { const h = this.held; if (!h) return; const [p, q] = this.point(x, y), a = Math.atan2(p, q); let d = a - h.a; d -= Math.round(d / TAU) * TAU; h.a = a; h.far += Math.abs(d) * R; if (this.state !== "tied" || h.far < .7 || Math.hypot(p, q) < 1.5) return; this.phi += d; this.vel = mix(this.vel, clamp(d / Math.max(.008, h.t), -9, 9), .5); h.t = 0; this.rest = 0; }
  up(x: number, y: number) { const h = this.held; this.held = null; if (!h) return; if (h.t > .12) this.vel = 0; if (h.far >= .7) return; const [p, q] = this.point(x, y), r = Math.hypot(p, q), d = home.value!.p; if (Math.hypot(p - d.foot.x, q - d.foot.z) < 1.9) { if (!d.busy) { d.hop(d.foot.x, d.foot.y, d.foot.z, 2.4, .5); this.heard("tap"); } return; } if (Math.abs(r - R) > 2) return; const a = Math.atan2(p, q) - this.phi; let best: Bead | null = null, far = .16; for (const b of this.beads.values()) { let e = Math.abs(b.a - a) % TAU; if (e > Math.PI) e = TAU - e; if (e < far && b.k >= 1) { far = e; best = b; } } if (best) { best.hop = 0; best.up = 2; this.heard("bead", Math.round((best.a / Math.PI) * 9 + 10), p / 12); } }
  tick(t: number, dt: number): View {
    const { p } = home.value!, f = table.floor; if (!this.laid) { this.laid = true; for (let k = 0; k < 9; k++) f.sheet(k, null); this.heard("cubes", .8); }
    for (const w of [...this.late]) { w[0] -= dt; if (w[0] <= 0) { this.late.splice(this.late.indexOf(w), 1); w[1](); } }
    // the paper below: a new colour opens like a flower on top of the old one
    this.grow = Math.min(1, this.grow + dt / .6); const lay = (i: number, set: number, k: number) => { const S = SETS[set], w = 14.5 * k; if (k <= 0) { f.sheet(i, null); return; } f.sheet(i, { x: 0, z: -.4, w, round: true, color: paper(S.sheet), up: .06, petals: [28, 1.3 * Math.min(1, k * 1.2)], dots: [56, .3 * Math.min(1, k), 1.9 * Math.min(1, k + .1)], ink: paper(S.rim) }); }; if (this.grow < 1) { lay(0, this.was, 1); lay(1, this.set, easeOut(this.grow) * .999 + .001); } else { lay(0, this.set, 1); f.sheet(1, null); }
    const h = this.held; if (h) h.t += dt; if (this.state === "tied") { if (!h) { this.phi += this.vel * dt; this.vel *= Math.exp(-dt * 1.5); this.rest = Math.abs(this.vel) < .12 ? this.rest + dt : 0; if (this.rest > 1.4) { const to = Math.round(this.phi / TAU) * TAU; this.phi += (to - this.phi) * (1 - Math.exp(-dt * 2.2 * clamp((this.rest - 1.4) / 1.2))); } } } else this.phi += (0 - this.phi) * (1 - Math.exp(-dt * 7)); const n = Math.floor(this.phi / .26); if (n !== this.seen) { this.seen = n; if (this.state === "tied") this.heard("tick", clamp(Math.abs(this.vel) * .12 + .12, 0, .6)); }
    for (const l of [[...this.beads.values()], this.gone]) for (const b of l) {
      if (b.k < 1) { const was = b.k; b.k = b.k < 0 ? Math.min(0, b.k + dt) : b.k + dt / b.T; if (b.k >= 1) { b.k = 1; if (b.out) { this.back(b); continue; } if (b.pool !== "thin") this.heard("bead", b.note % 10, Math.sin(b.a) * .5); } if (was < 0 && b.k < 0) { if (!b.out) continue; } } if (b.hop < 1) { const was = b.hop; b.hop += b.hop < 0 ? dt : dt / (.34 + b.up * .07); if (b.flip && b.next !== null && was < .5 && b.hop >= .5) { this.show(b.n, b.next); b.text = b.next; b.next = null; } if (b.hop >= 1) { b.hop = 9; b.flip = false; } } b.a += (b.to - b.a) * (1 - Math.exp(-dt * 11));
      const [x, y, z, a, s, over] = this.at(b); if (b.pool === "cube") { const q = this.cubes[b.n].thing; q.at.set(x, y, z); q.turn.set(over, a, 0); q.s = Math.max(.001, s); q.show(true); q.put(); } else (b.pool === "ball" ? this.balls : this.thins).set(b.n, { x, y, z, turn: a, s: Math.max(.001, s), at: -99 });
    } this.gone = this.gone.filter((b) => b.k < 1);
    const shut = this.state === "tied"; this.open.turn.y = this.shut.turn.y = this.phi; this.open.put(); this.shut.put(); this.open.show(!shut); this.shut.show(shut); this.dish.put(); this.dish.show(true); if (shut && !p.busy) p.foot.set(-Math.sin(this.phi) * R, 0, -Math.cos(this.phi) * R); p.tick(dt); void t; return this.eye(dt);
  }
  private eye(dt: number): View {
    const q = (this.area ??= [...this.free] as Free), e = 1 - Math.exp(-dt * 6); this.free.forEach((v, i) => { q[i] += (v - q[i]) * e; }); const a = stage.aspect, [t, b, l, r] = q, H = stage.cssH, W = stage.cssW; this.near += ((this.state === "open" ? 0 : 1) - this.near) * (1 - Math.exp(-dt * 2.4)); const k = this.near;
    frame(this.v, { mid: new Vector3(0, .6, -.7), w: mix(22.6, 21.2, k), h: mix(25, 23.6, k), pitch: mix(1.06, .96, k), yaw: 0, fov: 26, top: t / H, bottom: b / H, left: l / W, right: r / W }, a); return this.look(this.v);
  }
  private look(v: View): View { v.sharp.set(0, Y, 5.5); v.mid.set(0, 0, 0); v.reach = 19; v.tall = 9; v.open = .2; v.haze = 260; v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.roll = 0; tint(v, MOOD.day); return v; }
  /** the same for a picture to keep */
  portrait(aspect: number): View { const v = view(); frame(v, { mid: new Vector3(0, .4, -.9), w: 24, h: 21, pitch: 1.0, yaw: 0, fov: 26, top: .02, bottom: .02, left: .02, right: .02 }, aspect); return this.look(v); }
  end() { const t = table; for (const q of [this.dish, this.open, this.shut, ...this.cubes.map((c) => c.thing)]) { t.drop(q); q.free(); } for (const q of [this.balls, this.thins, this.heap]) { t.drop(q); q.free(); } for (const s of this.signs.values()) s.dispose(); const { p } = home.value!; p.held = null; p.stop(); p.stiff = false; p.r = .98; }
}
/** a soft line through these points */
function bend(l: V3[], n: number): V3[] { const o: V3[] = [], P = (i: number) => l[Math.max(0, Math.min(l.length - 1, i))]; for (let k = 0; k <= n; k++) { const s = (k / n) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(s)), t = s - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); o.push([0, 1, 2].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as V3); } return o; }
