import { computed, signal } from "@preact/signals";
import { load, save } from "../lib/store";

/** what lies open on top of the picture */
export type Page = { id: "photos"; n?: number; /** all of them at once */ all?: boolean } | { id: "letters"; n?: number } | { id: "deed" } | { id: "booth"; /** one that has just been taken somewhere else */ shot?: string } | { id: "prints"; photo?: string; /** straight to the orders */ orders?: boolean } | { id: "scope"; code?: string } | { id: "moon"; /** something that came with a link */ code?: string } | { id: "real"; code?: string } | { id: "yours" } | { id: "menu" };
export type Mode = "first" | "open" | "fly" | "home";

export const mode = signal<Mode>("first");
export const page = signal<Page | null>(null);
export const quiet = signal(load("darpan-quiet", false));
/** the phone may tremble a little */
export const shiver = signal(load("darpan-shiver", true));
/** less movement: from the phone's own settings, or because she wants it */
export const calm = signal(load("darpan-calm", matchMedia("(prefers-reduced-motion: reduce)").matches));
export const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const device = mouse ? "computer" : Math.min(screen.width, screen.height) >= 700 ? "tablet" : "phone";
export const tall = signal(innerWidth / innerHeight < .9);
export const wide = computed(() => !tall.value);
addEventListener("resize", () => { const t = innerWidth / innerHeight < .9; if (t !== tall.value) tall.value = t; });
quiet.subscribe((v) => save("darpan-quiet", v)); shiver.subscribe((v) => save("darpan-shiver", v));
calm.subscribe((v) => { save("darpan-calm", v); document.documentElement.classList.toggle("calm", v); });

/* Every page that opens is a step in the browser's history, so the back button of the phone always goes one step back. */
const steps: (Page | null)[] = [];
export function go(p: Page) { steps.push(page.value); try { history.pushState({ darpan: steps.length }, ""); } catch { /* a page inside a page */ } page.value = p; }
/** the same step, another page */
export function swap(p: Page) { page.value = p; }
export function back() { if (!steps.length) { page.value = null; return; } const want = steps.length; try { history.back(); } catch { /* then without */ } setTimeout(() => { if (steps.length === want) page.value = steps.pop()!; }, 260); }
addEventListener("popstate", () => { if (steps.length) page.value = steps.pop()!; });

export const toast = signal<{ text: string; id: number } | null>(null);
let gone = 0;
export function say(text: string) { toast.value = { text, id: Date.now() }; clearTimeout(gone); gone = window.setTimeout(() => (toast.value = null), 2800); }
