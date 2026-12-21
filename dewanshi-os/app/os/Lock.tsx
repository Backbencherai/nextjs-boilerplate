"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { useOS, type AppId } from "./store";
import { useNow, hhmm, longDate, greeting } from "./time";
import { AppIcon, G } from "./icons";
import { play } from "./music";
import { full, thumb, us, chat } from "../content";
import { wallPos } from "./wall";

const HOLD = 0.9;
const C = 2 * Math.PI * 40;

type Phase = "idle" | "hold" | "ready" | "open";

/* The lock screen: her photo, the time, two notifications, and a heart she holds to get in (Love ID) */
export default function Lock({ fromHome, onGone }: { fromHome: boolean; onGone: () => void }) {
  const os = useOS();
  const now = useNow();
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const heart = useRef<HTMLButtonElement>(null);
  const prog = useRef({ p: 0 });
  const tw = useRef<gsap.core.Tween | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [hint, setHint] = useState(false);
  const desktop = os.mode === "desktop";
  const wall = os.s.prefs.wallpaper;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useLayoutEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      if (reduced()) {
        gsap.from(el, { opacity: 0, duration: 0.3 });
        return;
      }
      if (fromHome) {
        sfx.lock();
        if (desktop) gsap.from(el, { opacity: 0, duration: 0.45, ease: "power2.out" });
        else gsap.from(el, { yPercent: -100, duration: 0.5, ease: "power3.out" });
      } else gsap.from(".lk-wall", { opacity: 0, scale: 1.07, duration: 1.3, ease: "power2.out" });
      const d = fromHome ? 0.1 : 0.3;
      gsap.from(".lk-top > *", { opacity: 0, y: -18, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: d });
      gsap.from(".lk-note", { opacity: 0, y: 20, scale: 0.96, duration: 0.7, stagger: 0.14, ease: "power3.out", delay: d + 0.45 });
      gsap.from(".lk-bottom > *", { opacity: 0, y: 16, duration: 0.7, stagger: 0.08, ease: "power3.out", delay: d + 0.6 });
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    ring.current?.setAttribute("stroke-dashoffset", String(C * (1 - prog.current.p)));
  };

  const unlock = (quiet: boolean, then?: AppId) => {
    if (phaseRef.current === "open") return;
    go("open");
    tw.current?.kill();
    prog.current.p = 1;
    draw();
    if (!quiet) {
      play();
      sfx.unlock(true);
    }
    buzz(14);
    os.unlock(quiet);
    if (then) window.setTimeout(() => os.open(then), desktop ? 380 : 420);
    const el = root.current!;
    if (reduced()) gsap.to(el, { opacity: 0, duration: 0.25, onComplete: onGone });
    else if (desktop) gsap.to(el, { opacity: 0, scale: 1.04, duration: 0.55, ease: "power2.inOut", onComplete: onGone });
    else gsap.to(el, { yPercent: -100, duration: 0.55, ease: "power3.in", onComplete: onGone });
  };

  const nudge = () => {
    setHint(true);
    if (!reduced() && heart.current) gsap.to(heart.current, { keyframes: { x: [0, -7, 7, -5, 5, -2, 0] }, duration: 0.45, ease: "none" });
  };

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current === "open" || e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    go("hold");
    setHint(false);
    tw.current?.kill();
    tw.current = gsap.to(prog.current, {
      p: 1,
      duration: HOLD * (1 - prog.current.p),
      ease: "none",
      onUpdate: draw,
      onComplete: () => {
        go("ready");
        buzz([10, 50, 16]);
      },
    });
  };
  // letting go counts as a real tap, so the song is allowed to start here
  const release = () => {
    if (phaseRef.current === "ready") return unlock(false);
    if (phaseRef.current !== "hold") return;
    tw.current?.kill();
    tw.current = gsap.to(prog.current, { p: 0, duration: 0.3, ease: "power2.out", onUpdate: draw });
    go("idle");
    nudge();
  };

  // a keyboard opens it straight away
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if ((e.target as HTMLElement)?.closest?.(".lk-quiet, .lk-note")) return;
      e.preventDefault();
      unlock(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label =
    phase === "ready" || phase === "open" ? "Love ID recognised. Let go ♥" : hint ? "Keep holding the heart ♥" : desktop ? "Hold the heart to log in" : "Hold the heart to unlock";

  return (
    <div className={`lock ${desktop ? "lk-desk" : "lk-phone"}`} ref={root} onPointerDown={(e) => !(e.target as HTMLElement).closest("button") && nudge()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lk-wall" src={full(wall)} alt="" style={{ objectPosition: wallPos(wall, desktop) }} />
      <div className="lk-shade" />

      <div className="lk-top">
        <span className={`lk-lock ${phase === "open" ? "open" : ""}`} aria-hidden>
          <G n="lock" />
        </span>
        <p className="lk-date">{now ? longDate(now) : "\u00a0"}</p>
        <p className="lk-time" aria-label={now ? `It is ${hhmm(now)}` : undefined}>
          {now ? hhmm(now) : "\u00a0"}
        </p>
        <p className="lk-hi">
          {now ? greeting(now) : "Hello"}, {us.her}
        </p>
      </div>

      <div className="lk-notes">
        <button className="lk-note" onClick={() => unlock(false, "messages")}>
          <AppIcon id="messages" className="lk-note-ic" />
          <span className="lk-note-txt">
            <span className="lk-note-row">
              <b>{chat.name}</b>
              <small>now</small>
            </span>
            <span>I made you something. Hold the heart to open it ♥</span>
          </span>
        </button>
        <button className="lk-note" onClick={() => unlock(false, "photos")}>
          <AppIcon id="photos" className="lk-note-ic" />
          <span className="lk-note-txt">
            <span className="lk-note-row">
              <b>Memories</b>
              <small>2m ago</small>
            </span>
            <span>30 photos of us are ready to look through</span>
          </span>
        </button>
      </div>

      <div className="lk-bottom">
        {desktop && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="lk-avatar" src={thumb("069")} alt="" />
            <p className="lk-name">{us.her}</p>
          </>
        )}
        <button
          ref={heart}
          className={`lk-heart ${phase}`}
          aria-label="Love ID: hold the heart to unlock, or press Enter"
          onPointerDown={press}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              unlock(false);
            }
          }}
        >
          <svg className="lk-ring" viewBox="0 0 88 88" aria-hidden>
            <circle className="track" cx="44" cy="44" r="40" />
            <circle ref={ring} className="prog" cx="44" cy="44" r="40" strokeDasharray={C} strokeDashoffset={C} />
          </svg>
          <G n={phase === "ready" || phase === "open" ? "check" : "heartFill"} className="lk-heart-g" />
          <i className="lk-scan" aria-hidden />
        </button>
        <p className="lk-hint" aria-live="polite">
          {label}
        </p>
        <button className="lk-quiet" onClick={() => unlock(true)}>
          unlock without sound
        </button>
      </div>
      {!desktop && <i className="lk-bar" aria-hidden />}
    </div>
  );
}
