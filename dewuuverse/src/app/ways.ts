import { effect, untracked } from "@preact/signals";
import type { WorldId } from "../content";
import { change, covered, flat, home, landing, noise, roof, stage, type Place } from "./director";
import { play } from "./sound";
import { calm, go, mode, nav, type Nav } from "./state";
import { buzz } from "../lib/haptic";
import { guest } from "../pages/yours/become";
import { Dance } from "../places/dance";
import { Hall } from "../places/hall";
import { Read } from "../places/read";
import { RoofTop } from "../places/rooftop";

/* Turns "where she wants to be" into flights: from above to a world, down to it, and into the places that are worlds of their own. */
let hall: Hall | null = null, top: RoofTop | null = null, dance: Dance | null = null, read: Read | null = null, was: Nav = { at: null, page: null };
export const theHall = () => (hall ??= new Hall(stage, noise)), theRoof = () => (top ??= new RoofTop(stage, roof, landing)), theDance = () => (dance ??= new Dance(stage, home.value!)), theRing = () => (read ??= new Read(home.value!));
/** places one can stand in instead of looking at a world from above */
const inside = (n: Nav): Place | null => (n.page?.id === "moments" ? theHall() : n.page?.id === "earth" || n.page?.id === "stars" ? theRoof() : null);
const how = (n: Nav) => (!n.at ? "above" : !n.page || ["menu", "settings"].includes(n.page.id) ? "near" : ["sun", "garba", "rings"].includes(n.page.id) ? "close" : "page");

/** the button at a world, or a finger on it */
export function enter(id: WorldId) {
  if (guest && id === "earth") { home.value?.blink(); play("heart", 1.1); setTimeout(() => play("heart", 1), 1260); if (!calm.value) buzz([18, 90, 14, 1040, 18, 90, 14]); return; }
  go({ page: { id } as never });
}
export function follow() {
  if (import.meta.env.DEV) Object.assign((window as never as { __dv: object }).__dv, { hall: theHall, top: theRoof, dance: theDance, ring: theRing });
  effect(() => { const h = home.value; if (h) h.slow = calm.value; });
  effect(() => { const n = nav.value; if (mode.value !== "home" || flat.value) { was = { at: null, page: null }; return; } untracked(() => { const b = was; was = n; void turn(n, b); }); });
}
let place: Place | null = null;
async function turn(n: Nav, b: Nav) {
  const h = home.value; if (!h) return; const p = inside(n), to = how(n), id = n.at as WorldId | null; covered.value = false;
  if (p !== place) {
    place = p; if (p) { play("fly", 1.1); void p.ready; if (!calm.value) h.go(id, "in", 1.5); await change(p, { out: calm.value ? .3 : 1.1, in: .7, between: () => p.ready }); }
    else { play("fly", .9); await change(null, { out: .4, in: .8, between: () => { h.put(b.at ?? id, "in"); if (calm.value) h.put(id, to); else h.go(id, to, 2); } }); }
  } else if (p) p.turn?.(n); else {
    if (id !== b.at) play("fly", id && b.at ? .8 : 1); if (calm.value && (id !== b.at)) await change(null, { out: .25, in: .35, between: () => h.put(id, to) }); else h.go(id, to);
  }
  theDance.call(null); dance!.on(n.page?.id === "garba"); if (read || n.page?.id === "rings") theRing().on(n.page?.id === "rings");
}
