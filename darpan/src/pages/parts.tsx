import type { ComponentChildren, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { flat, setShow } from "../app/director";
import { I } from "../app/icons";
import { ROOMS } from "../app/rooms";
import { play } from "../app/sound";
import { back } from "../app/state";
import { url } from "../engine/assets";
import type { Look } from "../story/look";
import { Words } from "../story/Screen";

/* What all rooms are made of. Behind them the niche one has just gone into still glimmers, dark and out of focus. The name of the
   room arrives the wrong way round, as everything in a mirror does, and turns towards her. */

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
/** true where things stand beside each other instead of below */
export function useWide() { const q = "(min-aspect-ratio:9/10) and (min-width:700px)", [w, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []); return w; }

/** above, below, left, right: so much of the screen is taken by words (px) */
export type Free = [number, number, number, number];
/** a picture of its own behind the words. q: seconds since one came in */
export type Scene = { lay?: (free: Free) => void; tick: (t: number, dt: number, q: number) => Look | null; end?: () => void };
export function useScene(make: () => Scene | null, box: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (flat.value) return; const s = make(); if (!s) return; let t0 = -1; const lay = () => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 8) s.lay?.([r.top, innerHeight - r.bottom, r.left, innerWidth - r.right]); };
    setShow((t, dt) => { if (t0 < 0) { t0 = t; lay(); } return s.tick(t, dt, t - t0); }, () => s.end?.()); lay(); const o = new ResizeObserver(lay); if (box.current) o.observe(box.current); addEventListener("resize", lay);
    return () => { o.disconnect(); removeEventListener("resize", lay); setShow(null); };
  }, []);
}
export function Head({ name, side }: { name: string; side?: ComponentChildren }) { return <header class="rm-h"><button type="button" class="mi" aria-label="Back" onClick={() => { play("tap"); back(); }}><I n="prev" /></button><h1 class="rm-n say" aria-label={name}><p aria-hidden="true"><Words text={name} /></p></h1><span class="rm-s">{side}</span></header>; }

/** a page of its own that covers everything */
export function Room({ name, side, children, foot, class: cls = "" }: { name: string; side?: ComponentChildren; children: ComponentChildren; /** what always stays in reach, below */ foot?: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>();
  return <section class={`rm${flat.value ? " flat" : ""}${foot ? " two" : ""} ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Head name={name} side={side} /><div class="rm-g"><div class="rm-b">{children}</div></div>{foot && <footer class="rm-f"><div>{foot}</div></footer>}</section>;
}
/** without depth: the niche one has come through, as a picture */
function Niche({ i }: { i: number }) { const [bg, set] = useState(""); useEffect(() => { void url("/art/niche-a.webp").then(set).catch(() => {}); }, []); return <div class="wn-i" aria-hidden="true"><i style={bg ? { backgroundImage: `url("${bg}")`, backgroundPosition: `${((i % 4) / 3) * 100}% ${i > 3 ? 100 : 0}%` } : {}} /></div>; }
/** a page with something to look at: up there the picture, everything else below or beside it */
export function Window({ name, side, children, over, class: cls = "", make }: { name: string; side?: ComponentChildren; children: ComponentChildren; /** what lies in front of the picture */ over?: ComponentChildren; class?: string; make: () => Scene | null }) {
  const el = useDialog<HTMLElement>(), box = useRef<HTMLDivElement>(null), i = ROOMS.findIndex((r) => r.name === name); useScene(make, box);
  return <section class={`wn${flat.value ? " flat" : ""} ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><div class="wn-o" ref={box}>{flat.value && i >= 0 && i < 7 && <Niche i={i} />}{over}</div><Head name={name} side={side} /><div class="wn-p">{children}</div></section>;
}
/** two or more halves of one plate: one of them has been chosen */
export function Halves<T extends string>({ of, now, pick, label }: { of: [T, ComponentChildren][]; now: T; pick: (v: T) => void; label: string }) { return <div class="hv" role="radiogroup" aria-label={label}>{of.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={now === v} onClick={() => { if (v !== now) { play("switch"); pick(v); } }}>{t}</button>)}</div>; }
/** a small mirror that is turned to one side or the other */
export function Flip({ on, set, children, sub }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren; sub?: string }) { return <button type="button" class="fp" role="switch" aria-checked={on} onClick={() => { play("switch"); set(!on); }}><span>{children}{sub && <small>{sub}</small>}</span><i aria-hidden="true"><b /></i></button>; }
