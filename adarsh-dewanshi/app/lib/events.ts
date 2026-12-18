// Tiny event bus shared by the sections.

type W = { __usOpen?: boolean; __usQuiet?: boolean };
const w = () => window as unknown as W;

/* ── entering the site (the loader's button) ── */
export const ENTER = "us:enter";
export const isEntered = () => typeof window !== "undefined" && w().__usOpen === true;
export const isQuiet = () => typeof window !== "undefined" && w().__usQuiet === true;
/** synchronous, so the tap's permission to play sound reaches the music player */
export function enter(quiet = false) {
  w().__usOpen = true;
  w().__usQuiet = quiet;
  window.dispatchEvent(new Event(ENTER));
}
export function onEnter(fn: () => void) {
  if (isEntered()) {
    fn();
    return () => {};
  }
  window.addEventListener(ENTER, fn, { once: true });
  return () => window.removeEventListener(ENTER, fn);
}

/* ── the loader has opened onto the hero ── */
export const REVEAL = "us:reveal";
type WR = { __usRevealed?: boolean };
export const isRevealed = () => typeof window !== "undefined" && (window as unknown as WR).__usRevealed === true;
export function reveal() {
  (window as unknown as WR).__usRevealed = true;
  document.documentElement.classList.remove("locked");
  document.documentElement.classList.add("revealed");
  lockScroll(false);
  window.dispatchEvent(new Event(REVEAL));
}
export function onReveal(fn: () => void) {
  if (isRevealed()) {
    fn();
    return () => {};
  }
  window.addEventListener(REVEAL, fn, { once: true });
  return () => window.removeEventListener(REVEAL, fn);
}

/* ── the lightbox ── */
export const LIGHTBOX = "us:lightbox";
export type LightboxDetail = { id: string; list?: string[] };
export function openPhoto(id: string, list?: string[]) {
  window.dispatchEvent(new CustomEvent<LightboxDetail>(LIGHTBOX, { detail: { id, list } }));
}

/* ── smooth scroll ── */
type Scroller = {
  scrollTo: (t: string | number | HTMLElement, o?: { duration?: number; immediate?: boolean; offset?: number }) => void;
  stop: () => void;
  start: () => void;
};
let scroller: Scroller | null = null;
export const setScroller = (s: Scroller | null) => {
  scroller = s;
};
export function scrollToTarget(t: string | number | HTMLElement, immediate = false) {
  if (scroller) scroller.scrollTo(t, { duration: 1.8, immediate });
  else if (typeof t === "number") window.scrollTo({ top: t, behavior: immediate ? "auto" : "smooth" });
  else (typeof t === "string" ? document.querySelector(t) : t)?.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
}
/** pauses the page (menu, lightbox); resuming waits until the loader has opened */
export const lockScroll = (on: boolean) => {
  if (on) scroller?.stop();
  else if (isRevealed()) scroller?.start();
};
