"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { curtain, gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { getFlower } from "../lib/flower";
import { useQuery } from "./size";
import { useOS, type AppId } from "./store";
import { useNow, hhmm, longDate, greeting } from "./time";
import { AppIcon, G } from "./icons";
import { audible, pause, play, useMusic } from "./music";
import { thumb, us, chat } from "../content";
import { Print, isPhoto } from "./wall";
import { PALETTE, clockShape, homeShape, restPose } from "./stage";
import { useIncoming } from "./incoming";

const HOLD = 0.9;
const C = 2 * Math.PI * 40;

type Phase = "idle" | "hold" | "ready" | "open";

/* The lock screen: the flower, the time, two notifications, and a heart she holds to get in (Love ID).
   Holding it draws the petals in; letting go sends all 22,000 words off to build the home screen. */
export default function Lock({ flower, fromHome, onGone }: { flower: "no" | "yes" | "still"; fromHome: boolean; onGone: () => void }) {
  const os = useOS();
  const now = useNow();
  const m = useMusic();
  const root = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLParagraphElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const heart = useRef<HTMLButtonElement>(null);
  const prog = useRef({ p: 0 });
  const tw = useRef<gsap.core.Tween | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [hint, setHint] = useState(false);
  const [clock, setClock] = useState(fromHome || reduced());
  const built = useRef(false);
  const restY = useRef(0);
  const mail = useIncoming();
  const desktop = os.mode === "desktop";
  // held sideways the flower stands beside the clock: the same question as beside() in stage.ts
  const beside = useQuery("(min-aspect-ratio: 6/5)") || desktop;
  const side = useQuery("(max-height: 539px)") && beside && !desktop;
  const wall = os.s.prefs.wallpaper;
  const photo = isPhoto(wall);
  // the living flower is only there when it is the wallpaper and the phone can draw it
  const live = () => (flower === "yes" && !photo && !reduced() ? getFlower() : null);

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
        gsap.from(el, { opacity: 0, duration: 0.4, ease: "power2.out" });
      }
      const d = fromHome ? 0.1 : 0.15;
      gsap.from(".lk-top > :not(.lk-time)", { opacity: 0, y: -14, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: d });
      gsap.from(".lk-note", { opacity: 0, y: 20, scale: 0.96, duration: 0.7, stagger: 0.14, ease: "power3.out", delay: d + 0.5 });
      gsap.from(".lk-bottom > *", { opacity: 0, y: 16, duration: 0.7, stagger: 0.08, ease: "power3.out", delay: d + 0.7 });
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // put the flower where the lock screen wants it, and keep it there when the screen turns
  useEffect(() => {
    if (flower !== "yes") return;
    const f = getFlower();
    if (!f) return;
    const settle = (quick: boolean) => {
      const p = restPose(os.mode, f.w, f.h);
      restY.current = p.cam.y ?? 0;
      if (quick) {
        gsap.killTweensOf([f.s, f.cam]);
        f.set(0, "flower");
        Object.assign(f.s, PALETTE, p.s, { build: 1.2, ink: 1, beat: 0 });
        Object.assign(f.cam, p.cam);
        if (!f.running) f.draw();
      } else {
        gsap.to(f.cam, { ...p.cam, duration: 0.8, ease: "power2.inOut", overwrite: true });
        gsap.to(f.s, { ...p.s, duration: 0.8, ease: "power2.inOut" });
      }
    };
    if (fromHome || reduced()) settle(true);
    // she turned the phone just as the film came to its end
    else if (Math.abs(f.cam.dist - (restPose(os.mode, f.w, f.h).cam.dist ?? 0)) > 2.5) settle(false);
    let w = f.w;
    const onSize = () => {
      if (Math.abs(f.w - w) < 2 && f.h > 0) return;
      w = f.w;
      built.current = false;
      settle(reduced());
    };
    // floating words stay out of the lines she reads
    const el = root.current!;
    const room = () => f.leave([...el.querySelectorAll(".lk-date")], [...el.querySelectorAll(".lk-hi")], [...el.querySelectorAll(".lk-hint, .lk-quiet")]);
    room();
    const ro = new ResizeObserver(() => requestAnimationFrame(() => (onSize(), room())));
    ro.observe(el);
    // the bloom breathes, and turns a little towards wherever she drags
    f.onFrame = (_, t) => {
      if (phaseRef.current === "idle") f.cam.yaw += (Math.sin(t * 0.32) * 0.16 + 0.1 + turn.current.v - f.cam.yaw) * 0.03;
    };
    return () => {
      ro.disconnect();
      f.onFrame = null;
      f.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flower, fromHome]);

  // the clock is written by words that leave the flower for a moment
  useEffect(() => {
    if (clock || !now || flower === "no") return;
    const f = live();
    const el = time.current;
    if (!f || !el) return setClock(true);
    let dead = false;
    void document.fonts.ready.then(() => {
      if (dead) return;
      clockShape(f, el);
      const fly = () => {
        if (dead) return;
        // the opening may still be setting the last words down
        if (f.s.morph > 0 && f.now !== "flower") return void window.setTimeout(fly, 60);
        gsap.killTweensOf(f.s, "morph");
        f.set(0, "flower");
        f.set(1, "clock", { tint: "white", screen: true, z: 4 });
        gsap.fromTo(
          f.s,
          { morph: 0 },
          {
            morph: 1,
            duration: 1.25,
            ease: "sine.inOut",
            onComplete: () => {
              setClock(true);
              gsap.to(f.s, { morph: 0, duration: 1.5, delay: 0.25, ease: "sine.inOut" });
            },
          }
        );
      };
      fly();
    });
    const t = window.setTimeout(() => setClock(true), 3600);
    return () => {
      dead = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!now, flower]);

  // straight after the opening the phone opens by itself, unless she is already touching it
  const touched = useRef(false);
  const self = useRef<() => void>(() => {});
  useEffect(() => {
    if (fromHome || !clock) return;
    const stop = () => (touched.current = true);
    window.addEventListener("pointerdown", stop, true);
    window.addEventListener("keydown", stop, true);
    const t = window.setTimeout(() => !touched.current && !document.hidden && self.current(), 5200);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", stop, true);
      window.removeEventListener("keydown", stop, true);
    };
  }, [clock, fromHome]);

  // work out where everything on the home screen goes before she needs it
  const plan = () => {
    const f = live();
    if (!f || built.current) return;
    const os = document.querySelector<HTMLElement>(".os");
    if (!os) return;
    os.classList.add("measuring");
    const box = os.getBoundingClientRect();
    const rects = [...os.querySelectorAll<HTMLElement>(".phone .launch-ic, .phone .wg, .phone .ph-dock, .desk .wg, .desk .dk-dock, .desk .dk-file, .desk .dk-menubar")].map((e) => {
      const r = e.getBoundingClientRect();
      const rad = e.classList.contains("launch-ic") ? r.width * 0.23 : parseFloat(getComputedStyle(e).borderRadius) || (e.classList.contains("ph-dock") ? 30 : 6);
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, r: Math.min(rad, r.height / 2) };
    });
    os.classList.remove("measuring");
    homeShape(
      f,
      rects.filter((r) => r.w > 2 && r.y < f.h && r.y + r.h > 0)
    );
    built.current = true;
  };
  useEffect(() => {
    if (!clock) return;
    const t = window.setTimeout(plan, 1900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock, flower]);

  const draw = () => {
    const p = prog.current.p;
    ring.current?.setAttribute("stroke-dashoffset", String(C * (1 - p)));
    const f = live();
    if (f && phaseRef.current !== "open") {
      f.s.open = 1 - 0.3 * p;
      // a closing flower gets taller, so it sinks a little and stays out of the clock
      f.cam.y = restY.current + 0.24 * p;
      f.s.sun = 1 + 0.9 * p;
      f.s.beat = p * (0.35 + 0.35 * Math.abs(Math.sin(p * 9)));
    }
  };

  const unlock = (quiet: boolean, then?: AppId) => {
    if (phaseRef.current === "open") return;
    go("open");
    tw.current?.kill();
    prog.current.p = 1;
    draw();
    if (quiet) {
      if (audible(m)) pause();
    } else {
      if (!m.playing) play();
      sfx.unlock(true);
    }
    buzz(14);
    const el = root.current!;
    const f = live();
    const glass = document.querySelector<HTMLElement>(".fl-stage");
    const shell = document.querySelector<HTMLElement>(".os");
    if (f && glass && shell) {
      if (!built.current) plan();
      shell.classList.add("words-in");
      gsap.killTweensOf([f.s, f.cam]);
      f.leave();
      f.set(0, "flower");
      f.set(1, "home", { tint: "white", screen: true, z: 4 });
      f.s.morph = 0;
      const tl = gsap.timeline({
        onComplete: () => {
          shell.classList.remove("words-in");
          f.s.morph = 0;
          curtain(false);
          onGone();
        },
      });
      tl.to(el, { opacity: 0, duration: 0.3, ease: "power1.out" }, 0)
        .to(f.s, { open: 1.06, duration: 0.45, ease: "back.out(2)" }, 0)
        .to(f.s, { morph: 1, duration: 1.25, ease: "sine.inOut" }, 0.06)
        .to(f.s, { beat: 0, warm: 0.7, sun: 0.5, duration: 0.9 }, 0.1)
        .call(() => os.unlock(quiet), undefined, 0.62)
        .to(glass, { opacity: 0, duration: 0.5, ease: "power1.inOut" }, 1.0);
      if (then) window.setTimeout(() => os.open(then), 1500);
      return;
    }
    os.unlock(quiet);
    if (then) window.setTimeout(() => os.open(then), desktop ? 380 : 420);
    curtain(false);
    const both = glass ? [el, glass] : el;
    if (reduced()) gsap.to(both, { opacity: 0, duration: 0.25, onComplete: onGone });
    else gsap.to(both, { opacity: 0, scale: 1.05, duration: 0.5, ease: "power2.inOut", onComplete: onGone });
  };

  self.current = () => {
    try {
      if (sessionStorage.getItem("dos-open") === "short") return;
    } catch {}
    if (phaseRef.current !== "idle") return;
    // the heart fills by itself; without a tap the song may not start, so it stays quiet
    tw.current = gsap.to(prog.current, { p: 1, duration: 1.1, ease: "sine.inOut", onUpdate: draw, onComplete: () => unlock(!m.playing) });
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
    tw.current = gsap.to(prog.current, { p: 0, duration: 0.4, ease: "power2.out", onUpdate: draw });
    go("idle");
    nudge();
  };

  // touch the flower: it turns with a finger, and a tap sends a ring of light through it
  const turn = useRef({ v: 0, x: 0, v0: 0, on: false, moved: false });
  const glassDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    turn.current = { ...turn.current, x: e.clientX, v0: turn.current.v, on: true, moved: false };
  };
  const glassMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = turn.current;
    if (!t.on) return;
    const d = e.clientX - t.x;
    if (Math.abs(d) > 6) t.moved = true;
    t.v = t.v0 + (d / Math.max(320, window.innerWidth)) * 3.4;
  };
  const glassUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = turn.current;
    if (!t.on) return;
    t.on = false;
    const f = live();
    if (!t.moved) {
      if (f) {
        const r = f.canvas.getBoundingClientRect();
        f.ripple(e.clientX - r.left, e.clientY - r.top);
        gsap.fromTo(f.s, { beat: 0.8 }, { beat: 0, duration: 0.7, ease: "power2.out" });
        buzz(8);
        setHint(true);
      } else nudge();
    }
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
  }, [flower]);

  const label =
    phase === "ready" || phase === "open" ? "Love ID recognised. Let go ♥" : hint ? "Keep holding the heart ♥" : desktop ? "Hold the heart to log in" : "Hold the heart to unlock";

  return (
    <div className={`lock ${beside ? "lk-desk" : "lk-phone"} ${side ? "lk-side" : ""} ${photo ? "lk-photo" : ""}`} ref={root} onPointerDown={glassDown} onPointerMove={glassMove} onPointerUp={glassUp} onPointerCancel={() => (turn.current.on = false)}>
      {photo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lk-wall" src={thumb(wall)} alt="" />
          <div className="lk-shade" />
        </>
      )}

      <div className="lk-top">
        <span className={`lk-lock ${phase === "open" ? "open" : ""}`} aria-hidden>
          <G n="lock" />
        </span>
        <p className="lk-date">{now ? longDate(now) : "\u00a0"}</p>
        <p className={`lk-time ${clock ? "on" : ""}`} ref={time} aria-label={now ? `It is ${hhmm(now)}` : undefined}>
          {now ? hhmm(now) : "\u00a0"}
        </p>
        <p className="lk-hi">
          {now ? greeting(now) : "Hello"}, {us.her}
        </p>
      </div>

      {photo && <Print id={wall} className="on-lock" />}

      <div className="lk-notes">
        <button className={`lk-note ${mail ? "lk-mail" : ""}`} onClick={() => unlock(false, mail?.kind === "order" ? "prints" : "messages")}>
          <AppIcon id="messages" className="lk-note-ic" />
          <span className="lk-note-txt">
            <span className="lk-note-row">
              <b>{mail?.kind === "order" ? mail.name || us.her : chat.name}</b>
              <small>now</small>
            </span>
            <span>{mail?.kind === "note" ? mail.text : mail ? "ordered some prints of us ♥" : "I made you something ♥"}</span>
          </span>
        </button>
        <button className="lk-note lk-n2" onClick={() => unlock(false, "photos")}>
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
        <div className="lk-words">
          <p className="lk-hint" aria-live="polite">
            {label}
          </p>
          <button className="lk-quiet" onClick={() => unlock(true)}>
            unlock without sound
          </button>
        </div>
      </div>
      {!desktop && <i className="lk-bar" aria-hidden />}
    </div>
  );
}
