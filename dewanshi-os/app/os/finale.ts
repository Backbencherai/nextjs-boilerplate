"use client";

import { useSyncExternalStore } from "react";
import type { Who } from "../lib/ink";
import { afterHash, arrive, holder, keepHolder, keepSigns, ourSigns, readSigns } from "../lib/paper";

/* The ending plays over everything else. Software Update starts it, and can show it again:
   "install" is the first time, "again" the whole film once more, "sign" only the paper. */
export type Finale = "off" | "install" | "again" | "sign";

type Came = { fresh: Who[]; owe: boolean };
const NOTHING: Came = { fresh: [], owe: false };

let now: Finale = "off";
let came = NOTHING;
/** goes up with every link, so a second one doesn't leave the first one's paper on the screen */
let turn = 0;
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
export const endFinale = () => {
  came = NOTHING;
  set("off");
};
export const useFinale = () => useSyncExternalStore(sub, () => now, () => "off" as Finale);
export const useTurn = () => useSyncExternalStore(sub, () => turn, () => 0);

/* A signature that came inside the link (#sign=…). It is kept on this phone, and the paper opens by itself. */
export const cameWith = () => came;
export function openPaper(): boolean {
  const code = afterHash(location.hash, "sign");
  if (code === null) return false;
  const got = readSigns(code);
  history.replaceState(history.state, "", location.pathname + location.search);
  if (!got) return false;
  const { signs, fresh, me, owe } = arrive(ourSigns(), got, holder());
  keepSigns(signs);
  if (me) keepHolder(me);
  came = { fresh, owe };
  turn++;
  playFinale("sign");
  return true;
}
