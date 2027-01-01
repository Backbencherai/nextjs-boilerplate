import { Raycaster, Vector2, Vector3, type Texture } from "three";
import { home, stage, table } from "../../app/director";
import { MOOD, tint } from "../../story/mood";
import { clamp, ease, mix, smooth } from "../../story/script";
import { Crew, frame, type View } from "../../story/view";
import { Cubes } from "../../world/cubes";
import { work } from "../../world/kit";
import { sawn, type Name } from "../../world/lettering";
import { paper } from "../../world/mandala";
import { Block, drawn, Thing } from "../../world/things";
import { FEET, SHAPES } from "../../world/toys";
import { LAC as L, repaint } from "../../world/wood";
import type { Free, Scene } from "../parts";
import { DOLLS, type Pair } from "./toys";

/* What somebody is making for somebody else, in small: two dolls on a little stage and the name in front of them; five pictures in a
   row; the picture that is waiting at the end. And in the end nothing but paper, and the dot on it. That is how it begins for the other one. */
export type What = "name" | "pics" | "last" | "first";
type Piece = { q: Thing; text: string; /** where it stands, and where it should */ x: number; to: number; /** seconds until it stands there; below 0 it is long there */ late: number; hop: number };
const HIGH = 5.4, THICK = 1.75, WIDE = 16.6, TALL = 7, FRONT = 4.3, STEP = 3.1, BACK = -2.5, BIG = 1.28, ROW = 62, GAP = 12.9, W = 10.4, H = 14.62, EMPTY = new Vector3(-64, 0, 6), NX = 9, NY = 12, CUBE = 1.42, WALL = -6.4;
const INKS: [number][] = [[L.indigo], [L.turmeric], [L.teal], [L.pink], [L.orange], [L.leaf], [L.plum], [L.sky]];
/** a picture as a print, with a few words below it */
const card = (c: HTMLCanvasElement, note: string): Texture => drawn(W * 70, H * 70, (g) => { g.scale(70, 70); g.fillStyle = "#f7f0e2"; g.fillRect(0, 0, W, H); const w = W - .9, h = H - 1.95, k = Math.max(w / c.width, h / c.height); g.imageSmoothingQuality = "high"; g.save(); g.beginPath(); g.rect(.45, .45, w, h); g.clip(); g.drawImage(c, .45 + (w - c.width * k) / 2, .45 + (h - c.height * k) / 2, c.width * k, c.height * k); g.restore(); if (!note) return; g.fillStyle = "#3a2a22"; g.textAlign = "center"; g.textBaseline = "middle"; let s = .84; g.font = `${s}px Mansalva, Baloo`; const m = g.measureText(note).width; if (m > w) { s *= w / m; g.font = `${s}px Mansalva, Baloo`; } g.fillText(note, W / 2, H - .75); });

export class Sample implements Scene {
  what: What = "name"; i = 0; /** so much of the window belongs to the words above (px) */ words = 0; heard: (name: string, k?: number, x?: number) => void = () => {};
  private was: What | null = null; private crew: Crew; private free: Free = [60, 400, 0, 0]; private area: Free | null = null; private above = 0; private laid = false; private ray = new Raycaster(); private late: [number, () => void][] = []; private here = true; private clock = 0;
  private name_: Name | null = null; private letters: Piece[] = []; private gone: Piece[] = []; private k = 1; private pin: Thing | null = null; private pinned = 0; private podium: Thing; private arch: Thing; private up = 1;
  private pair: Pair; private dolls = new Map<string, Thing>(); /** how far each of the two is in its jump, and who it will be then */ private jump = [{ k: 1, next: -1 }, { k: 1, next: -1 }]; private aside = 0;
  private blocks: { b: Block; k: number; on: boolean }[]; private px = ROW; private cubes: Cubes; private wall = -1.4; private roll = 0; private spot = ""; private r = 1.1;
  constructor(pair: Pair, readonly paint: number) {
    const t = table; this.pair = [...pair]; this.podium = new Thing(work((w) => w.turn([[0, 0], [6.5, 0, .16, 1], [6.5, .62, .12, 1], [5.9, .74, .1, 0], [5.9, STEP - .7, .1, 0], [6.3, STEP - .6, .12, 2], [6.3, STEP, .16, 2], [0, STEP]], 64)), t.shared, [L.teal, L.turmeric, L.cream], [6.1, 2.6]); this.arch = new Thing(SHAPES.rainbow(1), t.shared, [L.pink, L.cream, L.indigo], null);
    this.blocks = [0, 1, 2, 3, 4].map(() => { const b = new Block(t.shared, W, H); t.add(b); return { b, k: 0, on: false }; }); this.cubes = new Cubes(t.shared, NX, NY, CUBE, (x, y, luck) => (y / NY) * 1.1 + Math.abs(x - (NX - 1) / 2) * .03 + luck * .3); this.cubes.at.set(0, (NY * CUBE) / 2, WALL); this.cubes.turn.x = -.02; this.cubes.from.value.set(0, 0, WALL - 6, 34); this.cubes.bright.value.set(1, 1, 1.05, 0); this.cubes.put(); t.add(this.podium, this.arch, this.cubes);
    this.crew = new Crew(this.eyes.name); const { p } = home.value!; p.stop(); p.held = null; p.stiff = false; p.eager = false; p.round(); p.r = this.r = 1.1; p.place(-15, 0, 9);
  }
  lay(free: Free) { this.free = free; }
  /** the floor has been used for something else in between */
  again = () => { this.laid = false; this.spot = ""; };
  private wait(t: number, f: () => void) { this.late.push([t, f]); }
  /** a name in wood. What stands there already moves over, what is new drops in */
  write(sign: string) {
    if (!this.here) return; const n = sawn(sign, "800 SIZE Baloo", HIGH, THICK, 1); if (!n.letters.length) return; const first = !this.name_; this.name_ = n; const old = [...this.letters]; let fresh = 0; this.letters = n.letters.map((l, j) => {
      const at = old.findIndex((q) => q.text === l.text), was = at >= 0 ? old.splice(at, 1)[0] : null; if (was) { l.shape.dispose(); was.to = l.x; if (Math.abs(was.x - l.x) > .3) was.hop = Math.max(was.hop, 0) || .001; return was; }
      const q = new Thing(l.shape, table.shared, INKS[(j + 1) % INKS.length], null, { luck: .31 + j * .07 }); table.add(q); const late = (first ? .55 : 0) + fresh++ * .085; this.wait(late + .44, () => this.heard("letter", j / n.letters.length)); return { q, text: l.text, x: l.x, to: l.x, late: late + .44, hop: 0 };
    }); this.letters.forEach((q, j) => q.q.how.value.setX(INKS[(j + 1) % INKS.length][0]).setY(INKS[(j + 1) % INKS.length][0]).setZ(INKS[(j + 1) % INKS.length][0])); for (const q of old) { q.late = -.0001; this.gone.push(q); }
    const r = n.dot[2]; if (this.pin) { table.drop(this.pin); this.pin.free(); } this.pin = new Thing(work((w) => w.stick([[n.dot[0], n.dot[1] - r - 1.5, 0], [n.dot[0], n.dot[1], 0]], .12, { n: 8, tone: 6 })), table.shared, [L.turmeric], null); table.add(this.pin); this.pinned = -.5 - fresh * .085 - (first ? .5 : 0); this.spot = this.what === "first" ? this.spot : "";
  }
  get kind() { return this.name_?.kind; }
  private doll(who: 0 | 1, n: number) { const key = `${who}${n}`; let q = this.dolls.get(key); if (!q) { const d = DOLLS[n]; q = new Thing(SHAPES[d.shape](1), table.shared, d.c, FEET[d.shape] as [number, number], { luck: .37 }); table.add(q); this.dolls.set(key, q); } return q; }
  /** another doll hops onto the stage */
  swap(pair: Pair) { for (const w of [0, 1] as const) { const j = this.jump[w]; if ((j.next < 0 ? this.pair[w] : j.next) === pair[w]) continue; j.k = j.k >= 1 ? 0 : Math.min(j.k, .45); j.next = pair[w]; this.heard("hop", .7, w ? .3 : -.3); } }
  /** everything is painted anew, and hops with joy */
  box(n: number) { repaint(n); this.laid = false; this.wave(); for (const j of this.jump) if (j.k >= 1) j.k = 0; }
  wave() { this.letters.forEach((q, j) => this.wait(j * .05, () => { if (q.late <= 0) q.hop = .001; this.heard("bead", j); })); }
  /** the picture on the block with this number */
  show(n: number, c: HTMLCanvasElement, note: string) { if (!this.here) return; const q = this.blocks[n], t = card(c, note); stage.gl.initTexture(t); q.b.pic.value?.dispose(); q.b.pic.value = t; q.on = true; }
  /** the picture that waits at the end */
  end_(c: HTMLCanvasElement) { if (!this.here) return; const w = 720, h = (w * NY) / NX, t = drawn(w, h, (g) => { const k = Math.max(w / c.width, h / c.height); g.imageSmoothingQuality = "high"; g.drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k); }); stage.gl.initTexture(t); const { a, b } = this.cubes; if (a.value && this.wall > 1.6 && !this.roll) { b.value?.dispose(); b.value = t; this.roll = .001; this.heard("cubes", .7); } else { a.value?.dispose(); a.value = t; } }
  /** what somebody has tapped (-1..1) */
  tap(x: number, y: number): { doll: 0 | 1 } | { pic: number } | null {
    if (this.what === "pics") { let best = -1, far = 9; this.blocks.forEach((_, n) => { const q = new Vector3(this.at(n), H / 2, 0).project(table.cam); const d = Math.abs(q.x - x); if (d < far) { far = d; best = n; } }); return best === this.i ? null : { pic: best }; }
    const s = new Vector2(x * stage.cssW, y * stage.cssH) ; for (const w of [0, 1] as const) { const d = this.where(w), q = new Vector3(d.x, d.y + 3.2 * BIG, d.z).project(table.cam), e = new Vector3(d.x, d.y, d.z).project(table.cam), high = Math.abs(q.y - e.y) * stage.cssH; if (this.what === "name" && Math.hypot(q.x * stage.cssW - s.x, q.y * stage.cssH - s.y) < Math.max(70, high * .85)) return { doll: w }; } this.ray.setFromCamera(new Vector2(x, y), table.cam); const { p } = home.value!; if (this.what === "first") { if (!p.busy) { p.hop(p.foot.x, 0, p.foot.z, 3.4, .56); this.heard("tap"); } } else this.wave(); return null;
  }
  private at(n: number) { return ROW + (n - 2) * GAP; }
  /** where a doll stands: on the stage, or next to the picture */
  private where(w: 0 | 1) { const s = w ? 1 : -1, a = ease(this.aside); return { x: s * mix(2.45, 10.0, a), y: STEP * (1 - a) + Math.sin(a * Math.PI) * 3, z: mix(BACK + .2, -3.2, a) }; }
  /** the dot goes where it belongs now */
  private go() {
    const { p } = home.value!, n = this.name_, key = this.what === "pics" ? `p${this.i}` : this.what === "first" ? "first" : n ? `n${n.dot.map((q) => q.toFixed(1))}${this.letters.length}` : "wait"; if (key === this.spot || key === "wait") return; if (key[0] === "n" && this.letters.some((q) => q.late > .02)) return; if (key[0] === "p" && !this.blocks[this.i].on) return; const from = this.spot; this.spot = key; if (key === "first") { this.r = 1.1; p.hop(EMPTY.x, 0, EMPTY.z, 13, 1.15); return; }
    if (key[0] === "p") { this.r = 1.1; p.hop(this.at(this.i), H, 0, from[0] === "p" ? 3.2 : 9, from[0] === "p" ? .5 : .95); return; } const k = this.fit(n!); this.r = Math.max(.34, n!.dot[2] * k); const far = p.foot.distanceTo(new Vector3(n!.dot[0] * k, 0, FRONT)); p.hop(n!.dot[0] * k, Math.max(0, n!.dot[1] * k - this.r), FRONT, far > 30 ? 10 : 3.2, far > 30 ? 1.0 : .6); this.wait(far > 30 ? 1.1 : .7, () => this.heard("click", .7));
  }
  private fit(n: Name) { return Math.min(WIDE / n.w, TALL / Math.max(n.h, n.dot[1] + n.dot[2]), 1.12); }
  private papers() {
    const f = table.floor; for (let k = 0; k < 9; k++) f.sheet(k, null); f.sheet(0, { x: 0, z: 0, w: 13.4, round: true, color: paper(L.turmeric), up: .05, petals: [30, 1.2], dots: [60, .26, 1.7], ink: paper(L.cream) }); f.sheet(1, { x: ROW, z: .8, w: GAP * 2.5 + 2, h: 5.6, turn: -.01, color: paper(L.mint), up: .05 }); for (let n = 0; n < 5; n++) f.sheet(2 + n, { x: this.at(n), z: .5, w: 6.5, round: true, color: paper([L.pink, L.sky, L.lemon, L.lilac, L.orange][n]), up: .05, petals: [20, .7] });
  }
  tick(t: number, dt: number): View {
    this.clock = t; const { p } = home.value!; if (!this.laid) { this.laid = true; this.papers(); } const q = (this.area ??= [...this.free] as Free), e = 1 - Math.exp(-dt * 6); this.free.forEach((v, n) => { q[n] += (v - q[n]) * e; }); this.above += (this.words - this.above) * e;
    for (const w of [...this.late]) { w[0] -= dt; if (w[0] <= 0) { this.late.splice(this.late.indexOf(w), 1); w[1](); } }
    if (this.was !== this.what) { const first = this.was === null, from = this.was; this.was = this.what; this.crew.go(this.eyes[this.what], first ? 0 : from === "name" && this.what === "last" || from === "last" && this.what === "name" ? 1.0 : 1.25, smooth); if (this.what === "last") { this.heard("cubes", .9); this.wall = Math.max(this.wall, -1.25); } } this.go();
    // the name
    const n = this.name_, k1 = n ? this.fit(n) : 1; this.k += (k1 - this.k) * (1 - Math.exp(-dt * 9)); const k = this.k; for (const l of [...this.letters]) { l.x += (l.to - l.x) * (1 - Math.exp(-dt * 9)); if (l.late > -9) l.late -= dt; const u = l.late, d = u < 0 ? Math.exp(u * 9) * Math.cos(u * 30) * .13 : 0; if (l.hop > 0) { l.hop += dt / .36; if (l.hop >= 1) { l.hop = 0; l.late = -.02; this.heard("tock", .35); } } const y = u > 0 ? 26 * (u / .44) ** 2 : 0, j = l.hop > 0 ? 4 * 1.7 * l.hop * (1 - l.hop) : 0; l.q.at.set(l.x * k, y + j, FRONT); l.q.turn.set(u < 0 ? d * .5 : -.25 * clamp(u / .44), 0, 0); l.q.s = k * (1 - .0 * d); l.q.show(u < .44); l.q.put(); }
    for (const l of [...this.gone]) { l.late -= dt; const g = clamp(-l.late / .3); l.q.at.set(l.x * k, 3.4 * Math.sin(g * Math.PI * .8), FRONT - g * 3); l.q.turn.set(-g * 2.4, 0, 0); l.q.s = Math.max(.001, k * (1 - g)); l.q.put(); if (g >= 1) { this.gone.splice(this.gone.indexOf(l), 1); table.drop(l.q); l.q.free(); } }
    if (this.pin) { this.pinned += dt; const g = clamp(this.pinned / .2); this.pin.at.set(0, 0, FRONT - .15); this.pin.s = Math.max(.001, k * g); this.pin.show(g > 0 && n?.kind !== "stop"); this.pin.put(); }
    // the stage goes down, and the two of them step aside for the picture
    const off = this.what === "last" ? 1 : 0; this.aside = clamp(this.aside + (off ? dt : -dt) / .62); this.up += ((off ? 0 : 1) - this.up) * (1 - Math.exp(-dt * 9)); this.podium.at.set(0, -STEP * 1.1 * (1 - this.up), BACK); this.podium.show(this.up > .02); this.podium.put(); this.arch.at.set(0, STEP * this.up, BACK - 3.1); this.arch.s = Math.max(.001, 1.86 * this.up); this.arch.show(this.up > .02); this.arch.put();
    for (const w of [0, 1] as const) { const j = this.jump[w], s = w ? 1 : -1; if (j.k < 1) { const was = j.k; j.k = Math.min(1, j.k + dt / .52); if (was < .5 && j.k >= .5 && j.next >= 0) { this.doll(w, this.pair[w]).show(false); this.pair[w] = j.next; j.next = -1; } if (j.k >= 1) this.heard("land", .6, s * .3); } const d = this.doll(w, this.pair[w]), at = this.where(w), h = 4 * j.k * (1 - j.k), b = Math.sin(t * 1.5 + w * 2.1); d.at.set(at.x, at.y + h * 3.6, at.z); d.turn.set(0, -s * mix(.26, .5, this.aside) + (j.k < 1 ? ease(j.k) * Math.PI * 2 : 0), b * .018 - s * .03); d.s = BIG * mix(1, 1.12, this.aside); d.show(true); d.put(); }
    // five pictures in a row
    const there = this.what === "pics"; this.px += ((there ? this.at(this.i) : ROW) - this.px) * (1 - Math.exp(-dt * 7)); this.blocks.forEach((c, m) => { if (c.on && (there || c.k > 0)) c.k += dt; const u = c.k - .12 * Math.abs(m - this.i), g = clamp(u / .42), d = g >= 1 ? Math.exp(-(u - .42) * 8) * Math.cos((u - .42) * 26) * .05 : 0; c.b.at.set(this.at(m), (1 - g * g) * 30, 0); c.b.turn.set(d, Math.sin((m - 2) * .9) * -.07, 0); c.b.show(c.on && g > 0 && c.k > 0); c.b.put(); });
    // the picture at the end, made of cubes
    this.wall = clamp(this.wall + (this.what === "last" ? dt : -dt * 3.4), -1.4, 9); this.cubes.clock.value = this.wall; this.cubes.show(this.wall > -1.35 && !!this.cubes.a.value); if (this.roll) { this.roll = Math.min(1, this.roll + dt / .95); this.cubes.roll.value.set(this.roll, 1, 0, 1.5); if (this.roll >= 1) { const { a, b } = this.cubes; a.value?.dispose(); a.value = b.value; b.value = null; this.roll = 0; this.cubes.roll.value.x = 0; } }
    p.r += (this.r - p.r) * (1 - Math.exp(-dt * 9)); p.tick(dt); this.crew.tick(dt); return this.crew.now;
  }
  private fr(v: View, mid: [number, number, number], w: number, h: number, pitch: number, yaw = 0, more = 0) { const [t, b, l, r] = this.area ?? this.free, { cssH: H, cssW: W } = stage; frame(v, { mid: new Vector3(...mid), w, h, pitch, yaw, fov: 26, top: (t + more) / H, bottom: b / H, left: l / W, right: r / W }, stage.aspect); v.ex = .2; v.sat = 1.1; v.con = 1.25; v.glow = .05; v.corners = .1; v.haze = 260; tint(v, MOOD.day); }
  private eyes: Record<What, (v: View) => void> = {
    name: (v) => { this.fr(v, [0, 5.9, 0], 20.4, 13.6, .25, .05 * Math.sin(this.clock * .3)); v.sharp.set(0, 3.4, FRONT); v.reach = 24; v.tall = 14; v.open = .3; },
    pics: (v) => { this.fr(v, [this.px, 8.1, 0], 13, 17.6, .12, -.05); v.sharp.set(this.px, H * .6, 1.6); v.mid.set(this.px, 0, 0); v.reach = 30; v.tall = 17; v.open = .34; },
    last: (v) => { this.fr(v, [0, 7.5, 0], 25.4, 21.4, .17, .04 * Math.sin(this.clock * .25), this.above); v.sharp.set(0, 8, WALL + 1); v.mid.set(0, 0, -3); v.reach = 34; v.tall = 20; v.open = .14; },
    first: (v) => { this.fr(v, [EMPTY.x, 1.1, EMPTY.z], 6.4, 6.0, .46, 0, this.above); v.sharp.set(EMPTY.x, 1.1, EMPTY.z); v.reach = 26; v.tall = 8; v.open = .6; },
  };
  end() {
    this.here = false; const t = table, all: Thing[] = [this.podium, this.arch, this.cubes, ...this.letters.map((l) => l.q), ...this.gone.map((l) => l.q), ...this.dolls.values(), ...this.blocks.map((b) => b.b), ...(this.pin ? [this.pin] : [])]; this.cubes.a.value?.dispose(); this.cubes.b.value?.dispose(); for (const q of all) { t.drop(q); q.free(); } repaint(this.paint); const { p } = home.value!; p.held = null; p.stop(); p.round(); p.r = .98;
  }
}
