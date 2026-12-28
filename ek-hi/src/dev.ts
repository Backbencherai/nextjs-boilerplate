/* A window for building: dev.html?s=12 a moment of the beginning, ?wait=.4&blow=1 the first balloon, ?leg=door&p=.5 a place on
   the way, ?free=1&az=0&el=8&w=10&h=20&y=6 anything else. time: seconds on the clock */
import { Stage } from "./engine/stage";
import { Air, still, type Now } from "./story/air";
import { Flight, LEGS } from "./story/flight";
import { Opening } from "./story/opening";
import type { Name } from "./sky/mood";

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), canvas = document.getElementById("c") as HTMLCanvasElement;
void (async () => {
  const t0 = performance.now(), stage = new Stage(canvas); stage.lock(1); stage.resize(innerWidth, innerHeight); const air = new Air(stage); await Promise.all(["20px Yatra", "20px Kalam", "500 20px Laila"].map((f) => document.fonts.load(f))); await air.first(); const start = new Opening(air), wait = q.has("wait");
  if (!wait) await air.start(); const leg = q.has("leg") || q.has("free"); let fly: Flight | null = null; if (leg) { await air.later(); fly = new Flight(air); if (num("photos", 1)) await fly.load(); start.leave(); } let n: Now = still(); const T = num("time", 5);
  const go = () => {
    stage.resize(innerWidth, innerHeight); const steps = num("steps", 12); for (let i = steps; i >= 0; i--) { const t = T - i / 30; air.time = t; if (wait) n = start.wait(num("wait", .2), num("blow", 0), t); else if (q.has("s")) n = start.play(num("s", 0) - i / 30, t, 1 / 30); else if (q.has("leg")) n = fly!.at(LEGS.findIndex((l) => l.id === q.get("leg")), num("p", 0), t, 1 / 30); else { n = still(); n.a = (q.get("mood") ?? "day") as Name; n.b = (q.get("to") ?? n.a) as Name; n.t = num("t", 0); for (const k of ["az", "el", "x", "y", "z", "w", "h", "fov", "room"] as const) if (q.has(k)) n.view[k] = num(k, 0); for (const k of ["heart", "gone", "fill", "rise", "build", "door", "bell", "swing", "lamps", "garba", "step", "swarm", "swarmUp", "moon", "rain", "wind", "mist", "haze", "slack", "drop", "chalk"] as const) if (q.has(k)) n[k] = num(k, 0); } air.apply(n, 1 / 30); }
    // pictures for the first page: the meadow without a balloon, or the balloon without a meadow
    if (q.has("bare")) { start.one.on = false; air.nears.update(); } if (q.has("only")) { n.soft = 0; air.apply(n, 0); for (const o of air.scene.children) o.visible = o === air.nears.mesh; stage.gl.setClearColor(q.get("only") === "white" ? 0xffffff : 0x000000, 1); }
    air.draw();
  };
  addEventListener("resize", go); go(); go(); stage.gl.getContext().finish(); console.log("ready", Math.round(performance.now() - t0), "ms", stage.gl.info.render.triangles, "triangles", stage.gl.info.render.calls, "calls"); (window as unknown as { done: boolean }).done = true;
})().catch((e) => { setTimeout(() => { throw e; }); });
