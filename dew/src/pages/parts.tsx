import type { ComponentChildren, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { air, covered, flat, glass, setOver, setShow } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back, calm } from "../app/state";
import { chosen } from "../home/home";
import { whenIs } from "../home/when";
import type { Look } from "../story/look";
import { clamp, ease, smooth } from "../story/track";
import type { Pane } from "../world/pane";

/* What all rooms are made of: a misted window. When one comes in, the mist rises over what one has just seen, and a finger
   wipes the name of the room into it. Through the letters one still sees the garden. */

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

export type Free = [number, number, number, number];
export type Glass = { /** goes on moving; otherwise it stands still as soon as the name is written */ live?: boolean; /** once, and whenever the screen has another size. free: what is left between the name and the lower part (above, below, left, right) */ lay?: (p: Pane, free: Free) => void; /** before every picture. q: seconds since one came in */ tick?: (p: Pane, t: number, dt: number, q: number) => void; /** what really stands behind the glass, as long as there is something */ scene?: (t: number, dt: number) => Look | null; end?: (p: Pane) => void };
/** mist of this hour */
const TONES = { night: [.49, .575, .625], dawn: [.70, .645, .665], rise: [.655, .710, .610], day: [.640, .735, .685], gold: [.735, .675, .545], lights: [.675, .620, .560] } as const;
export function useGlass(make: () => Glass, name: RefObject<HTMLElement | null>, box?: RefObject<HTMLElement | null>, /** where the words are */ text: RefObject<HTMLElement | null>[] = []) {
  useLayoutEffect(() => {
    if (flat.value) return; const g = make(), p = glass(), { u } = p, still = calm.value; let t0 = -1, wrote = still ? 1 : 0, sent = false, ran = false, fresh = true, size = "", stop = 0;
    const free = (): Free => { const r = box?.current?.getBoundingClientRect(); return r && r.width > 8 ? [r.top, innerHeight - r.bottom, r.left, innerWidth - r.right] : [0, 0, 0, 0]; };
    const write = (k: number) => { const h = name.current, b = h?.querySelector("i"); if (!h || !b) return; const r = h.getBoundingClientRect(), px = parseFloat(getComputedStyle(h).fontSize); if (r.width > 4) p.words(h.textContent ?? "", "Line", px, r.left, b.getBoundingClientRect().bottom, k); };
    const drip = () => { const r = name.current?.getBoundingClientRect(); if (!r) return; for (const [x, y] of p.low(r.left, r.right, r.top - 4, r.bottom + 8, Math.max(2, Math.round(r.width / 62)))) if (Math.random() < .7) p.run(x, y + 1, 2.1 + Math.random() * 1.1, .1 + Math.random() * .8, 4 + Math.random() * 15); };
    const lay = () => { const key = `${innerWidth}x${innerHeight}`; if (key !== size) { size = key; p.size(innerWidth, innerHeight, Math.min(2, Math.max(1, devicePixelRatio || 1))); if (wrote >= 1) write(1); } const R = text.flatMap((q) => q.current?.getBoundingClientRect() ?? []).filter((q) => q.width > 4), [l, o, r, m] = [Math.min(...R.map((q) => q.left)), Math.min(...R.map((q) => q.top)), Math.max(...R.map((q) => q.right)), Math.max(...R.map((q) => q.bottom))]; p.calm(R.length ? { x: l - 6, y: o - 4, w: r - l + 12, h: m - o + 8 } : null); g.lay?.(p, free()); fresh = true; covered.value = false; };
    const tone = TONES[chosen.value ?? whenIs()]; u.uTone.value.set(tone[0], tone[1], tone[2]); u.uThrough.value = .24; u.uBeads.value = 1; u.uTurn.value.set(0, 0); u.uAll.value = 1; p.print(null, null); p.dry(null, 0); p.part(null); p.look(null); p.trail = .62;
    setShow((t, dt) => {
      if (t0 < 0) { t0 = t; lay(); } const q = t - t0; u.uMist.value = still ? 1 : smooth(0, .42, q); u.uDim.value = 1 - .64 * (still ? 1 : smooth(0, .5, q));
      if (wrote < 1 && q > .22 && document.fonts.check("40px Line")) { if (!sent) { sent = true; play("wipe", .5); } wrote = Math.min(1, wrote + dt / .62); write(ease.both(wrote) * .5 + wrote * .5); } if (wrote >= 1 && !ran) { ran = true; if (!still) drip(); }
      p.flow(dt); g.tick?.(p, t, dt, q); const l = g.scene?.(t, dt); if (l) { air.time = t; air.draw(l); } p.paint(t, !!l);
      // nothing moves any more: then nobody has to draw
      if (!g.live) { stop = p.runs.length || wrote < 1 || fresh ? 0 : stop + 1; if (stop > 2 || (q > 5 && !fresh)) covered.value = true; } fresh = false; return null;
    }, () => {
      covered.value = false; g.end?.(p); p.runs = []; let q = 0; const was = u.uMist.value; setOver((t, dt) => { q += dt; const k = calm.value ? 1 : clamp(q / .42); p.dry(null, 0); p.print(null, null); u.uDim.value = 1; u.uMist.value = was; u.uAll.value = 1 - ease.both(k); if (k < 1) p.paint(t, true); return k < 1; });
    });
    void document.fonts.load("40px Line", "Dew").then(() => { if (t0 >= 0 && wrote >= 1) lay(); }).catch(() => {});
    const o = new ResizeObserver(() => { if (t0 >= 0) lay(); }); if (box?.current) o.observe(box.current); for (const q of text) if (q.current) o.observe(q.current); addEventListener("resize", lay); const seen = () => { if (!document.hidden && t0 >= 0) { fresh = true; covered.value = false; } }; document.addEventListener("visibilitychange", seen);
    return () => { o.disconnect(); removeEventListener("resize", lay); document.removeEventListener("visibilitychange", seen); setShow(null); };
  }, []);
}
/** the name of a room. The glass writes it exactly here */
export const Name = ({ text, at }: { text: string; at: RefObject<HTMLHeadingElement | null> }) => <h1 class="rm-n" ref={at}>{text}<i aria-hidden="true" /></h1>;
export function Head({ name, at, side }: { name: string; at: RefObject<HTMLHeadingElement | null>; side?: ComponentChildren }) { return <header class="rm-h"><button type="button" class="dr" aria-label="Back" onClick={() => { play("tap"); back(); }}><I n="prev" /></button><Name text={name} at={at} /><span class="rm-s">{side}</span></header>; }

/** a page of its own that covers everything */
export function Room({ name, side, children, foot, class: cls = "", look = {} }: { name: string; side?: ComponentChildren; children: ComponentChildren; /** what always stays in reach, below */ foot?: ComponentChildren; class?: string; look?: Glass }) {
  const el = useDialog<HTMLElement>(), at = useRef<HTMLHeadingElement>(null), words = useRef<HTMLDivElement>(null), low = useRef<HTMLElement>(null); useGlass(() => look, at, undefined, [words, low]);
  return <section class={`rm${flat.value ? " flat" : ""}${foot ? " two" : ""} ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Head name={name} at={at} side={side} /><div class="rm-g" ref={words}><div class="rm-b">{children}</div></div>{foot && <footer class="rm-f" ref={low}><div>{foot}</div></footer>}</section>;
}
/** a page with something behind the glass: up there the picture, everything else below or beside it */
export function Window({ name, side, children, over, class: cls = "", make }: { name: string; side?: ComponentChildren; children: ComponentChildren; /** what lies in front of the picture */ over?: ComponentChildren; class?: string; make: () => Glass }) {
  const el = useDialog<HTMLElement>(), at = useRef<HTMLHeadingElement>(null), box = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null); useGlass(() => ({ live: true, ...make() }), at, box, [words]);
  return <section class={`wn${flat.value ? " flat" : ""} ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Head name={name} at={at} side={side} /><div class="wn-o" ref={box}>{over}</div><div class="wn-p" ref={words}>{children}</div></section>;
}
/** two drops that hang together: one of them has been chosen */
export function Halves<T extends string>({ of, now, pick, label }: { of: [T, ComponentChildren][]; now: T; pick: (v: T) => void; label: string }) { return <div class="hv" role="radiogroup" aria-label={label}>{of.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={now === v} onClick={() => { if (v !== now) { play("switch"); pick(v); } }}>{t}</button>)}</div>; }
/** a drop that sits on one side or the other */
export function Flip({ on, set, children, sub }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren; sub?: string }) { return <button type="button" class="fp" role="switch" aria-checked={on} onClick={() => { play("switch"); set(!on); }}><span>{children}{sub && <small>{sub}</small>}</span><i aria-hidden="true"><b /></i></button>; }
