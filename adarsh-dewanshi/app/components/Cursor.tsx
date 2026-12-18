"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, touch } from "../lib/gsap";

/* A little heart follows the mouse; over anything with data-cursor it shows a note. */
export default function Cursor() {
  const heart = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (touch()) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    const hx = gsap.quickTo(heart.current, "x", { duration: 0.15, ease: "power3" });
    const hy = gsap.quickTo(heart.current, "y", { duration: 0.15, ease: "power3" });
    const tx = gsap.quickTo(tag.current, "x", { duration: 0.45, ease: "power3" });
    const ty = gsap.quickTo(tag.current, "y", { duration: 0.45, ease: "power3" });
    let last = "";
    let px = -1,
      py = -1,
      raf = 0;
    const read = (t: Element | null) => {
      const el = t?.closest?.("[data-cursor]");
      const l = el?.getAttribute("data-cursor") || "";
      if (l !== last) {
        last = l;
        setLabel(l);
      }
    };
    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      hx(px);
      hy(py);
      tx(px);
      ty(py);
      read(e.target as Element);
    };
    const recheck = () => {
      if (raf || px < 0) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        read(document.elementFromPoint(px, py));
      });
    };
    const down = () => gsap.to(heart.current, { scale: 0.7, duration: 0.15 });
    const up = () => gsap.to(heart.current, { scale: 1, duration: 0.4, ease: "back.out(3)" });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("scroll", recheck, { passive: true });
    window.addEventListener("click", () => setTimeout(recheck, 80));
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("scroll", recheck);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <div className={`cursor ${on ? "" : "off"}`} aria-hidden>
      <div className="cur-heart" ref={heart}>
        <svg viewBox="0 0 100 100">
          <path d="M50 86C28 70 8 55 10 33 12 17 31 10 43 21c3 3 6 6 7 9 1-3 4-6 7-9 12-11 31-4 33 12 2 22-18 37-40 53z" />
        </svg>
      </div>
      <div className={`cur-tag ${label ? "on" : ""}`} ref={tag}>
        <span>{label}</span>
      </div>
    </div>
  );
}
