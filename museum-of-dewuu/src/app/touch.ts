import type { Show } from "../show/show";
import type { Night } from "../show/night";
import type { Opening } from "../show/opening";
import type { Tour } from "../show/tour";
import { buzz } from "../lib/haptic";
import { calm, mode, open } from "./state";
import { play } from "./sound";

/* Hands in the palace: look around, walk on, go back, hold the light, light the flame, pull the cloth. */
export function touch(el: HTMLCanvasElement, s: Show) {
  let id = -1, x0 = 0, y0 = 0, x1 = 0, y1 = 0, t0 = 0, way = 0, speed = 0, cloth = false;
  const at = (e: PointerEvent) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2] as const;
  const off = () => { const n = s.parts[3] as Night; n.let(); cloth = false; s.release("cloth"); buzz([12, 40, 22]); };

  el.addEventListener("pointerdown", (e) => {
    if (id >= 0 || mode.value !== "show") return;
    id = e.pointerId; x0 = x1 = e.clientX; y0 = y1 = e.clientY; t0 = performance.now(); way = speed = 0;
    try { el.setPointerCapture(id); } catch { /* a synthetic pointer */ }
    const [x, y] = at(e);
    if (s.here.id === "opening") (s.here as Opening).point(x, y);
    if (s.hold.value === "cloth") cloth = (s.parts[3] as Night).grab(x, y);
  });
  el.addEventListener("pointermove", (e) => {
    if (mode.value !== "show") return;
    const [x, y] = at(e);
    if (s.here.id === "opening") { (s.here as Opening).point(x, y); if (e.pointerType === "mouse") s.look(x * 0.4, y * 0.3); return; }
    if (e.pointerId !== id) { if (e.pointerType === "mouse") s.look(x, y); return; }
    if (cloth) { if ((s.parts[3] as Night).drag(x, y)) off(); return; }
    const dx = e.clientX - x1, dy = e.clientY - y1; x1 = e.clientX; y1 = e.clientY; way += Math.hypot(dx, dy);
    if (way > 9) {
      // up or to the left is forwards, like turning a page
      const d = -(Math.abs(y1 - y0) > Math.abs(x1 - x0) ? dy : dx), sec = (d / Math.min(innerWidth, innerHeight)) * 8;
      speed = speed * 0.6 + sec * 0.4; s.roll(sec);
    }
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1;
    if (cloth) { if (way < 8 && performance.now() - t0 < 350) off(); else { (s.parts[3] as Night).let(); cloth = false; } return; }
    if (mode.value !== "show") return;
    if (way > 9) { s.roll(speed * 7); return; }
    if (performance.now() - t0 > 600) return;
    // a tap
    if (s.hold.value === "flame") { s.release("flame"); buzz(18); return; }
    if (s.here.id === "tour") {
      const tour = s.here as Tour, i = tour.stops.findIndex((q) => s.t > q.from - 0.4 && s.t < q.to + 0.2); if (i < 0) return;
      const { text, works } = s.w.hung[tour.stops[i].bay];
      if (text.wrong && !tour.fixed) { tour.fix(s.t); play("whoosh", 0.7); buzz(16); return; }
      s.paused.value = true; open({ id: "work", photo: text.flip ? text.flip[0] : works[0].hang.photo });
    }
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  addEventListener("wheel", (e) => { if (mode.value === "show" && e.target === el) s.roll(Math.max(-1.2, Math.min(1.2, (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) / 260))); }, { passive: true });
  addEventListener("keydown", (e) => {
    if (mode.value !== "show" || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector(".scr")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") s.step(1); else if (e.key === "ArrowLeft" || e.key === "ArrowUp") s.step(-1);
    else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) { if (s.hold.value) s.release(s.hold.value); else s.paused.value = !s.paused.value; } else return;
    e.preventDefault();
  });
  // the phone itself is a window: tilt it, and the pictures show their depth
  let b0: number | null = null, g0 = 0;
  addEventListener("deviceorientation", (e) => {
    if (e.gamma === null || e.beta === null || mode.value !== "show" || calm.value || id >= 0) return;
    if (b0 === null) { b0 = e.beta; g0 = e.gamma; }
    b0 += (e.beta - b0) * 0.004; g0 += (e.gamma - g0) * 0.004;      // whoever lies down gets used to it
    s.look((e.gamma - g0) / 17, -(e.beta - b0) / 20);
  });
}
