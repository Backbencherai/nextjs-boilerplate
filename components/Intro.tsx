"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";

/** On a first visit the floodlights come on, a football breaks the screen, and the match is behind it. */
export function Intro() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement, el = root.current!, born = performance.now();
    if (html.dataset.intro !== "on") { setGone(true); return; }
    let over = false, stop = () => {}, guard: ReturnType<typeof setTimeout>;
    const timers: ReturnType<typeof setTimeout>[] = [], after = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));
    const hit = () => { html.dataset.intro = "hit"; };
    const end = () => {
      if (over) return;
      over = true;
      try { sessionStorage.introSeen = "1"; } catch {}
      html.dataset.intro = "off";
      delete html.dataset.fly;
      setGone(true);
    };
    const leave = () => { hit(); el.dataset.leave = "true"; after(400, end); };
    const ready = () => {
      const t = performance.now() - born, go = t > 3600 || (t > 1100 && !!document.querySelector(".hero-scene[data-state=live], .hero-scene[data-state=flat]"));
      if (go) {
        // Once the ball is on its way nothing interrupts it, and nothing heavy starts behind it.
        html.dataset.fly = "true";
        clearTimeout(guard);
        guard = setTimeout(leave, 9000);
      }
      return go;
    };
    import("@/lib/kickoff").then((m) => { if (!over) stop = m.kickoff(el, host.current!, ready, { hit, end }); })
      // No 3D here: the lights and the name are the whole opening.
      .catch(() => after(Math.max(0, born + 1900 - performance.now()), leave));
    // Never holds the page back on a slow connection or a hidden tab.
    guard = setTimeout(leave, 8000);
    addEventListener("keydown", leave, { once: true });
    el.addEventListener("pointerdown", leave, { once: true });
    return () => {
      over = true;
      clearTimeout(guard);
      timers.forEach(clearTimeout);
      removeEventListener("keydown", leave);
      el.removeEventListener("pointerdown", leave);
      stop();
    };
  }, []);

  if (gone) return null;
  return (
    <div className="kickoff" ref={root} aria-hidden="true">
      <div className="ground">
        <i className="mast" /><i className="mast" /><i className="mast" /><i className="mast" />
        <p>{site.name.split(" ").map((w) => <span key={w}>{w}</span>)}</p>
      </div>
      <div ref={host} />
      <small>Tap to skip</small>
    </div>
  );
}
