"use client";

import { useEffect, useRef } from "react";

/* Floating hearts in the background and hearts on every tap */
export default function Ambient() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = layer.current;
      if (!el) return;
      for (let k = 0; k < 4; k++) {
        const h = document.createElement("span");
        h.className = "tap-heart";
        h.textContent = "♥";
        h.style.left = `${e.clientX}px`;
        h.style.top = `${e.clientY}px`;
        h.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
        h.style.setProperty("--dy", `${-40 - Math.random() * 90}px`);
        h.style.setProperty("--s", `${0.6 + Math.random() * 0.8}`);
        el.appendChild(h);
        setTimeout(() => h.remove(), 1200);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  return (
    <>
      <div ref={layer} className="tap-layer" aria-hidden />
    </>
  );
}
