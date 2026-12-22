"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { load, save } from "../lib/store";
import { useOS, origins, closers, type AppId, type Win } from "./store";
import { APPS, GRID, PHONE_DOCK, useBadges } from "./registry";
import { AppIcon } from "./icons";
import { useNow, hhmm } from "./time";
import { PhotoWidget, MusicWidget, CounterWidget, WeatherWidget, DateWidget, RoseWidget } from "./Widgets";
import { useQuery, useTablet } from "./size";
import Wallpaper from "./wall";

/* A phone: home screen with widgets, a dock, and apps that open full screen from their icon */
export default function Phone() {
  const os = useOS();
  const { wins, prefs, stage } = os.s;
  const top = os.top();
  const badges = useBadges(os.s.update);
  const home = stage === "home";
  const tablet = useTablet();
  // a long phone has room for the rose itself under the icons
  const tall = useQuery("(min-height: 790px) and (orientation: portrait)");
  const tone: "light" | "dark" = !home || !top ? "light" : APPS[top.id].tone === "light" || prefs.theme === "dark" ? "light" : "dark";

  /* The phone's own back button (or a swipe back) goes one step back, like on any phone:
     first whatever is open inside the app, then the app itself. */
  const osRef = useRef(os);
  useEffect(() => {
    osRef.current = os;
  });
  const ours = useRef(-1e4);
  useEffect(() => {
    // while an app is open there is always one step to go back from
    const keep = () => {
      const t = osRef.current.top();
      if (t && !(window.history.state as { dos?: string } | null)?.dos) window.history.pushState({ dos: t.id }, "");
    };
    const onPop = () => {
      // a link opened in this tab changes the address too. That is not a step back
      if (location.hash && !window.history.state) return void window.setTimeout(keep, 80);
      // our own step back, after an app was closed. An app that was opened in the meantime stays open
      if (performance.now() - ours.current < 800) {
        ours.current = -1e4;
        return keep();
      }
      if (!osRef.current.top()) return;
      const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      document.body.dispatchEvent(esc);
      if (esc.defaultPrevented) keep();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const topId = top?.id ?? null;
  const was = useRef<AppId | null>(null);
  useEffect(() => {
    const st = window.history.state as { dos?: string } | null;
    if (topId && !was.current) window.history.pushState({ dos: topId }, "");
    else if (topId && was.current !== topId) window.history.replaceState({ dos: topId }, "");
    else if (!topId && was.current && st?.dos) {
      ours.current = performance.now();
      window.history.back();
    }
    was.current = topId;
  }, [topId]);

  const covered = !!top || !home;
  return (
    <div className={`phone ${tablet ? "tablet" : ""}`}>
      <Wallpaper desktop={false} />
      <StatusBar tone={tone} />
      <main className="ph-home" aria-label="Home screen" inert={covered}>
        {tablet ? (
          <div className="tb-grid">
            <PhotoWidget className="tile tb-photo" i={19} />
            <MusicWidget className="tile tb-music" wide i={18} />
            <WeatherWidget className="tile tb-weather" i={17} />
            <DateWidget className="tile tb-date" i={16} />
            <div className="tb-icons">
              {GRID.map((id, k) => (
                <Launcher key={id} id={id} i={15 - k} badge={badges[id]} />
              ))}
            </div>
            <RoseWidget className="tile tb-rose" i={5} />
          </div>
        ) : (
          <div className="ph-grid">
            <PhotoWidget className="tile w2 h2" i={19} />
            <MusicWidget className="tile w2 h2" i={18} />
            {GRID.map((id, k) => (
              <Launcher key={id} id={id} i={17 - k} badge={badges[id]} />
            ))}
            {tall ? <RoseWidget className="tile w4" i={5} /> : <CounterWidget className="tile w4" i={5} />}
          </div>
        )}
      </main>
      <nav className="ph-dock" aria-label="Dock" inert={covered}>
        {PHONE_DOCK.map((id, k) => (
          <Launcher key={id} id={id} i={k} badge={badges[id]} label={false} />
        ))}
      </nav>
      <div className="ph-sheets">
        {wins.map((w) => (
          <Sheet key={w.id} win={w} />
        ))}
      </div>
    </div>
  );
}

function StatusBar({ tone }: { tone: "light" | "dark" }) {
  const now = useNow();
  return (
    <div className={`sb sb-${tone}`}>
      <span className="sb-time">{now ? hhmm(now) : ""}</span>
      <span aria-hidden />
      <span className="sb-right" aria-hidden>
        <svg className="sb-sig" viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg className="sb-wifi" viewBox="0 0 16 12">
          <path d="M8 11.2l2.1-2.5a3.2 3.2 0 0 0-4.2 0zM3.6 6.4a6.6 6.6 0 0 1 8.8 0l1.4-1.6a8.8 8.8 0 0 0-11.6 0zM.7 3a11 11 0 0 1 14.6 0L16.6 1.5a13 13 0 0 0-17.2 0z" />
        </svg>
        <svg className="sb-batt" viewBox="0 0 28 13">
          <rect x=".6" y=".6" width="23.4" height="11.8" rx="3.6" fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.2" />
          <rect x="2.4" y="2.4" width="19.8" height="8.2" rx="2.2" fill="#ff6b8b" />
          <path d="M12.3 9.2s-3-1.8-3-3.9a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 2.1-3 3.9-3 3.9z" fill="#fff" />
          <path d="M26 4.6v3.8" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}

function Launcher({ id, i, badge, label = true }: { id: AppId; i: number; badge?: number; label?: boolean }) {
  const os = useOS();
  const name = APPS[id].name;
  return (
    <button
      className="launch tile"
      style={{ "--i": i } as React.CSSProperties}
      aria-label={badge ? `${name}, ${badge} new` : name}
      onClick={(e) => {
        sfx.tap();
        os.open(id, undefined, e.currentTarget.firstElementChild);
      }}
    >
      <span className="launch-ic" data-launch={id}>
        <AppIcon id={id} />
        {badge ? <span className="badge">{badge}</span> : null}
      </span>
      {label && <span className="launch-label">{name}</span>}
    </button>
  );
}

/* One app, full screen. It grows out of the icon it was opened from and shrinks back into it. */
function Sheet({ win }: { win: Win }) {
  const os = useOS();
  const def = APPS[win.id];
  const el = useRef<HTMLDivElement>(null);
  const splash = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const osRef = useRef(os);
  useEffect(() => {
    osRef.current = os;
  });
  const isTop = os.top()?.id === win.id;

  const shut = () => {
    const node = el.current;
    const sp = splash.current;
    if (!node || !sp || closing.current) return;
    closing.current = true;
    const finish = () => osRef.current.closeNow(win.id);
    const icon = [...document.querySelectorAll<HTMLElement>(`.ph-home [data-launch="${win.id}"], .ph-dock [data-launch="${win.id}"]`)].find((e) => e.offsetParent !== null);
    const r = icon?.getBoundingClientRect();
    gsap.killTweensOf([node, sp]);
    if (reduced() || !r) {
      gsap.to(node, { opacity: 0, scale: reduced() ? 1 : 0.9, duration: reduced() ? 0.15 : 0.26, ease: "power2.in", onComplete: finish });
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = r.width / vw;
    gsap.set(sp, { display: "grid", opacity: 0 });
    gsap.to(sp, { opacity: 1, duration: 0.2, delay: 0.1, ease: "power1.in" });
    gsap.to(node, { x: r.left + r.width / 2 - vw / 2, y: r.top + r.height / 2 - vh / 2, scale: s, borderRadius: 13 / s, duration: 0.46, ease: "power3.inOut", onComplete: finish });
  };

  useLayoutEffect(() => {
    const node = el.current!;
    const sp = splash.current!;
    const r = origins.get(win.id);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const prune = () => osRef.current.prune();
    if (reduced() || !r) {
      gsap.set(sp, { display: "none" });
      gsap.fromTo(node, { opacity: 0, scale: reduced() ? 1 : 0.94 }, { opacity: 1, scale: 1, duration: reduced() ? 0.15 : 0.32, ease: "power2.out", clearProps: "transform,opacity", onComplete: prune });
    } else {
      const s = r.width / vw;
      gsap.fromTo(
        node,
        { x: r.left + r.width / 2 - vw / 2, y: r.top + r.height / 2 - vh / 2, scale: s, borderRadius: 13 / s },
        { x: 0, y: 0, scale: 1, borderRadius: 0, duration: 0.56, ease: "expo.out", clearProps: "transform,borderRadius", onComplete: prune }
      );
      gsap.fromTo(sp, { opacity: 1 }, { opacity: 0, duration: 0.28, delay: 0.14, ease: "power1.out", onComplete: () => gsap.set(sp, { display: "none" }) });
    }
    closers.set(win.id, shut);
    return () => {
      closers.delete(win.id);
      gsap.killTweensOf([node, sp]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the first time, the island says how to get home
  useEffect(() => {
    if (load<boolean>("dos-hint-home", false)) return;
    const t = window.setTimeout(() => {
      save("dos-hint-home", true);
      osRef.current.ping({ app: "settings", title: "Tip", body: "swipe up from the bottom to go home" });
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  // swipe up on the home bar (or tap it) to go home
  const g = useRef<{ y0: number; t0: number; dy: number; id: number; moved: boolean } | null>(null);
  const spring = () => gsap.to(el.current, { y: 0, scale: 1, borderRadius: 0, duration: 0.35, ease: "power3.out", clearProps: "transform,borderRadius" });
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (closing.current || e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    g.current = { y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId, moved: false };
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = g.current;
    if (!d || d.id !== e.pointerId) return;
    d.dy = Math.min(0, e.clientY - d.y0);
    if (d.dy < -5) d.moved = true;
    if (!d.moved) return;
    const k = Math.min(1, -d.dy / window.innerHeight);
    gsap.set(el.current, { y: d.dy * 0.7, scale: 1 - k * 0.45, borderRadius: 18 + k * 40 });
  };
  const up = () => {
    const d = g.current;
    g.current = null;
    if (!d) return;
    if (!d.moved) return os.close(win.id);
    const speed = -d.dy / Math.max(1, performance.now() - d.t0);
    if (-d.dy > 90 || speed > 0.6) os.close(win.id);
    else spring();
  };

  return (
    <div
      ref={el}
      className={`sheet ${def.tone === "light" ? "tone-light" : ""} ${isTop ? "top" : ""}`}
      style={{ zIndex: win.z }}
      role="dialog"
      aria-modal="true"
      aria-label={def.name}
    >
      <div className="sh-app">
        <def.C id={win.id} params={win.params} visible={isTop} nonce={win.nonce} />
      </div>
      <div ref={splash} className={`sh-splash ic-${win.id}`} aria-hidden>
        <AppIcon id={win.id} />
      </div>
      <div
        className="sh-home"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          g.current = null;
          spring();
        }}
      >
        <button className="sh-bar" aria-label={`Close ${def.name}`} onClick={(e) => e.detail === 0 && os.close(win.id)}>
          <i />
        </button>
      </div>
    </div>
  );
}
