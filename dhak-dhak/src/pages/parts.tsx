import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { change, covered, flat, setShow, type Show } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back } from "../app/state";
import type { Place } from "../home/gallery";

/** the line at the top of a page: the way back with its name, and maybe something to do */
export function Top({ name, children }: { name: string; children?: ComponentChildren }) {
  return <header class="tp"><h1 class="sr">{name}</h1><button type="button" class="tp-b" aria-label={`Leave ${name}`} onClick={() => { play("tap"); back(); }}><I n="prev" /><span>{name}</span></button><span class="tp-s">{children}</span></header>;
}
/** keeps the focus inside, Escape goes back */
export function useDialog<T extends HTMLElement>() {
  const el = useRef<T>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null; el.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; if (e.key === "Escape") { e.preventDefault(); back(); return; } if (e.key !== "Tab" || !el.current) return;
      const all = [...el.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, textarea, select, [tabindex='0']")].filter((q) => q.offsetParent); if (!all.length) return; const a = all[0], b = all[all.length - 1], on = document.activeElement;
      if (e.shiftKey && (on === a || on === el.current)) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && on === b) { e.preventDefault(); a.focus(); }
    };
    addEventListener("keydown", key); return () => { removeEventListener("keydown", key); was?.focus?.({ preventScroll: true }); };
  }, []);
  return el;
}
/** what is drawn while this page is open; end: puts everything back */
export function useShow(make: () => { show: Show; end?: () => void } | null) {
  useEffect(() => {
    // without depth nobody draws, but the page still needs its clock
    if (flat.value) { const m = make(); if (!m) return; let on = true, last = performance.now(), T = 1; const tick = (now: number) => { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(.08, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) m.show((T += dt), dt); }; requestAnimationFrame(tick); return () => { on = false; m.end?.(); }; }
    let gone = false; void change(() => { const m = gone ? null : make(); if (m) setShow(m.show, m.end); }, .22, .5); return () => { gone = true; void change(() => setShow(null), .2, .5); }; }, []);
}
/** a page with something real in it: the picture has its own place, and everything else stands next to it */
export function Live({ name, side, room, children, over, class: cls = "" }: { name: string; side?: ComponentChildren; /** where on the page the picture is */ room: Place; children: ComponentChildren; /** what lies in the place of the picture */ over?: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>(), box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const look = () => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 8) Object.assign(room, { x: r.left, y: r.top, w: r.width, h: r.height }); }; look(); const o = new ResizeObserver(look); o.observe(box.current!); o.observe(el.current!); addEventListener("resize", look); return () => { o.disconnect(); removeEventListener("resize", look); }; }, []);
  return <section class={`lv ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Top name={name}>{side}</Top><div class="lv-p" ref={box}>{over}</div><div class="lv-c"><div class="lv-i">{children}</div></div></section>;
}
/** a page of its own that covers everything */
export function Sheet({ name, side, children, class: cls = "" }: { name: string; side?: ComponentChildren; children: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>(); useEffect(() => { const t = setTimeout(() => (covered.value = true), 420); return () => { clearTimeout(t); covered.value = false; }; }, []);
  return <section class={`sh ${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Top name={name}>{side}</Top><div class="sh-g"><div class="sh-b">{children}</div></div></section>;
}
