import { Matrix4, Quaternion, Vector3 } from "three";
import { drifting, heroes, last, lanterns, MANY, us, wall as onTheWall, type Leg } from "../content";
import { few, rgb } from "../bunch/colours";
import type { Free, Thread } from "../bunch/loose";
import { light } from "../engine/light";
import type { Shot } from "../engine/stage";
import type { Puff } from "../sky/puffs";
import { aim, between, still, TITLE, type Air, type Now, type View } from "./air";
import { Lantern } from "./lantern";
import { Doorway } from "./doorway";
import { cut, instant, Paper, sizeOf, skin } from "./paper";
import { clamp, ease, mix, smooth, track } from "./track";
import { ball, ray, wall, type Answer, type Ray } from "./finger";
import { LANGUAGES } from "../lib/languages";
import { decode, file } from "../engine/assets";
import { tex } from "../engine/tex";
import { crop, ratio } from "../photos";

/* The flight. Seven pieces of the way, measured in screens: scrolling moves the eye, and the hours of the day with it. */
export const LEGS: { id: Leg; len: number; pace: number }[] = [
  { id: "door", len: 3.0, pace: .30 }, { id: "photos", len: 9.0, pace: .27 }, { id: "lift", len: 2.4, pace: .24 }, { id: "swing", len: 5.0, pace: .27 }, { id: "storm", len: 5.6, pace: .30 }, { id: "night", len: 8.0, pace: .27 }, { id: "heart", len: 4.8, pace: .28 },
];
export const START: number[] = []; export let TOTAL = 0;
/** how long the whole way is: the more photos, the longer one flies past them */
export function measure() { LEGS[1].len = Math.round(93.55 * (heroes.length + .62)) / 100; START.length = TOTAL = 0; for (const l of LEGS) { START.push(TOTAL); TOTAL += l.len; } } measure();

const K: Exclude<keyof View, "sx" | "sy">[] = ["az", "el", "x", "y", "z", "w", "h", "fov", "room", "roll", "dw", "fit"], v = (az: number, el: number, x: number, y: number, z: number, w: number, h: number, fov = 44, room = 1, roll = 0): View => ({ az, el, x, y, z, w, h, fov, room, roll });
/** a way for the eye through several views */
const way = (rows: [number, View][]) => { const f = track(rows.map(([t, q]) => [t, ...K.map((k) => (k === "w" || k === "h" ? Math.log(q[k]) : q[k] ?? 0))])); return (t: number): View => { const a = f(t), o = {} as View; K.forEach((k, i) => (o[k] = k === "w" || k === "h" ? Math.exp(a[i]) : a[i])); return o; }; };
const DOOR = v(0, 1.5, 0, 1.72, 1.6, 2.5, 2.9, 40, 1), NEAR = v(-32, -6, 0, 18.6, 0, 6.6, 6.6, 44, 1), SWING = v(30, -13, 1.9, -3.5, -1.1, 4.4, 5.4, 48, 1), SKY = v(52, -1, 0, 6, 0, 26, 26, 44, 1), BALCONY = v(1.3, -2, 0, 4.78, .1, 1.86, 2.5, 40, 1), /** next to the swing, looking out where it looks */ LOOK: View = { ...v(54, -6, 2.67, -4.35, -1.59, 1.95, 3.1, 66, .8), dw: -10 }, /** between its ropes and over the cushions: nothing is left but the sky */ OUT: View = { ...v(54.5, -12, 4.587, -3.66, -2.984, .59, .76, 52, .8), dw: -18 }, NIGHT = v(-10, 44, 0, -4, 0, 27, 41, 44, 1), HEART = v(-20, 1, 0, 9.9, 0, 13.6, 34, 44, 1);

/** where a photo hangs: around the palace and up along the balloons */
type Card = { id: string; az: number; y: number; r: number; paper: Paper; w: number; h: number; hero: number; s: number; balloons: Free[]; strings: Thread[]; q: Quaternion; /** when each of its balloons was popped */ pop: number[]; push: number; pushV: number };
const RAD = Math.PI / 180, SPOTS: [number, number][] = [[-14, 2.6], [15, 4.2], [42, 6.4], [17, 8.6], [-11, 10.8], [-38, 12.6], [-14, 14.6], [14, 16.4], [-8, 18.6]];
const FIRE: [number, number, number][] = [[1, .30, .42], [1, .72, .25], [.45, .85, 1], [1, .45, .85], [.65, 1, .55], [.85, .65, 1]];
const COL = ["#E4173A", "#F7468A", "#FFAA1F", "#FF6B5E", "#2F86E4", "#12A39C", "#FF86B4", "#FFD23F", "#8A63D6"];

export class Flight {
  readonly cards: Card[] = []; readonly lanterns: Lantern[] = []; private last?: Doorway; private plates: Paper[] = []; private frames: Paper[] = []; private clouds: Puff[] = []; /** everything that hangs in the air is there */ ready = false;
  /** where photos are on the screen right now, from -1 to 1: nothing may lie on them */ readonly areas: number[][] = []; private eye = new Lens(); private there = new Lens();
  /** pushes from a finger, fading */ bell = 0; bellV = 0; push = 0; pushV = 0; lamps = 1; lampsTo = 1; /** how many balloons there are */ count = MANY; more = 0; private paths: ((t: number) => View)[] = []; private tmp: Shot = { at: new Vector3(), to: new Vector3(), fov: 40 }; private word = 0; private shine: number[][] = [];
  constructor(readonly air: Air) {
    const seen = heroes.map((id, i) => { const s = sizeOf(id), [az, y] = SPOTS[i], a = az * RAD; return v(az, 0, -Math.sin(a) * 8.4, y + .12, Math.cos(a) * 8.4, s.W * 1.10, s.H * 1.16, 40, 0); }), rows: [number, View][] = [[0, DOOR]], n = heroes.length;
    seen.forEach((q, i) => { const m = (i + .82) / (n + .62), d = .30 / n; rows.push([m - d, { ...q, az: q.az - 2.4, w: q.w * 1.05, h: q.h * 1.05 }], [m + d, { ...q, az: q.az + 2.4, w: q.w * 1.0, h: q.h * 1.0 }]); if (i < n - 1) { const b = seen[i + 1], c = between(q, b, .5); rows.push([m + .5 / (n + .62), { ...c, w: c.w * 1.75, h: c.h * 1.75, el: -2 }]); } }); rows.push([1, NEAR]);
    this.paths = [
      way([[0, TITLE], [.16, { ...TITLE, az: -1 }], [.52, DOOR], [1, { ...DOOR, az: 3, y: 1.8 }]]), way([[0, { ...DOOR, az: 3, y: 1.8 }], ...rows.slice(1)]), way([[0, NEAR], [.5, { ...NEAR, az: 4, y: 19.2, w: 4.6, h: 4.6 }], [1, { ...NEAR, az: 38, y: 15, w: 13, h: 13, el: -3 }]]),
      way([[0, { ...NEAR, az: 38, y: 15, w: 13, h: 13, el: -3 }], [.144, v(22, -17, .9, -1.5, -.6, 8, 11.5, 50, 1)], [.295, { ...SWING, az: 37, w: 3.8, h: 4.6 }], [.415, LOOK], [.53, { ...LOOK, az: 54.6 }], [.70, OUT], [.815, { ...OUT, az: 55.4, x: 4.70, y: -3.61, z: -3.07 }], [.873, { ...LOOK, y: -4.42 }], [.925, { ...LOOK, az: 53, el: -13, y: -3, w: 8, h: 9, fov: 56, dw: 0 }], [1, { ...SKY, az: 50 }]]), way([[0, { ...SKY, az: 50 }], [.20, v(10, -5, 0, 10, 0, 14, 27, 44, 1)], [.36, v(6, -3, 0, 9, 0, 13, 24, 44, 1)], [.48, BALCONY], [.66, { ...BALCONY, az: -.7, w: 1.62, h: 2.2 }], [.80, v(-8, -6, 0, 12, 0, 13, 27, 44, 1)], [1, v(-12, -4, 0, 10.5, 0, 13, 32, 44, 1)]]),
      way([[0, v(-12, -4, 0, 10.5, 0, 13, 32, 44, 1)], [.17, NIGHT], [.31, { ...NIGHT, az: 14, el: 40 }], [.42, v(8, 3, 0, 9.5, 0, 15, 31, 44, 0)], [.80, v(-11, -10, 0, 12.6, 0, 15, 33, 44, 0)], [1, v(-18, 1, 0, 9.9, 0, 14, 34, 44, 1)]]), way([[0, v(-18, 1, 0, 9.9, 0, 14, 34, 44, 1)], [.30, HEART], [.40, { ...HEART, az: -14 }], [.60, { ...DOOR, az: -2 }], [.78, v(0, 0, 0, 1.62, 1.6, 1.78, 2.62, 40, .85)], [1, v(0, 0, 0, 1.60, 1.6, 1.62, 2.42, 40, .85)]]),
    ];
    let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 40; i++) { const a = (r() * 2 - 1) * 1.75, d = 15 + r() * 22; this.clouds.push({ x: Math.sin(a) * d, y: -13 + r() * 9 + (r() < .22 ? 15 : 0), z: -Math.cos(a) * d * .9 + 3, s: 11 + r() * 14, k: [0, 1, 2, 3, 1, 0][Math.floor(r() * 6)], a: .55 + .4 * r(), flip: r() < .5, near: 5 }); }
  }
  /** so many pieces of the way are ready */ far = 0;
  /** names, photos and lanterns come one after another while she is already flying. rest: what to wait for between two of them */
  async load(rest: () => Promise<void> = async () => {}) {
    const A = this.air, { scene } = A, info = A.palace.s.info, cols = few(COL).map(rgb); for (const [name, side] of [[us.from, -1], [us.her, 1]] as [string, number][]) { const p = new Paper(.44, .155, skin(plate(name)), { round: .022, gloss: .8 }, .3); p.mesh.userData.side = side; p.mesh.visible = false; this.plates.push(p); scene.add(p.mesh); } this.far = 1; await rest();
    const make = async (id: string, az: number, y: number, r: number, hero: number) => {
      const s = sizeOf(id), paper = new Paper(s.W, s.H, await instant(id, hero < 0 ? 256 : undefined), { bend: 1, round: .012, gloss: .6 }, (this.cards.length * .618) % 1), balloons: Free[] = [], strings: Thread[] = [], many = hero < 0 ? 2 : 3; for (let i = 0; i < many; i++) { balloons.push({ x: 0, y: 0, z: 0, r: .17, c: cols[(this.cards.length * 3 + i * 4) % cols.length], ax: 0, ay: 1, az: 0 }); strings.push({ a: new Vector3(), b: new Vector3(), sag: .02, w: .0032, c: [.86, .80, .70] }); }
      this.cards.push({ id, az, y, r, paper, w: s.W, h: s.H, hero, s: this.cards.length * 1.7, balloons, strings, q: new Quaternion(), pop: balloons.map(() => -99), push: 0, pushV: 0 }); paper.mesh.visible = false; scene.add(paper.mesh); await rest();
    };
    for (const [i, id] of heroes.entries()) await make(id, SPOTS[i % SPOTS.length][0], SPOTS[i % SPOTS.length][1], 8.4, i); this.far = 2; await A.evening(); this.far = 4; await rest(); await A.storm(); await rest();
    // the room behind the balcony: three frames on its wall
    const z = info.ff - .2 - 1.9 + .035, y = info.F0 + .06 + 1.52; const long = ratio(onTheWall.middle) > 1.1; for (const [id, x, w, a] of [[onTheWall.middle, 0, long ? .92 : .54, long ? 1.597 : .742], [onTheWall.left, -.735, .37, .742], [onTheWall.right, .735, .37, .742]] as [string, number, number, number][]) { const p = new Paper(w, w / a, await framed(id, w, a), { gloss: .5 }, .2); p.at.set(x, y, z); p.place(); p.mesh.visible = false; this.frames.push(p); scene.add(p.mesh); await rest(); } this.far = 5; await A.night(); await rest();
    for (const [i, id] of lanterns.entries()) { const long = ratio(id) > 1.1, w = long ? 1.62 : 1.14, a = long ? 1.4 : .742, l = new Lantern(w, w / a, await cut(id, light ? 420 : 560, a), i * .37 + .1); this.lanterns.push(l); scene.add(l.mesh); await rest(); } this.far = 6; await A.hour("sunrise"); await rest();
    const im = await decode(await file(`/photos/${last.photo}.webp`)); this.last = new Doorway(im, last.deep ? await tex(`/photos/${last.photo}-d.webp`) : null, light ? 700 : 874); if ("close" in im) im.close(); scene.add(this.last.mesh); this.far = 7; this.ready = true; await rest();
    if (!light) for (const [i, id] of drifting.entries()) await make(id, [-58, 52, -46, 60, 34, -30, 68, -66, 48, -52, 30, -26, 62, -60, 40][i % 15], 1 + i * 1.55, 10.5 + (i % 4) * 1.3, -1);
  }
  /** a finger has touched the picture (-1 to 1). i, p: where on the way; whatever is there answers */
  tap(x: number, y: number, i: number, p: number): Answer | null {
    const A = this.air, q = ray(A.cam, x, y), id = LEGS[i].id, t = A.time, info = A.palace.s.info;
    // a balloon that carries a photo
    let best: Card | null = null, k = -1, least = 30; if (id === "door" || id === "photos" || id === "lift") for (const c of this.cards) if (c.paper.mesh.visible) c.balloons.forEach((b, j) => { const d = b.r > .1 ? ball(q, b.x, b.y + .04, b.z, b.r * 1.3) : -1; if (d > 0 && d < least) { least = d; best = c; k = j; } });
    const c0 = best as Card | null; if (c0) { const b = c0.balloons[k]; c0.pop[k] = t; c0.pushV += .9 * (k ? 1 : -1); A.scraps.burst(W.set(b.x, b.y + .04, b.z), b.r, b.c, t); return this.popped(); }
    // the photo itself swings
    for (const c of this.cards) if (c.paper.mesh.visible && ball(q, c.paper.at.x, c.paper.at.y, c.paper.at.z, c.w * .5) > 0) { c.pushV += x > 0 ? -1.5 : 1.5; return { play: [["paper", .8]], shake: 8 }; }
    if (id === "swing" && this.lead(q, "swing", 0, -2.9, 0, .95)) { this.pushV += 1.0; return { play: [["creak", 1]], knows: true, shake: 12 }; }
    if (id !== "swing" && id !== "night") { const h = A.bunch.hit(q, id === "heart" && p > .2 ? 1 : 0); if (h) { A.bunch.pop(h.at); A.scraps.burst(h.at, h.r * 1.15, h.c, t); return this.popped(); } }
    if (id === "door" || id === "heart") {
      if (this.lead(q, "bell", 0, -.05, 0, .30)) { this.bellV += 9; return { play: [["bell", 1]], knows: true, shake: 14 }; }
      const w = wall(q, info.front - .1); if (w && Math.abs(w.x) < .75 && w.y > info.G0 - .1 && w.y < info.G0 + 2.3 && !(id === "heart" && p > .6)) return { play: [["knock", 1]], told: { text: "You don't have to knock.", sub: "It says your name." }, shake: [18, 90, 18] };
    }
    if (id === "storm") { this.lampsTo = this.lampsTo > .5 ? .12 : 1; return { play: [["switch", 1]], knows: true, shake: 8 }; }
    if (id === "night") { this.light(q, t); return { play: [["rocket", 1]], knows: true, told: this.say(), shake: 10 }; }
    return null;
  }
  /** is something that hangs from a hook under the finger? */
  lead(q: Ray, part: string, x: number, y: number, z: number, r: number) { const m = this.air.palace.part(part); W.set(x, y, z).applyMatrix4(m); return ball(q, W.x, W.y, W.z, r) > 0; }
  private lang = 11;
  /** one of the ways to say it */
  say() { const w = LANGUAGES[(this.lang += 23) % LANGUAGES.length]; return { text: w.text, sub: w.lang }; }
  /** a rocket over the clouds, where the finger was */
  light(q: Ray, t: number) { const r = (this.lang * 7) % FIRE.length, up = Math.max(.02, q.d.y); X.copy(q.d); X.y = up; X.normalize(); this.air.fire.fire({ at: W.copy(q.at).addScaledVector(X, 62), t: t + .25, c: FIRE[r], c2: FIRE[(r + 2) % FIRE.length], size: 11, kind: this.lang % 3 }); }
  popped(): Answer { this.more--; setTimeout(() => this.more++, 1700); return { play: [["pop", 1], ["inflate", .6, 1.5]], told: { text: "That's fine. I'll say it again." }, knows: true, shake: 16 }; }
  /** what everything looks like at this place of the way */
  at(i: number, p: number, t: number, dt: number): Now {
    const n = still(), id = LEGS[i].id, A = this.air; n.view = this.paths[i](p); let cards = 1, clouds = 1, wind = .4;
    // what a finger has pushed swings out by itself
    this.bellV += (-this.bell * 60 - this.bellV * 1.6) * dt; this.bell += this.bellV * dt; this.pushV += (-this.push * 2.6 - this.pushV * .18) * dt; this.push += this.pushV * dt; this.lamps += (this.lampsTo - this.lamps) * (1 - Math.exp(-dt * 8)); n.bell = this.bell; n.swing = this.push + .07 * Math.sin(t * 1.35); n.twist = .05 * Math.sin(t * .6); this.count = MANY + this.more; let word = 0, fade = 0, blow = 0;
    if (id === "door" || id === "photos") { n.a = n.b = "day"; }
    if (id === "lift") { n.a = "day"; n.b = "sunset"; n.t = smooth(.45, 1, p); cards = 1 - smooth(.0, .20, p); }
    if (id === "swing") { n.a = n.b = "sunset"; word = Math.max(0, (p - .40) / .30); blow = smooth(.815, .90, p); fade = 1 - smooth(.825, .885, p); cards = 0; clouds = 1 - smooth(.27, .38, p) * (1 - smooth(.90, 1, p)); const here = smooth(.33, .40, p) * (1 - smooth(.87, .92, p)); n.peek = 1 - .72 * here; n.swing *= 1 - .7 * smooth(.50, .60, p) * (1 - smooth(.90, 1, p)); n.twist *= 1 - here; }
    if (id === "storm") {
      const k = smooth(.0, .17, p), hit = (q: number) => { const x = (p - q) * 60; return x < 0 ? 0 : Math.exp(-x * 1.1) * (.55 + .45 * Math.sin(x * 9)); }; n.a = "sunset"; n.b = "storm"; n.t = k; cards = 0; if (p > .88) { n.a = "storm"; n.b = "night"; n.t = smooth(.88, 1, p); }
      wind = mix(.4, 1.9, smooth(.04, .22, p)) * (1 - .75 * smooth(.76, .96, p)); n.rain = smooth(.10, .22, p) * (1 - smooth(.80, .95, p)); n.dry = smooth(.42, .50, p) * (1 - smooth(.70, .80, p)); n.bolt = [hit(.165) + .8 * hit(.285), hit(.215) + hit(.355), hit(.265) + .7 * hit(.72)]; n.gone = .05 * smooth(.24, .42, p); n.lamps = 1 + .5 * smooth(.38, .5, p) * (1 - smooth(.70, .8, p)); n.shake = .12 * wind * n.rain;
      const lost = Math.round(MANY * .05 * .94 * smooth(.245, .43, p)), again = smooth(.87, .99, p); this.count = MANY + this.more - Math.round(lost * (1 - again)) + (again >= 1 ? 1 : 0); n.fill = 1; if (again > 0) n.gone *= 1 - again; n.swing += Math.sin(t * 2.2) * .10 * n.rain; n.twist += Math.sin(t * 1.3) * .35 * n.rain; n.bell += Math.sin(t * 7) * .25 * n.rain; n.sunny = 1 - k; clouds = 1 - .6 * k;
    }
    if (id === "night") { n.a = "night"; n.b = "night"; n.moon = 1; n.lit = .72; n.garba = smooth(0, .10, p) * (1 - smooth(.94, 1, p)); n.step = t * 1.15; n.swarm = smooth(.30, .44, p) * (1 - smooth(.90, 1, p)); n.swarmUp = t * .012; cards = 0; clouds = .55 * (1 - smooth(.02, .14, p)) + .5 * smooth(.32, .42, p); this.count++; if (p > .90) { n.b = "sunrise"; n.t = smooth(.90, 1, p); n.moon = 1 - n.t; n.lit = .72 * n.moon; } }
    if (id === "heart") { n.a = n.b = "sunrise"; n.heart = smooth(0, 1, clamp(p / .30)); n.door = smooth(.60, .80, p); cards = 0; this.count++; n.lamps = 1 - smooth(0, .2, p); }
    n.lamps *= this.lamps; n.wind = wind; this.word += (word - this.word) * Math.min(1, dt * 6 + (Math.abs(word - this.word) > .5 ? 1 : 0)); if (A.trail) {
      // her name stands in the sky exactly between the two ropes, on every screen: nothing may cross it
      const g = A.stage.aspect, a = 54.4 * RAD, e = (g < .9 ? 17.5 : 14.6) * RAD, D = 40, q = aim(LOOK, g, this.tmp), o = q.at, wide = 1.21 * D * Math.cos(e) / q.at.distanceTo(q.to); A.trail.set(W.set(o.x + Math.sin(a) * Math.cos(e) * D, o.y + Math.sin(e) * D, o.z - Math.cos(a) * Math.cos(e) * D), X.set(Math.cos(a), 0, Math.sin(a)), Math.min(wide / A.trail.wide, D * .115), word, fade, dt, blow);
    }
    this.areas.length = 0; this.hang(cards, t, wind, dt); this.rise(id === "night" ? p : -1, t, n.view); this.sprinkle(clouds, t, id, p); this.frames.forEach((q, i) => { q.mesh.visible = id === "storm" && p > .30 && p < .86 && this.whole(i); const l = .62 + .42 * n.lamps; q.u.uTint.value.set(l * 1.04, l * .97, l * .86); q.u.uOwn.value = .55; }); if (this.last) { const P = this.last, f = A.palace.s.info, k = smooth(.70, .90, id === "heart" ? p : 0); P.mesh.visible = n.door > .002; P.stand(f, k, A.cam.position, dt); if (P.mesh.visible) this.keep(P.at, P.w * P.scale * .40, P.h * P.scale * .5, P.h * P.scale * .30); }
    // lamps, and the light that falls out of the open door
    const G = this.shine; G.length = 0; for (const l of this.lanterns) if (l.mesh.visible) G.push([l.at.x, l.at.y - .1, l.at.z, 1.55 * l.h, .50, .22, .07, .12]); if (id === "heart" && p > .55) { const k = smooth(.57, .66, p) * (1 - smooth(.72, .86, p)); if (k > .01) G.push([0, 1.7, A.palace.s.info.front - .62, 2.1, 1.6 * k, 1.15 * k, .62 * k, 0], [0, 1.6, A.palace.s.info.front - .60, 1.2, 1.2 * k, .95 * k, .6 * k, 0]); } A.glows.fill(G); A.glows.mesh.visible = G.length > 0; for (const q of this.plates) { const s = q.mesh.userData.side as number, m = A.palace.part(s < 0 ? "leafL" : "leafR"); q.mesh.visible = n.build > 50; q.u.uM.value.copy(m).multiply(M.makeTranslation(-s * .335, 1.215, .048)); } return n;
  }
  /** the same palace, when the flight is over: nothing hangs around it, only what a finger has pushed still moves */
  home(n: Now, t: number, dt: number, door: number): Now {
    this.bellV += (-this.bell * 60 - this.bellV * 1.6) * dt; this.bell += this.bellV * dt; this.pushV += (-this.push * 2.6 - this.pushV * .18) * dt; this.push += this.pushV * dt; this.lamps = this.lampsTo = 1; n.bell = this.bell; n.swing = this.push + .07 * Math.sin(t * 1.35); n.twist = .05 * Math.sin(t * .6); n.door = door;
    const A = this.air, f = A.palace.s.info; for (const c of this.cards) c.paper.mesh.visible = false; for (const l of this.lanterns) l.mesh.visible = false; this.frames.forEach((q, i) => { q.mesh.visible = this.whole(i); q.u.uTint.value.set(1.04, .97, .86); q.u.uOwn.value = .55; }); if (A.trail) A.trail.group.visible = false; const P = this.last; if (P) { P.mesh.visible = door > .002; P.stand(f, 1, A.cam.position, dt); }
    for (const q of this.plates) { const s = q.mesh.userData.side as number, m = A.palace.part(s < 0 ? "leafL" : "leafR"); q.mesh.visible = true; q.u.uM.value.copy(m).multiply(M.makeTranslation(-s * .335, 1.215, .048)); } A.glows.fill([]); A.glows.mesh.visible = false; return n;
  }
  /** the door without names, and nobody behind it: somebody is about to write other names on it */
  bare() { for (const q of this.plates) q.mesh.visible = false; if (this.last) this.last.mesh.visible = false; }
  /** the photos hang from their balloons */
  private hang(k: number, t: number, wind: number, dt: number) {
    const L = this.air.loose.list, S = this.air.threads.list; L.length = 0; S.length = 0; for (const c of this.cards) {
      c.paper.mesh.visible = k > .01; if (k <= .01) continue; const a = (c.az + (c.hero < 0 ? 1.2 : .22) * Math.sin(t * .31 + c.s)) * RAD, up = (1 - k) * (14 + c.s), y = c.y + .10 * Math.sin(t * .62 + c.s) + up, P = c.paper; P.at.set(-Math.sin(a) * c.r, y, Math.cos(a) * c.r); c.pushV += (-c.push * 14 - c.pushV * 1.5) * dt; c.push += c.pushV * dt; const yaw = -a + .10 * Math.sin(t * .53 + c.s * 2) + c.push * .55, roll = .035 * Math.sin(t * .77 + c.s) + c.push * .30; P.q.setFromAxisAngle(Y, yaw).multiply(Q.setFromAxisAngle(Z, roll)).multiply(Q.setFromAxisAngle(X.set(1, 0, 0), .04 * Math.sin(t * .9 + c.s))); P.place();
      this.keep(P.at, c.w * .5, c.h * .5, c.h * .5); const clip = W.set(0, c.h / 2 - .02, .01).applyQuaternion(P.q).add(P.at); c.balloons.forEach((b, i) => { const s = c.strings[i], f = c.balloons.length === 2 ? [-1, 1][i] : [-1, 1, .1][i], l = [.92, 1.02, 1.36][i], tx = f * .20 + .06 * Math.sin(t * .8 + c.s + i * 2) + wind * .10, tz = [-.05, .02, -.16][i] + .05 * Math.cos(t * .7 + c.s + i); b.x = clip.x + (Math.cos(yaw) * tx + Math.sin(yaw) * tz); b.z = clip.z + (-Math.sin(yaw) * tx + Math.cos(yaw) * tz); b.y = clip.y + l; b.r = .17 * ease.back(clamp((t - c.pop[i] - 1.55) / .55)); b.ax = b.x - clip.x; b.ay = l; b.az = b.z - clip.z; const q = b.r * 1.5 / Math.hypot(b.ax, b.ay, b.az); s.a.copy(clip); s.b.set(b.x - b.ax * q, b.y - b.ay * q, b.z - b.az * q); if (b.r > .02) { L.push(b); S.push(s); } }); }
  }
  /** the lanterns come up one after another, stop in front of her as a whole, and then go where all the others are */
  private rise(p: number, t: number, view: View) {
    const L = this.lanterns, g = this.air.stage.aspect, tall = g < .9; if (p < 0) { for (const l of L) l.mesh.visible = false; return; } const e = this.eye.set(aim(view, g, this.tmp), g), far = this.there.set(aim(this.paths[5](.62), g, this.tmp), g), first = .435 + NEXT * (5 - L.length) / 2, up = 1.8 * smooth(.87, .99, p);
    L.forEach((l, i) => {
      const u = (p - first - i * NEXT) / NEXT, side = i % 2 ? 1 : -1; l.mesh.visible = u > -.82; if (!l.mesh.visible) return;
      // so far away that it fits from its roof to the ends of its ribbons
      const hi = .716 * l.h + .034, lo = 1.22 * l.h, half = l.w / 2, near = Math.max((l.w + .12) / (2 * e.T * g * (tall ? .88 : .355)), (hi + lo) / (2 * e.T * (tall ? .76 : .84))), /** its front is closer than its middle */ D = near + half, q = smooth(-.80, -.20, u), o = smooth(.20, .74, u), [fx, fy] = (tall ? HIGH : WIDE)[i % 5], [ax, ay, ad] = e.find(far.place(fx, fy, tall ? 24 : 27, W)), x0 = tall ? 0 : side * .40, y0 = (tall ? -.04 : .01) + (lo - hi) / 2 / (e.T * near) + .05 * u;
      const d = D * Math.pow(ad / D, o), x = mix(x0, ax, o) + .012 * Math.sin(t * .5 + i), y = mix(mix(-1.1 - hi / (e.T * near), y0, q), ay, o) + up; e.place(x, y, d, l.at); if (y > 1.5) l.mesh.visible = false; if (d < 12) { const k = e.T * (d - half); this.areas.push([x - (half + .06) / (g * k), y - .54 * l.h / k, x + (half + .06) / (g * k), y + hi / k]); }
      l.q.setFromAxisAngle(Y, Math.atan2(e.at.x - l.at.x, e.at.z - l.at.z) + .13 * Math.sin(t * .4 + i * 2) + ((1 - q) * .9 + o * Math.PI) * side).multiply(Q.setFromAxisAngle(Z, .03 * Math.sin(t * .8 + i))); l.place();
    });
  }
  /** the small frames hang to the left and right: only where the arch does not cut them in half */
  private whole(i: number) { return !i || this.air.stage.aspect > .98; }
  /** something with faces is here */
  private keep(at: Vector3, w: number, down: number, up: number) { const c = this.air.cam, m = c.projectionMatrix.elements; F.copy(at).applyMatrix4(c.matrixWorldInverse); const d = -F.z; if (d < .4 || d > 14) return; const x = m[0] * F.x / d - m[8], y = m[5] * F.y / d - m[9]; this.areas.push([x - w * m[0] / d, y - down * m[5] / d, x + w * m[0] / d, y + up * m[5] / d]); }
  /** clouds that drift past */
  sprinkle(k: number, t: number, id: Leg = "door", p = 0) { const L = this.air.puffs.list; if (L.length !== this.clouds.length) { L.length = 0; this.clouds.forEach((c) => L.push({ ...c })); } L.forEach((c, i) => { const o = this.clouds[i]; c.x = ((o.x + t * (.10 + .05 * (i % 3)) + 52) % 104) - 52; c.a = o.a * k; }); void id; void p; }
}
/** how far the lanterns are apart, and where they go afterwards: next to the palace on a phone, all over the sky on a wide screen */
const NEXT = .098, HIGH = [[-.74, -.02], [.76, .10], [-.66, -.34], [.70, -.26], [-.80, .24]], WIDE = [[-.84, .66], [.44, .52], [-.50, .74], [.80, .14], [.66, .80]];
/** the way from the screen into the air and back, for one place of the eye */
class Lens {
  at = new Vector3(); f = new Vector3(); r = new Vector3(); u = new Vector3(); T = 1; g = 1; sx = 0; sy = 0;
  set(s: Shot, g: number) { this.at.copy(s.at); this.f.copy(s.to).sub(s.at).normalize(); this.r.crossVectors(this.f, Y).normalize(); this.u.crossVectors(this.r, this.f); this.T = Math.tan(s.fov * RAD / 2); this.g = g; this.sx = s.shiftX ?? 0; this.sy = s.shiftY ?? 0; return this; }
  /** x and y from -1 to 1 on the screen, d metres away */
  place(x: number, y: number, d: number, out: Vector3) { const q = this.T * d; return out.copy(this.at).addScaledVector(this.f, d).addScaledVector(this.r, (x - this.sx) * q * this.g).addScaledVector(this.u, (y - this.sy) * q); }
  find(w: Vector3): [number, number, number] { F.copy(w).sub(this.at); const d = Math.max(.01, F.dot(this.f)), q = this.T * d; return [F.dot(this.r) / (q * this.g) + this.sx, F.dot(this.u) / q + this.sy, d]; }
}
const W = new Vector3(), X = new Vector3(), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), F = new Vector3(), Q = new Quaternion(), M = new Matrix4();

/** an enamel plate, the kind that hangs next to a door */
export function plate(text: string, w = 640, h = 226, bg = "#123a93") { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, w * .3, h); q.addColorStop(0, "#1f51bd"); q.addColorStop(.5, bg); q.addColorStop(1, "#0d2c73"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "#f6f3ea"; g.lineWidth = h * .045; const m = h * .085; g.beginPath(); g.roundRect(m, m, w - 2 * m, h - 2 * m, h * .10); g.stroke(); g.fillStyle = "#f8f5ec"; g.textAlign = "center"; g.textBaseline = "middle"; let px = h * .60; g.font = `${px}px Yatra, serif`; const wide = g.measureText(text).width; px *= Math.min(1, (w * .80) / wide); g.font = `${px}px Yatra, serif`; g.fillText(text, w / 2, h * .545); for (const x of [m * 2.1, w - m * 2.1]) { g.beginPath(); g.arc(x, h / 2, h * .028, 0, 7); g.fillStyle = "#d9b25e"; g.fill(); } return c; }
/** a photo with a wooden frame and a white border around it */
async function framed(id: string, w: number, a: number) { const im = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"), k = 620 * w, W0 = Math.round(k), H0 = Math.round(k / a), f = 24 * w + 8, b = f + 14 * w + 6, [x, y, u, z] = crop(id, (W0 - 2 * b) / (H0 - 2 * b)); c.width = W0; c.height = H0; const g = c.getContext("2d")!; g.fillStyle = "#4a2a16"; g.fillRect(0, 0, W0, H0); g.strokeStyle = "#8a5a30"; g.lineWidth = 3; g.strokeRect(2, 2, W0 - 4, H0 - 4); g.fillStyle = "#f4eee2"; g.fillRect(f, f, W0 - 2 * f, H0 - 2 * f); g.drawImage(im, x * im.width, y * im.height, u * im.width, z * im.height, b, b, W0 - 2 * b, H0 - 2 * b); if ("close" in im) im.close(); return skin(c); }
