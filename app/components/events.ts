// Tiny event bus so the opening tap can start the music, the flower and scrolling together.
export const OPEN_EVENT = "love:open";
export const isOpened = () => typeof window !== "undefined" && (window as unknown as { __loveOpened?: boolean }).__loveOpened === true;
export function openSite() {
  (window as unknown as { __loveOpened?: boolean }).__loveOpened = true;
  window.dispatchEvent(new Event(OPEN_EVENT)); // synchronous: keeps the tap's permission to play audio
}
export function onOpen(fn: () => void) {
  if (isOpened()) {
    fn();
    return () => {};
  }
  window.addEventListener(OPEN_EVENT, fn, { once: true });
  return () => window.removeEventListener(OPEN_EVENT, fn);
}

/* The opening film: the flower builds full-screen, then the site assembles around it.
   "film" locks the page while it plays; "built" hands the page over. */
export const FILM_EVENT = "love:film";
export const BUILT_EVENT = "love:built";
type W = { __loveBuilt?: boolean };
export const isBuilt = () => typeof window !== "undefined" && (window as unknown as W).__loveBuilt === true;
export function startFilm() {
  document.documentElement.classList.add("film");
  window.dispatchEvent(new Event(FILM_EVENT));
}
export function finishFilm() {
  (window as unknown as W).__loveBuilt = true;
  document.documentElement.classList.remove("film");
  window.dispatchEvent(new Event(BUILT_EVENT));
}
export function onFilm(fn: () => void) {
  window.addEventListener(FILM_EVENT, fn);
  return () => window.removeEventListener(FILM_EVENT, fn);
}
export const REPLAY_EVENT = "love:replay";
export const replayFilm = () => window.dispatchEvent(new Event(REPLAY_EVENT));

/** once: run a single time (immediately if the site was already built) */
export function onBuilt(fn: () => void, once = false) {
  if (once && isBuilt()) {
    fn();
    return () => {};
  }
  window.addEventListener(BUILT_EVENT, fn, { once });
  return () => window.removeEventListener(BUILT_EVENT, fn);
}

/* Shared smooth-scroll instance so navigation can glide between screens */
type Glider = { scrollTo: (target: string | number | HTMLElement, opts?: { duration?: number; offset?: number }) => void };
let glider: Glider | null = null;
export const setGlider = (g: Glider | null) => {
  glider = g;
};
export const glideTo = (target: string | HTMLElement) => {
  if (glider) glider.scrollTo(target, { duration: 1.6 });
  else (typeof target === "string" ? document.querySelector(target) : target)?.scrollIntoView({ behavior: "smooth" });
};
