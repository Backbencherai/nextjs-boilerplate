"use client";

import { useEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { opening as T } from "../content";

/* The tear has landed: it hangs over the dark ground, with a heart in it, and waits to be touched.
   Then it falls, and exactly there the flower starts to grow. */

export default function Seed({ go, onPlant, onDown }: { go: boolean; onPlant: () => void; onDown: () => void }) {
  const root = useRef<HTMLButtonElement>(null);
  const down = useRef(onDown);
  down.current = onDown;
  useEffect(() => root.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    if (!go) return;
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const drop = q(".sd-drop")[0].getBoundingClientRect();
    // it shrinks a little as it falls, and its lowest point ends exactly on the ground
    const far = q(".sd-ground")[0].getBoundingClientRect().top - (drop.top + drop.height / 2) - drop.height * 0.36 * 0.62;
    const tl = gsap
      .timeline()
      .to(q(".op-for, .op-tap"), { opacity: 0, duration: 0.3 }, 0)
      .to(q(".sd-drop"), { y: -16, scale: 1.05, duration: 0.24, ease: "power2.out" }, 0)
      .to(q(".sd-drop"), { y: far, scale: 0.62, duration: 0.5, ease: "power2.in" }, 0.24)
      .to(q(".sd-drop"), { opacity: 0, y: far + drop.height * 0.2, scaleX: 0.8, scaleY: 0.12, duration: 0.16, ease: "power1.out" }, 0.74)
      .fromTo(q(".sd-ground b"), { scale: 0.05, opacity: 1 }, { scale: 1, opacity: 0, duration: 1.1, ease: "power2.out", stagger: 0.14 }, 0.72)
      .fromTo(q(".sd-ground i"), { opacity: 0.4 }, { opacity: 1, duration: 0.2 }, 0.72)
      .to(q(".sd-night"), { opacity: 1, duration: 0.6, ease: "power1.in" }, 0.9)
      .to(q(".sd-ground i"), { opacity: 0, duration: 0.5 }, 1.2)
      .call(() => down.current(), undefined, 1.75);
    return () => void tl.kill();
  }, [go]);

  return (
    <button className="op-seed" ref={root} onClick={onPlant} disabled={go}>
      <span className="op-for hand">{T.forHer}</span>
      <span className="sd-drop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/heaven/seed.webp" alt="" />
      </span>
      <span className="op-tap">
        <b>{T.tap}</b>
      </span>
      <span className="sd-ground" aria-hidden>
        <i />
        <b />
        <b />
      </span>
      <span className="sd-night" aria-hidden />
    </button>
  );
}
