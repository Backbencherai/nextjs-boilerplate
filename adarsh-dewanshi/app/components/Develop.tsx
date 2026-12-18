"use client";

import { useEffect } from "react";
import { reduced } from "../lib/gsap";

/* Like real instant film: every polaroid starts dark and sepia and develops
   once it has been on screen for a moment. */
export default function Develop() {
  useEffect(() => {
    if (reduced()) return;
    const root = document.documentElement;
    const timers = new Map<Element, number>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            timers.set(
              e.target,
              window.setTimeout(() => {
                e.target.classList.add("dev");
                io.unobserve(e.target);
              }, 350)
            );
          } else {
            clearTimeout(timers.get(e.target));
          }
        }),
      { threshold: 0.4 }
    );
    const pols = document.querySelectorAll(".polaroid");
    pols.forEach((p) => io.observe(p));
    root.classList.add("develop");
    return () => {
      io.disconnect();
      timers.forEach((t) => clearTimeout(t));
      root.classList.remove("develop");
      pols.forEach((p) => p.classList.remove("dev"));
    };
  }, []);
  return null;
}
