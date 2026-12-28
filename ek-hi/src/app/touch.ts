import { home, poke, skip, way } from "./director";
import { mode, page, quiet, tall } from "./state";

/* One finger, a wheel or the arrow keys: they move her along the way. A short touch wakes up what is there, and the last
   tile falls when she pushes it, in whatever direction. */
export function touch(ui: HTMLElement, canvas: HTMLElement) {
  let rolled = -1e4, id = -1, x = 0, y = 0, x0 = 0, y0 = 0, t = 0, vx = 0, vy = 0, far = false, since = 0; const H = () => innerHeight, W = () => innerWidth, mine = (e: Event) => e.target === canvas || !!(e.target as HTMLElement).closest?.("[data-air]");
  const down = (e: PointerEvent) => { if (e.button > 0 || id >= 0 || !mine(e) || (e.target as HTMLElement).closest("button,a,input")) return; id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t = since = performance.now(); vx = vy = 0; far = false; const w = way.value; if (mode.value === "fly" && w) { w.held = true; w.hand(); w.fling(0); } if (mode.value === "home") home.value?.hold(true); };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return; const now = performance.now(), dt = Math.max(1, now - t) / 1000, dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; t = now; vx = vx * .6 + (dx / W() / dt) * .4; vy = vy * .6 + (dy / H() / dt) * .4; if (Math.hypot(x - x0, y - y0) > 8) far = true; if (!far) return; const w = way.value;
    if (mode.value === "fly" && w) w.push(w.asks && Math.abs(dx) > Math.abs(dy) ? Math.abs(dx) / H() : (-dy / H()) * 1.25); else if (mode.value === "home") home.value?.drag(dx / Math.min(W(), H()), dy / H());
  };
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; const w = way.value, now = performance.now(), quick = now - t < 90; if (!far && now - since < 700 && e.type === "pointerup") poke(x / W(), y / H()); if (mode.value === "fly" && w) { w.held = false; if (far && quick) w.fling(-vy * 1.15); } else if (mode.value === "home") { home.value?.hold(false); if (far && quick) home.value?.fling((vx * W()) / Math.min(W(), H())); } };
  addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { id = -1; const w = way.value; if (w) w.held = false; home.value?.hold(false); });
  addEventListener("wheel", (e) => { if (e.ctrlKey) return; const k = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H() : 1, d = (e.deltaY * k) / H(); if (mode.value === "fly") { e.preventDefault(); const now = performance.now(); if (now - rolled > 220) way.value?.hand(); rolled = now; way.value?.push(d * 1.7); } else if (mode.value === "open") e.preventDefault(); else if (mode.value === "home" && mine(e) && !page.value) home.value?.drag(d * .25 + (e.deltaX * k) / W() * .4, 0); }, { passive: false });
  addEventListener("keydown", (e) => {
    const el = e.target as HTMLElement; if (el.closest?.("input,textarea,select")) return; if (e.key === "m") quiet.value = !quiet.value; const m = mode.value, w = way.value; if (page.value) return; if (m === "home") { const d = { ArrowLeft: -.12, ArrowRight: .12 }[e.key]; if (d && !el.closest?.("[role=slider]")) { e.preventDefault(); home.value?.drag(d, 0); } return; } if (m !== "fly" && m !== "open") return; if (e.key === "Escape") return skip(); if (e.key === "Enter" && !el.closest?.("button")) return poke(.5, tall.value ? .42 : .5);
    const d = ({ ArrowDown: .34, ArrowRight: .34, PageDown: .9, ArrowUp: -.34, ArrowLeft: -.34, PageUp: -.9 } as Record<string, number>)[e.key]; if (e.key === " " && !el.closest?.("button")) { e.preventDefault(); if (m === "fly" && w) { if (w.asks) w.nudge(.2); else w.paused.value = !w.paused.value; } } if (!d) return; e.preventDefault(); if (m === "fly") { if (!e.repeat) w?.hand(); w?.push(d); }
  });
  void ui;
}
