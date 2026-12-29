import { Euler, Quaternion, Vector3, type Object3D, type Scene, type Texture } from "three";
import { main, row, splinters, us, type Leg } from "../content";
import { Endless, PASS } from "../acts/endless";
import { atlas } from "../engine/atlas";
import { light as small } from "../engine/light";
import { Breaking } from "./breaking";
import { HallAct } from "../acts/hall";
import { Magic, SPOT, WIDE } from "../acts/magic";
import { Moon } from "../acts/moon";
import { Scope } from "../acts/scope";
import { Garba, LANE, RING } from "../acts/garba";
import { sizeOf, tex } from "../engine/tex";
import { round } from "../photos";
import { Hand, lettering } from "../world/hand";
import type { Eye } from "./eye";
import type { Answer } from "./finger";
import { between, fit, free, Look, type Box } from "./look";
import { clamp, ease, mix, smooth } from "./track";

/* The way through the mirrors, in eight pieces, measured in screens. Scrolling moves the eye. */
export const LEGS: { id: Leg; len: number; /** how fast it goes on by itself, screens per second */ pace: number }[] = [
  { id: "names", len: 5.2, pace: .20 }, { id: "magic", len: 3.8, pace: .20 }, { id: "kaleido", len: 4.0, pace: .20 }, { id: "garba", len: 3.6, pace: .20 }, { id: "break", len: 5.4, pace: .20 }, { id: "moon", len: 4.0, pace: .20 }, { id: "endless", len: 9.0, pace: .22 }, { id: "morning", len: 3.0, pace: .20 },
];
export const START: number[] = []; export let TOTAL = 0; for (const l of LEGS) { START.push(TOTAL); TOTAL += l.len; }
const V = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3();
/** the size of the hand mirror, in metres */ export const HM = .105;
/** where it is held in the hall, and in the room of the magic light */ const HERE = new Vector3(0, 1.42, 3.0), THERE = new Vector3(0, 1.42, 1.5);
/** somebody only wants to see it through a window: then this is the window */
let given: Box | null = null; export const through = (b: Box | null) => { given = b; };
/** on a wide screen the words may stand beside the picture */
const beside = (A: number): Box => given ?? (A >= 1.2 ? [.45, .04, .97, .96] : free(A)), open = (A: number): Box => given ?? free(A);
export class Film {
  readonly hall = new HallAct(); hand!: Hand; magic!: Magic; scope!: Scope; garba!: Garba; broken!: Breaking; moon!: Moon; endless!: Endless; /** how far she has turned the kaleidoscope herself */ private spun = 0; private photo: Record<string, Texture> = {}; private a = new Look(); private b = new Look(); private c = new Look();
  /** so many pieces of the way are ready */ far = 0; /** the photo in the great arch */ private shown = "";
  /** where the words stand */ side: "below" | "left" = "below"; /** how far the hand mirror has been put down (only while somebody makes a hall of their own) */ low = 0; private other: Texture | null = null;
  constructor(readonly eye: Eye) {}
  /** somebody else has put a photo into the arch */ forget() { this.shown = ""; }
  /** this one hangs in the arch for a while, whatever belongs there. null: the right ones again */ lend(t: Texture | null) { this.other = t; this.shown = ""; }
  /** from the beginning */ again() { this.spun = 0; this.broken?.reset(); this.moon?.reset(); }
  async pic(id: string) { return (this.photo[id] ??= await tex(`/photos/${id}.webp`, { mips: true })); }
  /** the hall, as soon as possible */
  async first() { await this.hall.load(this.eye); const p = await this.pic(main.arch); this.hall.hall.mirror.photo(p); this.arch(main.arch); this.hall.look(this.eye); this.hall.hall.come(0); }
  /** a photo in the great arch: as large as it has to be, both faces in it */
  arch(id: string) { this.shown = id; const t = this.other ?? this.photo[id], m = this.hall.hall.mirror, { width, height } = sizeOf(t), wide = Math.max(1.97, 2.36 * (width / height)); m.photo(t, wide); m.u.uPic.value.set(0, 1.42, wide, 1); }
  /** everything else, in the order in which it comes. rest: what to wait for between two pieces */
  async load(rest: () => Promise<void>, warm: (s: Scene) => Promise<void> = async () => {}) {
    const { light } = this.eye, h = this.hall, done = async (s: Scene) => { this.hand.group.visible = true; await warm(s); this.hand.group.visible = false; await rest(); this.far++; };
    { const back = await tex("/art/mirror.webp", { mips: true, sharp: 8 }); await rest(); this.hand = new Hand({ ...light, ...h.hall.probe.u, uSoft: { value: 3 } } as never, { back, relief: h.relief, grain: h.grain }); await this.names(); this.hand.photo(await this.pic(main.hand), round(main.hand)); h.scene.add(this.hand.group); await done(h.scene); }
    { const m = (this.magic = new Magic(this.eye, h.grain)); m.photo(await this.pic(main.wall), round(main.wall)); await done(m.scene); }
    { const s = (this.scope = new Scope(this.eye)); s.photo(await this.pic(main.scope), round(main.scope)); await done(s.scene); }
    { const g = (this.garba = new Garba(this.eye, h.grain, { ...h.hall.probe.u, uSoft: { value: 2.5 } } as never)); for (let i = 0; i < 3; i++) g.medals[i].photo(await this.pic(main.garba[i]), round(main.garba[i])); await done(g.scene); }
    { const b = (this.broken = new Breaking({ ...light, ...h.hall.probe.u, uSoft: { value: 3 } } as never, h.grain, 5, 4, splinters.length)), s = b.shards; s.u.uOwn.value = await atlas(splinters, round, 5, 4, small ? 288 : 384, rest); s.whole(await this.pic(main.whole), [.53, .52, .50]); h.scene.add(s.mesh); s.mesh.visible = true; await done(h.scene); s.mesh.visible = false; }
    { const m = (this.moon = new Moon(this.eye, h.grain, await tex("/art/moon.webp", { mips: true, sharp: 4 }))); await done(m.scene); }
    { const e = (this.endless = new Endless(this.eye, h)), list: Texture[] = []; for (const r of row) { list.push(this.photo[r.id] ?? (await tex(`/photos/${r.id}.webp`, { mips: true, wide: small ? 620 : undefined }))); await rest(); } e.photos(list); await done(e.scene); }
    { await this.pic(main.day); await rest(); h.dawn(this.eye); await rest(); this.far++; }
  }
  /** cut into the back, and written with light into the glass */
  /** the two names on and in the hand mirror. Whoever asks last is right, however long the letters take to load */ private asked = 0;
  async names(a = us.fromOld || us.from, b = us.herOld || us.pet) { const my = ++this.asked, f = (n: string) => (/[\u0900-\u097f]/.test(n) ? "Deva" : "Rosarivo"); await Promise.all([a, b].map((n) => document.fonts.load(`40px ${f(n)}`, n).catch(() => {}))); if (my !== this.asked) return; this.hand.name(lettering(a, f(a))); this.hand.write(lettering(b, f(b))); }

  /** the whole arch, as large as the words allow */
  whole(l: Look, near = 1) { const A = this.eye.aspect; l.act = this.hall; l.shot.fov = given ? 74 : 60; const d = fit(l, A, A < .9 || given ? 1.18 : 1.5, 1.40, open(A), true) * near, y = 1.50; l.eye(0, y + .02, Math.min(6.1, d)).on(0, y, 0).sharp(.12); l.deep = Math.max(.6, l.shot.at.z - 1.15); l.restX = .74; l.restY = A < .9 ? -.30 : -.36; if (A >= 1.2) l.restX = .46; l.hall = 1; return l; }
  /** the hand mirror in front of everything. y: turned around itself (0: the glass, PI: the back), x: tipped, z: rolled */
  private hold(room: Object3D, at: Vector3, y: number, x: number, z = 0, up = 0) { const g = this.hand.group; if (g.parent !== room) room.add(g); g.visible = true; this.hand.at.compose(V.copy(at).setY(at.y + up * HM), Q.setFromEuler(E.set(x, y, z)), S.set(HM, HM, HM)); }
  /** close to it: the disc as large as it can be */
  private close(l: Look, at: Vector3) { const A = this.eye.aspect, tall = A < 1.2, box = beside(A); l.shot.fov = 40; const d = fit(l, A, 1.10 * HM, (tall ? 1.75 : 1.36) * HM, box), low = tall ? (A < .9 ? .62 : .40) : .22; l.eye(at.x, at.y - low * HM, at.z + d).on(at.x, at.y - low * HM, at.z); l.sharp(-.02); l.soft = 1.0; l.deep = d * .80; l.sway = .5; const t = Math.tan((20 * Math.PI) / 180) * d; l.restX = l.shot.shiftX + (tall ? .92 : 1.12) * HM / (t * A) * .92; l.restY = l.shot.shiftY + ((low - 1.42) * HM) / t; return l; }
  /** her flame hangs right in front of the glass, and once more in it */
  private front(l: Look, k = 1) { const A = this.eye.aspect, t = l.shot.at.z - l.shot.to.z, h = Math.tan(Math.PI / 9) * t; l.restX = mix(l.restX, l.shot.shiftX + (.66 * HM) / (h * A), k); l.restY = mix(l.restY, l.shot.shiftY - (.60 * HM) / h, k); }
  /** p: 0 to 1 within this piece; dt: since the last picture */
  at(i: number, p: number, dt: number): Look { const l = this.c.clean(); if (this.broken) { this.broken.shards.mesh.visible = false; this.hand.glass.visible = true; } /* the hand mirror is only there where somebody holds it */ if (this.hand) this.hand.group.visible = false; this.side = "below"; this.play[LEGS[i].id]?.(l, p, dt); if (this.eye.aspect < 1.2) this.side = "below"; return l; }
  private play: Partial<Record<Leg, (l: Look, p: number, dt: number) => void>> = {
    names: (l, p) => {
      if (this.shown !== main.arch || this.hall.hall.mirror.u.uPic.value.w < 1) this.arch(main.arch); const H = this.hall.hall, h = this.hand, t = this.eye.time, W = this.whole(this.a.clean()), N = this.b.clean(), out = smooth(.965, .998, p); if (p > .09) this.side = "left"; H.come(99); H.lamps.on.fill(1 - out); H.mirror.u.uTurn.value.z = mix(3.4, -1, smooth(.0, .11, p) * (1 - this.low));
      this.close(N, HERE).act = this.hall; const read = 1 - smooth(.30, .40, p), X = N.restX, Y = N.restY; N.light = mix(.075, .125, read) * (1 - out); N.restX = mix(X, mix(N.shot.shiftX, X, .64), read); N.restY = mix(Y, mix(N.shot.shiftY, Y, .60), read); this.front(N, smooth(.38, .46, p) * (1 - smooth(.73, .79, p))); N.hall = .7; N.ev = 1.5;
      const come = ease.both(clamp(p / .13)) * (1 - this.low), turn = ease.both(clamp((p - .30) / .20)), back = 1 - come, y = mix(Math.PI + .55 * back, 0, turn) + .16 * Math.sin(t * .5) * (1 - turn * .55) + (turn < 1 ? .20 * Math.sin(turn * Math.PI) : 0); this.hold(this.hall.scene, HERE, y, .10 * Math.sin(t * .37) * .5 - .5 * back, .05 * Math.sin(t * .41), -3.6 * back); h.group.visible = p > .02; between(l, W, N, come); l.focus = mix(W.focus, N.focus, ease.both(clamp((p - .02) / .10)) * (1 - this.low)); l.act = this.hall;
      const { uAge, uPic, uMore } = h.u, word = smooth(.55, .62, p) * (1 - smooth(.755, .81, p)), show = smooth(.775, .88, p) * (1 - out); uAge.value.set(.6, .15 * (1 - out), l.deep * .055, 1 - .9 * show); uMore.value.y = word * (1 + .08 * Math.sin(t * 5) * Math.sin(t * 1.7)); uPic.value.w = show; h.u.uGlow.value.set(0, 0, 0); l.seen = 1 - .97 * out;
    },
    magic: (l, p) => {
      const M = this.magic, h = this.hand, A = this.eye.aspect, t = this.eye.time, F = this.close(this.a.clean(), THERE), W = this.b.clean(), on = smooth(0, .07, p), out = smooth(.965, .998, p), go = ease.both(clamp((p - .31) / .19)), turn = ease.both(clamp((p - .30) / .16)); this.side = "left"; l.act = F.act = W.act = M; this.front(F);
      // the wall, with the light above and the mirror below
      const near = .56, box = beside(A), y = SPOT.y - .28; W.shot.fov = 45; const D = fit(W, A, .555, .80, box, true), T = Math.tan(Math.PI / 8) * D, low = SPOT.y - WIDE - .08 - HM / (1 - near); W.eye(0, y, D).on(0, y, 0); W.soft = .22; W.focus = mix(D * (1 - near), D * .86, smooth(.45, .56, p)); W.deep = D * (1 - near) + .16; W.sway = .35; W.restX = W.shot.shiftX - .40 / (T * A); W.restY = W.shot.shiftY + (low - y - .05) / T;
      const at = V.set(0, y + (low - y) * (1 - near), D * near).lerp(THERE, 1 - go).clone(); this.hold(M.scene, at, Math.PI * turn + .13 * Math.sin(t * .5) * (1 - go), mix(-.03, .44, go) + .02 * Math.sin(t * .8), -.80 * go);
      between(l, F, W, go); l.act = M; l.light = mix(.13, .034 * D, go) * on * (1 - out); l.seen = .04; l.ev = 1.5; l.hall = .5;
      const { uBend, uSpot, uLens, uAir } = M.u, power = smooth(.435, .50, p) * (1 - out), k = ease.out(clamp((p - .435) / .13)), calm = smooth(.50, .69, p); uBend.value.x = mix(1.15, 0, calm) + .012 * (1 - calm) * Math.sin(t); uBend.value.z = smooth(.635, .755, p); uBend.value.w = mix(1.25, 1.0, calm); uSpot.value.set(mix(-.95, SPOT.x, k), mix(.70, SPOT.y, k) + .012 * Math.sin(t * .9) * (1 - calm), mix(.28, WIDE, k), power); uLens.value.set(at.x, at.y, at.z, HM * .8); uAir.value = mix(1, .34, calm);
      const { uAge, uPic, uMore } = h.u; uAge.value.set(.6, 1, l.deep * .055, 1); h.u.uGlow.value.set(1, .80, .55).multiplyScalar(.62 * power * (.5 + .5 * smooth(.6, .8, p))); uMore.value.y = 0; uPic.value.w = 0;
    },
    kaleido: (l, p) => {
      const K = this.scope, A = this.eye.aspect, on = smooth(0, .06, p), out = smooth(.965, .998, p), show = ease.both(clamp((p - .70) / .13)); l.act = K; l.sway = 0; l.deep = 1; l.shot.fov = 40; l.eye(0, 0, 1).on(0, 0, 0); l.focus = 1; l.soft = 0; l.ev = 1.28; l.sat = 1.2; l.con = 1.1; l.glow = .10; l.corners = .38; l.hall = .5;
      K.mid = A < .9 ? [.5, .395] : [.5, .42]; K.side = A < .9 ? .47 : .44; K.roll = .05 * Math.sin(p * 9); K.turn = p * 11 + this.spun; const h = K.u.uHow.value; h.x = 16 * smooth(.13, .40, p) ** 1.5; h.y = on * (1 - out); h.z = .86 * show; l.burn = 1; l.light = 0; l.restX = A < .9 ? .70 : .62; l.restY = A < .9 ? -.30 : -.42;
    },
    garba: (l, p) => {
      const G = this.garba, A = this.eye.aspect, t = this.eye.time, on = smooth(0, .06, p), out = smooth(.965, .998, p), X = this.a.clean(), Y = this.b.clean(), box = beside(A), mid = (RING[LANE].a + RING[LANE].b) / 2, s0 = Garba.seat(0), s1 = Garba.seat(1); this.side = p > .3 ? "left" : "below"; X.act = Y.act = l.act = G;
      G.turn = p * 5; G.lane = s0 + 1.1 * (1 - ease.out(clamp(p / .40))) + (s1 - s0) * ease.both(clamp((p - .475) / .10)) + .05 * Math.sin(t * .8) * (1 - smooth(.7, .8, p)) - .5 * smooth(.66, .95, p);
      const round_ = (v: Look, x: number, y: number, r: number, low: number) => { v.shot.fov = 40; const d = fit(v, A, r, r, box, true), T = Math.tan(Math.PI / 9) * d; v.eye(x, y - d * low, d * Math.sqrt(1 - low * low)).on(x, y, .015).sharp(0); v.soft = .9; v.deep = d * .72; v.sway = .45; v.restX = v.shot.shiftX + (r * .87) / (T * A); v.restY = v.shot.shiftY - (r * 1.24) / T; return d; };
      if (p < .66) {
        // from the edge of the circles across all of them, and then right among them
        X.shot.fov = A < .9 ? 54 : 46; X.eye(.12 * Math.sin(t * .23) + .25 * (p - .15), -1.62 + p * .5, .46 - p * .35).on(.0, -.55 + (A < .9 ? .02 : -.12), .05); X.shot.shiftY = A < .9 ? .12 : .10; X.focus = .80; X.soft = .62; X.deep = .62; X.light = .20; X.sway = .4; X.restX = A < .9 ? .42 : .30; X.restY = -.22;
        round_(Y, 0, -mid, .118, .30); Y.light = .085; between(l, X, Y, ease.both(clamp((p - .285) / .11)));
      } else { round_(X, 0, -mid, .118, .30); X.light = .085; round_(Y, 0, 0, .375, .10); Y.light = .20; between(l, X, Y, ease.both(clamp((p - .66) / .10))); }
      l.act = G; l.light *= on * (1 - out); l.ev = 1.55; l.sat = 1.1; l.glow = .10; l.hall = .25;
    },
    break: (l, p, dt) => {
      const H = this.hall.hall, h = this.hand, A = this.eye.aspect, t = this.eye.time, on = smooth(0, .055, p), out = smooth(.965, .998, p), warm = smooth(.74, .86, p); this.side = "left"; H.come(99); H.mirror.u.uTurn.value.z = -1; H.lamps.on.fill((.10 + .90 * warm) * on * (1 - out)); this.close(l, HERE).act = this.hall; const x = l.restX, y = l.restY;
      l.light = mix(.085, .115, warm) * on * (1 - out); l.seen = mix(.12, 1, warm) * (1 - .97 * out); l.ev = 1.5; l.hall = .7; l.sat = mix(.86, 1.06, warm); l.wind = 2.2 * Math.exp(-(((p - .135) / .018) ** 2)); l.shot.at.z -= .05 * smooth(.80, .96, p); l.restX = x; l.restY = y;
      const jolt = p > .108 && p < .15 ? Math.exp(-(p - .108) * 190) : 0; this.hold(this.hall.scene, HERE, .12 * Math.sin(t * .5) + .10 * jolt, .06 * Math.sin(t * .37) - .06 * jolt, .03 * Math.sin(t * .41)); h.group.visible = true; h.glass.visible = false; const { uAge, uPic, uMore, uGlow } = h.u; uAge.value.set(.6, .15 * on * (1 - out), l.deep * .055, 1); uPic.value.w = 0; uMore.value.y = 0; uGlow.value.set(0, 0, 0);
      this.broken.pose(l, A, h.at, HM, p, t, dt, beside(A)); this.broken.shards.u.uGo.value.z = .94 * on * (1 - out);
    },
    moon: (l, p) => {
      // the flame goes out, and only then one sees how light it is outside
      const M = this.moon, A = this.eye.aspect, tall = A < 1.2, gone = smooth(.135, .150, p), rise = smooth(.17, .37, p), out = smooth(.965, .998, p); this.side = "left"; l.act = M; l.shot.fov = tall ? 44 : 38; l.soft = 0; l.focus = 1; l.deep = 1; l.sway = .22; l.shot.near = .05; l.ev = 1.7; l.sat = 1.0; l.con = 1.05; l.glow = .12; l.corners = .34;
      const up = tall ? .055 : .030, high = tall ? .272 : .232; l.eye(0, 1.75, 0).on(0, 1.75 + Math.sin(up + .02 * (1 - rise)), -Math.cos(up)); l.shot.shiftX = tall ? 0 : .40; l.shot.shiftY = tall ? .10 : .02; M.at.set(tall ? -.02 : .05, high + .035 * (rise - 1), tall ? .074 : .078, 1.15); M.u.uHomes.value.set(tall ? -.128 : -.21, .010, tall ? .134 : .25, .012); M.glow = rise * (1 - out);
      M.auto = p > .70 ? 2 * clamp((p - .70) / .10) : 0; const { uPuff } = M.puff; uPuff.value.y = smooth(.140, .165, p) * (1 - smooth(.30, .42, p)); uPuff.value.z = smooth(.135, .142, p) * (1 - smooth(.16, .24, p)); uPuff.value.w = .25 + 1.1 * smooth(.14, .22, p);
      const gust = Math.exp(-(((p - .128) / .016) ** 2)); l.wind = 2.4 * gust; l.burn = smooth(0, .02, p) * (1 - gone) * (1 - .35 * gust); l.light = 0; l.restX = tall ? .0 : .42; l.restY = tall ? -.04 : -.20; l.follow = 1 - .9 * gone; l.night = .2 + .8 * rise; l.water = .5 * rise; l.hall = .5 * (1 - rise);
    },
    endless: (l, p) => {
      const E = this.endless, A = this.eye.aspect, H = this.hall.hall, n = row.length, on = smooth(0, .03, p), [a, b] = PASS, w = (b - a) / n, u = (p - a) / w, calm = .74, fast = (1 + calm) / w; H.come(99); H.lamps.on.fill(on); l.act = E;
      // slow in front of every picture, quick from one to the next
      if (u < 0) { const x = p / a, x2 = x * x, x3 = x2 * x; E.gone = (2 * x3 - 3 * x2 + 1) * -2.45 + (x3 - 2 * x2 + x) * a * 2.5 + (x3 - x2) * a * fast; } else if (u > n) { const h = 1 - b, x = (p - b) / h, x2 = x * x, x3 = x2 * x; E.gone = n + (x3 - 2 * x2 + x) * h * fast + (-2 * x3 + 3 * x2) * 1.55 + (x3 - x2) * h * 5; } else { const i = Math.min(n - 1, Math.floor(u)), f = u - i; E.gone = i + f + (calm * Math.sin(2 * Math.PI * f)) / (2 * Math.PI); }
      l.shot.fov = 60; const box = open(A), d = fit(l, A, .665, .905, box, true); E.fit = d; const z = E.place(); l.shot.shiftX = 0; const t = this.eye.time, y = 1.36; l.eye(.05 * Math.sin(t * .27), y + .02 * Math.sin(t * .5), z).on(.02 * Math.sin(t * .2), y, z - 3); l.focus = d; l.soft = .34; l.near(.05); l.deep = d * .46; l.light = .55 * on; l.restX = A < .9 ? .72 : .44; l.restY = A < .9 ? -.57 : -.44; l.sway = .16; l.ev = 1.4; l.hall = 1; const end = smooth(.945, .996, p); H.lamps.on.fill(on * (1 - end)); l.light *= 1 - .985 * end; l.seen = 1 - .97 * end;
    },
    morning: (l, p) => {
      // it has got dark in all the rooms. Then the first sun comes in, and every small mirror passes a piece of it on
      const H = this.hall.hall, A = this.eye.aspect, t = this.eye.time, come = ease.out(clamp(p / .75), 2), up = smooth(.02, .85, p); if (this.shown !== main.day) this.arch(main.day); this.whole(l, mix(.74, A < .9 ? 1.16 : 1.04, come)); H.come(99); H.mirror.u.uTurn.value.z = 9; H.lamps.on.fill(0); l.sharp(.12); l.soft = .42;
      l.sky = .02; l.sun = smooth(.05, .42, p); H.mirror.u.uPic.value.w = .10 + .90 * smooth(.03, .30, p); l.low = mix(.08, .34, up); l.drift = p * 3.2 + t * .035 + this.eye.lean[0] * .6; const pale = 1 - smooth(.10, .34, p); l.light = .0085 * pale; l.burn = pale; l.ev = 1.6; l.sat = 1.08; l.con = 1.05; l.glow = .12; l.corners = .24; l.hall = .6; l.birds = smooth(.12, .4, p); l.restX = A < .9 ? .72 : .44; l.restY = A < .9 ? -.57 : -.44;
    },
  };
  tap(x: number, y: number, i: number, p: number): Answer | null { if (LEGS[i].id === "moon") { const M = this.moon, s = this.c.shot, T = Math.tan((s.fov * Math.PI) / 360), az = Math.atan((x - s.shiftX) * T * this.eye.aspect), el = Math.atan((y - s.shiftY) * T) + Math.asin(s.to.y - s.at.y); if (p < .3) return { play: [["ting", .3]] }; if (Math.hypot(az - M.at.x, el - M.at.y) < M.at.z * 1.7) return M.send() ? { play: [["answer", 1]], shake: [10, 60, 10], knows: true } : null; if (el < -.03) { const far = 1.75 / Math.tan(-el); M.ripple(Math.tan(az) * far, -far); return { play: [["splash", .5]], shake: 8 }; } return { play: [["ting", .3]] }; } if (LEGS[i].id === "break") { const w = this.broken.tap((x * .5 + .5) * this.eye.aspect, .5 - y * .5, p); return w === "take" ? { play: [["shard", 1]], shake: 10, knows: true } : w ? { play: [["swing", .5]] } : { play: [["ting", .4]], shake: 8 }; } if (LEGS[i].id === "kaleido") { this.scope.bits.shake(); return { play: [["beads", 1], ["star", .8, .1]], shake: 10 }; } return { play: [["ting", .5]], shake: 8 }; }
  /** a swipe to the side, in screens */
  around(d: number, i: number, p: number) { if (LEGS[i].id !== "kaleido" || p < .05 || p > .97) return false; this.spun -= d * 5; return true; }
}
