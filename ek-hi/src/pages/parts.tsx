import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { covered, flat, setShow, type Show } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back, calm } from "../app/state";
import { url } from "../engine/assets";
import { Band as Paint, type Stripe } from "../world/band";

/* What all rooms are made of: a woven band of small tiles that writes the name, a floor of salt, and everything on it
   stands up when one comes in. */
export type Hue = "red" | "green" | "gold" | "blue" | "pink" | "leaf" | "violet" | "rust" | "night";
export const CLOTH: Record<Hue, Stripe> = {
  red: { c: ["red", "yellow", "green", "ivory"], kind: "diamond" }, green: { c: ["green", "ivory", "red", "yellow"], kind: "chevron" }, gold: { c: ["yellow", "red", "ivory", "ivory"], kind: "diamond", ink: "#5a0a1c" }, blue: { c: ["blue", "yellow", "pink", "ivory"], kind: "dot" }, pink: { c: ["pink", "ivory", "blue", "yellow"], kind: "heart" },
  leaf: { c: ["leaf", "yellow", "red", "ivory"], kind: "chevron" }, violet: { c: ["violet", "yellow", "green", "ivory"], kind: "dot" }, rust: { c: ["rust", "ivory", "blue", "yellow"], kind: "diamond" }, night: { c: ["blue", "red", "yellow", "ivory"], kind: "heart" },
};

/** keeps the focus inside, Escape goes back */
export function useDialog<T extends HTMLElement>() {
  const el = useRef<T>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null; el.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; if (e.key === "Escape") { e.preventDefault(); back(); return; } if (e.key !== "Tab" || !el.current) return;
      const all = [...el.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, textarea, select, [tabindex='0']")].filter((q) => q.offsetParent && !q.closest("[inert]")); if (!all.length) return; const a = all[0], b = all[all.length - 1], on = document.activeElement;
      if (e.shiftKey && (on === a || on === el.current)) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && on === b) { e.preventDefault(); a.focus(); }
    };
    addEventListener("keydown", key); return () => { removeEventListener("keydown", key); was?.focus?.({ preventScroll: true }); };
  }, []);
  return el;
}
/** pictures for the style sheet. In the one-file version they come from inside the page, so they get their address here */
export function useArt(list: Record<string, () => Promise<string>>, key = "") {
  const [v, set] = useState<Record<string, string>>({});
  useEffect(() => { let here = true; for (const [k, f] of Object.entries(list)) void f().then((u) => { if (here && u) set((q) => ({ ...q, [k]: `url("${u}")` })); }).catch(() => {}); return () => { here = false; }; }, [key]);
  return v;
}
/** true where things stand beside each other instead of below */
export function useWide() { const q = "(min-aspect-ratio:9/10) and (min-width:760px)", [w, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []); return w; }
/** the floor of a room */
export const useFloor = () => useArt({ "--floor": () => url("/art/salt.webp") });

/** the band at the top. It falls once, when one comes in */
export function Head({ name, hue, side, home: up }: { name: string; hue: Hue; side?: ComponentChildren; /** where the arrow leads */ home?: string }) {
  const el = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    let on = true, raf = 0, paint: Paint | null = null, t0 = 0, over = calm.value, size = ""; const long = () => Math.min(1.5, .75 + el.current!.clientWidth / 2600);
    const make = () => { const r = el.current!, W = r.clientWidth, H = r.clientHeight, k = Math.min(3, devicePixelRatio || 1), key = `${W}x${H}`; if (!W || key === size) return; size = key; const top = parseFloat(getComputedStyle(r).paddingTop) || 0, tall = H - top, d = tall < 70 ? 7 : tall < 95 ? 8.4 : 10.6, field = tall - 4 * d * .923, ends = [...r.querySelectorAll<HTMLElement>("button,.bd-r")].map((q) => q.getBoundingClientRect()).filter((q) => q.width), free = W - 2 * Math.max(0, ...ends.map((q) => (q.left < W / 2 ? q.right : W - q.left))) - 14; paint = new Paint(cv.current!, Math.round(W * k), Math.round(H * k), d * k, CLOTH[hue], name, { mid: (top + field * .55) * k, px: field * .80 * k, wide: free * k }); paint.draw(over ? 1e9 : -1); };
    const step = (now: number) => { if (!on || !paint) return; if (!t0) t0 = now; const p = (now - t0) / 1000 / long(); paint.draw(p * paint.end); if (p < 1) raf = requestAnimationFrame(step); else over = true; };
    void document.fonts.load("40px Rozha", name).catch(() => {}).then(() => { if (!on) return; make(); if (over) return; setTimeout(() => { if (!on) return; play("topple", .8); raf = requestAnimationFrame(step); }, 180); }); const o = new ResizeObserver(() => { if (size) make(); }); o.observe(el.current!); return () => { on = false; cancelAnimationFrame(raf); o.disconnect(); };
  }, [name, hue]);
  return <header class="bd" ref={el}><canvas ref={cv} aria-hidden="true" /><h1 class="sr">{name}</h1><button type="button" class="tl rd" aria-label={up ?? "Back"} onClick={() => { play("tap"); back(); }}><I n="prev" /></button><span class="bd-r">{side}</span></header>;
}
/** a page of its own that covers everything */
export function Room({ name, hue, side, children, foot, class: cls = "" }: { name: string; hue: Hue; side?: ComponentChildren; children: ComponentChildren; /** what always stays in reach, below */ foot?: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>(), floor = useFloor();
  useEffect(() => { const t = setTimeout(() => (covered.value = true), 420); return () => { clearTimeout(t); covered.value = false; }; }, []);
  return <section class={`rm ${foot ? "two " : ""}${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el} style={floor}><Head name={name} hue={hue} side={side} /><div class="rm-g"><div class="rm-b">{children}</div></div>{foot && <footer class="rm-f"><div>{foot}</div></footer>}</section>;
}
export type Free = [number, number, number, number];
export type Scene = { show: Show; /** the free part of the screen in pixels from the top, the bottom, the left and the right */ look: (free: Free) => void; end?: () => void };
/** a page with the desert in it: up there something real, and everything else on the salt in front of it */
export function Window({ name, hue, side, children, over, class: cls = "", make }: { name: string; hue: Hue; side?: ComponentChildren; children: ComponentChildren; /** what lies in front of the picture */ over?: ComponentChildren; class?: string; make: () => Scene | null }) {
  const el = useDialog<HTMLElement>(), box = useRef<HTMLDivElement>(null), floor = useFloor();
  useLayoutEffect(() => {
    const m = make(); if (!m) return; const look = () => { const r = box.current?.getBoundingClientRect(); if (!r || r.width < 8) return; m.look([r.top, innerHeight - r.bottom, r.left, innerWidth - r.right]); el.current!.style.setProperty("--pan", `${Math.round(innerHeight - r.bottom)}px`); }; look(); const o = new ResizeObserver(look); o.observe(box.current!); o.observe(el.current!); addEventListener("resize", look); let on = true;
    // without depth nobody draws, but the page still needs its clock
    if (flat.value) { let last = performance.now(), T = 1; const tick = (now: number) => { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(.08, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) m.show((T += dt), dt); }; requestAnimationFrame(tick); } else setShow(m.show, m.end);
    return () => { on = false; o.disconnect(); removeEventListener("resize", look); if (flat.value) m.end?.(); else setShow(null); };
  }, []);
  return <section class={`wn ${flat.value ? "flat " : ""}${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el} style={floor}><div class="wn-m" /><Head name={name} hue={hue} side={side} /><div class="wn-o" ref={box}>{over}</div><div class="wn-p">{children}</div></section>;
}
/** two halves of a tile: one of them has been chosen */
export function Halves<T extends string>({ of, now, pick, label }: { of: [T, ComponentChildren][]; now: T; pick: (v: T) => void; label: string }) { return <div class="tl hv" role="radiogroup" aria-label={label}>{of.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={now === v} onClick={() => { if (v !== now) { play("switch"); pick(v); } }}>{t}</button>)}</div>; }
/** a small tile that stands or lies */
export function Flip({ on, set, children, sub }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren; sub?: string }) { return <button type="button" class="fp" role="switch" aria-checked={on} onClick={() => { play("switch"); set(!on); }}><span>{children}{sub && <small>{sub}</small>}</span><i aria-hidden="true"><b /></i></button>; }
