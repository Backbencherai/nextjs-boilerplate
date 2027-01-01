import { Vector3 } from "three";
import { film, flick, home, place, skip, table, waiting } from "./director";
import { play } from "./sound";
import { mode, page, quiet } from "./state";

/* One finger. It flicks the dot, turns whatever can be turned, and at home it picks up pieces. The arrow keys, the space bar and
   a wheel do the same. */
export const flicked = { times: 0 };
const P = new Vector3();
/** is this spot of the screen on the dot, or close enough for a finger? */
function onDot(x: number, y: number) { const c = table.cam; P.copy(table.dot.at); const d = P.distanceTo(c.position), r = (table.dot.u.uBall.value.w / (d * Math.tan((c.fov * Math.PI) / 360))) * innerHeight * .5; P.project(c); return Math.hypot((P.x * .5 + .5) * innerWidth - x, (.5 - P.y * .5) * innerHeight - y) < Math.max(46, r * 1.5); }
export function touch(canvas: HTMLElement) {
  let id = -1, x0 = 0, y0 = 0, t0 = 0, x = 0, y = 0, far = 0, hit = false, use: "drag" | "tap" | false = false, last = 0; const X = () => (x / innerWidth) * 2 - 1, Y = () => 1 - (y / innerHeight) * 2, mine = (e: Event) => (e.target === canvas || !!(e.target as HTMLElement).closest?.("[data-air]")) && !(e.target as HTMLElement).closest("button,a,input");
  const here = () => film.places[film.i], on = () => { flicked.times++; flick(); };
  addEventListener("pointerdown", (e) => { if (e.button > 0 || id >= 0 || !mine(e)) return; id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t0 = performance.now(); far = 0; const m = mode.value; if (m === "film") { hit = onDot(x, y); use = here()?.down?.(X(), Y()) ?? false; } else if (m === "home" && !page.value) home.value?.down(X(), Y()); });
  addEventListener("pointermove", (e) => { if (e.pointerId !== id) { if (e.pointerType === "mouse" && mode.value === "home" && !page.value) home.value?.hover((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, mine(e) || !!(e.target as HTMLElement).closest?.(".hm-r")); return; } x = e.clientX; y = e.clientY; far = Math.max(far, Math.hypot(x - x0, y - y0)); const m = mode.value; if (m === "film") { if (use === "drag") here()?.move?.(X(), Y()); } else if (m === "home" && !page.value) home.value?.move(X(), Y()); }, { passive: true });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return; id = -1; const m = mode.value, T = performance.now() - t0, ok = e.type === "pointerup"; if (m === "film") { here()?.up?.(); if (!ok) return; const swipe = far > 46 && T < 520, tap = far < 12 && T < 700;
      // a flick sends it onwards. So does a touch, when it is waiting for one
      if (swipe && (hit || use !== "drag")) on(); else if (tap && hit && waiting.value) on(); else if (tap && !use) { if (hit || place.value < 0) { film.p.press(.55); if (!film.p.busy && hit) film.p.hop(film.p.foot.x, film.p.foot.y, film.p.foot.z, 1.3, .4); play("land", 1.2); } else play("tock", .8, X()); } use = false; }
    else if (m === "home" && !page.value) home.value?.up(X(), Y(), ok && far < 14 && T < 900);
  };
  addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { if (id >= 0) { id = -1; here()?.up?.(); home.value?.up(0, 9, false); } });
  addEventListener("wheel", (e) => { if (e.ctrlKey || mode.value !== "film") return; e.preventDefault(); const now = performance.now(); if (Math.abs(e.deltaY) + Math.abs(e.deltaX) < 12 || now - last < 1100) return; last = now; if (e.deltaY + e.deltaX > 0) on(); }, { passive: false });
  addEventListener("keydown", (e) => { const el = e.target as HTMLElement; if (el.closest?.("input,textarea,select")) return; if (e.key === "m") quiet.value = !quiet.value; if (mode.value !== "film" || page.value) return; if (e.key === "Escape") return skip(); if (el.closest?.("button") && (e.key === " " || e.key === "Enter")) return; if ([" ", "Enter", "ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); const q = here(); if (q && film.p.held === null && q.key?.()) return; on(); } });
}
