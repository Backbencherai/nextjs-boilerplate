import type { Stage } from "../engine/stage";
import type { Place } from "./gallery";

/** a place on the page that glides when the page around it changes */
export class Seat { private now: Place | null = null; private size = 0; at(R: Place, stage: Stage, dt: number): Place { const s = stage.cssW * 1e4 + stage.cssH; if (!this.now || s !== this.size) { this.size = s; return (this.now = { ...R }); } const k = 1 - Math.exp(-dt * 6.5); for (const q of ["x", "y", "w", "h"] as const) this.now[q] += (R[q] - this.now[q]) * k; return this.now; } }
/** A camera this far away that shows something this large exactly in this part of the page. up: how far its middle is above the middle of the world */
export function into(stage: Stage, R: Place, w: number, h: number, far: number, up = 0) {
  const ppu = Math.max(8, Math.min(R.w / w, R.h / h)); return { fov: (Math.atan(stage.cssH / ppu / 2 / far) * 360) / Math.PI, shiftX: ((R.x + R.w / 2) / stage.cssW) * 2 - 1, shiftY: 1 - ((R.y + R.h / 2) / stage.cssH) * 2 - (up * ppu * 2) / stage.cssH, ppu };
}
