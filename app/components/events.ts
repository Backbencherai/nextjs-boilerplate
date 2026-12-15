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
