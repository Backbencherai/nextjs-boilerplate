/* A window for building single things: lab.html?act=start&t=3 */
import { Carpet } from "./act/carpet";
import { Fields } from "./act/fields";
import { Garba } from "./act/garba";
import { Last } from "./act/last";
import { Name as InLight } from "./act/name";
import { Road } from "./act/road";
import { Vector3 } from "three";
import { Stage } from "./engine/stage";
import { Air } from "./story/air";
import { above, Look } from "./story/look";
import { Film, leg } from "./story/film";
import { Start } from "./story/start";
import { chain, type Leg } from "./content";
import type { Name } from "./sky/mood";

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), canvas = document.getElementById("c") as HTMLCanvasElement;
void (async () => {
  const t0 = performance.now(), say = (s: string) => console.log(Math.round(performance.now() - t0), s), stage = new Stage(canvas); stage.lock(1); stage.resize(innerWidth, innerHeight); const act = q.get("act") ?? "start", air = new Air(stage), l = new Look(), T = num("t", 0), p = num("p", 0);
  await Promise.all(["20px Rozha", "20px Hand", "500 20px Mukta"].map((f) => document.fonts.load(f, "Hiए"))); const mood = (q.get("mood") ?? "dawn") as Name; await air.first(mood, num("fine", .5)); air.time = num("time", 3); let paint = () => {}; l.a = l.b = mood;
  if (act === "start") { const st = new Start("hi/hii/haha/khana|khaya?/good|night/still|awake?/call?/5 more|minutes/it's|3 am/reached|home?/I miss|you/Dewuu.../I love|you".split("/"), air); st.show(true); for (let x = Math.max(0, T - 3); x < T; x += .1) st.at(x, l.clean(), stage.aspect); paint = () => { st.at(T, l.clean(), stage.aspect, num("push", 0)); air.draw(l); }; }
  // the picture that lies there until the real tile has arrived. k: how large the tile is
  if (act === "poster") { const st = new Start(chain.words, air, 1024); st.show(true); air.stage.maxDpr = 3; paint = () => { st.at(0, l.clean(), stage.aspect, 0, { x: 0, y: 0, k: num("k", 1) }); air.draw(l); }; }
  // the salt from straight above, for the rooms: w metres wide
  if (act === "salt") { const w = num("w", 2.4); paint = () => { above(l, stage.aspect, num("x", 40), num("z", 40), w / 2, w / 2, [0, 0, 1, 1], 89.9, 8); l.sun = [num("az", -40), num("el", 34)]; l.reach = l.wide = 4; air.draw(l); }; }
  if (act === "carpet") { const c = new Carpet(air); c.lay(stage.aspect, "title"); c.visible = true; c.tiles.u.uSet.value = num("set", 9); c.tiles.u.uWave.value = num("wave", -1); paint = () => { const d = above(l, stage.aspect, 0, 0, c.half.x, c.half.y, stage.aspect > 1 ? [.14, .10, .86, .78] : [.06, .08, .94, .82], num("el", 84), 30); void d; if (q.has("low")) { l.shot.at.set(num("x", 0), num("low", .5), num("z", 1)); l.shot.to.set(num("tx", 0), 0, num("tz", 0)); l.shot.shiftX = l.shot.shiftY = 0; l.shot.fov = 40; l.focus = l.shot.at.distanceTo(l.shot.to); l.soft = .5; } air.draw(l); }; }
  if (act === "road") { const r = new Road(air, 0); r.tiles.visible = true; paint = () => { r.at(p, l, stage.aspect); air.draw(l); }; }
  if (act === "fields") { const f = new Fields(air, new Vector3()); await f.load(async () => {}); const b = new Look(); b.shot.at.set(0, 1, 1.4); paint = () => { f.at(p, l, stage.aspect, b); air.draw(l); }; }
  if (act === "name") { const n = new InLight(air, 0, 0); n.show(true); paint = () => { n.at(p, l, stage.aspect); air.draw(l); }; await Promise.all([air.hour("sunset"), air.hour("dusk")]); }
  if (act === "garba") { const n = new Garba(air, 0, 0); await n.load(); n.show(true); paint = () => { n.at(p, l, stage.aspect); air.draw(l); }; await Promise.all([air.hour("night"), air.hour("dusk")]); }
  if (act === "last") { const c = new Carpet(air), n = new Last(air, c, 0, 0); c.tiles.u.uSet.value = 9; await n.load(stage.aspect); n.show(true); if (q.has("since")) n.since = num("since", 0); const d = n.since; paint = () => { n.since = d; n.push = num("push", 0); n.at(p, l, stage.aspect, 0); air.draw(l); }; await Promise.all([air.hour("night")]); }
  if (act === "home") { const { Pair } = await import("./act/pair"), { Home, chosen } = await import("./home/home"), P = new Pair(air, 0, 0), h = new Home(air, P); chosen.value = num("h", 12); await h.sky(); h.enter(0); h.free = [num("top", 84), num("low", 250), num("left", 0), num("right", 0)]; for (let i = 0; i < 90; i++) h.at(i / 10, .1); if (q.has("az")) (h as unknown as { az: number }).az = num("az", 0); if (q.has("tap")) { air.draw(h.at(9, 0)); h.tap(-.4, -.35, 8); h.tap(.5, -.42, 8.1); h.sparks.burst(new Vector3(-3, 9, -14), 8.4); h.sparks.burst(new Vector3(4, 12, -18), 8.8); } paint = () => { const n = h.at(9.6, 0); air.draw(n); }; }
  if (act === "film") { const f = new Film(air), id = (q.get("leg") ?? "title") as Leg, none = async () => {}; await f.begin(none); if (id !== "title" && id !== "road") await f.load(none); else await air.hour("day"); if (q.has("since") && f.last) f.last.since = num("since", 0); const d = f.last?.since ?? -1; paint = () => { if (f.last) { f.last.since = d; f.last.push = num("push", 0); } const n = f.at(leg(id), p, 0); air.draw(n); Object.assign(window, { film: f }); }; }
  paint(); stage.gl.getContext().finish(); paint(); stage.gl.getContext().finish(); say(`${stage.gl.info.render.triangles} triangles`); Object.assign(window, { lab: { stage, air, l, paint }, done: true });
})().catch((e) => { setTimeout(() => { throw e; }); });
