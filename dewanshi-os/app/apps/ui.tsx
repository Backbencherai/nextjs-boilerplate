"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { load, save } from "../lib/store";
import { G } from "../os/icons";

/** state that is kept on this device between visits */
export function useLocal<T>(key: string, fallback: T) {
  const [v, setV] = useState<T>(() => load<T>(key, fallback));
  const set = useCallback(
    (next: T | ((p: T) => T)) =>
      setV((p) => {
        const n = typeof next === "function" ? (next as (p: T) => T)(p) : next;
        save(key, n);
        return n;
      }),
    [key]
  );
  return [v, set] as const;
}

/** a short message at the bottom of an app */
export function useToast() {
  const [msg, setMsg] = useState<{ t: string; k: number } | null>(null);
  const timer = useRef(0);
  const show = useCallback((t: string) => {
    clearTimeout(timer.current);
    setMsg({ t, k: Date.now() });
    timer.current = window.setTimeout(() => setMsg(null), 2400);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const node = msg ? (
    <div className="toast" key={msg.k} role="status">
      {msg.t}
    </div>
  ) : null;
  return [node, show] as const;
}

/** an app's header: an optional back button, the title, and buttons on the right */
export function Head({ title, sub, back, onBack, children, big = true }: { title: React.ReactNode; sub?: React.ReactNode; back?: string; onBack?: () => void; children?: React.ReactNode; big?: boolean }) {
  return (
    <header className={`app-head ${big ? "" : "small"}`}>
      {onBack && (
        <button className="back" onClick={onBack} aria-label={back ? `Back to ${back}` : "Back"}>
          <G n="back" />
          {back && <span>{back}</span>}
        </button>
      )}
      <div className="head-txt">
        <h1 className="app-title">{title}</h1>
        {sub && <p className="app-sub">{sub}</p>}
      </div>
      {children && <div className="head-end">{children}</div>}
    </header>
  );
}

/** Esc closes an overlay inside an app first (and keeps the window open) */
const layers: object[] = [];
export function useEsc(on: boolean, close: () => void) {
  const ref = useRef(close);
  useEffect(() => {
    ref.current = close;
  });
  useEffect(() => {
    if (!on) return;
    // only what was opened last closes; the rest waits for the next Esc
    layers.push(ref);
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || layers[layers.length - 1] !== ref) return;
      e.preventDefault();
      ref.current();
    };
    window.addEventListener("keydown", k);
    return () => {
      layers.splice(layers.indexOf(ref), 1);
      window.removeEventListener("keydown", k);
    };
  }, [on]);
}

/** For a page that stands alone: while something is open, the back button of a phone does what Esc does
    instead of leaving. There is always one step kept to go back from */
export function useBack(on: boolean) {
  const live = useRef(on);
  live.current = on;
  const kept = useRef(false);
  const ours = useRef(-1e4);
  const keep = useRef(() => {
    if (kept.current || !live.current) return;
    kept.current = true;
    window.history.pushState({ dos: "step" }, "");
  });
  useEffect(() => {
    if (on) return keep.current();
    if (!kept.current) return;
    // closed on the page itself: the step goes too
    kept.current = false;
    ours.current = performance.now();
    window.history.back();
  }, [on]);
  useEffect(() => {
    const pop = () => {
      const mine = performance.now() - ours.current < 800;
      ours.current = -1e4;
      if (!mine) {
        if (!kept.current) return;
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      }
      kept.current = false;
      window.setTimeout(() => keep.current(), 60);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
}

export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const when = (t: number) => {
  const d = new Date(t);
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  return same ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
};
