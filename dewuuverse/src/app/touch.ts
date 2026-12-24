import { Vector3 } from "three";
import { order, type WorldId } from "../content";
import { COUNT, wordAt } from "../space/words";
import { home } from "./director";
import { mode, nav, next, visit } from "./state";
import { enter, theDance, theHall, theRing, theRoof } from "./ways";
import { play } from "./sound";
import { shine } from "../pages/Sun";

/* One finger (or the mouse) on the picture itself. What it does depends on where she is. */
const P = new Vector3();
/** the word under a finger */
function word(x: number, y: number) {
  const h = home.value!, r = h.sys.ring!, t = r.u.T.value as number, g = h.sys.groups.rings, z = r.words.scale.x; let best = -1, d = 60 ** 2; const c = h.cam; c.matrixWorldInverse.copy(c.matrixWorld).invert(); g.updateMatrixWorld(); const m = c.projectionMatrix.clone().multiply(c.matrixWorldInverse).multiply(g.matrixWorld), e = m.elements;
  for (let i = 0; i < COUNT; i++) { wordAt(r, i, t, P); const X = P.x * z, Y = P.y * z, Z = P.z * z, w = e[3] * X + e[7] * Y + e[11] * Z + e[15]; if (w <= .01 || w > 4) continue; const sx = ((e[0] * X + e[4] * Y + e[8] * Z + e[12]) / w * .5 + .5) * innerWidth, sy = (.5 - (e[1] * X + e[5] * Y + e[9] * Z + e[13]) / w * .5) * innerHeight, q = ((sx - x) * .5) ** 2 + (sy - y) ** 2; if (q < d) { d = q; best = i; } }
  return best;
}
/** the world whose name lies under a finger. The names let everything through, so that a finger can spin the universe wherever it starts */
function named(x: number, y: number, room: number): WorldId | null {
  const box = document.querySelector(".hm-names.on"); if (!box) return null;
  for (let i = 0; i < order.length; i++) { const b = box.children[i] as HTMLElement; if (b.classList.contains("off") || b.style.visibility === "hidden") continue; const r = b.getBoundingClientRect(); if (x > r.left - 8 * room && x < r.right + 8 * room && y > r.top - 12 * room && y < r.bottom + 12 * room) return order[i]; }
  return null;
}
/** the world under a finger: its name first, then the world itself, then a little room around the name */
const under = (x: number, y: number) => named(x, y, 0) ?? home.value!.hit(x, y) ?? named(x, y, 1);
export function touch(el: HTMLElement) {
  let hand: WorldId | null = null; const mark = (w: WorldId | null) => { if (w === hand) return; hand = w; document.querySelectorAll(".hm-names button").forEach((b, i) => b.classList.toggle("over", order[i] === w)); };
  /** what the mouse looks like */
  const cursor = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return; if (mode.value !== "home" || !home.value) { el.style.cursor = ""; return; } const p = nav.value.page?.id, w = p && p !== "sun" ? null : under(e.clientX, e.clientY); mark(p ? null : w);
    el.style.cursor = far && id >= 0 ? "grabbing" : p === "moments" ? "pointer" : p === "garba" || p === "earth" || p === "rings" ? "grab" : p === "sun" ? (w === "sun" ? "pointer" : "") : p ? "" : w ? "pointer" : nav.value.at ? "" : "grab";
  };
  let id = -1, x0 = 0, y0 = 0, t0 = 0, x = 0, y = 0, t = 0, v = 0, far = false; const pts = new Map<number, [number, number]>(); let gap = 0;
  const W = () => innerWidth, H = () => innerHeight, page = () => nav.value.page?.id;
  el.addEventListener("pointerdown", (e) => { if (mode.value !== "home" || e.button > 0) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); far = true; } if (id >= 0) return; id = e.pointerId; x0 = x = e.clientX; y0 = y = e.clientY; t0 = t = performance.now(); v = 0; far = false; try { el.setPointerCapture(id); } catch { /* gone already */ } });
  el.addEventListener("pointerleave", () => mark(null));
  el.addEventListener("pointermove", (e) => {
    cursor(e); if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]); const h = home.value; if (!h) return; if (pts.size === 2 && !page() && !nav.value.at) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); h.zoom = Math.max(.55, Math.min(1.3, (h.zoom * gap) / Math.max(40, g))); gap = g; return; } if (e.pointerId !== id) return;
    const now = performance.now(), dt = Math.max(1, now - t), dx = e.clientX - x, px = x, py = y; v = v * .7 + (dx / dt) * .3; x = e.clientX; y = e.clientY; t = now; const X = x - x0, Y = y - y0; if (Math.hypot(X, Y) > 9) far = true; if (!far) return; const p = page();
    if (p === "garba") theDance().drag(dx / W(), dt / 1000); else if (p === "moments") theHall().drag(X / W(), Y / H()); else if (p === "earth") theRoof().drag(X / W(), Y / H()); else if (p === "rings") theRing().drag(-dx / W()); else if (!p && !nav.value.at) { h.pull.held = true; h.spin(px, py, x, y, dt / 1000); } else if (!p || p === "sun") { h.pull.held = true; h.pull.yaw = (-X / W()) * .9; h.pull.pitch = (Y / H()) * .5; }
  });
  const up = (e: PointerEvent) => {
    pts.delete(e.pointerId); if (e.pointerId !== id) return; id = -1; const h = home.value; if (!h || mode.value !== "home") return; h.pull.held = false; const X = x - x0, Y = y - y0, quick = performance.now() - t0 < 700, p = page(), swipe = far && Math.abs(X) > Math.abs(Y) * 1.2 && (Math.abs(X) > W() * .22 || (Math.abs(X) > 36 && Math.abs(v) > .35)) ? (X < 0 ? 1 : -1) : 0, tap = !far && quick && e.type === "pointerup";
    if (p === "moments") { theHall().release(); if (swipe) theHall().step(swipe); else if (tap) theHall().step(x0 < W() * .25 ? -1 : 1); return; }
    if (p === "earth") { theRoof().release(); if (swipe) theRoof().show(swipe); return; } if (p === "garba") { theDance().release(); if (tap) theDance().push(); return; } if (p === "rings") { if (tap) { const w = word(x, y); if (w >= 0) theRing().go(w); } return; } if (p === "sun") { if (tap && h.hit(x, y) === "sun") shine(); return; } if (p) return;
    if (tap) { const w = under(x, y); mark(null); if (w && w === nav.value.at) { play("tap"); enter(w); } else if (w) visit(w); return; } if (swipe && nav.value.at) next(swipe);
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  let rest = 0; el.addEventListener("wheel", (e) => {
    if (mode.value !== "home") return; e.preventDefault(); const h = home.value; if (!h) return; const p = page(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!p && !nav.value.at) { h.zoom = Math.max(.55, Math.min(1.3, h.zoom * Math.exp(d * .0008))); return; } if (p === "garba") { theDance().push(Math.sign(d) * .4); return; }
    const now = performance.now(); if (Math.abs(d) < 12 || now - rest < 620) return; rest = now; const k = d > 0 ? 1 : -1; if (p === "moments") theHall().step(k); else if (p === "earth") theRoof().show(k); else if (p === "rings") theRing().go(theRing().n.value + k); else if (!p) next(k);
  }, { passive: false });
}
