import { eye, home, poke, skip, way } from "./director";
import { mode, page, quiet, tall } from "./state";

/* One finger, a wheel or the arrow keys: they move her along the way, and the flame stays with the finger. A short touch wakes
   up what is there, and where there is something to turn, a swipe to the side does it. */
export function touch(canvas: HTMLElement) {
  let id = -1, x = 0, y = 0, x0 = 0, y0 = 0, t = 0, vy = 0, far = false, since = 0, along = false; const H = () => innerHeight, W = () => innerWidth, mine = (e: Event) => e.target === canvas || !!(e.target as HTMLElement).closest?.("[data-air]");
  const down = (e: PointerEvent) => { if (e.button > 0 || id >= 0 || !mine(e) || (e.target as HTMLElement).closest("button,a,input")) return; id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t = since = performance.now(); vy = 0; far = along = false; eye.carry.aim(x, y, e.pointerType !== "mouse"); const w = way.value; if (mode.value === "fly" && w) { w.held = true; w.fling(0); } };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !page.value) eye.carry.aim(e.clientX, e.clientY, false); if (e.pointerId !== id) return; const now = performance.now(), dt = Math.max(1, now - t) / 1000, dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; t = now; vy = vy * .6 + (dy / H() / dt) * .4; const w = way.value; if (e.pointerType !== "mouse") eye.carry.aim(x, y, true); if (!far && Math.hypot(x - x0, y - y0) > 8) { far = true; along = Math.abs(x - x0) > Math.abs(y - y0) * 1.2; } if (!far) return;
    if (mode.value === "fly" && w) { if (along && w.around(dx / Math.min(W(), H()))) return; along = false; w.push((-dy / H()) * 1.25); } else if (mode.value === "home") home.value?.drag(x / W(), y / H());
  };
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; eye.carry.let(); const w = way.value, now = performance.now(), quick = now - t < 90; if (!far && now - since < 700 && e.type === "pointerup") poke(x / W(), y / H()); if (mode.value === "fly" && w) { w.held = false; if (far && quick && !along) w.fling(-vy * 1.15); } };
  addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { id = -1; eye.carry.let(); const w = way.value; if (w) w.held = false; });
  addEventListener("wheel", (e) => { if (e.ctrlKey) return; const k = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H() : 1, d = (e.deltaY * k) / H(); if (mode.value === "fly") { e.preventDefault(); const w = way.value; if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4 && w?.around(-(e.deltaX * k) / W())) return; w?.push(d * 1.7); } else if (mode.value === "open") e.preventDefault(); }, { passive: false });
  addEventListener("keydown", (e) => {
    const el = e.target as HTMLElement; if (el.closest?.("input,textarea,select")) return; if (e.key === "m") quiet.value = !quiet.value; const m = mode.value, w = way.value; if (page.value || (m !== "fly" && m !== "open")) return; if (e.key === "Escape") return skip(); if (e.key === "Enter" && !el.closest?.("button")) return poke(.5, tall.value ? .42 : .5);
    const side = ({ ArrowRight: -.10, ArrowLeft: .10 } as Record<string, number>)[e.key]; if (m === "fly" && side && w?.around(side)) { e.preventDefault(); return; } const d = ({ ArrowDown: .34, ArrowRight: .34, PageDown: .9, ArrowUp: -.34, ArrowLeft: -.34, PageUp: -.9 } as Record<string, number>)[e.key]; if (e.key === " " && !el.closest?.("button")) { e.preventDefault(); if (m === "fly" && w) w.paused.value = !w.paused.value; } if (!d) return; e.preventDefault(); if (m === "fly") w?.push(d);
  });
}
