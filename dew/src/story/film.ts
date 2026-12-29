import { Euler, Matrix3, Quaternion, Vector3, type Texture } from "three";
import { bitmap } from "../engine/assets";
import { light } from "../engine/light";
import { sizeOf, tex } from "../engine/tex";
import { halves, lights, main, pearls, quiet, us, visits, type Leg } from "../content";
import { random } from "../lib/random";
import { round } from "../photos";
import { Above } from "../world/above";
import { Balls } from "../world/balls";
import { Crown } from "../world/crown";
import { Dew, night, type Life } from "../world/dew";
import { ball, Drop, hanging, smin } from "../world/drop";
import { Lamps, Shower } from "../world/lamps";
import { Leaf } from "../world/leaf";
import { Pad } from "../world/pad";
import { Petals } from "../world/petals";
import { Pond } from "../world/pond";
import { View } from "../world/view";
import { Web, type Hung } from "../world/web";
import { handwritten, threaded } from "../world/words";
import type { Air } from "./air";
import { meets, type Answer } from "./finger";
import { between, fit, Look, type Box, type Side } from "./look";
import { clamp, ease, mix, smooth } from "./track";

/* The way of one drop: it hangs, it falls, it lands in a web, it meets another one, it becomes a crown, a mirror, a cloud, a
   ring, rain, and dew again. Eleven pieces, measured in screens; scrolling moves the eye. */
export const LEGS: { id: Leg; len: number; /** how fast it goes on by itself, screens per second */ pace: number }[] = [
  { id: "hang", len: 2.6, pace: .20 }, { id: "point", len: 2.4, pace: .20 }, { id: "fall", len: 2.6, pace: .24 }, { id: "web", len: 10.5, pace: .21 }, { id: "lotus", len: 3.9, pace: .21 }, { id: "crown", len: 4.2, pace: .21 }, { id: "still", len: 2.8, pace: .21 }, { id: "up", len: 3.6, pace: .21 }, { id: "ring", len: 4.8, pace: .20 }, { id: "rain", len: 4.8, pace: .20 }, { id: "again", len: 3.6, pace: .20 },
];
export const START: number[] = []; export let TOTAL = 0; for (const l of LEGS) { START.push(TOTAL); TOTAL += l.len; }
export const leg = (id: Leg) => LEGS.findIndex((l) => l.id === id);
/** in the web: from when to when the eye goes from photo to photo */
export const VISIT = [.27, .87];
/** where the drops with photos hang in the web: across, up, how large */
const SPOTS: [number, number, number][] = [[0, .02, .205], [-.36, .40, .13], [.34, .44, .125], [.42, -.10, .14], [-.44, -.10, .135], [.06, .64, .115], [-.17, -.46, .15], [.28, -.52, .125], [-.10, .335, .07], [.62, .24, .075], [-.62, .22, .075], [-.27, .70, .085]];
const FOG = [.90, .82, .72], V = new Vector3(), W = new Vector3(), Q = new Quaternion(), E = new Euler(), ONE = new Vector3(1, 1, 1);
/** where on the screen the things may be, so that the words have their own place */
export const free = (aspect: number, side: Side): Box => (aspect < .9 ? (side === "above" ? [.04, .32, .96, .93] : [.04, .09, .96, .67]) : aspect < 1.2 ? (side === "above" ? [.06, .28, .94, .95] : [.06, .08, .94, .70]) : side === "right" ? [.03, .09, .56, .94] : [.44, .09, .97, .94]);
const swell = (a: number, b: number, c: number, d: number, p: number) => smooth(a, b, p) * (1 - smooth(c, d, p));

export class Film {
  leaf!: Leaf; dew!: Dew; big!: Drop; lives: Life[] = []; web?: Web; pad?: Pad; one?: Drop[]; both?: Drop; small?: Balls; pond?: Pond; crown?: Crown; above?: Above; view?: View; petals?: Petals; rain?: Balls; three?: Drop[]; lamps?: Lamps; shower?: Shower; mist: Balls;
  /** so many pieces of the way are ready */ far = 0; side: Side = "below"; /** where on the screen things have to be, when it is not the whole screen */ given: Box | null = null; /** she walks around the crown */ walk = 0; private walks = 0; private a = new Look(); private b = new Look(); private c = new Look(); private struck = -1; private trembled = -9; private ringed = -9; private glint = -9; private tapAt = -9; private seeds: number[][] = []; private photo: Record<string, Texture> = {};
  constructor(readonly air: Air) { this.mist = new Balls(air.garden, 90); const r = random(9); for (let i = 0; i < 90; i++) this.seeds.push([(r() - .5) * 1.5, r(), -.9 + 1.25 * r(), .0016 + .0052 * r() ** 2, r()]); }
  private async pic(id: string) { return (this.photo[id] ??= await tex(`/photos/${id}.webp`, { mips: true })); }
  /** the leaf at night, as soon as possible */
  async first() {
    const { garden, scene } = this.air; await document.fonts.load("400 60px Line", us.pet).catch(() => {}); this.leaf = new Leaf(garden); await Promise.all([garden.hour("leaf-night"), garden.water(), this.leaf.load()]); this.dew = new Dew(garden, this.leaf); this.write(us.pet); this.big = new Drop(garden); this.big.mesh.visible = false; scene.add(this.leaf.mesh, this.dew.shade, this.dew.mesh, this.big.mesh, this.mist.mesh); this.mist.mesh.visible = false; this.hang(0);
  }
  /** the drops of a night, with this word among them */
  write(word: string, many?: number) { this.lives = night(this.leaf.rim, /^dewuu$/i.test(word.trim()) ? handwritten(.72, .30, [0, .285]) : threaded(word, ["400", "Line"], .70, .30, [0, .285]), many); const r = random(3); this.dew.fill(this.lives, (d) => (d.word ? [r() * 1.0 + (1 - d.y1) * .5, 1.5] : [-1, 1])); }
  /** what the rest of the start needs */
  async second() { const { garden } = this.air; await Promise.all([garden.hour("leaf-dawn"), garden.hour("leaf-rise"), this.pic(main.first).then((t) => this.big.pic(t, round(main.first)))]); this.far = 3; }
  /** everything else, in the order in which it comes. rest: what to wait for between two pieces */
  async load(rest: () => Promise<void>) {
    const { garden, scene } = this.air; await rest();
    { const web = new Web(garden, SPOTS.map(([x, y, r], layer) => ({ x, y, r, layer } satisfies Hung))); web.photos(await Promise.all(pearls.map(async (q) => ({ image: await bitmap(`/photos/${q.id}.webp`, false), round: round(q.id) }))), light ? 384 : 512); web.group.forEach((m) => (m.visible = false)); web.lay(); scene.add(...web.group); this.web = web; await rest(); this.far = 4; }
    { await garden.hour("pond-rise"); const t = await this.pic(halves.id), pad = new Pad(garden), small = new Balls(garden, 60), r = random(4); this.pad = pad; this.small = small; let n = 0; for (let i = 0; i < 90 && n < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * .82, x = Math.cos(a) * d, z = Math.sin(a) * d, s = .007 + .026 * r() ** 3; if (Math.hypot(x, z) < .40 || (z > .1 && Math.abs(x) < .3 && d < .6)) continue; small.set(n++, x, pad.height(x, z) + s * .93, z, s); if (n < 8) pad.under(n + 1, x, 0, z, s); } small.lay(n);
      this.one = [0, 1].map((j) => { const d = new Drop(garden); d.u.uSize.value = R; d.u.uLies.value.set(-.80, 1, 0, 0); d.shape(ball(0)); d.pic(t, [...(j ? halves.b : halves.a)] as [number, number, number]); return d; }); const both = new Drop(garden); both.u.uSize.value = R; both.u.uLies.value.set(-.80, 1, 0, 0); both.u.uTurn.value.set(0, 1, 0, -1, 0, 0, 0, 0, 1); both.u.uBulge.value = 0; both.pic(t, [.5, .5, .3]); both.pic(t, [.5, .5, .3], true); this.both = both; for (const m of [pad.mesh, small.mesh, both.mesh, ...this.one.map((d) => d.mesh)]) { m.visible = false; scene.add(m); } await rest(); this.far = 5; }
    { const pond = new Pond(garden), crown = new Crown(garden); this.pond = pond; this.crown = crown; crown.at(.5); const petals = new Petals(garden, 11); this.petals = petals; for (const m of [pond.mesh, petals.mesh, ...crown.group]) { m.visible = false; scene.add(m); } await rest(); this.far = 6; const tall = this.air.stage.aspect < 1, q = await this.pic(tall ? quiet.tall : quiet.wide); pond.u.uPhoto.value = q; this.far = 7; }
    { const above = new Above(); await above.load(); above.pic(await this.pic(main.ring), round(main.ring)); above.mesh.visible = false; scene.add(above.mesh); this.above = above; this.air.skies.above = above; await rest(); const view = new View([10, 6.5]); await view.load(); view.mesh.visible = false; scene.add(view.mesh); this.view = view; this.air.skies.pond = view; await rest(); this.far = 9; }
    { await garden.hour("leaf-lights"); const rain = new Balls(garden, 34, 18); this.shower = new Shower(garden); this.rain = rain; rain.u.uLit.value.set(1.0, .60, .26); rain.u.uDark.value = 2; this.lamps = new Lamps(garden); const list = await Promise.all(lights.map((id) => this.pic(id))); this.three = list.map((t, i) => { const d = new Drop(garden); d.pic(t, round(lights[i])); d.shape(ball(0, 1, .96)); return d; }); for (const m of [rain.mesh, this.lamps.mesh, this.shower.mesh, ...this.three.map((d) => d.mesh)]) { m.visible = false; scene.add(m); } await rest(); this.far = LEGS.length; }
  }
  /** who is on the stage now */
  show(...who: ("leaf" | "dew" | "big" | "mist" | "web" | "pad" | "one" | "both" | "small" | "pond" | "petals" | "crown" | "rain")[]) {
    const s = (n: (typeof who)[number]) => who.includes(n); this.leaf.mesh.visible = s("leaf"); this.dew.mesh.visible = this.dew.shade.visible = s("dew"); this.big.mesh.visible = s("big"); this.mist.mesh.visible = s("mist"); this.web?.group.forEach((m) => (m.visible = s("web"))); if (this.pad) this.pad.mesh.visible = s("pad"); this.one?.forEach((d) => (d.mesh.visible = s("one"))); if (this.both) this.both.mesh.visible = s("both"); if (this.small) this.small.mesh.visible = s("small"); if (this.pond) this.pond.mesh.visible = s("pond"); if (this.petals) this.petals.mesh.visible = s("petals"); this.crown?.group.forEach((m) => (m.visible = s("crown"))); if (this.rain) this.rain.mesh.visible = s("rain"); if (this.lamps) this.lamps.mesh.visible = this.shower!.mesh.visible = s("rain"); if (!s("rain")) this.three?.forEach((d) => (d.mesh.visible = false));
    const u = this.air.garden.u; u.uAbove.value.set(.05, .12, .02, 0); u.uBelow.value.set(.05, .12, .07, 0);
  }
  /** the leaf in the wind. much: how strong; heavy: what pulls at its tip */
  hang(t: number, much = 1, heavy = 0, x = 0, y = .5) { const l = this.leaf; l.u.uBend.value.w = .10 + heavy; l.u.uLeaf.value.compose(V.set(x, y, 0), Q.setFromEuler(E.set(-.12 + .010 * much * Math.sin(t * .71), .10 + .018 * much * Math.sin(t * .53 + 1), .010 * much * Math.sin(t * .87 + 2))), ONE); }
  /** the large drop at the tip of the leaf. size, how much it holds on, how long it is */
  tip(size: number, neck = 1, tall = 1, low = 1.3) { const d = this.big, u = this.air.garden.u; u.uAbove.value.w = 1; d.u.uSize.value = Math.max(.0005, size); d.u.uLies.value.set(-9, 0, 0, 0); d.u.uTurn.value.copy(I3); d.shape(hanging(neck, 1.75 * tall, tall)); this.leaf.on(0, .985, d.u.uAt.value); d.u.uAt.value.y -= size * low * tall; d.u.uAt.value.z += .004; this.shake(d); return d.u.uAt.value; }
  /** it trembles after somebody has touched it */
  private shake(d: Drop, own = 0) { const q = this.air.time - this.trembled; d.u.uShake.value.set(Math.max(own, q < 3 ? .16 * Math.exp(-q * 2.2) : 0), q < 3 ? q * 17 : this.air.time * 5, 0, 0); }

  /** the whole leaf in this part of the screen */
  whole(l: Look, aspect: number, box = free(aspect, "below"), near = 1) { const d = fit(l, aspect, .46, .60, box) * near; l.shot.at.set(0, -.06, d); l.shot.to.set(0, -.06, 0); return l.sharp(); }
  /** the drop at the tip, as near as the words allow */
  close(l: Look, aspect: number, at: Vector3, box = free(aspect, "below"), near = 1, r = .076) { const d = fit(l, aspect, r, r * 1.10, aspect < .9 ? [.09, box[1] + .05, .91, box[3]] : box) * near; l.shot.at.set(at.x - .012, at.y - .035, at.z + d); l.shot.to.set(at.x, at.y + .004, at.z); l.soft = .7; return l.sharp(-.03); }
  /** p: 0 to 1 within this piece; dt: since the last picture */
  at(i: number, p: number, dt: number): Look {
    const l = this.c.clean(), A = this.air.stage.aspect, t = this.air.time, id = LEGS[i].id, wide = A >= 1.2, box = (s: Side) => { this.side = wide ? (s === "below" ? "left" : s === "above" ? "left" : s) : s === "left" || s === "right" ? "below" : s; return this.given ?? free(A, this.side); }; this.walks = this.walk; this.play[id](l, p, A, t, dt, box); return l;
  }

  /** a picture to keep of the drop at the tip. box: where on it the drop may be */
  card(box: Box): Look { const l = this.c.clean(); this.show("leaf", "dew", "big"); this.dew.u.uNight.value = 1; this.dew.u.uRun.value = 99; this.dew.u.uSize.value = 1; this.dew.u.uShine.value.set(0, -2, 0); this.leaf.own.uMist.value = .5; this.trembled = -9; this.hangs(l, 0); this.hang0(l, this.air.stage.aspect, 1.3, box); l.sway = 0; return l; }
  private hangs(l: Look, k: number) { l.a = l.b = "leaf-rise"; l.ev = .95; l.con = 1.2; l.birds = .8; l.wind = .22; void k; }
  private hang0(l: Look, A: number, t: number, box: Box, size = .07, neck = 1, tall = 1) { this.hang(t, 1, .02); const at = this.tip(size, neck, tall); this.big.u.uPic.value.set(1, 1, 0, 1); return this.close(l, A, at, box); }
  // 1. it hangs there. Then one sees what it hangs on
  private hangs1(l: Look, p: number, A: number, t: number, _dt: number, side: (s: Side) => Box) { const box = side("below"); this.show("leaf", "dew", "big"); this.dew.u.uNight.value = 1; this.dew.u.uRun.value = 99; this.dew.u.uShine.value.set(1, -2, 0); this.leaf.own.uMist.value = .5; this.hangs(l, p); const n = this.a.clean(), w = this.b.clean(); this.hangs(n, p); this.hangs(w, p); this.hang0(n, A, t, box); this.whole(w, A, box); const k = ease.both(clamp((p - .10) / .22)) * (1 - ease.both(clamp((p - .48) / .24))); between(l, n, w, k).sharp(-.03 * (1 - k)); }
  private points(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    this.show("leaf", "dew", "big"); this.dew.u.uNight.value = 1; this.dew.u.uRun.value = 99; this.leaf.own.uMist.value = .5; this.hangs(l, p); const heavy = smooth(.05, .80, p), b = box("below"), go = clamp((p - .90) / .10), n = 1 - .62 * heavy ** 1.6 - .38 * smooth(.86, .93, p);
    this.hang(t, 1, .02 + .012 * heavy * (1 - go)); const at = this.tip(.07 + .006 * heavy, Math.max(0, n), 1 + .13 * heavy * (1 - go)); this.big.u.uPic.value.set(1, 1, 0, 1); this.close(l, A, at, b, 1 - .06 * heavy); if (go > 0) { at.y -= .16 * go * go; this.hang(t, 1, .02 * (1 - go) - .05 * Math.sin(go * 5) * Math.exp(-go * 1.2)); l.shot.at.y -= .05 * go * go; l.shot.to.y -= .10 * go * go; } this.air.garden.u.uAbove.value.w = 1 - go * .5;
  }
  // 3. it falls, and we fall with it. Then we fall into it, and there the world stands on its head
  private falls(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    const b = box("below"), inn = ease.both(clamp((p - .34) / .22)), through = p >= .56, f = (.10 + p) ** 2 * 5.2 - .052, q = clamp((p - .56) / .34), back = ease.both(q); this.hangs(l, p); l.birds *= .5; l.wind = .3 + .6 * swell(.02, .2, .5, .7, p);
    if (!through) {
      this.show("big", "mist", ...(f < 1.1 ? (["leaf", "dew"] as const) : [])); this.hang(t, 1, .02 - .05 * Math.sin(p * 40) * Math.exp(-p * 14)); const at = this.tip(.076, 0, 1), y0 = at.y - .16; at.y = y0 - f; this.big.shape(hanging(0, 1.02, 1 + .05 * Math.sin(p * 30) * Math.exp(-p * 5))); this.shake(this.big, .05 * Math.exp(-p * 6)); this.big.u.uPic.value.set(1 - smooth(.30, .47, p), 1, 0, 1); this.air.garden.u.uAbove.value.w = .5 * (1 - smooth(0, .12, p));
      this.close(l, A, at, b, mix(.94, .26, inn)); const lag = .20 * smooth(0, .06, p) * (1 - smooth(.06, .19, p)); l.shot.at.y += lag * .6; l.shot.to.y += lag; l.shot.shiftX *= 1 - inn; l.shot.shiftY *= 1 - inn; l.soft = mix(.7, 1.1, inn); l.focus = mix(l.focus, l.focus * .55, smooth(.7, 1, inn)); l.turnY = -.16 * smooth(0, .4, p); this.streaks(l.shot.at.y, f * .9 + 1, Math.min(1, p * 5) * (1 - inn));
    } else { this.show(p > .86 ? "web" : "mist"); l.shot.at.set(0, 0, 3); l.shot.to.set(0, 0, 0); l.shot.roll = Math.PI * (1 - back); l.open = mix(3.1, 1.7, back); l.turnY = -.16 * (1 - back); this.streaks(-p * 14, 1, .5 * (1 - back)); if (p > .86) { const n = this.a.clean(); this.netted(n, A, 0, dt0); n.shot.roll = 0; l.shot.at.copy(n.shot.at); l.shot.to.copy(n.shot.to); l.shot.shiftX = n.shot.shiftX; l.shot.shiftY = n.shot.shiftY; l.focus = n.focus * mix(.42, 1, smooth(.86, 1, p)); l.soft = 1; } }
  }
  /** fine drops that stand in the air while we fall past them */
  private streaks(y: number, _fast: number, much: number) { const m = this.mist; m.u.uDark.value = 1; const eye = y, H = 1.3; this.seeds.forEach(([x, u, z, r], i) => { const v = ((((u * H - eye * .8) % H) + H) % H) - H / 2; m.set(i, x, eye + v, z, r * Math.min(1, much * 3)); m.go[i * 3] = m.go[i * 3 + 2] = 0; m.go[i * 3 + 1] = much * 1.6; }); m.lay(much > .01 ? this.seeds.length : 0); }

  // 4. the web. It hangs at the same place where the leaf was
  /** the whole web, or as much of it as a tall screen holds */
  private netted(l: Look, A: number, p: number, dt: number) { const w = this.web!, b = free(A, this.side), all = A < .9 ? .66 : .80, d = fit(l, A, all, .80, b); l.shot.at.set(0, 2.1 * (1 - ease.out(clamp(p / .10), 2)), d); l.shot.to.copy(l.shot.at).setZ(0); l.sharp(); l.soft = .75; this.hangs(l, p); this.breeze(w, dt); return l; }
  private breeze(w: Web, dt: number) { if (dt > 0) { w.swing(Math.min(dt, 1 / 30), .10); w.lay(); } const g = w.u.uGlow.value; for (let i = 0; i < g.length; i++) g[i] *= Math.exp(-dt * 2.4); }
  private webs(l: Look, p: number, A: number, t: number, dt: number, box: (s: Side) => Box) {
    const w = this.web!, b = box("below"); this.show("web", ...(p < .105 ? (["big"] as const) : [])); w.u.uWoven.value = w.u.uWet.value = 1; w.u.uPic.value.set(smooth(.10, .16, p), 1); this.netted(l, A, p, dt); const all = this.a.clean(); between(all, l, l, 0);
    // the drop that she let go lands in the middle, and everything trembles
    const land = .105, q = clamp(p / land); if (p < land) { const d = this.big, y = mix(2.1, .02, q * q); d.u.uTurn.value.copy(I3); d.shape(ball(0, 1, 1.03)); d.u.uSize.value = mix(.16, .205, q); d.u.uAt.value.set(0, y, .03); d.u.uPic.value.set(smooth(0, .3, q), 1, 0, 1); this.shake(d, .03); this.struck = p; } else if (this.struck >= 0 && dt > 0) { if (this.struck < land) { w.touch(0, .02, 5.5, .62); w.u.uGlow.value.fill(1); } this.struck = -1; }
    const [v0, v1] = VISIT, n = visits.length, s = ((p - v0) / (v1 - v0)) * n;
    if (p > v0 - .05 && p < v1 + .07) {
      // from drop to drop. A little way back between two of them
      const view = (k: number, o: Look) => { const i = visits[k], at = w.where(i, W), r = SPOTS[i][2] * 1.04, d = fit(o, A, r, r, A < .9 ? [.07, b[1] + .03, .93, b[3] - .02] : b); o.shot.at.set(at.x, at.y, at.z + d); o.shot.to.copy(at); o.sharp(-.02); o.soft = .8; this.hangs(o, p); return o; };
      const k = Math.max(0, Math.min(n - 1, Math.floor(s))), f = s - k, one = this.b.clean(); if (s < 0) { view(0, one); between(l, all, one, ease.both(smooth(v0 - .05, v0 + .006, p))); } else if (s >= n) { view(n - 1, one); between(l, one, all, ease.both(smooth(v1, v1 + .06, p))); } else { view(k, one); between(l, one, one, 0); if (f > .84 && k < n - 1) { const g = ease.both((f - .84) / .32); between(l, one, view(k + 1, this.d.clean()), g); l.shot.at.z += Math.sin(g * Math.PI) * .30; } else if (f < .16 && k > 0) { const g = ease.both((f + .16) / .32); between(l, view(k - 1, this.d.clean()), one, g); l.shot.at.z += Math.sin(g * Math.PI) * .30; } l.shot.at.x += Math.sin(t * .35) * .02; }
      if (s >= 0 && s < n && f > .1 && f < .84) w.u.uGlow.value[visits[k]] = Math.max(w.u.uGlow.value[visits[k]], .5);
    }
    // only one of them shows its photo while words stand next to it: the others are nothing but water then
    { const near = smooth(v0 - .04, v0 + .01, p) * (1 - smooth(v1 + .01, v1 + .06, p)), at = clamp(s, 0, n - .001), k = Math.floor(at), f = at - k, w0 = w.u.uFace.value; w0.fill(1 - near); if (near > 0) { w0[visits[k]] = 1; if (f > .80 && k < n - 1) w0[visits[k + 1]] = Math.max(1 - near, smooth(.80, .96, f)); if (f < .2 && k > 0) w0[visits[k - 1]] = Math.max(1 - near, 1 - smooth(.04, .2, f)); } }
    l.pond = .2; const out = smooth(.955, 1, p); if (out > 0) { l.shot.at.y -= .5 * out * out; l.shot.to.y -= .5 * out * out; l.veil(...PALE, out); }
  }
  private d = new Look();

  // 5. two drops on a lotus leaf, half of a photo in each
  private lotuses(l: Look, p: number, A: number, t: number, dt: number, box: (s: Side) => Box) {
    const pad = this.pad!, b = box("below"), [a, c] = this.one!, both = this.both!, near = ease.both(clamp((p - .10) / .48)), melt = clamp((p - .60) / .13), m = melt <= 0 ? 0 : 1 - Math.exp(-melt * 3.4) * Math.cos(melt * 7) * (1 - melt), k = clamp(m, 0, 1.04), glued = near >= 1 && melt > 0; void dt; this.show("pad", "small", ...(glued ? (["both"] as const) : (["one"] as const))); this.air.garden.u.uBelow.value.w = 1; l.a = l.b = "pond-rise"; l.ev = .86; l.con = 1.2; l.birds = .7; l.pond = .7; l.wind = .15;
    // they roll down from the rim, in curves, because water cannot hold on to anything here
    const roll = (s: number, o: Vector3) => { const q = 1 - near, x = s * mix(.98 * R, .50, q ** 1.15), z = q * s * .34 * Math.cos(near * 3.6) + .06 * q; return o.set(x, pad.height(x, z) + R * .80, z); };
    if (!glued) { [a, c].forEach((d, j) => { roll(j ? 1 : -1, d.u.uAt.value); d.u.uPic.value.set(1, 1, 0, 1); this.shake(d, .012 + .05 * near * (1 - near)); pad.under(j, d.u.uAt.value.x, 0, d.u.uAt.value.z, R); }); }
    else { const e = 1 - Math.min(1, k), half = e * .98, s = 1 + .26 * Math.min(1, k); both.shape(((g, h) => (r: number, y: number) => smin(g(r, y), h(r, y), (.25 + Math.min(1, k) * 1.1) * (1 - smooth(.72, 1, k)) + .02))(ball(-half, s), ball(half, s)), 3.2); both.u.uBall.value.set(half, s, -half, s); const [x, y, r0, r1] = halves.both, lift = .085, r = r0 + r1 * Math.min(1, k), o = (half / s) * 1.06 * r, img = both.u.uPhoto.value!; both.pic(img, [x + o, y + lift * Math.min(1, k) - .045 * (1 - Math.min(1, k)), r]); both.pic(img, [x - o, y + lift * Math.min(1, k), r], true); both.u.uAt.value.set(0, pad.height(0, 0) + R * .80, 0); both.u.uPic.value.set(1, 1, 0, 1); this.shake(both, .10 * Math.exp(-melt * 3.2)); pad.under(0, half * R, 0, 0, R); pad.under(1, -half * R, 0, 0, R); }
    const w = mix(mix(.60, .335, near), .225, smooth(.62, .82, p)), d = fit(l, A, w, w * .92, A < .9 ? [.03, b[1] + .04, .97, b[3]] : b), el = mix(.36, .24, near); l.shot.to.set(0, .13, 0); l.shot.at.set(Math.sin(t * .2) * .02, .13 + Math.sin(el) * d, Math.cos(el) * d); l.sharp(-.08); l.soft = .8; const inn = 1 - smooth(0, .07, p), out = smooth(.955, 1, p); l.shot.at.y += .4 * inn ** 2; l.shot.to.y += .4 * inn ** 2; if (inn > 0) l.veil(...PALE, inn); if (out > 0) { l.veil(...PALE, out); l.shot.to.y -= .3 * out * out; }
  }
  // 6. the crown
  private crowns(l: Look, p: number, A: number, t: number, dt: number, box: (s: Side) => Box) {
    const pond = this.pond!, cr = this.crown!, b = box("below"), falls = clamp((p - .02) / .13), up = clamp((p - .15) / .13), over = clamp((p - .90) / .10), c = up < 1 ? .5 * ease.out(up, 2.2) : .5 + .5 * over; this.show("pond", ...(up > 0 && c < 1 ? (["crown"] as const) : []), ...(up <= 0 ? (["big"] as const) : [])); const u = this.air.garden.u; u.uBelow.value.set(.010, .030, .026, 2); l.a = l.b = "pond-rise"; l.ev = .84; l.con = 1.22; l.pond = .9; l.birds = .5; l.wind = .12;
    if (up <= 0) { const d = this.big; d.u.uTurn.value.copy(I3); d.shape(ball(0, 1, 1)); d.u.uSize.value = .24; d.u.uAt.value.set(0, mix(3.2, .12, falls * falls), 0); d.u.uPic.value.set(1 - smooth(.5, .95, falls), 1, 0, 1); this.shake(d, .03); } else cr.at(c);
    const gold = swell(.62, .70, .89, .93, p); cr.u.uGold.value = gold; pond.u.uPic.value.x = 0; pond.u.uAge.value = 20; const rs = pond.u.uRings.value, age = up <= 0 ? -1 : up * .35 + (over > 0 ? over * 1.6 : 0) + .02 * (p - .28); for (const q of rs) q.w = 0; if (age >= 0) { rs[0].set(0, 0, 20 - age - .12, .62); if (over > .1) rs[1].set(0, 0, 20 - over * 1.3, .5 * over); } const mine = t - this.ringed; if (mine < 6) rs[2].set(this.spot.x, this.spot.z, 20 - mine, .3); pond.u.uCalm.value.set(.25, 1, 1, 30);
    // time stands still, and we walk around it
    const w = .62 + (p - .15) * 2.6 + this.walks, el = mix(.36, .30, smooth(.3, .6, p)) - .04 * gold, d = fit(l, A, .86, .80, A < .9 ? [.02, b[1] + .08, .98, b[3]] : b); l.shot.to.set(0, .42, 0); l.shot.at.set(Math.sin(w) * Math.cos(el) * d, .42 + Math.sin(el) * d, Math.cos(w) * Math.cos(el) * d); l.sharp(-.25); l.soft = 1.1; l.shot.near = .1; l.shot.at.y += .8 * (1 - smooth(.0, .16, p)) * (1 - falls) * .4; l.shot.to.y += .9 * (1 - falls) ** 2; if (p < .06) l.veil(...PALE, 1 - smooth(0, .06, p)); void dt;
  }
  private spot = new Vector3();
  // 7. the water gets quiet, and one can see what lies in it
  private stills(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    const pond = this.pond!, b = box("below"), calm = smooth(.36, .66, p), loud = 1 - calm; this.show("pond", "petals"); l.a = l.b = "pond-rise"; l.ev = .84; l.con = 1.2; l.pond = .8; l.birds = .4 + .3 * calm; l.wind = .15 + .5 * loud * smooth(0, .12, p); const i = sizeOf(pond.u.uPhoto.value!), k = i.height / i.width, hw = k > 1 ? .62 : .95, hh = hw * k, W0 = A < .9 && k > 1 ? hw : hw;
    this.swims(t, W0, hh / Math.sin(EL), smooth(.02, .16, p)); pond.u.uSpot.value.set(0, 0, W0, hh / Math.sin(EL)); pond.u.uPic.value.set(smooth(.34, .70, p), 1.12, .1, mix(.15, .05, calm) * smooth(0, .14, p)); pond.u.uCalm.value.set(mix(1.15, .035, calm) * mix(.4, 1, smooth(0, .12, p)), 1, 1, 30); pond.u.uAge.value = 20; const rs = pond.u.uRings.value; for (const q of rs) q.w = 0;
    for (let j = 0; j < 4; j++) { const s = (t * .55 + j * .25) % 1, n = Math.floor(t * .55 + j * .25) * 7 + j; rs[j].set(Math.sin(n * 12.9) * 1.1, Math.cos(n * 7.7) * 1.0, 20 - s * 1.9, .80 * loud * Math.sin(s * Math.PI)); } const mine = t - this.ringed; if (mine < 5) rs[4].set(this.spot.x, this.spot.z, 20 - mine, .70 * (1 - mine / 5)); if (p < .10) rs[5].set(0, 0, 20 - 1.4 - p * 18, .4 * (1 - p * 10));
    const el = EL, d = fit(l, A, W0 * 1.05, hh, b); l.shot.to.set(0, 0, 0); l.shot.at.set(0, Math.sin(el) * d, Math.cos(el) * d); l.sharp(); l.soft = .5; l.shot.near = .1; const first = 1 - ease.both(clamp(p / .14)); if (first > 0) { const m = this.a.clean(); between(m, l, l, 0); const w = this.b.clean(); this.crowns(w, 1, A, t, 0, box); this.show("pond", "petals"); this.air.garden.u.uBelow.value.w = 0; between(l, m, w, first); l.a = l.b = "pond-rise"; }
    const out = smooth(.93, 1, p); if (out > 0) l.veil(FOG[0], FOG[1], FOG[2], out);
  }
  /** petals around the photo, never on it */
  private swims(t: number, hw: number, hh: number, much: number) { PETALS.forEach(([x, z, size, turn, pink], i) => { const a = t * .05 + i * 2.1; this.petals!.set(i, x * hw + Math.sin(a) * .03, .004 + .004 * Math.sin(t * .9 + i), z * hh + Math.cos(a * .8) * .03, size * (.55 + .45 * much), turn + Math.sin(t * .11 + i) * .22, .05 * Math.sin(t * .8 + i * 1.7), pink); }); this.petals!.lay(); }
  // 8. it goes up. For once the eye leaves the small things and sees the whole pond; then it rises with the mist
  private ups(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    const a = this.above!, v = this.view!, wide = A >= 1.2, b = box("below"); this.show(...(p < .60 ? (["mist"] as const) : [])); a.u.uLook.value.y = 0; a.u.uPic.value.x = 0; l.wind = .3 + .5 * smooth(.3, .7, p); const run = p * 8 + t * .10;
    if (p < .60) {
      const go = ease.both(clamp(p / .52)), rise = ease.in(clamp((p - .30) / .30), 2); l.high = "pond"; l.a = l.b = "pond-rise"; l.ev = .92; l.sat = 1.16; l.con = 1.2; l.soft = 1; l.birds = .9; l.pond = .8 * (1 - rise); l.sway = .05; l.shot.fov = wide ? 40 : 56; const yaw = (mix(wide ? -9 : -13, wide ? 1 : 6, go) * Math.PI) / 180, el = (mix(-1.5, wide ? 13 : 16, rise) * Math.PI) / 180; l.shot.at.set(0, 0, 0); l.shot.to.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)); l.focus = 1.4; if (wide) l.shot.shiftX = -.10;
      v.u.uFog.value.set(smooth(.28, .58, p) * 1.02, run, 1, smooth(.1, .4, p)); this.mist.u.uDark.value = 2.2; v.u.uMist.value = mix(.55, 1.2, smooth(.05, .45, p)); this.risen(t + p * 5, smooth(.06, .16, p) * (1 - smooth(.36, .46, p)), yaw); if (p < .09) l.veil(FOG[0], FOG[1], FOG[2], 1 - smooth(0, .09, p));
    } else { l.high = "above"; const f = 1 - .36 * smooth(.61, .70, p) - .68 * smooth(.70, .97, p); a.u.uFog.value.set(Math.max(0, f), run, 1, 0); this.high(l, 10, A < .9 ? 62 : 58); if (wide) l.shot.shiftX = b[0] + b[2] - 1; l.ev = 1; l.birds = .2 * (1 - smooth(.6, .8, p)); }
  }
  /** the drops of last night go up into the air, one by one */
  private risen(t: number, much: number, yaw: number) { const m = this.mist, c = Math.cos(yaw), s = Math.sin(yaw); this.seeds.forEach(([x, u, z, r, k], i) => { const y = ((u + t * (.045 + .05 * k)) % 1) * 1.7 - .85, d = 1.0 + (z + .9) * 1.1, a = x * d * .72 + Math.sin(t * .7 + i) * .02; m.set(i, a * c + d * s, y, a * s - d * c, r * 1.15 * much * smooth(-.85, -.6, y) * (1 - smooth(.45, .85, y))); m.go[i * 3] = m.go[i * 3 + 1] = m.go[i * 3 + 2] = 0; }); m.lay(much > .01 ? this.seeds.length : 0); }
  /** looks out over the clouds. down: degrees */
  private high(l: Look, down: number, fov: number) { const e = (-down * Math.PI) / 180; l.shot.at.set(0, 0, 0); l.shot.to.set(0, Math.sin(e), -Math.cos(e)); l.shot.fov = fov; l.sat = 1.2; l.con = 1.15; l.soft = 0; l.sway = .05; }
  // 9. the bow that is a ring
  private rings(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    const a = this.above!, b = box("below"), wide = A >= 1.2, down = ease.both(clamp((p - .27) / .20)), whole = smooth(.33, .52, p), inn = smooth(.66, .84, p); this.show(); l.high = "above"; const fov = A < .9 ? 62 : 58, half = Math.tan((fov * Math.PI) / 360), w = (b[2] - b[0]) * half * A, h = (b[3] - b[1]) * half, big = Math.atan(Math.min(w * .93, h * .90)), first = Math.atan(half * (A < .9 ? Math.min(.62, A * 1.02) : .74)), r = mix(first, big, down);
    this.high(l, mix(10, 31, down), fov); l.shot.shiftX = (b[0] + b[2] - 1) * (wide ? 1 : down); l.shot.shiftY = (1 - b[1] - b[3]) * down; const m = (-mix(A < .9 ? 17 : 22, 31, down) * Math.PI) / 180; a.u.uRing.value.set(0, Math.sin(m), -Math.cos(m)); const g = t - this.glint, run = g < 2.4 ? g / 2.4 : swell(.40, .42, .54, .56, p) > .5 ? (p - .41) / .14 : p > .68 && p < .80 ? (p - .68) / .12 : -1; a.u.uLook.value.set(r, smooth(.02, .14, p) * (1 - smooth(.965, 1, p)), whole, run); a.u.uFog.value.set(.28 * (1 - smooth(0, .10, p)), 7 + t * .10, 1, 0); a.u.uPic.value.set(inn, 1.0); l.ev = 1; l.wind = .35;
    const out = smooth(.955, 1, p); if (out > 0) { a.u.uFog.value.x = .9 * out; l.veil(.055, .065, .11, out * out); }
  }
  // 10. it comes back, in a night full of lights
  private rains(l: Look, p: number, A: number, _t: number, dt: number, box: (s: Side) => Box) {
    const b = box("below"), k = this.rain!, H = 6.4; this.show("rain"); l.a = l.b = "leaf-lights"; l.ev = 1.25; l.con = 1.14; l.sat = 1.16; const L = this.lamps!; L.u.uOn.value = smooth(.0, .30, p) * 1.2; L.u.uFlash.value = this.air.time - this.tapAt < 3 ? Math.exp(-(this.air.time - this.tapAt) * 1.6) : 0; l.rain = .9 * smooth(0, .1, p) * (1 - smooth(.94, 1, p)); l.night = .5; l.wind = .2; l.open = 1.5; const R0 = .5, d = fit(l, A, R0, R0, A < .9 ? [.07, b[1] + .04, .93, b[3]] : b); l.shot.at.set(0, 0, d); l.shot.to.set(0, 0, 0); l.sharp(-.1); l.soft = .85; l.shot.near = .1; this.fallen += dt * 1.15; const run = p * 34 + this.fallen, s = this.drops; if (!s.length) { const r = random(21); for (let i = 0; i < k.many; i++) s.push([(r() - .5) * 4.4, r(), -1.7 + 1.1 * r(), .016 + .030 * r() ** 2, .8 + .4 * r()]); }
    s.forEach(([x, u, z, r, v], i) => { const y = H / 2 - ((((u * H + run * v * .55) % H) + H) % H); k.set(i, x, y, z, r); k.go[i * 3 + 1] = .28; }); k.lay(); const S = this.shower!.u; S.uRun.value = run * .16; S.uMuch.value = l.rain; S.uAspect.value = A;
    const slots = [[.26, .565], [.525, .775], [.735, 1.02]], glow = this.air.time - this.tapAt; this.three!.forEach((q, i) => { const [x0, x1] = slots[i], f = (p - x0) / (x1 - x0); q.mesh.visible = f > 0 && f < 1; if (!q.mesh.visible) return; const g = f < .24 ? 1 - ease.out(f / .24, 2.4) : f > .78 ? -ease.in((f - .78) / .22, 2.2) : 0; q.u.uAt.value.set(Math.sin(i * 2.2 + f) * .03, g * 2.3 + (.5 - f) * .10, 0); q.u.uSize.value = R0; q.u.uPic.value.set(1, 1.05 + (glow < 2 ? .4 * Math.exp(-glow * 2) : 0), 0, 1); this.shake(q, .035 + .05 * Math.abs(g)); });
    const inn = 1 - smooth(0, .10, p), out = smooth(.95, 1, p); if (inn > 0) l.veil(.055, .065, .11, inn); if (out > 0) l.veil(...DARK, out);
  }
  private drops: number[][] = []; private fallen = 0;
  // 11. and then it is night again, and everything starts from the beginning
  private agains(l: Look, p: number, A: number, t: number, _dt: number, box: (s: Side) => Box) {
    this.show("leaf", "dew"); const g = smooth(.08, .56, p), s = this.dew.u; this.hang(t); s.uNight.value = g; s.uRun.value = -1; this.leaf.own.uMist.value = mix(.1, .45, g); const b = box("above"); this.whole(l, A, A < .9 ? [.02, .30, .98, .95] : b, mix(1.07, 1, ease.both(p))); l.soft = .5; const dawn = smooth(.42, .64, p), rise = smooth(.64, .86, p); this.light(l, dawn, rise); s.uShine.value.set(mix(1.6, 1.05, dawn), mix(-.8, .8, smooth(.55, .85, p)), 1.4 * swell(.55, .62, .78, .86, p)); const inn = 1 - smooth(0, .09, p); if (inn > 0) l.veil(...DARK, inn);
  }
  /** from the night over the first light to the sun */
  light(l: Look, dawn: number, rise: number) { if (rise > 0) { l.a = "leaf-dawn"; l.b = "leaf-rise"; l.t = rise; } else { l.a = "leaf-night"; l.b = "leaf-dawn"; l.t = dawn; } l.ev = mix(mix(1.28, 1.12, dawn), .88, smooth(.15, .9, rise)); l.dim = mix(.62, 1, dawn); l.disc = mix(.115, .062, dawn); l.bright = mix(3.2, 1, dawn); l.sat = mix(.92, 1.12, dawn); l.con = 1.24; l.night = 1 - dawn; l.birds = .3 * dawn + .6 * rise; l.wind = .16; }

  private readonly play: Record<Leg, (l: Look, p: number, A: number, t: number, dt: number, box: (s: Side) => Box) => void> = { hang: (...a) => this.hangs1(...a), point: (...a) => this.points(...a), fall: (...a) => this.falls(...a), web: (...a) => this.webs(...a), lotus: (...a) => this.lotuses(...a), crown: (...a) => this.crowns(...a), still: (...a) => this.stills(...a), up: (...a) => this.ups(...a), ring: (...a) => this.rings(...a), rain: (...a) => this.rains(...a), again: (...a) => this.agains(...a) };
  /** a horizontal swipe. Gives true when it is used here */
  around(d: number, i: number, p: number) { if (LEGS[i].id !== "crown" || p < .2 || p > .92) return false; this.walk -= d * 3.2; return true; }
  /** what a finger finds. x, y: -1 to 1 */
  tap(x: number, y: number, i: number, p: number): Answer | null {
    const id = LEGS[i].id, cam = this.air.cam, t = this.air.time;
    if (id === "hang" || id === "point" || (id === "fall" && p < .5) || id === "lotus") { this.trembled = t; return { play: [["plink", 1]], shake: 8, knows: true }; }
    if (id === "web") { const q = meets(cam, x, y, "z"); if (!q) return null; this.web!.touch(q.x, q.y, 1.9, .26); const g = this.web!.u.uGlow.value; let n = -1, m = .3; SPOTS.forEach(([a, b], k) => { const d = Math.hypot(a - q.x, b - q.y); if (d < m) { m = d; n = k; } }); if (n >= 0) g[n] = 1; return { play: [["harp", Math.max(0, 11 - Math.hypot(q.x, q.y) * 10)]], shake: 7, knows: true }; }
    if ((id === "crown" && p > .12) || id === "still") { const q = meets(cam, x, y, "y"); if (!q || q.length() > 9) return null; this.spot.copy(q); this.ringed = t; return { play: [["drop", .8]], shake: 7, knows: id === "still" }; }
    if (id === "ring" && p > .3) { this.glint = t; return { play: [["bow", 1]], shake: 9, knows: true }; }
    if (id === "rain") { this.tapAt = t; this.trembled = t; return { play: [["plink", 1], ["plink", .6, .13]], shake: 8 }; } return null;
  }
}
/** how steeply one looks into the quiet water */ const EL = 1.0;
/** petals on the water: across and down (1 is the edge of the photo), how large, turned, how pink */
const PETALS: [number, number, number, number, number][] = [[-.90, -1.08, .30, .7, .4], [-.42, -1.20, .22, 2.2, .1], [1.12, -.78, .34, -1.0, .8], [.18, -1.16, .20, 4.0, .3], [-1.20, -.35, .30, 1.9, .6], [1.24, .10, .30, .3, .2], [-1.10, .82, .32, -2.4, .5], [1.08, .90, .28, 2.7, .7], [.22, 1.05, .20, 1.2, .15], [-.46, 1.07, .22, -.6, .5], [1.5, -.6, .3, 1.1, .4]];
const R = .15, I3 = new Matrix3(), PALE = [.86, .845, .80] as const, DARK = [.016, .026, .042] as const, dt0 = 1 / 60;
