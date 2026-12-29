import { signal } from "@preact/signals";
import { lighter } from "../engine/light";
import { room } from "../lib/store";

/* What a real phone does while somebody looks at a drop: it falls asleep, it takes a call,
   and sometimes it takes the memory of the graphics chip away. */

let lock: WakeLockSentinel | null = null, asking = false, want = false;
async function ask() {
  if (!want || lock || asking || document.hidden || !("wakeLock" in navigator)) return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request("screen"); lock = l;
    l.addEventListener("release", () => { if (lock === l) lock = null; });
  } catch { /* the battery is nearly empty */ }
  asking = false;
  if (!want) awake(false);
}
/** the film plays by itself for some minutes; the screen stays on until it is over */
export function awake(on: boolean) {
  want = on;
  if (on) void ask(); else { void lock?.release().catch(() => {}); lock = null; }
}

/** calls f(true) when she looks at something else, f(false) when she is back */
export function whenAway(f: (away: boolean) => void) {
  document.addEventListener("visibilitychange", () => { f(document.hidden); void ask(); });
}

/* Things to remember until this tab is closed. */
const key = (k: string) => `darpan-${room}${k}`;
function get<T>(k: string): T | null { try { return JSON.parse(sessionStorage.getItem(key(k)) ?? "null") as T | null; } catch { return null; } }
function set(k: string, v: unknown) { try { if (v === null) sessionStorage.removeItem(key(k)); else sessionStorage.setItem(key(k), JSON.stringify(v)); } catch { /* storage is off */ } }

/** a private window or a locked frame forgets everything at once */
export const remembers = (() => { set("here", 1); const ok = get("here") === 1; set("here", null); return ok; })();

export type Place = { pos: number; at: number };
/** the picture is gone: the page has to be opened again */
export const lost = signal(false);

/** where she stood when the picture got lost, if that was a moment ago */
export function stoodAt(): Place | null { const p = get<Place>("place"); set("place", null); return p && Date.now() - p.at < 3600e3 ? p : null; }
/** open it again, at this place. pos: how far she was, -1: at home, null: nothing has begun yet */
export function reopen(pos: number | null) { set("place", pos === null ? null : { pos, at: Date.now() }); location.reload(); }
/** the picture got lost again and again: this phone cannot carry it */
export function tooHeavy() { return (get<number[]>("lost") ?? []).filter((t) => Date.now() - t < 180e3).length > 2; }

/** back: called as soon as she looks at the page again */
export function watch(canvas: HTMLCanvasElement, back: () => void) {
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); if (lost.value) return;
    lost.value = true; lighter(); set("lost", [...(get<number[]>("lost") ?? []), Date.now()].slice(-4));
    const go = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", go); back(); };
    document.addEventListener("visibilitychange", go); setTimeout(go, 600);
  });
}
