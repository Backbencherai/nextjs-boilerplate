"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import { load, save } from "../lib/store";
import { setSfx } from "../lib/sfx";

/* ── the OS's state: what stage it is in, which apps are open, her settings ── */

export type AppId =
  | "messages"
  | "photos"
  | "camera"
  | "music"
  | "translate"
  | "notes"
  | "mail"
  | "wallet"
  | "games"
  | "health"
  | "weather"
  | "flowers"
  | "settings"
  | "update"
  | "trash"
  | "story"
  | "words"
  | "prints"
  | "phone"
  | "maker";
export type Params = Record<string, string | number | boolean | undefined>;
export type Win = { id: AppId; z: number; min: boolean; params?: Params; nonce: number };
export type Ping = { id: number; app: AppId; title: string; body: string; go?: { id: AppId; params?: Params } };
export type Prefs = { theme: "light" | "dark"; wallpaper: string; sounds: boolean; dnd: boolean };
export type Stage = "boot" | "lock" | "home";
export type Mode = "phone" | "desktop";

type State = {
  stage: Stage;
  wins: Win[];
  prefs: Prefs;
  opened: AppId[];
  update: "none" | "available" | "installed";
  pings: Ping[];
  quiet: boolean;
  z: number;
  nonce: number;
};

type Action =
  | { t: "hydrate"; prefs: Prefs; opened: AppId[]; update: State["update"] }
  | { t: "stage"; stage: Stage }
  | { t: "unlock"; quiet: boolean }
  | { t: "open"; id: AppId; params?: Params }
  | { t: "close"; id: AppId }
  | { t: "prune" }
  | { t: "min"; id: AppId; on: boolean }
  | { t: "focus"; id: AppId }
  | { t: "prefs"; p: Partial<Prefs> }
  | { t: "ping"; ping: Ping }
  | { t: "unping"; id: number }
  | { t: "update"; u: State["update"] }
  | { t: "restart" };

export const DEFAULT_PREFS: Prefs = { theme: "light", wallpaper: "flower", sounds: true, dnd: false };

const initial: State = { stage: "boot", wins: [], prefs: DEFAULT_PREFS, opened: [], update: "none", pings: [], quiet: false, z: 10, nonce: 0 };

function reduce(s: State, a: Action): State {
  switch (a.t) {
    case "hydrate":
      return { ...s, prefs: a.prefs, opened: a.opened, update: a.update };
    case "stage":
      return { ...s, stage: a.stage };
    case "unlock":
      return { ...s, stage: "home", quiet: a.quiet };
    case "open": {
      const z = s.z + 1;
      const opened = s.opened.includes(a.id) ? s.opened : [...s.opened, a.id];
      const had = s.wins.find((w) => w.id === a.id);
      if (had) {
        const wins = s.wins.map((w) => (w.id === a.id ? { ...w, z, min: false, params: a.params ?? w.params, nonce: a.params ? s.nonce + 1 : w.nonce } : w));
        return { ...s, wins, z, opened, nonce: s.nonce + 1 };
      }
      return { ...s, wins: [...s.wins, { id: a.id, z, min: false, params: a.params, nonce: s.nonce + 1 }], z, opened, nonce: s.nonce + 1 };
    }
    case "close":
      return { ...s, wins: s.wins.filter((w) => w.id !== a.id) };
    case "prune": {
      if (s.wins.length < 2) return s;
      const top = s.wins.reduce((a, b) => (b.z > a.z ? b : a));
      return { ...s, wins: [top] };
    }
    case "min":
      return { ...s, wins: s.wins.map((w) => (w.id === a.id ? { ...w, min: a.on } : w)) };
    case "focus": {
      const top = s.wins.reduce((m, w) => Math.max(m, w.z), 0);
      const me = s.wins.find((w) => w.id === a.id);
      if (!me || me.z === top) return s;
      const z = s.z + 1;
      return { ...s, z, wins: s.wins.map((w) => (w.id === a.id ? { ...w, z } : w)) };
    }
    case "prefs":
      return { ...s, prefs: { ...s.prefs, ...a.p } };
    case "ping":
      return { ...s, pings: [...s.pings.slice(-4), a.ping] };
    case "unping":
      return { ...s, pings: s.pings.filter((p) => p.id !== a.id) };
    case "update":
      return { ...s, update: a.u };
    case "restart":
      return { ...s, stage: "boot", wins: [], pings: [] };
  }
}

/* where an app opens from (an icon, a notification…), and how each open app animates itself shut */
export const origins = new Map<AppId, DOMRect>();
export const closers = new Map<AppId, () => void>();
export const restorers = new Map<AppId, () => void>();

type Api = {
  s: State;
  mode: Mode;
  open: (id: AppId, params?: Params, from?: Element | DOMRect | null) => void;
  close: (id: AppId) => void;
  closeNow: (id: AppId) => void;
  prune: () => void;
  minimize: (id: AppId, on: boolean) => void;
  focus: (id: AppId) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  ping: (p: Omit<Ping, "id">) => void;
  unping: (id: number) => void;
  setStage: (stage: Stage) => void;
  unlock: (quiet: boolean) => void;
  restart: () => void;
  setUpdate: (u: State["update"]) => void;
  top: () => Win | null;
};

const Ctx = createContext<Api | null>(null);
export const useOS = () => {
  const api = useContext(Ctx);
  if (!api) throw new Error("useOS outside the OS");
  return api;
};

/* phones and tablets get full-screen apps; computers get windows */
const PHONE_QUERY = "(max-width: 819px), (pointer: coarse) and (max-width: 1199px)";
function subscribeMode(cb: () => void) {
  const m = window.matchMedia(PHONE_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
// a sheet of paper is narrow too: while printing, the layout stays what it was
let lastMode: Mode | null = null;
const getMode = (): Mode => {
  if (lastMode && window.matchMedia("print").matches) return lastMode;
  return (lastMode = window.matchMedia(PHONE_QUERY).matches ? "phone" : "desktop");
};
export const useMode = () => useSyncExternalStore(subscribeMode, getMode, () => "desktop" as Mode);

/* the first version started with a photo behind the icons; everyone moves to the flower once */
function comeBack(old: Partial<Prefs>): Prefs {
  const p = { ...DEFAULT_PREFS, ...old };
  if (!load<boolean>("dos-v2", false)) {
    p.wallpaper = "flower";
    save("dos-v2", true);
  }
  return p;
}

let pingId = 1;

export function OSProvider({ children }: { children: React.ReactNode }) {
  const [s, dispatch] = useReducer(reduce, initial);
  const [hydrated, setHydrated] = useState(false);
  const mode = useMode();

  // her settings and progress come back from last time
  useEffect(() => {
    dispatch({
      t: "hydrate",
      prefs: comeBack(load<Partial<Prefs>>("dos-prefs", {})),
      opened: load<AppId[]>("dos-opened", []),
      update: load<State["update"]>("dos-update", "none"),
    });
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    save("dos-prefs", s.prefs);
    save("dos-opened", s.opened);
    save("dos-update", s.update);
  }, [hydrated, s.prefs, s.opened, s.update]);

  // the theme, and whether the little sounds play
  useEffect(() => {
    document.documentElement.dataset.theme = s.prefs.theme;
  }, [s.prefs.theme]);
  useEffect(() => setSfx(s.prefs.sounds && !s.quiet && s.stage === "home"), [s.prefs.sounds, s.quiet, s.stage]);

  const top = useCallback(() => (s.wins.length ? s.wins.reduce((a, b) => (b.z > a.z ? b : a)) : null), [s.wins]);

  const api = useMemo<Api>(() => {
    const open: Api["open"] = (id, params, from) => {
      let rect: DOMRect | null = null;
      if (from instanceof DOMRect) rect = from;
      else if (from) rect = from.getBoundingClientRect();
      else {
        const el = [...document.querySelectorAll<HTMLElement>(`[data-launch="${id}"]`)].find((e) => e.offsetParent !== null);
        rect = el ? el.getBoundingClientRect() : null;
      }
      if (rect) origins.set(id, rect);
      else origins.delete(id);
      const had = s.wins.find((w) => w.id === id);
      if (had?.min) restorers.get(id)?.();
      dispatch({ t: "open", id, params });
    };
    const closeNow = (id: AppId) => dispatch({ t: "close", id });
    return {
      s,
      mode,
      open,
      close: (id) => {
        const c = closers.get(id);
        if (c) c();
        else closeNow(id);
      },
      closeNow,
      prune: () => dispatch({ t: "prune" }),
      minimize: (id, on) => dispatch({ t: "min", id, on }),
      focus: (id) => dispatch({ t: "focus", id }),
      setPrefs: (p) => dispatch({ t: "prefs", p }),
      ping: (p) => dispatch({ t: "ping", ping: { ...p, id: pingId++ } }),
      unping: (id) => dispatch({ t: "unping", id }),
      setStage: (stage) => dispatch({ t: "stage", stage }),
      unlock: (quiet) => dispatch({ t: "unlock", quiet }),
      restart: () => dispatch({ t: "restart" }),
      setUpdate: (u) => dispatch({ t: "update", u }),
      top,
    };
  }, [s, mode, top]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
