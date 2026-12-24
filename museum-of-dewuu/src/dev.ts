/* For tests only: plays the show to any second and draws one picture. */
import { Vector3 } from "three";
import { World } from "./show/world";
import { Opening, OPENING } from "./show/opening";
import { Tour } from "./show/tour";
import { Dome } from "./show/dome";
import { Night } from "./show/night";

const w = new World(document.getElementById("c") as HTMLCanvasElement);
w.resize(); w.stage.lock(Number(new URLSearchParams(location.search).get("scale") ?? 1));
addEventListener("resize", () => w.resize());
const log: string[] = [];
(async () => {
  await w.first(); await w.rest();
  const opening = new Opening(w), tour = new Tour(w);
  if (!location.search.includes("nodome")) await w.domed();
  await w.night();
  const rot = w.dome, dome = new Dome(w); let domed = 0; const night = new Night(w); let nights = -1;
  let clock = 0, walked = 0;
  const dev = {
    w, opening, tour, log, OPENING, rot, dome, night,
    /** the last room and the lake at second t (only forwards; long jumps in big steps) */
    late(t: number) { if (nights < 0) { nights = 0; night.enter(); } while (nights < t) { const dt = Math.min(1 / 30, t - nights); nights += dt; w.stage.time.value += dt; night.tick(nights, dt); } return dev.draw(); },
    /** the domed room at second t (only forwards) */
    light(t: number) { if (!domed) dome.enter(); while (domed < t) { const dt = Math.min(1 / 30, t - domed); domed += dt; w.stage.time.value += dt; dome.tick(domed, dt); } return dev.draw(); },
    mirrors(turn: number, k: number, ring: number, mosaic: number, gather: number, at: number[], to: number[], fov = 58) { rot.group.visible = true; rot.on.fill(0); rot.sky.value = 0.3; rot.turn.value = turn; rot.flameK.value = k; rot.ring.value = ring; rot.mosaic.value = mosaic; rot.gather.value = gather; rot.update(); return dev.shot(at, to, fov); },
    room(on: number[], col: number[], sky: number, at: number[], to: number[], fov = 58) { rot.group.visible = true; rot.on.set(on); rot.colours.set(col); rot.sky.value = sky; rot.update(); return dev.shot(at, to, fov); },
    /** the opening at second t (only forwards) */
    open(t: number) {
      while (clock < t) { const dt = Math.min(1 / 30, t - clock); clock += dt; w.stage.time.value += dt; opening.tick(clock, dt); }
      return dev.draw();
    },
    /** the walk at second t (only forwards) */
    walk(t: number) {
      if (!walked) for (const { works } of w.hung) for (const k of works) { k.fly = 1; k.fresh = 0; }
      while (walked < t) { const dt = Math.min(1 / 30, t - walked); walked += dt; w.stage.time.value += dt; tour.tick(walked, dt); }
      return dev.draw();
    },
    draw() {
      const s = performance.now();
      w.draw(); w.stage.gl.getContext().finish();
      return { ms: Math.round(performance.now() - s), calls: w.stage.gl.info.render.calls, tris: w.stage.gl.info.render.triangles };
    },
    shot(at: number[], to: number[], fov = 58) { w.stage.shoot({ at: new Vector3(...at), to: new Vector3(...to), fov }); return dev.draw(); },
  };
  (window as unknown as { __dev: typeof dev }).__dev = dev;
})();
