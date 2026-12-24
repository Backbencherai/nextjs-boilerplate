/* For tests only: shows any moment of any part. */
import { Stage, type World } from "./engine/stage";
import { clouds3d } from "./engine/noise3d";
import { Dawn } from "./space/dawn";
import { Galaxies } from "./space/galaxies";
import { Hole } from "./space/hole";
import { Corridor } from "./space/corridor";
import { Zoo } from "./space/zoo";
import { System } from "./space/system";
import { Birth } from "./space/birth";
import { Roof } from "./roof/roof";
import { Landing } from "./roof/landing";

const q = new URLSearchParams(location.search), stage = new Stage(document.getElementById("c") as HTMLCanvasElement, 3);
stage.resize(innerWidth, innerHeight); stage.lock(Number(q.get("scale") ?? 1));
const t0 = performance.now(), noise = clouds3d(stage.gl); stage.gl.getContext().finish(); const noiseMs = Math.round(performance.now() - t0);
type Part = World & { tick(t: number, dt: number): void; ready?: Promise<unknown> };
const make: Record<string, () => Part> = { dawn: () => new Dawn(stage, noise), galaxies: () => new Galaxies(stage, noise), hole: () => new Hole(stage, noise), landing: () => new Landing(stage, noise, new Roof(stage, noise)), birth: () => new Birth(stage, new System(stage, noise)), zoo: () => new Zoo(stage, noise), corridor: () => new Corridor(stage, noise, ["042", "053", "049", "061"].map((id) => ({ id, hold: 1.8 }))) };
const parts: Record<string, Part> = {};
const dev = {
  stage, noiseMs, parts,
  async at(name: string, t: number, step = 0) {
    const p = (parts[name] ??= make[name]()); await p.ready; await (p as { load?(i: number): Promise<void> }).load?.(9);
    if (step) { let c = (p as { __t?: number }).__t ?? 0; while (c < t) { const d = Math.min(step, t - c); c += d; p.tick(c, d); } (p as { __t?: number }).__t = c; } else p.tick(t, 1 / 60);
    stage.time.value = t; const s = performance.now(); stage.draw(p); const g = stage.gl.getContext(), b = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b);
    return { t, ms: Math.round(performance.now() - s), calls: stage.gl.info.render.calls, tris: stage.gl.info.render.triangles };
  },
};
(window as unknown as { __dv: typeof dev }).__dv = dev;
