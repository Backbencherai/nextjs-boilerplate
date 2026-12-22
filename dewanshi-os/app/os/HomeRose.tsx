"use client";

import { useEffect, useRef, useState } from "react";
import { borrow, getFlower, type Flower } from "../lib/flower";
import { gsap, reduced } from "../lib/gsap";
import { deskPose, PALETTE } from "./stage";

/* The rose on the desktop of a computer: the same one as on the lock screen, standing in the free space.
   Under it hangs a picture of exactly this, so nothing jumps when it is lent to an app, and a computer
   without 3D sees the picture. It only moves while no window covers it and somebody is there; under a window
   only the picture is left (browsers leave black holes when a pane scrolls above a live canvas). */
export default function HomeRose({ busy }: { busy: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const mine = useRef<Flower | null>(null);
  const now = useRef(busy);
  const nap = useRef(0);

  const run = () => {
    const f = mine.current;
    if (!f) return;
    clearTimeout(nap.current);
    if (now.current) return f.stop();
    if (!f.running) f.start();
    // nobody has moved for a while: it rests
    nap.current = window.setTimeout(() => mine.current?.stop(), 50000);
  };
  useEffect(() => {
    now.current = busy;
    run();
  }, [busy]);

  useEffect(() => {
    if (reduced()) return;
    const el = host.current!;
    let back: (() => void) | undefined;
    const look = { x: 0, y: 0 };
    // the words are still building the desktop out of the flower on the lock screen
    const t = window.setTimeout(() => {
      if (!getFlower()) return;
      back = borrow(el, (f) => {
        mine.current = f;
        gsap.killTweensOf([f.s, f.cam]);
        f.leave();
        f.set(0, "flower");
        const pose = () => {
          const p = deskPose(f.w, f.h);
          Object.assign(f.s, p.s);
          Object.assign(f.cam, p.cam, { yaw: f.cam.yaw, pitch: f.cam.pitch });
          if (!f.running) f.draw();
        };
        Object.assign(f.s, PALETTE, { build: 1.2, ink: 1, beat: 0, lit: 0, lookX: 0, lookY: 0 });
        Object.assign(f.cam, { yaw: 0.16, pitch: 0.17 });
        pose();
        const ro = new ResizeObserver(() => requestAnimationFrame(pose));
        ro.observe(el);
        f.onFrame = (_, s) => {
          f.cam.yaw += (0.12 + Math.sin(s * 0.26) * 0.2 + look.x * 0.3 - f.cam.yaw) * 0.025;
          f.cam.pitch += (0.17 + look.y * 0.09 - f.cam.pitch) * 0.025;
        };
        setOn(true);
        run();
        return () => {
          ro.disconnect();
          clearTimeout(nap.current);
          f.onFrame = null;
          f.stop();
          mine.current = null;
          setOn(false);
        };
      });
    }, 1400);

    const over = (e: PointerEvent) => !(e.target as Element | null)?.closest?.("button, .win, .dk-dock, .dk-menubar, .dk-full, .isl, .wg");
    const move = (e: PointerEvent) => {
      const f = mine.current;
      if (!f || now.current) return;
      look.x = (e.clientX / window.innerWidth) * 2 - 1;
      look.y = (e.clientY / window.innerHeight) * 2 - 1;
      f.pointer(e.clientX, e.clientY, over(e));
      run();
    };
    const tap = (e: PointerEvent) => {
      const f = mine.current;
      if (!f || now.current || e.button > 0 || !over(e)) return;
      f.ripple(e.clientX, e.clientY);
      gsap.fromTo(f.s, { beat: 0.8 }, { beat: 0, duration: 0.7, ease: "power2.out" });
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", tap, { passive: true });
    return () => {
      clearTimeout(t);
      clearTimeout(nap.current);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", tap);
      back?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className={`home-rose ${on && !busy ? "on" : ""}`} ref={host} aria-hidden />;
}
