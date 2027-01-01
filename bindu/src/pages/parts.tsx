import type { ComponentChildren, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { flat, setShow } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back } from "../app/state";
import type { View } from "../story/view";
import { holder, names, type Who } from "./two";

/* What all rooms are made of: a coloured sheet of paper that somebody has cut out with patience and laid on the board. Its name
   stands at the top left, as in a picture book. There is one red thing on every page: the one to press. */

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
/** a picture of its own behind the words. q: seconds since she came in */
export type Scene = { lay?: (free: Free) => void; tick: (t: number, dt: number, q: number) => View | null; end?: () => void };
export function useScene(make: () => Scene | null, box: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (flat.value) return; const s = make(); if (!s) return; let t0 = -1; const lay = () => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 8) s.lay?.([r.top, innerHeight - r.bottom, r.left, innerWidth - r.right]); };
    lay(); setShow((t, dt) => { if (t0 < 0) { t0 = t; lay(); } return s.tick(t, dt, t - t0); }, () => s.end?.()); const o = new ResizeObserver(lay); if (box.current) o.observe(box.current); addEventListener("resize", lay);
    return () => { o.disconnect(); removeEventListener("resize", lay); setShow(null); };
  }, []);
}
export const Bar = ({ side }: { side?: ComponentChildren }) => <div class="rm-h"><button type="button" class="kn" aria-label="Back" onClick={() => { play("tap"); back(); }}><I n="prev" /></button><span>{side}</span></div>;

/** a page of its own. c: the colour of its paper */
export function Room({ name, lead, c, side, children, foot, class: cls = "" }: { name: string; /** one sentence below the name */ lead?: ComponentChildren; c: string; side?: ComponentChildren; children: ComponentChildren; /** what always stays in reach, below */ foot?: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>();
  return <section class={`rm ${cls}`} style={{ "--c": c }} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><div class="rm-p"><div class="rm-l" aria-hidden="true" /><Bar side={side} /><div class="rm-g"><div class="rm-b"><header class="rm-t"><h1>{name}</h1>{lead && <p class="lead">{lead}</p>}</header>{children}</div></div>{foot && <footer class="rm-f"><div>{foot}</div></footer>}</div></section>;
}
/** a page with something to play with: up there the table itself, everything else below or beside it */
export function Window({ name, side, children, over, class: cls = "", make }: { name: string; side?: ComponentChildren; children: ComponentChildren; /** what lies in front of the picture */ over?: ComponentChildren; class?: string; make: () => Scene | null }) {
  const el = useDialog<HTMLElement>(), box = useRef<HTMLDivElement>(null); useScene(make, box);
  return <section class={`wn${flat.value ? " flat" : ""} ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><div class="wn-o" ref={box}>{over}</div><Bar side={side} /><div class="wn-p">{children}</div></section>;
}
/** two or more pieces in one groove: one of them has been pushed up */
export function Halves<T extends string>({ of, now, pick, label }: { of: [T, ComponentChildren][]; now: T; pick: (v: T) => void; label: string }) { return <div class="hv" role="radiogroup" aria-label={label}>{of.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={now === v} onClick={() => { if (v !== now) { play("switch"); pick(v); } }}>{t}</button>)}</div>; }
/** before something travels to the other phone: whose phone is this one? It only asks once */
export function Holding({ then }: { then: (w: Who) => void }) { return <div class="hg" role="group" aria-label="Who is holding this phone?"><p>Who is holding this?</p><div class="duo">{(["b", "a"] as Who[]).map((w) => <button key={w} type="button" class="bt" onClick={() => { play("tap"); holder.value = w; then(w); }}>{names()[w]}</button>)}</div></div>; }
/** a peg that is pushed from one end of its groove to the other */
export function Flip({ on, set, children, sub }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren; sub?: string }) { return <button type="button" class="fp" role="switch" aria-checked={on} onClick={() => { play("switch"); set(!on); }}><span>{children}{sub && <small>{sub}</small>}</span><i aria-hidden="true"><b /></i></button>; }
