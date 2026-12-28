import { Matrix4, Quaternion, Vector3 } from "three";
import { drifting, heroes, lanterns, LAST, MANY, us, wall, type Leg } from "../content";
import { rgb } from "../bunch/colours";
import type { Free, Thread } from "../bunch/loose";
import { light } from "../engine/light";
import type { Shot } from "../engine/stage";
import type { Puff } from "../sky/puffs";
import { aim, between, still, TITLE, type Air, type Now, type View } from "./air";
import { Lantern } from "./lantern";
import { cut, instant, Paper, sizeOf, skin, tall } from "./paper";
import { clamp, mix, smooth, track } from "./track";

/* The flight. Seven pieces of the way, measured in screens: scrolling moves the eye, and the hours of the day with it. */
export const LEGS: { id: Leg; len: number; pace: number }[] = [
  { id: "door", len: 3.0, pace: .30 }, { id: "photos", len: 9.0, pace: .27 }, { id: "lift", len: 2.4, pace: .24 }, { id: "swing", len: 4.0, pace: .27 }, { id: "storm", len: 5.6, pace: .30 }, { id: "night", len: 6.4, pace: .30 }, { id: "heart", len: 4.8, pace: .28 },
];
export const START = LEGS.map((_, i) => LEGS.slice(0, i).reduce((a, l) => a + l.len, 0)), TOTAL = LEGS.reduce((a, l) => a + l.len, 0);

const K: (keyof View)[] = ["az", "el", "x", "y", "z", "w", "h", "fov", "room", "roll"], v = (az: number, el: number, x: number, y: number, z: number, w: number, h: number, fov = 44, room = 1, roll = 0): View => ({ az, el, x, y, z, w, h, fov, room, roll });
/** a way for the eye through several views */
const way = (rows: [number, View][]) => { const f = track(rows.map(([t, q]) => [t, ...K.map((k) => (k === "w" || k === "h" ? Math.log(q[k]) : q[k]))])); return (t: number): View => { const a = f(t), o = {} as View; K.forEach((k, i) => (o[k] = k === "w" || k === "h" ? Math.exp(a[i]) : a[i])); return o; }; };
const DOOR = v(0, 1.5, 0, 1.72, 1.6, 2.5, 2.9, 40, 1), NEAR = v(-32, -6, 0, 18.6, 0, 6.6, 6.6, 44, 1), SWING = v(30, -13, 1.9, -3.5, -1.1, 4.4, 5.4, 48, 1), SKY = v(52, -1, 0, 6, 0, 26, 26, 44, 1), BALCONY = v(4, -2, 0, 4.78, .1, 2.5, 2.5, 40, 1), /** next to the swing, looking out where it looks */ LOOK = v(54, -6, 2.67, -4.35, -1.59, 1.95, 3.1, 66, .8), NIGHT = v(-10, 44, 0, -4, 0, 27, 41, 44, 1), HEART = v(-20, 1, 0, 9.9, 0, 13.6, 34, 44, 1);

/** where a photo hangs: around the palace and up along the balloons */
type Card = { id: string; az: number; y: number; r: number; paper: Paper; w: number; h: number; hero: number; s: number; balloons: Free[]; strings: Thread[]; q: Quaternion };
const RAD = Math.PI / 180, SPOTS: [number, number][] = [[-14, 2.6], [15, 4.2], [42, 6.4], [17, 8.6], [-11, 10.8], [-38, 12.6], [-14, 14.6], [14, 16.4], [-8, 18.6]];
const COL = ["#E4173A", "#F7468A", "#FFAA1F", "#FF6B5E", "#2F86E4", "#12A39C", "#FF86B4", "#FFD23F", "#8A63D6"].map(rgb);

export class Flight {
  readonly cards: Card[] = []; readonly lanterns: Lantern[] = []; private last?: Paper; private plates: Paper[] = []; private frames: Paper[] = []; private clouds: Puff[] = []; /** everything that hangs in the air is there */ ready = false;
  /** pushes from a finger, fading */ bell = 0; bellV = 0; push = 0; pushV = 0; lamps = 1; lampsTo = 1; /** how many balloons there are */ count = MANY; more = 0; private paths: ((t: number) => View)[] = []; private tmp: Shot = { at: new Vector3(), to: new Vector3(), fov: 40 }; private word = 0; private shine: number[][] = [];
  constructor(readonly air: Air) {
    const seen = heroes.map((id, i) => { const s = sizeOf(id), [az, y] = SPOTS[i], a = az * RAD; return v(az, 0, -Math.sin(a) * 8.4, y + .12, Math.cos(a) * 8.4, s.W * 1.10, s.H * 1.16, 40, 0); }), rows: [number, View][] = [[0, DOOR]], n = heroes.length;
    seen.forEach((q, i) => { const m = (i + .82) / (n + .62), d = .30 / n; rows.push([m - d, { ...q, az: q.az - 2.4, w: q.w * 1.05, h: q.h * 1.05 }], [m + d, { ...q, az: q.az + 2.4, w: q.w * 1.0, h: q.h * 1.0 }]); if (i < n - 1) { const b = seen[i + 1], c = between(q, b, .5); rows.push([m + .5 / (n + .62), { ...c, w: c.w * 1.75, h: c.h * 1.75, el: -2 }]); } }); rows.push([1, NEAR]);
    this.paths = [
      way([[0, TITLE], [.16, { ...TITLE, az: -1 }], [.52, DOOR], [1, { ...DOOR, az: 3, y: 1.8 }]]), way([[0, { ...DOOR, az: 3, y: 1.8 }], ...rows.slice(1)]), way([[0, NEAR], [.5, { ...NEAR, az: 4, y: 19.2, w: 4.6, h: 4.6 }], [1, { ...NEAR, az: 38, y: 15, w: 13, h: 13, el: -3 }]]),
      way([[0, { ...NEAR, az: 38, y: 15, w: 13, h: 13, el: -3 }], [.18, v(22, -17, .9, -1.5, -.6, 8, 11.5, 50, 1)], [.37, { ...SWING, az: 37, w: 3.8, h: 4.6 }], [.53, LOOK], [.86, { ...LOOK, az: 56 }], [.94, { ...LOOK, az: 53, el: -13, y: -3, w: 8, h: 9, fov: 56 }], [1, { ...SKY, az: 50 }]]), way([[0, { ...SKY, az: 50 }], [.20, v(10, -5, 0, 10, 0, 14, 27, 44, 1)], [.36, v(6, -3, 0, 9, 0, 13, 24, 44, 1)], [.48, BALCONY], [.66, { ...BALCONY, az: -3, w: 2.2, h: 2.2 }], [.80, v(-8, -6, 0, 12, 0, 13, 27, 44, 1)], [1, v(-12, -4, 0, 10.5, 0, 13, 32, 44, 1)]]),
      way([[0, v(-12, -4, 0, 10.5, 0, 13, 32, 44, 1)], [.17, NIGHT], [.31, { ...NIGHT, az: 14, el: 40 }], [.42, v(8, 3, 0, 9.5, 0, 15, 31, 44, 0)], [.80, v(-11, -10, 0, 12.6, 0, 15, 33, 44, 0)], [1, v(-18, 1, 0, 9.9, 0, 14, 34, 44, 1)]]), way([[0, v(-18, 1, 0, 9.9, 0, 14, 34, 44, 1)], [.30, HEART], [.40, { ...HEART, az: -14 }], [.60, { ...DOOR, az: -2 }], [.78, v(0, 0, 0, 1.62, 1.6, 1.78, 2.62, 40, .85)], [1, v(0, 0, 0, 1.60, 1.6, 1.62, 2.42, 40, .85)]]),
    ];
    let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 40; i++) { const a = (r() * 2 - 1) * 1.75, d = 15 + r() * 22; this.clouds.push({ x: Math.sin(a) * d, y: -13 + r() * 9 + (r() < .22 ? 15 : 0), z: -Math.cos(a) * d * .9 + 3, s: 11 + r() * 14, k: [0, 1, 2, 3, 1, 0][Math.floor(r() * 6)], a: .55 + .4 * r(), flip: r() < .5, near: 5 }); }
  }
  /** names, photos and lanterns come one after another while she is already flying */
  async load(ready: (what: string) => void = () => {}) {
    const { scene } = this.air, P = this.air.palace, info = P.s.info; for (const [name, side] of [[us.from, -1], [us.her, 1]] as [string, number][]) { const p = new Paper(.44, .155, skin(plate(name)), { round: .022, gloss: .8 }, .3); p.mesh.userData.side = side; this.plates.push(p); scene.add(p.mesh); }
    const make = async (id: string, az: number, y: number, r: number, hero: number) => {
      const s = sizeOf(id), paper = new Paper(s.W, s.H, await instant(id, hero < 0 ? 256 : undefined), { bend: 1, round: .012, gloss: .6 }, (this.cards.length * .618) % 1), balloons: Free[] = [], strings: Thread[] = [], many = hero < 0 ? 2 : 3; for (let i = 0; i < many; i++) { balloons.push({ x: 0, y: 0, z: 0, r: .17, c: COL[(this.cards.length * 3 + i * 4) % COL.length], ax: 0, ay: 1, az: 0 }); strings.push({ a: new Vector3(), b: new Vector3(), sag: .02, w: .0032, c: [.86, .80, .70] }); }
      this.cards.push({ id, az, y, r, paper, w: s.W, h: s.H, hero, s: this.cards.length * 1.7, balloons, strings, q: new Quaternion() }); scene.add(paper.mesh);
    };
    for (const [i, id] of heroes.entries()) { await make(id, SPOTS[i][0], SPOTS[i][1], 8.4, i); if (!i) ready("card"); }
    if (!light) for (const [i, id] of drifting.entries()) await make(id, [-58, 52, -46, 60, 34, -30, 68, -66, 48, -52, 30, -26, 62, -60, 40][i % 15], 1 + i * 1.55, 10.5 + (i % 4) * 1.3, -1);
    // the room behind the balcony: three frames on its wall
    const z = info.ff - .2 - 1.9 + .035, y = info.F0 + .06 + 1.52; for (const [id, x, w, a] of [[wall.middle, 0, .92, 1.597], [wall.left, -.90, .37, .742], [wall.right, .90, .37, .742]] as [string, number, number, number][]) { const p = new Paper(w, w / a, await framed(id, w, a), { gloss: .5 }, .2); p.at.set(x, y, z); p.place(); this.frames.push(p); scene.add(p.mesh); } ready("room");
    for (const [i, id] of lanterns.entries()) { const long = id === "038" || id === "039", w = long ? 1.62 : 1.14, a = long ? 1.4 : .742, l = new Lantern(w, w / a, await cut(id, light ? 420 : 560, a), i * .37 + .1); this.lanterns.push(l); scene.add(l.mesh); } ready("lanterns");
    const q = await tall(LAST, light ? 720 : 874, .20, .07), p = new Paper(1.40, 1.40 / q.shape, q.map, { own: 1, gloss: 0 }, .1); this.last = p; scene.add(p.mesh); p.mesh.visible = false; this.ready = true; ready("all");
  }
  /** what everything looks like at this place of the way */
  at(i: number, p: number, t: number, dt: number): Now {
    const n = still(), id = LEGS[i].id, A = this.air; n.view = this.paths[i](p); let cards = 1, clouds = 1, wind = .4;
    // what a finger has pushed swings out by itself
    this.bellV += (-this.bell * 60 - this.bellV * 1.6) * dt; this.bell += this.bellV * dt; this.pushV += (-this.push * 2.6 - this.pushV * .18) * dt; this.push += this.pushV * dt; this.lamps += (this.lampsTo - this.lamps) * (1 - Math.exp(-dt * 8)); n.bell = this.bell; n.swing = this.push + .07 * Math.sin(t * 1.35); n.twist = .05 * Math.sin(t * .6); this.count = MANY + this.more; let word = 0, fade = 0;
    if (id === "door" || id === "photos") { n.a = n.b = "day"; }
    if (id === "lift") { n.a = "day"; n.b = "sunset"; n.t = smooth(.45, 1, p); cards = 1 - smooth(.4, .8, p); }
    if (id === "swing") { n.a = n.b = "sunset"; word = clamp((p - .49) / .35); fade = 1; cards = 0; clouds = 1 - smooth(.34, .48, p) * (1 - smooth(.90, 1, p)); }
    if (id === "storm") {
      const k = smooth(.0, .17, p), hit = (q: number) => { const x = (p - q) * 60; return x < 0 ? 0 : Math.exp(-x * 1.1) * (.55 + .45 * Math.sin(x * 9)); }; n.a = "sunset"; n.b = "storm"; n.t = k; fade = 1 - smooth(0, .07, p); word = 1 + p * .5; cards = 0; if (p > .88) { n.a = "storm"; n.b = "night"; n.t = smooth(.88, 1, p); }
      wind = mix(.4, 1.9, smooth(.04, .22, p)) * (1 - .75 * smooth(.76, .96, p)); n.rain = smooth(.10, .22, p) * (1 - smooth(.80, .95, p)); n.bolt = [hit(.165) + .8 * hit(.285), hit(.215) + hit(.355), hit(.265) + .7 * hit(.72)]; n.gone = .05 * smooth(.24, .42, p); n.lamps = 1 + .5 * smooth(.38, .5, p) * (1 - smooth(.70, .8, p)); n.shake = .12 * wind * n.rain;
      const lost = Math.round(MANY * .05 * .94 * smooth(.245, .43, p)), again = smooth(.87, .99, p); this.count = MANY + this.more - Math.round(lost * (1 - again)) + (again >= 1 ? 1 : 0); n.fill = 1; if (again > 0) n.gone *= 1 - again; n.swing += Math.sin(t * 2.2) * .10 * n.rain; n.twist += Math.sin(t * 1.3) * .35 * n.rain; n.bell += Math.sin(t * 7) * .25 * n.rain; n.sunny = 1 - k; clouds = 1 - .6 * k;
    }
    if (id === "night") { n.a = "night"; n.b = "night"; n.moon = 1; n.garba = smooth(0, .10, p) * (1 - smooth(.94, 1, p)); n.step = t * 1.15; n.swarm = smooth(.30, .44, p) * (1 - smooth(.90, 1, p)); n.swarmUp = t * .012; cards = 0; clouds = .55 * (1 - smooth(.02, .14, p)) + .5 * smooth(.32, .42, p); this.count++; if (p > .90) { n.b = "sunrise"; n.t = smooth(.90, 1, p); n.moon = 1 - n.t; } }
    if (id === "heart") { n.a = n.b = "sunrise"; n.heart = smooth(0, 1, clamp(p / .30)); n.door = smooth(.60, .80, p); cards = 0; this.count++; n.lamps = 1 - smooth(0, .2, p); }
    n.lamps *= this.lamps; n.wind = wind; this.word += (word - this.word) * Math.min(1, dt * 6 + (Math.abs(word - this.word) > .5 ? 1 : 0)); if (A.trail) { const g = A.stage.aspect, a = 55 * RAD, e = (g < .9 ? 17.5 : 16) * RAD, D = 40, o = aim(LOOK, g, this.tmp).at; A.trail.set(W.set(o.x + Math.sin(a) * Math.cos(e) * D, o.y + Math.sin(e) * D, o.z - Math.cos(a) * Math.cos(e) * D), X.set(Math.cos(a), 0, Math.sin(a)), (2 * D * Math.min(.42, .649 * g * .76)) / A.trail.wide, word, fade, dt); }
    this.hang(cards, t, wind); this.rise(id === "night" ? p : -1, t); this.sprinkle(clouds, t, id, p); for (const q of this.frames) { q.mesh.visible = id === "storm" && p > .30 && p < .86; const l = .62 + .42 * n.lamps; q.u.uTint.value.set(l * 1.04, l * .97, l * .86); q.u.uOwn.value = .55; } if (this.last) { const P = this.last, f = A.palace.s.info, k = smooth(.70, .90, id === "heart" ? p : 0), s = mix(1.62, 1.075, k); P.mesh.visible = n.door > .002; const e = mix(1.32, .235, k); P.at.set(0, f.G0 - .02 - .25 * e + P.h * s / 2, f.front - e); P.scale = s; P.place(); }
    // lamps, and the light that falls out of the open door
    const G = this.shine; G.length = 0; for (const l of this.lanterns) if (l.mesh.visible) G.push([l.at.x, l.at.y - .1, l.at.z, 1.55 * l.h, .50, .22, .07, .12]); if (id === "heart" && p > .55) { const k = smooth(.57, .66, p) * (1 - smooth(.72, .86, p)); if (k > .01) G.push([0, 1.7, A.palace.s.info.front - .62, 2.1, 1.6 * k, 1.15 * k, .62 * k, 0], [0, 1.6, A.palace.s.info.front - .60, 1.2, 1.2 * k, .95 * k, .6 * k, 0]); } A.glows.fill(G); A.glows.mesh.visible = G.length > 0; for (const q of this.plates) { const s = q.mesh.userData.side as number, m = A.palace.part(s < 0 ? "leafL" : "leafR"); q.mesh.visible = n.build > 50; q.u.uM.value.copy(m).multiply(M.makeTranslation(-s * .335, 1.215, .048)); } return n;
  }
  /** the photos hang from their balloons */
  private hang(k: number, t: number, wind: number) {
    const L = this.air.loose.list, S = this.air.threads.list; L.length = 0; S.length = 0; for (const c of this.cards) {
      c.paper.mesh.visible = k > .01; if (k <= .01) continue; const a = (c.az + (c.hero < 0 ? 1.2 : .22) * Math.sin(t * .31 + c.s)) * RAD, up = (1 - k) * (14 + c.s), y = c.y + .10 * Math.sin(t * .62 + c.s) + up, P = c.paper; P.at.set(-Math.sin(a) * c.r, y, Math.cos(a) * c.r); const yaw = -a + .10 * Math.sin(t * .53 + c.s * 2), roll = .035 * Math.sin(t * .77 + c.s); P.q.setFromAxisAngle(Y, yaw).multiply(Q.setFromAxisAngle(Z, roll)).multiply(Q.setFromAxisAngle(X.set(1, 0, 0), .04 * Math.sin(t * .9 + c.s))); P.place();
      const clip = W.set(0, c.h / 2 - .02, .01).applyQuaternion(P.q).add(P.at); c.balloons.forEach((b, i) => { const s = c.strings[i], f = c.balloons.length === 2 ? [-1, 1][i] : [-1, 1, .1][i], l = [.92, 1.02, 1.36][i], tx = f * .20 + .06 * Math.sin(t * .8 + c.s + i * 2) + wind * .10, tz = [-.05, .02, -.16][i] + .05 * Math.cos(t * .7 + c.s + i); b.x = clip.x + (Math.cos(yaw) * tx + Math.sin(yaw) * tz); b.z = clip.z + (-Math.sin(yaw) * tx + Math.cos(yaw) * tz); b.y = clip.y + l; b.ax = b.x - clip.x; b.ay = l; b.az = b.z - clip.z; const q = b.r * 1.5 / Math.hypot(b.ax, b.ay, b.az); s.a.copy(clip); s.b.set(b.x - b.ax * q, b.y - b.ay * q, b.z - b.az * q); L.push(b); S.push(s); }); }
  }
  /** the lanterns come up one after another, close to the eye */
  private rise(p: number, t: number) { this.lanterns.forEach((l, i) => { const k = (p - .36 - i * .092) / .20; l.mesh.visible = p >= 0 && k > -.35 && k < 1.5; if (!l.mesh.visible) return; const v0 = this.air.shot, d = this.air.stage.aspect < .9 ? 4.9 : 4.3, side = (i % 2 ? 1 : -1) * (this.air.stage.aspect < .9 ? .10 : .85); F.copy(v0.to).sub(v0.at).normalize(); X.crossVectors(F, Y).normalize(); const y = mix(-3.6, 3.9, clamp(k * .9 + .05, -.4, 1.4)) * 1.0 + .9 * Math.sin(clamp(k) * Math.PI * 2) * -.35; l.at.copy(v0.at).addScaledVector(F, d + .5 * (i % 2)).addScaledVector(X, side + .10 * Math.sin(t * .5 + i)); l.at.y += y - F.y * d * .2; const a = Math.atan2(v0.at.x - l.at.x, v0.at.z - l.at.z); l.q.setFromAxisAngle(Y, a + .16 * Math.sin(t * .4 + i * 2) + (1 - smooth(0, .4, k)) * .9 * (i % 2 ? 1 : -1)).multiply(Q.setFromAxisAngle(Z, .03 * Math.sin(t * .8 + i))); l.place(); }); }
  /** clouds that drift past */
  private sprinkle(k: number, t: number, id: Leg, p: number) { const L = this.air.puffs.list; if (L.length !== this.clouds.length) { L.length = 0; this.clouds.forEach((c) => L.push({ ...c })); } L.forEach((c, i) => { const o = this.clouds[i]; c.x = ((o.x + t * (.10 + .05 * (i % 3)) + 52) % 104) - 52; c.a = o.a * k; }); void id; void p; }
}
const W = new Vector3(), X = new Vector3(), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), F = new Vector3(), Q = new Quaternion(), M = new Matrix4();

/** an enamel plate, the kind that hangs next to a door */
export function plate(text: string, w = 640, h = 226, bg = "#123a93") { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, w * .3, h); q.addColorStop(0, "#1f51bd"); q.addColorStop(.5, bg); q.addColorStop(1, "#0d2c73"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "#f6f3ea"; g.lineWidth = h * .045; const m = h * .085; g.beginPath(); g.roundRect(m, m, w - 2 * m, h - 2 * m, h * .10); g.stroke(); g.fillStyle = "#f8f5ec"; g.textAlign = "center"; g.textBaseline = "middle"; let px = h * .60; g.font = `${px}px Yatra, serif`; const wide = g.measureText(text).width; px *= Math.min(1, (w * .80) / wide); g.font = `${px}px Yatra, serif`; g.fillText(text, w / 2, h * .545); for (const x of [m * 2.1, w - m * 2.1]) { g.beginPath(); g.arc(x, h / 2, h * .028, 0, 7); g.fillStyle = "#d9b25e"; g.fill(); } return c; }
/** a photo with a wooden frame and a white border around it */
async function framed(id: string, w: number, a: number) { const { crop } = await import("../photos"), { decode, file } = await import("../engine/assets"), im = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"), k = 620 * w, W0 = Math.round(k), H0 = Math.round(k / a), f = 24 * w + 8, b = f + 14 * w + 6, [x, y, u, z] = crop(id, (W0 - 2 * b) / (H0 - 2 * b)); c.width = W0; c.height = H0; const g = c.getContext("2d")!; g.fillStyle = "#4a2a16"; g.fillRect(0, 0, W0, H0); g.strokeStyle = "#8a5a30"; g.lineWidth = 3; g.strokeRect(2, 2, W0 - 4, H0 - 4); g.fillStyle = "#f4eee2"; g.fillRect(f, f, W0 - 2 * f, H0 - 2 * f); g.drawImage(im, x * im.width, y * im.height, u * im.width, z * im.height, b, b, W0 - 2 * b, H0 - 2 * b); if ("close" in im) im.close(); return skin(c); }
