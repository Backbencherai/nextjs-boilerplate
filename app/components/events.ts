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
