import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { balloonUrl, houseUrl, strip } from "../app/camera";
import { change, covered, flat, home, setShow, type Show } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back } from "../app/state";
import { url } from "../engine/assets";

/* A room of the palace: an arcade with the real sky behind it, a painted wall below, and an enamel plate at the door. */
export const HUE = { pink: "#f29b8a", sky: "#8fc7e8", sand: "#efdcb1", blue: "#7ca9e9", teal: "#48b0ac", gold: "#f5b666", white: "#ece9e3" };
export type Hue = keyof typeof HUE;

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
const mood = () => home.value?.mood() ?? "day";
/** how the sky looks right now, as a picture */
export const skyNow = () => strip(mood());
export function Head({ name, side }: { name: string; side?: ComponentChildren }) {
  return <header class="rm-h"><button type="button" class="rd" aria-label="Back to the palace" onClick={() => { play("tap"); back(); }}><I n="prev" /></button><h1 class="en">{name}</h1><span class="rm-r">{side}</span></header>;
}
/** a page of its own that covers everything */
export function Room({ name, hue, side, children, foot, class: cls = "" }: { name: string; hue: Hue; side?: ComponentChildren; children: ComponentChildren; /** what always stays in reach, below */ foot?: ComponentChildren; class?: string }) {
  const el = useDialog<HTMLElement>(), art = useArt({ "--ar": () => url(`/art/arcade-${hue}.webp`), "--pl": () => url("/art/plaster.webp"), "--sky": skyNow }, hue), one = useMemo(() => [["#F7468A", 12, 0], ["#FFAA1F", 46, 5], ["#E4173A", 78, 11]] as const, []);
  useEffect(() => { const t = setTimeout(() => (covered.value = true), 420); return () => { clearTimeout(t); covered.value = false; }; }, []);
  return <section class={`rm ${foot ? "two " : ""}${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el} style={{ "--w": HUE[hue], ...art }}>
    <div class="rm-g"><div class="rm-a" aria-hidden="true"><div>{one.map(([c, x, d]) => <Balloon key={c} c={c} h={170} style={{ left: `${x}%`, animationDelay: `${-d}s` }} />)}</div></div><Head name={name} side={side} /><div class="rm-b">{children}</div></div>{foot && <footer class="rm-f">{foot}</footer>}</section>;
}
/** a page with a window: up there the real palace or a real balloon, and everything else on the wall below it */
export function Window({ name, hue, side, children, over, class: cls = "", make, cut }: { /** the picture outside is a completely different one: a cloud passes in between */ cut?: boolean; name: string; hue: Hue; side?: ComponentChildren; children: ComponentChildren; /** what lies in front of the sky */ over?: ComponentChildren; class?: string; /** what is drawn into the window; look: the free part of the screen in pixels from the top, the bottom, the left and the right */ make: () => { show: Show; look: (free: [number, number, number, number]) => void; end?: () => void } | null }) {
  const el = useDialog<HTMLElement>(), box = useRef<HTMLDivElement>(null), art = useArt({ "--ar": () => url(`/art/arcade-${hue}.webp`), "--pl": () => url("/art/plaster.webp"), "--sky": skyNow }, hue);
  useLayoutEffect(() => {
    const m = make(); if (!m) return; const look = () => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 8) m.look([r.top, innerHeight - r.bottom, r.left, innerWidth - r.right]); }; look(); const o = new ResizeObserver(look); o.observe(box.current!); o.observe(el.current!); addEventListener("resize", look); let on = true;
    // without depth nobody draws, but the page still needs its clock
    if (flat.value) { let last = performance.now(), T = 1; const tick = (now: number) => { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(.08, Math.max(0, (now - last) / 1000)); last = now; if (!document.hidden) m.show((T += dt), dt); }; requestAnimationFrame(tick); } else if (cut) void change(() => { if (on) setShow(m.show, m.end); else m.end?.(); }, .16, .45); else setShow(m.show, m.end);
    return () => { on = false; o.disconnect(); removeEventListener("resize", look); if (flat.value) m.end?.(); else if (cut) void change(() => setShow(null), .14, .45); else setShow(null); };
  }, []);
  return <section class={`wn ${flat.value ? "flat " : ""}${cls}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} ref={el} style={{ "--w": HUE[hue], ...art }}><Head name={name} side={side} /><div class="wn-o" ref={box}>{over}</div><div class="wn-p"><div class="wn-i">{children}</div></div></section>;
}
/** one real balloon, photographed by the camera of the flight */
export function Balloon({ c, h = 300, class: cls = "", style }: { c: string; h?: number; class?: string; style?: Record<string, string | number> }) {
  const [u, set] = useState<string | null>(null); useEffect(() => { let here = true; void balloonUrl(c, h).then((q) => here && set(q)); return () => { here = false; }; }, [c, h]);
  return u === "" ? <svg class={`ba ${cls}`} style={style} viewBox="0 0 80 100" aria-hidden="true"><path d="M40 4c20 0 32 15 32 34 0 22-18 42-29 50l4 7H33l4-7C26 80 8 60 8 38 8 19 20 4 40 4z" fill={c} /><ellipse cx="27" cy="26" rx="7" ry="11" fill="#fff" fill-opacity=".5" transform="rotate(24 27 26)" /></svg> : <img class={`ba ${cls}${u ? " on" : ""}`} style={style} src={u || undefined} alt="" width={h * .8} height={h} draggable={false} />;
}
/** a stamp with our palace on it */
export function Stamp({ class: cls = "" }: { class?: string }) {
  const [u, set] = useState(""); useEffect(() => { let here = true; void houseUrl().then((q) => here && set(q)); return () => { here = false; }; }, []);
  const d = useMemo(() => { const w = 66, h = 82, n = 12, m = 15, r = 1.75, x = w / n, y = h / m; let s = "M0 0"; for (let i = 0; i < n; i++) s += `H${(i + .5) * x - r}a${r} ${r} 0 0 0 ${2 * r} 0`; s += `H${w}`; for (let i = 0; i < m; i++) s += `V${(i + .5) * y - r}a${r} ${r} 0 0 0 0 ${2 * r}`; s += `V${h}`; for (let i = 0; i < n; i++) s += `H${w - (i + .5) * x + r}a${r} ${r} 0 0 0 ${-2 * r} 0`; s += "H0"; for (let i = 0; i < m; i++) s += `V${h - (i + .5) * y + r}a${r} ${r} 0 0 0 0 ${-2 * r}`; return `${s}z`; }, []);
  return <svg class={`stp ${cls}`} viewBox="-1 -1 68 85" aria-hidden="true"><path d={d} fill="#fffdf6" /><rect x="5" y="5" width="56" height="72" fill="#7fc6f0" /><path d="M5 60c10-7 17-3 24-5s14-6 32-1v23H5z" fill="#d8eefb" />{u ? <image href={u} x="18.500" y="7" width="29" height="56" /> : <path d="M33 14c-8-9-22 1-12 13l12 13 12-13c10-12-4-22-12-13z" fill="#e4173a" />}<rect x="5" y="65" width="56" height="12" fill="#123a93" /><text x="33" y="73.600" text-anchor="middle" font-family="Yatra" font-size="7.600" fill="#fff8e6">हवाई डाक</text></svg>;
}
