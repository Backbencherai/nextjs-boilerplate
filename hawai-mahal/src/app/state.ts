import { computed, signal } from "@preact/signals";
import { load, save } from "../lib/store";
import type { Sent } from "../pages/beat/send";

/** what lies open on top of the picture */
export type Page = { id: "beat"; /** a pulse that somebody sent */ got?: Sent } | { id: "words"; n?: number } | { id: "letters"; n?: number } | { id: "sign" } | { id: "booth" } | { id: "prints"; photo?: string; /** straight to the orders */ orders?: boolean } | { id: "yours" } | { id: "menu" };
export type Mode = "first" | "burst" | "film" | "last" | "home";

export const mode = signal<Mode>("first");
export const page = signal<Page | null>(null);
export const quiet = signal(load("dd-quiet", false));
/** the phone may tremble with every beat */
export const shiver = signal(load("dd-shiver", true));
/** less movement: from the phone's own settings, or because she wants it */
export const calm = signal(load("dd-calm", matchMedia("(prefers-reduced-motion: reduce)").matches));
export const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const device = mouse ? "computer" : "phone";
export const tall = signal(innerWidth / innerHeight < .9);
export const wide = computed(() => !tall.value);
addEventListener("resize", () => { const t = innerWidth / innerHeight < .9; if (t !== tall.value) tall.value = t; });
quiet.subscribe((v) => save("dd-quiet", v)); shiver.subscribe((v) => save("dd-shiver", v));
calm.subscribe((v) => { save("dd-calm", v); document.documentElement.classList.toggle("calm", v); });

/* Every page that opens is a step in the browser's history, so the back button of the phone always goes one step back. */
const steps: (Page | null)[] = [];
export function go(p: Page) { steps.push(page.value); try { history.pushState({ dd: steps.length }, ""); } catch { /* a page inside a page */ } page.value = p; }
/** the same step, another page */
export function swap(p: Page) { page.value = p; }
export function back() { if (!steps.length) { page.value = null; return; } const want = steps.length; try { history.back(); } catch { /* then without */ } setTimeout(() => { if (steps.length === want) page.value = steps.pop()!; }, 260); }
addEventListener("popstate", () => { if (steps.length) page.value = steps.pop()!; });

export const toast = signal<{ text: string; id: number } | null>(null);
let gone = 0;
export function say(text: string) { toast.value = { text, id: Date.now() }; clearTimeout(gone); gone = window.setTimeout(() => (toast.value = null), 2800); }
