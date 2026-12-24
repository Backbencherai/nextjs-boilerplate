import { signal } from "@preact/signals";
import { load, save } from "../lib/store";

export type Screen =
  | { id: "work"; photo: string }
  | { id: "case"; n: number }
  /** the shop, with a picture already chosen; or straight to the orders */
  | { id: "shop"; photo?: string; orders?: boolean }
  | { id: "deed" } | { id: "studio" } | { id: "guide" } | { id: "archive" } | { id: "make" } | { id: "settings" };

/** where the evening is: in front of the door, inside, or outside again with the map */
export const mode = signal<"ticket" | "show" | "home">("ticket");
export const screen = signal<Screen | null>(null);
export const quiet = signal(load("mu-quiet", false));
/** less movement: from the phone's own settings, or because she wants it */
export const calm = signal(load("mu-calm", matchMedia("(prefers-reduced-motion: reduce)").matches));
/** a computer with a mouse: then the hints do not speak of fingers */
export const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const device = mouse ? "computer" : "phone";
export const tall = signal(innerWidth / innerHeight < 0.85);
addEventListener("resize", () => { const t = innerWidth / innerHeight < 0.85; if (t !== tall.value) tall.value = t; });

/** glass cases that are already broken */
export const broken = signal<number[]>(load("mu-broken", []));
broken.subscribe((v) => save("mu-broken", v));

quiet.subscribe((v) => save("mu-quiet", v));
calm.subscribe((v) => { save("mu-calm", v); document.documentElement.classList.toggle("calm", v); });

/* Every screen is a step in the browser's history, so the back button of the phone closes it. */
let depth = 0;
export function open(s: Screen) {
  if (screen.value) { history.replaceState({ mu: depth }, ""); screen.value = s; return; }
  depth++; history.pushState({ mu: depth }, ""); screen.value = s;
}
export function close() { if (screen.value) history.back(); }
addEventListener("popstate", () => { if (screen.value) { screen.value = null; depth = Math.max(0, depth - 1); } });

export const toast = signal<{ text: string; id: number } | null>(null);
let gone = 0;
export function say(text: string) { toast.value = { text, id: Date.now() }; clearTimeout(gone); gone = window.setTimeout(() => (toast.value = null), 2600); }
