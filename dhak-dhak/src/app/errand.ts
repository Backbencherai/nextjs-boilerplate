import { signal } from "@preact/signals";

/* A link can bring something along: her pulse, a name for the back of the heart, a wish to make one's own. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; torn?: boolean; run?: () => void };
export const job = signal<Errand | null>(null);
export const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch { /* a page inside a page */ } };
