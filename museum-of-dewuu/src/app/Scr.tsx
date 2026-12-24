import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { I } from "./icons";
import { play } from "./sound";
import { close } from "./state";

/** a room of the leaflet that fills the whole screen; the back button of the phone closes it */
export function Scr({ title, tone = "", bare, side, children }: { title: string; tone?: string; bare?: boolean; side?: ComponentChildren; children: ComponentChildren }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    el.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !el.current) return;
      const all = [...el.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, textarea, select, [tabindex='0']")].filter((q) => q.offsetParent); if (!all.length) return;
      const a = all[0], b = all[all.length - 1], on = document.activeElement;
      if (e.shiftKey && (on === a || on === el.current)) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && on === b) { e.preventDefault(); a.focus(); }
    };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); was?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div class={`scr ${tone}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={el}>
      <header class="scr-h"><button class="round" type="button" aria-label="Close" onClick={() => { play("tap"); close(); }}><I n="close" /></button>{!bare && <h1>{title}</h1>}<span class="scr-s">{side}</span></header>
      <div class="scr-b">{children}</div>
    </div>
  );
}
