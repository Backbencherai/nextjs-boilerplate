import { Raycaster, Vector2, Vector3, type Texture } from "three";
import { home, stage, table } from "../../app/director";
import { MOOD, tint } from "../../story/mood";
import { clamp, mix } from "../../story/script";
import { frame, view, type View } from "../../story/view";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { drawn, Thing } from "../../world/things";
import { FEET, SHAPES } from "../../world/toys";
import { FRAG, LAC as L, type Lot } from "../../world/wood";
import type { Free, Scene } from "../parts";
import { fits, has, Player, ring, RINGS, STEPS, type Rows } from "./notes";

/* A wheel of wood with rings of holes. Every ring is a note, every peg is when it sounds, and the dot hops around on their heads and
   plays them. If there is a rest, it jumps higher and stays up longer: so one can see the rhythm, too. */
type Hole = { r: number; s: number };
export const RADII = [4.4, 6.45, 8.45, 10.4, 12.3], DISC = 13.9;
/** the lac of the pegs, from the middle outwards */
export const TINT = [L.plum, L.teal, L.turmeric, L.indigo, L.pink];
const TOP = 2, DISH = 1.34, PEG = 1.43, HOLES = 8 + STEPS * (RINGS - 1), TAU = Math.PI * 2, LEAD = .78, PX = 1536;
const at = (r: number, s: number) => (r ? 8 + (r - 1) * STEPS + s : s >> 1), of = (i: number): Hole => (i < 8 ? { r: 0, s: i * 2 } : { r: 1 + ((i - 8) >> 4), s: (i - 8) & 15 });
const PALE = ["#dcc6d6", "#b9ded7", "#fbe3ab", "#c0cbec", "#fad6dc"], DEEP = ["#6c2c5e", "#0f8480", "#d98f08", "#22408f", "#e07f97"];
/** what is painted on top of it */
function face(): Texture {
  return drawn(PX, PX, (g) => {
    const K = PX / (2 * DISC), C = (r: number, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }, B = (x: number, y: number, r: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }; g.scale(K, K); g.translate(DISC, DISC); g.fillStyle = "#ebc992"; g.fillRect(-DISC, -DISC, DISC * 2, DISC * 2);
    for (let i = 0; i < 260; i++) { g.globalAlpha = .03 + Math.random() * .05; C(Math.random() * DISC, Math.random() < .5 ? "#a9743a" : "#fff0cf", .03 + Math.random() * .11); } g.globalAlpha = 1;
    RADII.forEach((r, i) => { C(r, PALE[i], 1.52); g.globalAlpha = .10; for (let k = 0; k < 16; k++) C(r + (Math.random() - .5) * 1.4, Math.random() < .5 ? "#fff" : "#7a4a24", .05); g.globalAlpha = 1; C(r - .80, DEEP[i], .09); C(r + .80, DEEP[i], .09); });
    // petals around the hollow in the middle, and a border where the beats are
    for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * TAU); g.fillStyle = i % 2 ? "#22408f" : "#f0a60c"; g.beginPath(); g.moveTo(0, -2.28); g.quadraticCurveTo(.52, -2.72, 0, -3.34); g.quadraticCurveTo(-.52, -2.72, 0, -2.28); g.fill(); g.restore(); }
    for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU, x = Math.sin(a) * 13.42, y = -Math.cos(a) * 13.42; if (i % 4) B(x, y, .09, "#8a5a30"); else if (i % 16) B(x, y, .17, "#22408f"); } for (const k of [0, 1, 2, 3]) { g.save(); g.rotate((k / 4) * TAU); g.fillStyle = k ? "#22408f" : "#e8701a"; g.beginPath(); g.moveTo(0, -13.10); g.lineTo(.42, -13.74); g.lineTo(-.42, -13.74); g.fill(); g.restore(); }
    for (let i = 0; i < HOLES; i++) { const { r, s } = of(i), a = (s / STEPS) * TAU, x = Math.sin(a) * RADII[r], y = -Math.cos(a) * RADII[r]; const q = g.createRadialGradient(x + .15, y + .15, .08, x, y, .46); q.addColorStop(0, "#54331a"); q.addColorStop(.62, "#2c180c"); q.addColorStop(1, "#1a0d06"); B(x, y, .46, q); g.strokeStyle = "rgba(255,240,210,.75)"; g.lineWidth = .07; g.beginPath(); g.arc(x, y, .49, -.25, 1.85); g.stroke(); }
  });
}
const WHEEL = FRAG.replace("uniform vec3 uPal[17]", "uniform sampler2D uTop;uniform vec3 uPal[17]").replace("base*=.96+.07*soil;", `base*=.96+.07*soil;if(tone>4.5&&tone<5.5){base=pow(texture(uTop,vec2(vP.x,-vP.z)*${(.5 / DISC).toFixed(6)}+.5).rgb,vec3(2.2));raw=.55;}`);

export class Board implements Scene {
  readonly player: Player; /** one tap sets so many pegs, all around */ fold = 1;
  private wheel: Thing; private pic: Texture; private pegs: Lot; private folk: Thing[]; private free: Free = [70, 250, 0, 0]; private area: Free | null = null; private v = view(); private ray = new Raycaster(); private laid = false; private late: [number, () => void][] = [];
  private on: boolean[] = Array(HOLES).fill(false); private y = new Float32Array(HOLES); private fall = new Float32Array(HOLES); private size = new Float32Array(HOLES); private gone = new Uint8Array(HOLES); private up = new Set<number>();
  /** the finger: over which hole, and whether it has lifted a peg that was already there */ private hand: { hole: Hole | null; first: Hole | null; lifted: boolean; dot: boolean; was: Rows } | null = null; private cursor: Hole | null = null;
  /** the dot jumps from step a to step z */ private a = 0; private z = 0; private ya = TOP; private seen = -1; private psi = 0; private disc = 0; private near = 0; private song = false; private sings = false; private way: "tall" | "wide" | "tight" = "tall";
  heard: (name: string, k?: number, x?: number) => void = () => {}; /** she has changed something herself */ changed: (rows: Rows) => void = () => {}; /** she wants it to play, or to stop: she has touched the dot */ poked: () => void = () => {};
  constructor(rows: Rows, speed: number) {
    const t = table; this.player = new Player(rows, speed); this.pic = face();
    this.wheel = new Thing(work((w) => w.turn([[0, 0], [12.7, 0, .2, 0], [13.9, .42, .25, 0], [13.98, 1.0, .1, 1], [13.9, 1.42, .1, 0], [13.72, TOP, .16, 5], [2.06, TOP, .10, 3], [1.45, 1.5, .5, 3], [0, DISH]], 128)), t.shared, [L.indigo, L.turmeric, L.cream], [13.4, 2], { frag: WHEEL, more: { uTop: { value: this.pic } } }); t.add(this.wheel);
    this.pegs = t.lot(work((w) => w.turn([[0, -.3], [.34, -.3, .03, 3], [.34, .44, .05, 3], [.72, .54, .16, 0], [.84, .86, .2, 0], [.68, 1.2, .2, 0], [.34, 1.38, .08, 1], [0, PEG]], 26)), Array.from({ length: HOLES }, (_, i) => ({ x: 0, z: 0, y: -6, s: .001, c: [TINT[of(i).r], of(i).r === 2 ? L.orange : L.cream] as [number, number], turn: i })), [.01, .01]); this.pegs.show(true);
    this.folk = [new Thing(SHAPES.lady(1), t.shared, [L.plum, L.turmeric, L.black], FEET.lady as [number, number]), new Thing(SHAPES.man(1), t.shared, [L.leaf, L.cream, L.indigo], FEET.man as [number, number])]; for (const f of this.folk) { f.s = 1.25; t.add(f); }
    const { p } = home.value!; p.stop(); p.r = .95; p.eager = true; p.stiff = false; p.place(0, DISH, 0); this.show(rows, .35);
  }
  lay(free: Free) { this.free = free; }
  private wait(t: number, f: () => void) { this.late.push([t, f]); }
  /** these pegs, and no others. They come one after the other, once around */
  show(rows: Rows, first = 0) { this.player.rows = [...rows]; let n = 0; for (let i = 0; i < HOLES; i++) { const { r, s } = of(i), want = has(rows, r, s); this.late = this.late.filter((l) => (l as { i?: number } & typeof l).i !== i); if (want === this.on[i]) continue; const l: [number, () => void] & { i?: number } = [first + s * .036 + r * .016, () => { this.on[i] = want; }]; l.i = i; this.late.push(l); n++; } return n; }
  private set(rows: Rows) { this.player.rows = rows; for (let i = 0; i < HOLES; i++) { const { r, s } = of(i); this.on[i] = has(rows, r, s); } }
  get playing() { return this.player.on; }
  play() { if (this.player.on) return; this.seen = -1; this.a = 0; this.z = this.next(0); this.player.play(LEAD); const s = this.spot(0), { p } = home.value!; p.eager = false; p.hop(Math.sin(0) * s.r, s.y, -s.r, 4.4, LEAD - .12); this.ya = s.y; }
  stop() { if (!this.player.on) return; this.player.stop(); const { p } = home.value!; p.hop(0, DISH, 0, 4.2, .62); this.wait(.74, () => { this.heard("tock", .8); if (!this.player.on) p.eager = true; }); }
  /** it is a record now, and turns. sings: one can hear something */
  record(on: boolean) { if (on) this.stop(); this.song = on; this.up.clear(); this.hand = null; this.cursor = null; }
  sing(on: boolean) { this.sings = on; }
  /** where the dot lands at this step: on the outermost peg, or on the bare wood */
  private spot(n: number): { r: number; y: number; peg: number } { const { rows } = this.player; for (let b = 0; b < STEPS; b++) for (let r = RINGS - 1; r >= 0; r--) if (has(rows, r, n - b)) return b ? { r: RADII[r], y: TOP, peg: -1 } : { r: RADII[r], y: TOP + PEG, peg: at(r, ((n % STEPS) + STEPS) % STEPS) }; return { r: RADII[RINGS - 1], y: TOP, peg: -1 }; }
  private next(n: number) { for (let k = n + 1; ; k++) if (k % 4 === 0 || this.player.rows.some((_, r) => has(this.player.rows, r, k))) return k; }
  /** the finger is here (-1..1). Which hole is that? null: none of them, "dot": the middle */
  private under(x: number, y: number): Hole | "dot" | null {
    this.ray.setFromCamera(new Vector2(x, y), table.cam); const { origin: o, direction: d } = this.ray.ray, k = (TOP + .8 - o.y) / d.y, px = o.x + d.x * k, pz = o.z + d.z * k, l = Math.hypot(px, pz); if (l < 2.7) return "dot"; if (l > DISC + 1.4) return null; const a = Math.atan2(px, -pz); let best: Hole | null = null, far = 1e9;
    for (let r = 0; r < RINGS; r++) { const e = r ? STEPS : STEPS / 2, q = Math.round((a / TAU) * e), b = a - (q / e) * TAU, f = (l - RADII[r]) ** 2 + (RADII[r] * b) ** 2; if (f < far) { far = f; best = { r, s: ((q * (STEPS / e)) % STEPS + STEPS) % STEPS }; } } return best;
  }
  /** the same hole, and the ones across */
  private all(h: Hole) { return Array.from({ length: this.fold }, (_, k) => at(h.r, (h.s + (k * STEPS) / this.fold) % STEPS)); }
  private hover(h: Hole | null) { this.up.clear(); if (h) for (const i of this.all(h)) this.up.add(i); }
  private note(h: Hole) { if (!this.player.on) this.heard("note", ring(h.r), Math.sin((h.s / STEPS) * TAU) * .4); else this.heard("tap", .5); }
  down(x: number, y: number) {
    if (this.song) return; this.cursor = null; const u = this.under(x, y), was = [...this.player.rows]; if (u === "dot" || !u) { this.hover(null); this.hand = { hole: null, first: null, lifted: false, dot: u === "dot", was }; return; } const lifted = has(was, u.r, u.s); if (lifted) { const rows = [...was]; for (const i of this.all(u)) { const q = of(i); rows[q.r] &= ~(1 << q.s); } this.set(rows); this.heard("pick", .7); } else this.note(u); this.hover(u); this.hand = { hole: u, first: u, lifted, dot: false, was };
  }
  move(x: number, y: number) { if (this.song) return; const h = this.hand, u = this.under(x, y), q = u === "dot" ? null : u; if (!h) { /* a mouse that only looks */ this.cursor = null; this.hover(q && !has(this.player.rows, q.r, q.s) ? q : null); return; } if (!h.first || (q?.r === h.hole?.r && q?.s === h.hole?.s)) return; h.hole = q; this.hover(q); if (q) this.note(q); }
  out() { if (!this.hand) this.hover(null); }
  release(cancel = false) {
    const h = this.hand; this.hand = null; if (!h) return; this.hover(null); if (cancel) { this.set(h.was); return; } if (h.dot) { this.poked(); return; } if (!h.first) return; const same = h.hole && h.hole.r === h.first.r && h.hole.s === h.first.s; if (h.lifted && (same || !h.hole)) { this.heard("tock", .7); this.changed([...this.player.rows]); return; } if (!h.hole) return; this.put(h.hole);
  }
  private put(h: Hole) { const rows = [...this.player.rows]; for (const i of this.all(h)) { const q = of(i); rows[q.r] |= 1 << q.s; this.y[i] = Math.max(this.y[i], 1.2); } this.set(rows); this.changed([...rows]); }
  /** without a finger: the arrows walk over the holes, Enter sets a peg or takes it out */
  key(k: string) {
    if (this.song) return false; const c = this.cursor ?? { r: RINGS - 1, s: 0 }; if (k === "Enter") { if (!this.cursor) { this.cursor = c; } else if (has(this.player.rows, c.r, c.s)) { const rows = [...this.player.rows]; for (const i of this.all(c)) { const q = of(i); rows[q.r] &= ~(1 << q.s); } this.set(rows); this.heard("tock", .7); this.changed([...rows]); } else this.put(c); }
    else { const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }[k]; if (!d) return false; const r = clamp(c.r + d[0], 0, RINGS - 1); let s = (c.s + d[1] + STEPS) % STEPS; if (!fits(r, s)) s = (s + (d[1] || 1) + STEPS) % STEPS; this.cursor = { r, s }; this.note(this.cursor); } this.hover(has(this.player.rows, this.cursor!.r, this.cursor!.s) ? null : this.cursor); return true;
  }
  /** the paper below. On a small screen it is only a little larger than the wheel */
  private cloth() { const s = this.way === "tight"; table.floor.sheet(0, { x: 0, z: 0, w: s ? 15.1 : 17.6, round: true, color: paper(L.sky), ink: paper(L.cream), up: .06, petals: [32, s ? .9 : 1.3], ...(s ? {} : { dots: [64, .32, 1.95] as [number, number, number] }) }); }
  private place(): "tall" | "wide" | "tight" { const [t, b, l, r] = this.free, h = stage.cssH - t - b, w = stage.cssW - l - r; return h < 430 || w < 300 ? "tight" : h / w < .95 ? "wide" : "tall"; }
  tick(t: number, dt: number): View {
    const { p } = home.value!, f = table.floor; if (!this.laid) { this.laid = true; for (let k = 0; k < 9; k++) f.sheet(k, null); this.way = this.place(); this.cloth(); this.heard("cubes", .7); } else { const w = this.place(); if (w !== this.way) { this.way = w; this.cloth(); } }
    for (const w of [...this.late]) { w[0] -= dt; if (w[0] <= 0) { this.late.splice(this.late.indexOf(w), 1); w[1](); } }
    // the wheel: a record while the song plays, and straight again for the board
    this.disc += ((this.song && this.sings ? 1.15 : 0) - this.disc) * (1 - Math.exp(-dt * 2.2)); if (this.song) this.psi += this.disc * dt; else if (this.psi) { const to = Math.ceil(this.psi / TAU - .02) * TAU; this.psi += (to - this.psi) * (1 - Math.exp(-dt * 4.5)); if (to - this.psi < .002) this.psi = 0; } this.wheel.turn.y = -this.psi; this.wheel.put(); this.wheel.show(true); p.spin = this.song ? -this.disc : 0;
    this.player.tick(dt); const { b, on } = this.player; if (on && b >= 0) this.dance(b, p);
    this.peg(t, dt); this.dolls(t, b, on); p.tick(dt); return this.eye(dt);
  }
  private dance(b: number, p: NonNullable<typeof home.value>["p"]) {
    if (p.busy) p.stop(); while (this.seen < Math.floor(b)) { this.seen++; for (let r = 0; r < RINGS; r++) if (has(this.player.rows, r, this.seen)) { const i = at(r, this.seen % STEPS); if (this.y[i] < .02) this.fall[i] = this.spot(this.seen).peg === i ? 7 : 13; } if (this.seen === 0) p.press(.5); }
    while (b >= this.z) { this.a = this.z; this.z = this.next(this.a); const s = this.spot(this.a); this.ya = s.y; p.press(.34 + .1 * (this.z - this.a)); if (s.peg < 0) this.heard("tock", .35, Math.sin((this.a / STEPS) * TAU) * .5); }
    const A = this.spot(this.a), Z = this.spot(this.z), n = this.z - this.a, u = clamp((b - this.a) / n), T = n * this.player.step, top = Math.max(this.ya, Z.y) + .6 + 3.1 * T, rise = top - this.ya, down = top - Z.y, k0 = Math.sqrt(rise) / (Math.sqrt(rise) + Math.sqrt(down)), h = u < k0 ? top - rise * (1 - u / k0) ** 2 : top - down * ((u - k0) / (1 - k0)) ** 2, a = (mix(this.a, this.z, u) / STEPS) * TAU, r = mix(A.r, Z.r, u);
    p.foot.set(Math.sin(a) * r, h, -Math.cos(a) * r); p.air = 0;
  }
  private peg(t: number, dt: number) {
    for (let i = 0; i < HOLES; i++) {
      const up = this.up.has(i), on = this.on[i], { r, s } = of(i); if (!up && !on) { if (this.size[i] <= 0) { if (!this.gone[i]) { this.gone[i] = 1; this.pegs.set(i, { y: -6, s: .001 }); } continue; } this.size[i] -= dt / .15; this.y[i] += 24 * dt; }
      else { if (this.size[i] <= 0) { this.size[i] = .01; this.y[i] = up ? 1.1 : 5.2; this.fall[i] = 0; } this.size[i] = Math.min(1, this.size[i] + dt / .11); if (up) { this.fall[i] = 0; this.y[i] += (1.5 + Math.sin(t * 5.5) * .1 - this.y[i]) * (1 - Math.exp(-dt * 20)); } else if (this.y[i] > 0 || this.fall[i] > 0) { this.fall[i] -= 150 * dt; this.y[i] += this.fall[i] * dt; if (this.y[i] <= 0) { this.y[i] = 0; if (this.fall[i] < -18) { if (!this.player.on) this.heard("clack", clamp(-this.fall[i] / 60, .1, .7), Math.sin((s / STEPS) * TAU) * .5); this.fall[i] *= -.26; } else this.fall[i] = 0; } } }
      this.gone[i] = 0; const a = (s / STEPS) * TAU + this.psi; this.pegs.set(i, { x: Math.sin(a) * RADII[r], z: -Math.cos(a) * RADII[r], y: TOP + this.y[i], s: Math.max(.001, this.size[i]), at: -99 });
    }
  }
  private dolls(t: number, b: number, on: boolean) {
    const w = this.way === "wide", hops = on ? b / 4 : this.song && this.sings ? t * .933 : 0; this.folk.forEach((f, i) => { const s = i ? 1 : -1, u = ((((hops + i * .5) % 1) + 1) % 1) * 2, y = hops > 0 && u < 1 ? 4 * u * (1 - u) * 1.1 : 0; f.at.set(s * (w ? 18.6 : 5.6), y, w ? -7 : -18.6); f.turn.set(0, w ? s * -.75 : s * -.16, hops > 0 ? Math.sin(hops * TAU) * .07 : 0); f.put(); f.show(this.way !== "tight"); });
  }
  private eye(dt: number): View {
    const q = (this.area ??= [...this.free] as Free), e = 1 - Math.exp(-dt * 6); this.free.forEach((v, i) => { q[i] += (v - q[i]) * e; }); const a = stage.aspect, [t, b, l, r] = q, H = stage.cssH, W = stage.cssW, w = this.way; this.near += ((this.song ? 1 : 0) - this.near) * (1 - Math.exp(-dt * 2.2)); const k = this.near;
    frame(this.v, { mid: new Vector3(0, 1, w === "tall" ? mix(-3.3, -2.6, k) : w === "wide" ? mix(-1, -.4, k) : -.3), w: w === "wide" ? 45 : 29.5, h: w === "tall" ? 33 : w === "wide" ? 30 : 27.4, pitch: mix(w === "tight" ? 1.16 : 1.06, .80, k), yaw: 0, fov: 26, top: t / H, bottom: b / H, left: l / W, right: r / W }, a); return this.look(this.v);
  }
  private look(v: View): View { v.sharp.set(0, TOP, 3); v.mid.set(0, 0, -2); v.reach = 25; v.tall = 11; v.open = .2; v.haze = 260; v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.roll = 0; tint(v, MOOD.day); return v; }
  /** straight from above, as a picture to keep */
  portrait(aspect: number): View { for (const f of this.folk) f.show(false); const v = view(); frame(v, { mid: new Vector3(0, 1, 0), w: 31.5, h: 30, pitch: 1.34, yaw: 0, fov: 24, top: .02, bottom: .02, left: .02, right: .02 }, aspect); return this.look(v); }
  end() { const t = table; for (const q of [this.wheel, ...this.folk]) { t.drop(q); q.free(); } t.drop(this.pegs); this.pegs.free(); this.pic.dispose(); const { p } = home.value!; p.stop(); p.spin = 0; p.eager = false; p.r = .98; }
}
