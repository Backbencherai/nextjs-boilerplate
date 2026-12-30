"use client";

import { useEffect, useRef, useState } from "react";
import type { CourtView, Live, Paint, Stinger } from "@/lib/court";
import { canDraw, giveUp, saveData, useNear } from "@/lib/device";
import type { Sport } from "@/lib/sports";
import { Poster } from "./Poster";

export type CourtSceneProps = {
  sport: Sport;
  night: boolean;
  /** 0 is the spectator's view, 1 is straight down. Read every frame, so it can follow the scroll. */
  overhead?: React.RefObject<number>;
  /** Colours chosen by the visitor, in place of the sport's own. */
  paint?: Paint;
  /** Called when a passage of play has finished. */
  onPlayed?: () => void;
  /** Keeps the subject to the right, clear of words on the left. */
  aside?: boolean;
  /** Shown while loading and where 3D is unavailable. A picture of the sport unless given. */
  fallback?: React.ReactNode;
  /** True once it is known that this device will only get the still picture. */
  onFlat?: (flat: boolean) => void;
  eager?: boolean;
  className?: string;
};

/** The live match. A picture of the sport holds the place until it runs, and stays wherever it can't. */
export function CourtScene({ sport, night, overhead, paint, onPlayed, aside = true, eager, fallback, onFlat, className }: CourtSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<CourtView | null>(null);
  const now = useRef<Live & { onFlat?: (flat: boolean) => void }>({ sport, night });
  now.current = { sport, night, paint, onPlayed, onFlat };
  const [state, setState] = useState<"wait" | "live" | "flat">("wait");
  const [stinger, setStinger] = useState<Stinger>(null);
  const [life, setLife] = useState(0);
  const near = useNear(host, !!eager);
  // While the live view runs, the picture behind it stays as it was, so nothing is downloaded for no reason.
  const behind = useRef(sport);
  if (state !== "live") behind.current = sport;

  // Without 3D the pictures take turns instead.
  useEffect(() => {
    now.current.onFlat?.(state === "flat");
    if (state !== "flat" || saveData() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) now.current.onPlayed?.(); }, 6500);
    return () => clearInterval(t);
  }, [state]);

  useEffect(() => {
    if (!near) return;
    // A device that keeps taking the graphics memory back is telling us something.
    if (life > 3 || !canDraw()) { setState("flat"); return; }
    let gone = false;
    const fail = (why: unknown) => {
      if (gone) return;
      console.warn("3D view unavailable:", why);
      giveUp();
      view.current?.stop();
      view.current = null;
      setStinger(null);
      setState("flat");
    };
    import("@/lib/court").then(({ openCourt }) => {
      if (!gone) view.current = openCourt(host.current!, now, { overhead, aside }, { live: () => setState("live"), fail, lost: () => setLife((n) => n + 1), stinger: setStinger });
    }).catch(fail);
    return () => {
      gone = true;
      view.current?.stop();
      view.current = null;
      setStinger(null);
      setState((s) => (s === "live" ? "wait" : s));
    };
  }, [overhead, aside, near, life]);

  const shade = paint ? `${paint.court}${paint.apron}` : "";
  useEffect(() => view.current?.setSport(sport, now.current.paint), [sport, shade]);
  useEffect(() => view.current?.setNight(night), [night]);

  return (
    <div ref={host} className={className} data-state={state} role="img" aria-label={`3D model of a ${sport.name.toLowerCase()} facility with a game in play`}>
      {fallback ?? <Poster sport={behind.current} eager={eager} />}
      {stinger && <div className="stinger" data-out={stinger.out} aria-hidden="true"><i /><i /><i /><b>{stinger.name}</b></div>}
    </div>
  );
}
