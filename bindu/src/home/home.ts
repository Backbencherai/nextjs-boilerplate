import { signal } from "@preact/signals";
import { Raycaster, Vector2, Vector3 } from "three";
import { calm } from "../app/state";
import { ROOMS, type RoomId } from "../app/rooms";
import { main } from "../content";
import { bitmap } from "../engine/assets";
import type { Stage } from "../engine/stage";
import { load, save } from "../lib/store";
import { crop, photos } from "../photos";
import type { Puppet } from "../story/puppet";
import { clamp, ease, easeOut, mix, ramp } from "../story/script";
import { tint } from "../story/mood";
import { blend, frame, view, type View } from "../story/view";
import { Cubes } from "../world/cubes";
import { paper } from "../world/mandala";
import { Thing, drawn } from "../world/things";
import { FEET, SHAPES, type Shape as Toy } from "../world/toys";
import { LAC as L, type Lot, type Piece } from "../world/wood";
import type { Table } from "../world/world";
import { CUBE, LOW, NX, NY, TOP, build, type Board, type Shape, type Spot } from "./board";
import { PIECES, carved } from "./pieces";
import { WARM, lightOf, whenIs, type When } from "./when";

/* Home: a puzzle whose pieces are the rooms. It puts itself together when she comes in, and then it lies there in the light of her
   own hour. Every piece can be picked up. */
type Item = Spot & { thing: Thing | null; knob: Vector3; up: number; goal: number; v: number; /** pushed aside by a finger */ off: Vector3; lands: number; landed: boolean };
/** the hour she has picked in the settings, or nothing: then it is the real one */
export const chosen = signal<When | "">(load<When | "">("bindu-hour", "")); chosen.subscribe((v) => save("bindu-hour", v));
/** the pictures that take turns on the cubes */
const TURNS = ["062", "014", "060", "015", "061", "058", "063", "016", "064", "059"];
const STAY = 7.5, R = .98;

export class Home {
  ready: Promise<void> | undefined; board: Board | null = null; private items: Item[] = []; private cubes: Cubes | null = null; private guests: Lot[] = []; private things = new Map<RoomId, Thing>(); private clock = -99; private seen = false; private ray = new Raycaster(); private hit = new Vector3();
  /** how much of the screen belongs to the words (in pixels) */
  private top = 130; private bottom = 10; /** which piece is being opened, since when */ private open = -1; private since = 0; private deep = 0; private held = -1; private moved = false; private from = new Vector3(); private over = -1;
  private pics: string[] = []; private now = 0; private next = 0; private rolled = 0; private rolling = false;
  /** something said by the board itself */
  readonly told = signal<{ text: string; key: number } | null>(null); private hush = 0; /** the page wants to know that a piece has landed, and what one hears */ cue: (name: string, k?: number, x?: number) => void = () => {};
  /** the middle of every piece on the screen, and half its size */
  marks: [number, number, number, number][] = ROOMS.map(() => [0, 0, 0, 0]);
  constructor(readonly t: Table, readonly stage: Stage, readonly p: Puppet) {}
  private get shape(): Shape { const a = this.stage.aspect; return a > 1.75 && this.stage.cssH < 520 ? "low" : a > .92 ? "wide" : "tall"; }
  get dark() { return lightOf(chosen.value || whenIs()).dark; }
  pick(w: When | "") { chosen.value = w; }

  load(pause: () => Promise<void>) { return (this.ready ??= this.make(pause)); }
  private async make(pause: () => Promise<void>) {
    const { t } = this; await document.fonts.load("800 40px Baloo", "abc").catch(() => {}); for (const k of Object.keys(PIECES) as (keyof typeof PIECES)[]) { const q = new Thing(carved(k), t.shared, PIECES[k].c, null); t.add(q); this.things.set(k, q); await pause(); }
    this.pics = TURNS.filter((id) => photos.some((p) => p.id === id)); if (main.board && photos.some((p) => p.id === main.board)) this.pics = [main.board, ...this.pics.filter((id) => id !== main.board)]; if (!this.pics.length) this.pics = photos.filter((p) => !p.said).map((p) => p.id).slice(0, 10);
    const c = (this.cubes = new Cubes(t.shared, NX, NY, CUBE, (x, y, luck) => .95 + (NY - y) * .075 + Math.abs(x - (NX - 1) / 2) * .03 + luck * .22)); c.turn.x = -Math.PI / 2; c.bright.value.set(1, 1, 1, 0); t.add(c); if (this.pics[0]) c.a.value = await this.picture(this.pics[0]); await pause(); await this.lay(pause);
    for (const m of t.scene.children) void m; for (const q of [...this.things.values(), c, this.board!.wood, this.board!.under]) { this.stage.greet(q.mesh, t.cam); this.stage.greet(q.cast, t.cam); } addEventListener("resize", () => { clearTimeout(this.late); this.late = window.setTimeout(() => { if (this.board && this.board.shape !== this.shape) void this.lay(); }, 160); });
  }
  private late = 0;
  private async picture(id: string) { const im = await bitmap(`/photos/${id}.webp`, false), W = 720, H = (W * NY) / NX, pic = drawn(W, H, (g) => { const [x, y, w, h] = crop(id, NX / NY); g.imageSmoothingQuality = "high"; g.drawImage(im, x * im.width, y * im.height, w * im.width, h * im.height, 0, 0, W, H); }); im.close(); return pic; }
  /** the board for this screen */
  private async lay(pause?: () => Promise<void>) {
    const { t } = this, b = await build(t, this.shape); await pause?.(); this.board?.free(); this.board = b; this.items = b.spots.map((s, i): Item => { const k = s.id === "photos" ? null : PIECES[s.id]; return { ...s, thing: this.things.get(s.id) ?? null, knob: k ? new Vector3(k.knob[0], k.up, -k.knob[1]) : new Vector3(), up: 0, goal: 0, v: 0, off: new Vector3(), lands: 1.15 + (i - 1) * .134, landed: false }; });
    for (const g of this.guests) { t.drop(g); g.mesh.geometry.dispose(); } this.guests = this.invite(b); this.show(this.seen); if (this.seen) this.rest();
  }
  /** who stands around it and looks */
  private invite(b: Board): Lot[] {
    const X = b.w / 2, Z = b.h / 2, G: [Toy, number, number, number, [number, number?, number?], number?][] = b.shape === "tall" ? [["ball", -X + 1.6, -Z - 5.2, 0, [L.leaf, L.mint]], ["elephant", -X + 8.6, -Z - 4.6, .5, [L.lilac, L.turmeric, L.orange], .86], ["lady", -2.7, -Z - 3.4, .12, [L.pink, L.indigo, L.black]], ["man", 1.6, -Z - 3.5, -.12, [L.teal, L.cream, L.turmeric]], ["auto", X - 8.4, -Z - 4.6, -.6, [L.leaf, L.turmeric, L.cream], .86], ["lamp", X - 1.8, -Z - 4.9, 0, [L.teal, L.cream, L.turmeric]]]
      : [["lady", -X - 6.4, 7.5, 1.1, [L.pink, L.indigo, L.black]], ["man", -X - 7.0, 1.4, 1.25, [L.teal, L.cream, L.turmeric]], ["elephant", -X - 12.2, -7.5, 1.0, [L.lilac, L.turmeric, L.orange]], ["lamp", -X - 6.6, -14.6, 0, [L.teal, L.cream, L.turmeric], 1.2], ["lattu", -X - 13.4, 10.8, 0, [L.turmeric, L.indigo, L.orange]], ["pot", -X - 14.6, 2.4, 0, [L.orange, L.cream, L.coffee]], ["house", -X - 16.8, -16, .6, [L.cream, L.orange, L.indigo]],
        ["peacock", X + 9.6, -7.2, -.8, [L.indigo, L.teal, L.turmeric], 1.05], ["auto", X + 8.0, 9.4, -1.0, [L.leaf, L.turmeric, L.cream]], ["girl", X + 6.4, 1.6, -1.2, [L.lemon, L.pink, L.black]], ["cone", X + 7.0, -14.6, 0, [L.teal, L.turmeric]], ["lattu", X + 14.6, 3.2, 0, [L.mint, L.plum, L.turmeric]], ["tall", X + 17.0, -14.2, -.6, [L.pink, L.cream, L.teal]], ["boat", X + 15.6, 12.8, -.4, [L.orange, L.turmeric, L.cream]]];
    const by = new Map<Toy, Piece[]>(); G.forEach(([k, x, z, turn, c, s = 1], i) => { const far = Math.hypot(x, z) || 1; (by.get(k) ?? by.set(k, []).get(k)!).push({ x, z, turn, c, s, at: 1.7 + i * .09, from: [x + (x / far) * 26, z + (z / far) * 26], hop: 6 }); }); return [...by].map(([k, l]) => this.t.lot(SHAPES[k](.9), l, FEET[k], { clock: this.time }));
  }
  private time = { value: -99 };
  show(on: boolean) { this.seen = on; this.board?.wood.show(on); this.board?.under.show(on); this.cubes?.show(on); for (const q of this.things.values()) q.show(on); for (const g of this.guests) g.show(on); this.lay2(); }
  private lay2() { const { floor } = this.t, b = this.board; for (let k = 0; k < 9; k++) floor.sheet(k, null); if (!this.seen || !b) return; const w = b.w / 2, h = b.h / 2; if (b.shape === "tall") { floor.sheet(0, { x: 0, z: -1, w: w + 1.5, h: h + 2.2, turn: -.022, color: paper(L.mint), up: .07 }); floor.sheet(1, { x: 0, z: -h - 6, w: 12.5, round: true, color: paper(L.turmeric), up: .06, petals: [22, 1.1], dots: [44, .26, 1.5], ink: paper(L.cream) }); } else { floor.sheet(0, { x: 0, z: 0, w: w + 21, round: true, color: paper(L.mint), up: .07, petals: [40, 2], dots: [80, .36, 2.4], ink: paper(L.leaf) }); floor.sheet(1, { x: 0, z: 0, w: w + 2.2, h: h + 2, turn: -.02, color: paper(L.turmeric), up: .06 }); } }

  /** she comes in */
  enter(_T: number, soft: boolean) { this.clock = calm.value ? 60 : soft ? -.25 : 0; this.time.value = this.clock; this.open = -1; this.deep = 0; this.held = -1; this.told.value = null; this.rolled = 0; for (const q of this.items) { q.up = q.goal = q.v = 0; q.off.set(0, 0, 0); q.landed = calm.value; } const { p } = this; p.stop(); p.r = R; p.spin = 0; p.stiff = false; p.held = null; p.eager = false; p.dot.u.uWarm.value.set(0, 0, 0); this.show(true); this.dropped = false; if (calm.value) this.rest(); else p.place(0, -60, 0); }
  private dropped = false;
  leave() { this.show(false); this.t.lamps = []; }
  /** where the dot sits when nobody needs it: behind the last letter of "Photos", like a full stop */
  private get seat() { const q = this.items[0]; return new Vector3(q.nx + q.nw / 2 + R * 1.72, TOP, q.nz + .22); }
  private rest() { const s = this.seat; this.p.place(s.x, s.y, s.z); this.p.eager = true; this.dropped = true; }
  /** the words take this much of the screen */
  room(top: number, bottom: number) { this.top = top; this.bottom = bottom; }
  say(text: string) { this.told.value = { text, key: Date.now() }; clearTimeout(this.hush); this.hush = window.setTimeout(() => (this.told.value = null), 2600); }

  /** which piece lies there */
  private find(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), this.t.cam); const { origin: o, direction: d } = this.ray.ray, k = (TOP + .5 - o.y) / d.y; this.hit.set(o.x + d.x * k, 0, o.z + d.z * k); const { x: X, z: Z } = this.hit; return this.items.findIndex((q) => Math.abs(X - q.x) < q.w + .5 && Z > q.z - q.h - .5 && Z < q.nz + 1.0); }
  get onWood() { const b = this.board; return !!b && Math.abs(this.hit.x) < b.w / 2 && Math.abs(this.hit.z) < b.h / 2; }
  down(x: number, y: number) { if (this.open >= 0) return; this.held = this.find(x, y); this.moved = false; this.from.copy(this.hit); if (this.held > 0) this.items[this.held].goal = .10; }
  move(x: number, y: number) { if (this.held < 1) return; const i = this.held, q = this.items[i]; this.find(x, y); this.held = i; const d = this.hit.clone().sub(this.from); if (!this.moved && d.length() > 1.1) { this.moved = true; this.cue("lift"); } if (this.moved) { q.goal = 1; q.off.set(clamp(d.x, -q.x - 20, -q.x + 20), 0, clamp(d.z, -q.z - 24, -q.z + 24)); } }
  hover(x: number, y: number, on: boolean) { const i = on && this.held < 0 && this.open < 0 ? this.find(x, y) : -1; if (i === this.over) return; if (this.over > 0 && this.items[this.over]) this.items[this.over].goal = 0; this.over = i; if (i > 0) this.items[i].goal = .09; this.stage.canvas.style.cursor = i >= 0 ? "pointer" : ""; }
  up(x: number, y: number, tap: boolean) { const i = this.held, was = this.moved; this.held = -1; this.moved = false; if (i > 0) { this.items[i].goal = 0; this.items[i].off.set(0, 0, 0); this.items[i].landed = !was; } if (this.open >= 0) return; if (tap && !was) { const k = this.find(x, y); if (k >= 0) this.onOpen?.(k); else if (this.onWood) this.onWoodTap?.(); } }
  onOpen: ((i: number) => void) | null = null; onWoodTap: (() => void) | null = null;
  /** the dot hops onto this piece, and lifts it. After so many seconds the page may come */
  lift(i: number): number { if (this.open >= 0) return 0; this.open = i; this.since = 0; const q = this.items[i], { p } = this; p.eager = false; if (i) { const k = q.knob; p.hop(q.x + k.x, LOW + k.y, q.z + k.z, 4.2, .40); } else p.hop(p.foot.x, p.foot.y, p.foot.z, 3, .36); return calm.value ? .05 : i ? .98 : .72; }
  /** she is back: everything goes to its place again */
  back() { const i = this.open; if (i < 0) return; this.open = -1; const q = this.items[i]; if (i) { q.goal = 0; q.landed = false; } const s = this.seat; this.p.stop(); window.setTimeout(() => { if (this.open < 0 && this.seen) { this.p.hop(s.x, s.y, s.z, 5, .55); this.p.eager = true; } }, i ? 420 : 200); }

  private roll(dt: number) {
    const c = this.cubes!, n = this.pics.length; if (n < 2) return; if (this.rolling) { const r = c.roll.value; r.x = Math.min(1, r.x + dt / 1.9); if (r.x >= 1) { const old = c.a.value; c.a.value = c.b.value; c.b.value = null; r.x = 0; this.rolling = false; this.rolled = 0; if (old !== c.a.value) old?.dispose(); } return; }
    this.rolled += dt; if (this.rolled < STAY || this.next || this.clock < 4) return; this.next = 1; const k = (this.now + 1) % n; void this.picture(this.pics[k]).then((t) => { this.next = 0; this.now = k; c.b.value?.dispose(); c.b.value = t; const d = [[-1, 0], [0, -1], [1, 0], [0, 1]][k % 4]; c.roll.value.set(0, d[0], d[1], 1.7); this.rolling = true; if (this.seen && this.deep < .5) this.cue("cubes", .8); }, () => { this.next = 0; this.now = k; });
  }
  private A = view(); private B = view(); private lamp = { at: new Vector3(), c: new Vector3(), soft: 16 };
  at(_T: number, dt: number): View {
    const b = this.board!, { p } = this, t = (this.clock += dt); this.time.value = t; const fall = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x), c = this.cubes!;
    // the board comes first
    const k = fall(ramp(t, 0, .42)), nod = t > .42 && t < 1.6 ? Math.exp(-(t - .42) * 8) * Math.sin((t - .42) * 30) * .016 : 0; for (const q of [b.wood, b.under]) { q.at.set(0, (1 - k) * 46, (1 - k) * 10); q.turn.set(nod + (1 - k) * .5, (1 - k) * .3, 0); q.put(); } if (k >= 1 && !this.thud) { this.thud = true; if (t < 2) this.cue("storey", .2); } if (t < .1) this.thud = false;
    c.at.set(this.items[0].x, LOW + CUBE / 2, this.items[0].z); c.put(); c.clock.value = t; c.from.value.set(c.at.x, 0, c.at.z - 8, 44); this.roll(dt);
    const opened = this.open; if (opened >= 0) { this.since += dt; const q = this.items[opened]; if (opened && this.since > .50 && q.goal < 1) { q.goal = 1; this.cue("lift"); p.press(.6); } } this.deep += ((opened >= 0 && this.since > .34 ? 1 : 0) - this.deep) * (1 - Math.exp(-dt * (opened >= 0 ? 5.2 : 4.2)));
    this.items.forEach((q, i) => { const th = q.thing; if (!th) return; const d = q.lands, u = clamp((t - d + .42) / .42); q.v += ((q.goal - q.up) * 190 - q.v * 21) * dt; q.up = clamp(q.up + q.v * dt, -.02, 1.3); const h = (1 - u * u) * 30, lift = q.up; th.at.set(q.x + q.off.x, LOW + h + Math.max(0, lift) * 6.2, q.z + q.off.z + lift * (i === opened ? 1.4 : 0)); th.turn.set((1 - u) * 1.1 + lift * .16, (1 - u) * (i % 2 ? 1.4 : -1.4) + lift * .10 * (i % 2 ? 1 : -1), lift * .12 * (i % 2 ? 1 : -1)); th.s = u <= 0 ? .001 : 1; th.put(); if (!q.landed && u >= 1 && lift < .03 && q.goal === 0) { q.landed = true; if (t < 4) { this.cue("click", .5); this.cue("note", [62, 66, 69, 71, 74, 78, 81, 83][(i - 1) % 8] + .42); } else this.cue("back"); } });
    // it sits on the piece while that is in the air
    if (opened > 0 && this.since > .5 && !p.busy) { const q = this.items[opened], w = q.knob.clone().applyMatrix4(q.thing!.m); p.foot.copy(w); }
    if (!this.dropped && t > 2.35) { this.dropped = true; const s = this.seat; p.place(s.x - 3, 20, s.z + 9); p.hop(s.x, s.y, s.z, 2, .5); this.cue("pick"); p.eager = true; }
    p.tick(dt); return this.eye();
  }
  private thud = false;
  private eye(): View {
    const b = this.board!, a = this.stage.aspect, H = this.stage.cssH, v = this.A, L_ = lightOf(chosen.value || whenIs()), tall = b.shape === "tall", pitch = tall ? 1.02 : b.shape === "low" ? 1.12 : .98; const top = this.top / H, bottom = this.bottom / H;
    // the board fills what the words leave free; whoever stands behind it only comes if there is enough room
    const need = b.h * Math.sin(pitch) + 2.6, wide = b.w + (tall ? 1.5 : b.shape === "low" ? 3 : 18), px = Math.min((H * (1 - top - bottom)) / need, (this.stage.cssW * .985) / wide), spare = (H * (1 - top - bottom)) / px - need, more = tall ? clamp(spare - .4, 0, 8.4) : 0, few = tall && more < 7.2; for (const g of this.guests) g.show(this.seen && !few);
    frame(v, { mid: new Vector3(0, TOP * .5, (few ? 0 : -more * .5 / Math.sin(pitch)) + (tall ? .5 : .6)), w: wide, h: need + (few ? 0 : more), pitch, yaw: 0, top, bottom, left: .0075, right: .0075, fov: 25 }, a); v.sharp.set(0, 1.5, 0); v.mid.set(0, 0, -1); v.reach = Math.max(b.w, b.h) * .5 + (tall ? 9 : 20); v.tall = 12; v.open = .16; v.haze = 900; v.fade.set(0, 0, 0, 0); v.roll = 0;
    const i = this.open >= 0 ? this.open : this.last; if (i >= 0 && this.deep > .002) { this.last = i; const q = this.items[i], n = this.B, big = i === 0; frame(n, { mid: new Vector3(q.x, LOW, q.z), w: big ? 21 : 11.5, h: big ? 21 : 11.5, pitch: 1.2, yaw: 0, top: .06, bottom: .06, fov: 25 }, a); n.sharp.set(q.x, LOW, q.z); n.mid.copy(v.mid); n.reach = v.reach; n.tall = v.tall; n.open = .5; n.haze = 900; n.roll = 0; for (const w of [v, n]) this.paint(w, L_); blend(this.C, v, n, ease(clamp(this.deep * 1.02))); return this.lit(this.C, L_); }
    this.paint(v, L_); copyTo(this.C, v); return this.lit(this.C, L_);
  }
  private C = view(); private last = -1;
  private paint(v: View, l: ReturnType<typeof lightOf>) { tint(v, l.mood); v.ex = l.ex; v.glow = l.glow; v.sat = 1.1; v.con = 1.25; v.corners = l.lamp ? .2 : .1; }
  private lit(v: View, l: ReturnType<typeof lightOf>) { const b = this.board!, u = this.t.shared.uLamp.value as Vector3; b.bright.value[2] = .94 * l.pic; this.cubes!.bright.value.z = l.pic; if (l.lamp > 0) { this.lamp.at.set(-b.w * .12, 19, -b.h * .10); this.lamp.soft = 90; this.lamp.c.copy(WARM).multiplyScalar(3900 * l.lamp); this.t.lamps = [this.lamp]; } else this.t.lamps = []; u.set(9, 5.6, 2.3).multiplyScalar(l.lamp > .3 ? 1.1 : l.lamp > 0 ? .5 : .09); return v; }
  /** where everything is on the screen now */
  see() { const c = this.t.cam, P = new Vector3(), W = this.stage.cssW, H = this.stage.cssH; this.items.forEach((q, i) => { P.set(q.x, TOP, q.z).project(c); const x = (P.x * .5 + .5) * W, y = (.5 - P.y * .5) * H; P.set(q.x + q.w, TOP, q.z + q.h).project(c); this.marks[i] = [x, y, Math.abs((P.x * .5 + .5) * W - x), Math.abs((.5 - P.y * .5) * H - y)]; }); return this.marks; }
}
const copyTo = (a: View, b: View) => { a.at.copy(b.at); a.to.copy(b.to); a.sharp.copy(b.sharp); a.mid.copy(b.mid); a.fade.copy(b.fade); a.sun.copy(b.sun); a.fill.copy(b.fill); a.low.copy(b.low); a.high.copy(b.high); for (const k of ["fov", "roll", "sx", "sy", "open", "ex", "sat", "con", "glow", "corners", "reach", "tall", "leaf", "haze"] as const) a[k] = b[k]; return a; };
void mix; void easeOut;
