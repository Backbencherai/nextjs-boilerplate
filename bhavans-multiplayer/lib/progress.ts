"use client";
/* Today's Roam mission progress, kept on this device (resets each UTC day). */
import { utcDay, type Counter } from "./game/missions";

type Store = { day: string; c: Partial<Record<Counter, number>>; seen: string[] };
const KEY = "bhv:progress";
let cache: Store | null = null;
const listeners = new Set<() => void>();

function load(): Store {
  const day = utcDay(Date.now());
  if (cache && cache.day === day) return cache;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null") as Store | null;
    cache = s && s.day === day ? s : { day, c: {}, seen: [] };
  } catch {
    cache = { day, c: {}, seen: [] };
  }
  return cache;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((f) => f());
}
export function progress(k: Counter) {
  return load().c[k] ?? 0;
}
/** Add to a counter. With `once`, the same thing (a monument, a city…) only counts the first time today. */
export function bumpProgress(k: Counter, amount = 1, once?: string) {
  const s = load();
  if (once) {
    const tag = `${k}:${once}`;
    if (s.seen.includes(tag)) return;
    s.seen.push(tag);
  }
  s.c[k] = (s.c[k] ?? 0) + amount;
  save();
}
export function onProgress(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}
