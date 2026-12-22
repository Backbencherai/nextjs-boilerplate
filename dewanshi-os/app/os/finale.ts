"use client";

import { useSyncExternalStore } from "react";

/* The ending plays over everything else. Software Update starts it, and can show it again:
   "install" is the first time, "again" the whole film once more, "sign" only the paper. */
export type Finale = "off" | "install" | "again" | "sign";

let now: Finale = "off";
const subs = new Set<() => void>();
const set = (f: Finale) => {
  now = f;
  subs.forEach((s) => s());
};
const sub = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const playFinale = (how: Exclude<Finale, "off">) => set(how);
export const endFinale = () => set("off");
export const useFinale = () => useSyncExternalStore(sub, () => now, () => "off" as Finale);
