"use client";

import { useEffect, useRef, useState } from "react";

/* Desktop-only custom cursor: a dot and a ring that grows over anything interactive and
   shows what a click will do. Buttons with .magnet lean towards the pointer. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    let x = innerWidth / 2,
      y = innerHeight / 2,
      rx = x,
      ry = y,
      raf = 0;
    let magnet: HTMLElement | null = null;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as HTMLElement;
      const hit = t.closest<HTMLElement>("[data-cursor], a, button, .hero-stage");
      const text = hit?.dataset.cursor ?? (hit?.classList.contains("hero-stage") ? "Drag" : hit ? "" : null);
      ring.current?.classList.toggle("big", text !== null);
      setLabel(text ?? "");
      // magnetic pull
      const m = t.closest<HTMLElement>(".magnet");
      if (magnet && magnet !== m) magnet.style.translate = "";
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.translate = `${(x - (r.left + r.width / 2)) * 0.25}px ${(y - (r.top + r.height / 2)) * 0.3}px`;
      }
    };
    const down = () => ring.current?.classList.add("press");
    const up = () => ring.current?.classList.remove("press");
    const leave = () => ring.current?.classList.add("gone");
    const enter = () => ring.current?.classList.remove("gone");
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      if (dot.current) dot.current.style.transform = `translate(${x}px, ${y}px)`;
      if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
    };
  }, []);

  if (!on) return null;
  return (
    <>
      <div ref={ring} className="cur-ring" aria-hidden>
        <span>{label}</span>
      </div>
      <div ref={dot} className="cur-dot" aria-hidden />
    </>
  );
}
