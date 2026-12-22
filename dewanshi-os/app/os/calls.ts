"use client";

import { useSyncExternalStore } from "react";
import { load, save } from "../lib/store";

/* One call at a time. The call screen, the island and the Phone app all read this. */

export type Phase = "off" | "in" | "out" | "on" | "end";
/** how the last one ended */
export type End = "talked" | "declined" | "missed" | "cancelled";
export type CallState = { phase: Phase; small: boolean; since: number; secs: number; end: End };
export type Log = { t: number; kind: "in" | "out" | "missed"; secs: number };

let st: CallState = { phase: "off", small: false, since: 0, secs: 0, end: "talked" };
let dir: "in" | "out" = "in";
const subs = new Set<() => void>();
const set = (p: Partial<CallState>) => {
  st = { ...st, ...p };
  subs.forEach((f) => f());
};
const sub = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useCall = () => useSyncExternalStore(sub, () => st, () => st);
export const callNow = () => st;

export const calls = () => load<Log[]>("dos-calls", []);
const log = (l: Log) => save("dos-calls", [l, ...calls()].slice(0, 30));

export function callHer() {
  if (st.phase !== "off") return;
  dir = "in";
  set({ phase: "in", small: false, secs: 0 });
}
export function callHim() {
  if (st.phase !== "off") return set({ small: false });
  dir = "out";
  set({ phase: "out", small: false, secs: 0 });
}
export function pickUp() {
  if (st.phase === "in" || st.phase === "out") set({ phase: "on", since: Date.now() });
}
export const shrink = (small: boolean) => set({ small });
/** hang up or decline; `rang` when nobody picked up in time */
export function hangUp(rang?: "rang") {
  if (st.phase === "off" || st.phase === "end") return;
  const secs = st.phase === "on" ? Math.round((Date.now() - st.since) / 1000) : 0;
  const end: End = st.phase === "on" ? "talked" : st.phase === "out" ? "cancelled" : rang ? "missed" : "declined";
  log({ t: Date.now(), kind: st.phase === "in" ? "missed" : dir, secs });
  set({ phase: "end", small: false, secs, end });
  window.setTimeout(() => set({ phase: "off" }), 1300);
}
export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
