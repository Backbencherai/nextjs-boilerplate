import { film, letGo, onward, poke, skip, turn } from "./director";
import { mode, page, quiet, tall } from "./state";

/* One finger, a wheel or the arrow keys: they move time. A short touch wakes up what is there. At home the pages say what a finger does. */
export type Hands = { drag?(dx: number, dy: number, x: number, y: number): void; drop?(vx: number, vy: number, far: boolean, x: number, y: number): void; press?(x: number, y: number): void; wheel?(d: number): void };
export let hands: Hands = {};
export const setHands = (h: Hands) => { hands = h; };

export function touch(ui: HTMLElement, canvas: HTMLElement) {
  let id = -1, x = 0, y = 0, x0 = 0, y0 = 0, t = 0, vx = 0, vy = 0, far = false, since = 0; const H = () => innerHeight, W = () => innerWidth, mine = (e: Event) => e.target === canvas || !!(e.target as HTMLElement).closest?.("[data-film]");
  const down = (e: PointerEvent) => { if (e.button > 0 || id >= 0 || !mine(e) || (e.target as HTMLElement).closest("button,a")) return; id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t = since = performance.now(); vx = vy = 0; far = false; const f = film.value; if (mode.value === "film" && f) { f.held = true; f.fling(0); } if (mode.value === "home") hands.press?.(x / W(), y / H()); };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return; const now = performance.now(), dt = Math.max(1, now - t) / 1000, dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; t = now; vx = vx * .6 + (dx / W() / dt) * .4; vy = vy * .6 + (dy / H() / dt) * .4; if (Math.hypot(x - x0, y - y0) > 8) far = true; if (!far) return; const f = film.value;
    if (mode.value === "film" && f) f.push((-dy / H()) * 1.25); else if (mode.value === "burst") { if (y0 - y > 34 && Math.abs(x - x0) < y0 - y) onward(); else turn(dx / Math.min(W(), H())); } else if (mode.value === "home") hands.drag?.(dx / W(), dy / H(), x / W(), y / H());
  };
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; const f = film.value, now = performance.now(), quick = now - t < 90; if (!far && now - since < 700 && e.type === "pointerup" && mode.value !== "home") poke(x / W(), y / H()); if (mode.value === "burst" && far) letGo(quick ? (vx * W()) / Math.min(W(), H()) : 0); if (mode.value === "film" && f) { f.held = false; if (far && quick) f.fling(-vy * 1.15); } else if (mode.value === "home") hands.drop?.(quick ? vx : 0, quick ? vy : 0, far, x / W(), y / H()); };
  addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { id = -1; const f = film.value; if (f) f.held = false; });
  addEventListener("wheel", (e) => { if (e.ctrlKey) return; const k = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H() : 1, d = (e.deltaY * k) / H(); if (mode.value === "film") { e.preventDefault(); film.value?.push(d * 1.7); } else if (mode.value === "burst") { e.preventDefault(); if (d > 0) onward(); } else if (mode.value === "home" && mine(e) && !page.value) hands.wheel?.(d); }, { passive: false });
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).closest?.("input,textarea,select")) return; const f = film.value; if (e.key === "m") quiet.value = !quiet.value; if (mode.value !== "film" && mode.value !== "burst") return; if (e.key === "Escape") return skip(); if (e.key === "Enter" && !(e.target as HTMLElement).closest?.("button")) return poke(.5, tall.value ? .42 : .5);
    const d = ({ ArrowDown: .34, ArrowRight: .34, PageDown: .9, ArrowUp: -.34, ArrowLeft: -.34, PageUp: -.9 } as Record<string, number>)[e.key]; if (e.key === " " && !(e.target as HTMLElement).closest?.("button")) { e.preventDefault(); if (mode.value === "burst") onward(); else if (f) f.paused.value = !f.paused.value; } if (!d) return; e.preventDefault(); if (mode.value === "burst") { if (d > 0) onward(); } else f?.push(d);
  });
  void ui;
}
