"use client";

import { useSyncExternalStore } from "react";
import { clearLove, readLove, type Love } from "../lib/lovelink";

/* A note or a print order that came inside the link this was opened with.
   The lock screen shows it first; the OS puts it where it belongs once she is in. */
let got: Love | null = null;
let looked = false;
const subs = new Set<() => void>();
const look = () => {
  const l = readLove();
  if (!l) return;
  got = l;
  clearLove();
  subs.forEach((f) => f());
};
const sub = (f: () => void) => {
  if (!looked) {
    looked = true;
    look();
    window.addEventListener("hashchange", look);
  }
  subs.add(f);
  return () => void subs.delete(f);
};
export const useIncoming = () => useSyncExternalStore(sub, () => got, () => null);
export const takeIncoming = () => {
  const l = got;
  got = null;
  subs.forEach((f) => f());
  return l;
};
