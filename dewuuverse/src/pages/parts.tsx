import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { I } from "../app/icons";
import { covered, flat, home } from "../app/director";
import { back, nav } from "../app/state";
import { Ball } from "../places/Flat";
import { play } from "../app/sound";

/** the line at the top of a place: the way back with its name, and maybe something to do */
export function Top({ name, children }: { name: string; children?: ComponentChildren }) {
  return <header class="tp"><h1 class="sr">{name}</h1><button type="button" class="pill" aria-label={`Leave ${name}`} onClick={() => { play("tap"); back(); }}><I n="prev" /><span>{name}</span></button><span class="tp-s">{children}</span></header>;
}
/** Tells the camera where the words begin when the longest of these sentences is on the screen, so that nothing in the sky ever comes down to them. */
export function useWords(texts: string[]) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!, h = home.value; if (!h) return; let key = "", most = 0;
    const look = () => {
      const line = el.querySelector<HTMLElement>(".sun-r"); if (!line) return; const top = el.offsetTop, now = line.offsetHeight, k = `${innerWidth}x${innerHeight}`;
      if (k !== key) { key = k; most = 0; const q = line.cloneNode() as HTMLElement; q.style.cssText = "position:absolute;visibility:hidden;animation:none;left:22px;right:22px"; q.removeAttribute("aria-live"); el.append(q); for (const t of texts) { q.textContent = t; most = Math.max(most, q.offsetHeight); } q.remove(); }
      h.floor = top + now - most;
    };
    look(); const o = new ResizeObserver(look); o.observe(el); o.observe(el.parentElement!); void document.fonts?.ready.then(() => { key = ""; look(); }); return () => { o.disconnect(); h.floor = 0; };
  }, []);
  return box;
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
/** the ground of a world: a page whose upper edge is the horizon, with the world itself above it */
export function Ground({ name, tone, low, children, side }: { name: string; tone: string; /** how much of the world stays free above it */ low?: boolean; children: ComponentChildren; side?: ComponentChildren }) {
  const el = useDialog<HTMLElement>();
  useEffect(() => {
    const e = el.current!; let was = false; const look = () => { const wide = matchMedia("(min-width: 900px) and (min-height: 560px)").matches, g = e.querySelector(".gr-g")!.getBoundingClientRect(), all = !wide && g.top <= 2; if (all !== was) { was = all; covered.value = all; } e.classList.toggle("deep", wide ? e.querySelector(".gr-g")!.scrollTop > 6 : g.top < 70); };
    e.addEventListener("scroll", look, { passive: true, capture: true }); const t = setTimeout(look, 900); return () => { clearTimeout(t); e.removeEventListener("scroll", look, { capture: true }); covered.value = false; };
  }, []);
  return <section class={`gr ${tone}${low ? " low" : ""}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el}><Top name={name}>{side}</Top>{flat.value && nav.value.at && <Ball id={nav.value.at} big />}<div class="gr-g"><div class="gr-b">{children}</div></div></section>;
}
