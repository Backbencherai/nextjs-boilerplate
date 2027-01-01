import { Vector3 } from "three";
import { snap, table } from "../../app/director";
import { decode } from "../../engine/assets";
import { MOOD, tint } from "../../story/mood";
import { frame, view } from "../../story/view";
import { Cubes } from "../../world/cubes";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing, drawn } from "../../world/things";
import { FEET, SHAPES } from "../../world/toys";
import { LAC as L } from "../../world/wood";

/* A poster can be a photograph of the real thing: our photo on wooden cubes, in the afternoon sun, with the dot in front of it. */
let line: Promise<unknown> = Promise.resolve(); /** one after the other: they all need the same table */ const next = <T,>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => {}); return p; };
/** so many dots at once are enough for any phone. The rest is made larger afterwards */
const MOST = 3.2e6;
/** which papers go together: the sheet, its print, the base, the two who stand next to it */
const SETS = [[L.turmeric, L.cream, L.indigo], [L.mint, L.leaf, L.indigo], [L.pink, L.cream, L.teal], [L.sky, L.cream, L.plum], [L.lilac, L.plum, L.teal], [L.lemon, L.orange, L.leaf]] as const;
export const grid = (lies: boolean): [number, number] => (lies ? [15, 9] : [12, 17]);
/** c: the photo in the shape of the cubes. foot: how much of the height belongs to the words below */
export const filmed = (c: HTMLCanvasElement, w: number, h: number, lies: boolean, hue: number, foot: number) => next(async () => {
  const t = table, [nx, ny] = grid(lies), S = 1.5, BASE = 1.1, set = SETS[hue % SETS.length], k = Math.min(1, Math.sqrt(MOST / (w * h))), a = Math.round(w * k), b = Math.round(h * k), tex = drawn(c.width, c.height, (g) => g.drawImage(c, 0, 0));
  const cubes = new Cubes(t.shared, nx, ny, S); cubes.a.value = tex; cubes.clock.value = 9; cubes.bright.value.set(1, 1, 1.13, 0); cubes.at.set(0, BASE + (ny * S) / 2, 0);
  const base = new Thing(work((q) => { q.box(nx * S + .9, BASE - .2, 3.1, .1, 0); q.move({ y: BASE - .2 }, (e) => e.box(nx * S + .4, .2, 2.6, .05, 1)); }), t.shared, [set[2], L.cream], [1, 1]), lady = new Thing(SHAPES.lady(1.1), t.shared, [L.plum, L.turmeric, L.black], FEET.lady as [number, number]), man = new Thing(SHAPES.man(1.1), t.shared, [L.orange, L.cream, L.indigo], FEET.man as [number, number]), ours = [cubes, base, lady, man];
  const side = (nx * S) / 2 + 4.1; [lady, man].forEach((f, i) => { f.s = lies ? 1.25 : .0001; f.at.set(i ? side : -side, 0, 3); f.turn.y = i ? -.55 : .55; }); for (const o of ours) { t.add(o); o.put(); o.show(o === cubes || o === base || lies); }
  const mine = new Set([...ours.flatMap((o) => [o.mesh, o.cast, o.feet]), t.dot.mesh, t.dot.cast, t.dot.feet, t.floor.mesh, t.floor.back]), rest = [t.scene, t.sun.casters, t.sun.feet].flatMap((s) => s.children).filter((m) => m.visible && !mine.has(m as never)), F = t.floor.u, arrays = [F.uSheet, F.uTurn, F.uTint, F.uInk, F.uEdge] as { value: { clone(): unknown; copy(v: unknown): unknown }[] }[], were = arrays.map((q) => q.value.map((v) => v.clone())), lamps = t.lamps, dot = { at: t.dot.at.clone(), turn: t.dot.turn.clone(), ball: t.dot.u.uBall.value.clone(), flat: t.dot.u.uSqueeze.value.clone() };
  try {
    const p = await snap(() => {
      rest.forEach((m) => (m.visible = false)); t.lamps = []; for (let i = 0; i < 9; i++) t.floor.sheet(i, null); t.floor.sheet(0, { x: 0, z: 3, w: lies ? 31 : 25, round: true, color: paper(set[0]), up: .06, petals: [lies ? 42 : 34, 1.6], dots: [lies ? 84 : 68, .3, 2], ink: paper(set[1]) }); t.dot.at.set(lies ? 7.4 : 5.2, 1.25, 7.5); t.dot.u.uBall.value.w = 1.25; t.dot.u.uSqueeze.value.set(0, 1, 0, 0); t.dot.turn.set(.2, .1, -.25, .94).normalize();
      const v = view(), W = nx * S + (lies ? 15 : 3.4), Hh = ny * S + BASE + 1.2; frame(v, { mid: new Vector3(0, Hh / 2 - .9, 1.6), w: W, h: Hh + 2.2, pitch: .17, yaw: 0, fov: 25, top: .035, bottom: foot, left: .02, right: .02 }, a / b); v.sharp.set(0, 8, .8); v.mid.set(0, 0, 0); v.reach = 36; v.tall = 34; v.open = .2; v.haze = 260; v.ex = .2; v.sat = 1.12; v.con = 1.25; v.glow = .05; v.corners = .12; tint(v, MOOD.day); return v;
    }, () => { rest.forEach((m) => (m.visible = true)); ours.forEach((o) => o.show(false)); t.lamps = lamps; arrays.forEach((q, i) => q.value.forEach((v, j) => v.copy(were[i][j]))); t.dot.at.copy(dot.at); t.dot.turn.copy(dot.turn); t.dot.u.uBall.value.copy(dot.ball); t.dot.u.uSqueeze.value.copy(dot.flat); }, a, b);
    if (!p) throw new Error("no picture"); return await decode(p);
  } finally { for (const o of ours) { t.drop(o); o.free(); } tex.dispose(); }
});
