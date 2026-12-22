import { Flower } from "./engine";

export { Flower };
export { TOTAL } from "./words";

/* There is one flower. Whoever needs it borrows the canvas and gives it back;
   the last one to ask holds it, and the one before gets it back afterwards. */

type Host = { el: HTMLElement; wake: (f: Flower) => void | (() => void); sleep?: void | (() => void) };
let flower: Flower | null = null;
const hosts: Host[] = [];
let ro: ResizeObserver | null = null;

export function getFlower(): Flower | null {
  if (flower) return flower.ok ? flower : null;
  if (typeof window === "undefined") return null;
  const f = getComputedStyle(document.documentElement).getPropertyValue("--f-ui").trim();
  flower = new Flower(`${f ? f + ", " : ""}system-ui, "Noto Sans", sans-serif`);
  // lets the tests look at single frames; not part of the built site
  if (process.env.NODE_ENV !== "production") (window as unknown as { __flower?: Flower }).__flower = flower;
  return flower.ok ? flower : null;
}

function seat(h: Host) {
  const f = getFlower();
  if (!f) return;
  h.el.appendChild(f.canvas);
  ro?.disconnect();
  ro = new ResizeObserver(() => f.resize(h.el.clientWidth, h.el.clientHeight));
  ro.observe(h.el);
  f.resize(h.el.clientWidth, h.el.clientHeight);
  h.sleep = h.wake(f);
}

/** put the flower inside `el`. Returns how to give it back. */
export function borrow(el: HTMLElement, wake: Host["wake"]) {
  const h: Host = { el, wake };
  const was = hosts[hosts.length - 1];
  was?.sleep?.();
  if (was) was.sleep = undefined;
  hosts.push(h);
  seat(h);
  return () => {
    const i = hosts.indexOf(h);
    if (i < 0) return;
    const top = i === hosts.length - 1;
    hosts.splice(i, 1);
    if (!top) return;
    h.sleep?.();
    const next = hosts[hosts.length - 1];
    if (next) seat(next);
    else {
      flower?.stop();
      ro?.disconnect();
      if (flower && flower.canvas.parentElement === el) el.removeChild(flower.canvas);
    }
  };
}
