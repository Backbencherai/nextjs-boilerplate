"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, touch } from "../lib/gsap";

/* A dot, and a ring that grows into a label over anything with data-cursor. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (touch()) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3" });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3" });
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.5, ease: "power3" });
    const ry = gsap.quickTo(ring.current, "y", { duration: 0.5, ease: "power3" });
    let last = "";
    let px = -1,
      py = -1,
      pending = 0;
    const read = (target: Element | null) => {
      const t = target?.closest?.("[data-cursor]");
      const l = t?.getAttribute("data-cursor") || (t ? " " : "");
      if (l !== last) {
        last = l;
        setLabel(l);
      }
    };
    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      dx(px);
      dy(py);
      rx(px);
      ry(py);
      read(e.target as Element | null);
    };
    const recheck = () => {
      if (pending || px < 0) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        read(document.elementFromPoint(px, py));
      });
    };
    window.addEventListener("scroll", recheck, { passive: true });
    window.addEventListener("adashi:reveal", recheck);
    window.addEventListener("click", () => setTimeout(recheck, 60));
    const leave = () => gsap.to([dot.current, ring.current], { opacity: 0, duration: 0.2 });
    const enter = () => gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.2 });
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", recheck);
      window.removeEventListener("adashi:reveal", recheck);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <div className={`cursor ${on ? "" : "off"}`} aria-hidden>
      <div className="cursor-dot" ref={dot} />
      <div className={`cursor-ring ${label ? "big" : ""}`} ref={ring}>
        <span>{label.trim()}</span>
      </div>
    </div>
  );
}
