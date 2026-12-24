import { computed, signal } from "@preact/signals";
import { order, type WorldId } from "../content";
import { load, save } from "../lib/store";

/** pages that lie on a world like ground */
export type Page =
  | { id: "sun" } | { id: "garba" } | { id: "moments"; photo?: string } | { id: "earth" } | { id: "moon" } | { id: "rings" } | { id: "letters"; n?: number } | { id: "laws" } | { id: "yours" }
  | { id: "stars" } | { id: "prints"; photo?: string; orders?: boolean } | { id: "letter" } | { id: "menu" } | { id: "settings" };
/** where one is: over all worlds, at one of them, or standing on it */
export type Nav = { at: WorldId | null; page: Page | null };

export const mode = signal<"first" | "film" | "home">("first");
export const nav = signal<Nav>({ at: null, page: null });
export const at = computed(() => nav.value.at);
export const page = computed(() => nav.value.page);

export const quiet = signal(load("dv-quiet", false));
/** less movement: from the phone's own settings, or because she wants it */
export const calm = signal(load("dv-calm", matchMedia("(prefers-reduced-motion: reduce)").matches));
/** a hand on a mouse gets other hints than a finger */
export const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const device = mouse ? "computer" : "phone";
export const tall = signal(innerWidth / innerHeight < .9);
addEventListener("resize", () => { const t = innerWidth / innerHeight < .9; if (t !== tall.value) tall.value = t; });
quiet.subscribe((v) => save("dv-quiet", v));
calm.subscribe((v) => { save("dv-calm", v); document.documentElement.classList.toggle("calm", v); });

/* Every step away from the overview is a step in the browser's history, so the back button of the phone always goes one step back. */
const steps: Nav[] = [];
export function go(n: Partial<Nav>) { const to = { ...nav.value, ...n }; steps.push(nav.value); try { history.pushState({ dv: steps.length }, ""); } catch { /* a page inside a page */ } nav.value = to; }
/** the same step, another place */
export function swap(n: Partial<Nav>) { nav.value = { ...nav.value, ...n }; }
export function back() { if (!steps.length) return; const want = steps.length; try { history.back(); } catch { /* then without */ } setTimeout(() => { if (steps.length === want) nav.value = steps.pop()!; }, 260); }
addEventListener("popstate", () => { if (steps.length) nav.value = steps.pop()!; });
/** all the way out */
export function out() { const n = steps.length; if (!n) return; const first = steps[0]; steps.length = 0; try { history.go(-n); } catch { /* fine */ } nav.value = first; }
/** to a world: from above it is one step deeper, from another world it is the same step */
export const visit = (id: WorldId | null) => { if (nav.value.page) swap({ page: null }); if (id === nav.value.at) return; if (id === null) out(); else if (nav.value.at === null) go({ at: id }); else swap({ at: id }); };
export const next = (d: number) => { const i = nav.value.at ? order.indexOf(nav.value.at) : d > 0 ? -1 : 0; visit(order[(i + d + order.length) % order.length]); };

export const toast = signal<{ text: string; id: number } | null>(null);
let gone = 0;
export function say(text: string) { toast.value = { text, id: Date.now() }; clearTimeout(gone); gone = window.setTimeout(() => (toast.value = null), 2600); }
