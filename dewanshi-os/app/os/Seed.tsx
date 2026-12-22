"use client";

import { useEffect, useRef } from "react";
import { gsap, reduced } from "../lib/gsap";
import { loadFont } from "../lib/fonts";
import { Seed as Scene } from "../lib/seed";
import { opening as T, us } from "../content";

/* The page before everything: a seed that only waits to be touched. When it is, it falls into the ground. */

export default function Seed({ ready, still, go, onPlant, onDown }: { ready: boolean; still: boolean; go: boolean; onPlant: () => void; onDown: () => void }) {
  const root = useRef<HTMLButtonElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const spot = useRef<HTMLSpanElement>(null);
  const scene = useRef<Scene | null>(null);
  const down = useRef(onDown);
  down.current = onDown;

  useEffect(() => {
    const el = root.current!;
    const calm = reduced();
    let dead = false;
    let ro: ResizeObserver | null = null;
    const ui = getComputedStyle(document.documentElement).getPropertyValue("--f-ui").trim();
    const font = `${ui ? ui + ", " : ""}system-ui, "Noto Sans", sans-serif`;
    void loadFont(`700 44px ${font}`).then(() => {
      if (dead) return;
      const s = new Scene(cv.current!, font);
      scene.current = s;
      if (process.env.NODE_ENV !== "production") (window as unknown as { __seed?: Scene }).__seed = s;
      const place = () => {
        if (!spot.current) return;
        const b = el.getBoundingClientRect();
        const r = spot.current.getBoundingClientRect();
        const size = Math.min(r.width / 2.3, r.height / 2.85);
        const keep = [...el.querySelectorAll<HTMLElement>("[data-keep]")].map((x) => x.getBoundingClientRect()).map((q) => ({ x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height }));
        const y = r.top - b.top + size * 1.12;
        s.place(r.left - b.left + r.width / 2, y, size, y + size * 1.42, keep);
      };
      if (calm) Object.assign(s, { born: 1, light: 1 });
      place();
      ro = new ResizeObserver(place);
      ro.observe(el);
      if (calm) return;
      s.start();
      gsap.to(s, { light: 1, duration: 1.1, ease: "power2.out" });
    });
    // it turns a little towards whoever looks at it
    const move = (e: PointerEvent) => scene.current?.look((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const tilt = (e: DeviceOrientationEvent) => e.gamma !== null && e.beta !== null && scene.current?.look(e.gamma / 28, (e.beta - 42) / 34);
    if (!calm) {
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("deviceorientation", tilt);
    }
    return () => {
      dead = true;
      ro?.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("deviceorientation", tilt);
      if (scene.current) {
        gsap.killTweensOf(scene.current);
        scene.current.stop();
      }
      scene.current = null;
    };
  }, []);

  // the words come out of the dark and wind themselves up, once nothing heavy is going on any more
  useEffect(() => {
    if ((!ready && !still) || reduced()) return;
    let t = 0;
    const run = () => {
      if (!scene.current) return void (t = window.setTimeout(run, 60));
      gsap.to(scene.current, { born: 1, duration: still ? 1.2 : 2.6, ease: "sine.inOut" });
    };
    run();
    return () => clearTimeout(t);
  }, [ready, still]);

  // planted
  useEffect(() => {
    if (!go) return;
    const s = scene.current;
    if (!s) return down.current();
    gsap.killTweensOf(s);
    const el = root.current!;
    const tl = gsap.timeline({ onComplete: () => down.current() });
    tl.to(s, { born: 1, light: 1.15, pull: 9, duration: 0.42, ease: "power2.out" }, 0)
      .to(el.querySelectorAll("[data-keep]"), { opacity: 0, y: -8, duration: 0.35, ease: "power1.in" }, 0)
      .to(s, { fall: 1, duration: 0.5, ease: "power1.in" }, 0.34)
      .call(() => void navigator.vibrate?.([26, 40, 10]), undefined, 0.74)
      .fromTo(s, { ring: 0, ringA: 1 }, { ring: 1, duration: 1.1, ease: "power1.in", immediateRender: false }, 0.72)
      .to(s, { ringA: 0, duration: 0.6, ease: "power1.in" }, 1.15)
      .to(s, { light: 0, duration: 0.8, ease: "power1.inOut" }, 0.95)
      .to(el, { "--night": 1, duration: 0.8, ease: "power1.inOut" }, 0.95);
    return () => void tl.kill();
  }, [go]);

  return (
    <button className={`op-seed ${ready ? "ready" : ""} ${still ? "still" : ""}`} ref={root} disabled={!ready || go} onClick={onPlant} aria-label={`${T.forHer}. ${T.tap}`}>
      <canvas ref={cv} aria-hidden />
      <span className="op-for" data-keep>
        <small className="hand">{T.forWhom}</small>
        <b>
          {Array.from(us.her).map((c, i) => (
            <i key={i} style={{ "--i": i } as React.CSSProperties}>
              {c}
            </i>
          ))}
        </b>
      </span>
      <span className="op-spot" ref={spot} aria-hidden />
      <span className="op-tap" data-keep>
        <small className="hand">{still ? T.wait : T.only}</small>
        {!still && <b>{T.tap}</b>}
      </span>
    </button>
  );
}
