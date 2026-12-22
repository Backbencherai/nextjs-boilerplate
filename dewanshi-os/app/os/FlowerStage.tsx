"use client";

import { useEffect, useRef, useState } from "react";
import { borrow, getFlower } from "../lib/flower";
import { reduced } from "../lib/gsap";
import { stillBox } from "./stage";
import { useOS } from "./store";

/** a still of the flower, for phones and computers without WebGL */
export function FlowerArt({ className = "fl-still" }: { className?: string }) {
  const phone = useOS().mode === "phone";
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={phone ? "/art/flower-tall.webp" : "/art/flower-wide.webp"} alt="" />;
}

/* The same still behind the lock screen, in the same free space the live one would rest in */
function RestingArt() {
  const phone = useOS().mode === "phone";
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const img = el.firstElementChild as HTMLImageElement;
    if (!phone) return img.removeAttribute("style");
    const fit = () => {
      const b = stillBox(el.clientWidth, el.clientHeight);
      for (const k of ["width", "height", "left", "top"] as const) img.style[k] = `${b[k].toFixed(1)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phone]);
  return (
    <div className={`fl-rest ${phone ? "tall" : ""}`} ref={box}>
      <FlowerArt />
    </div>
  );
}

/* The live flower behind the opening and the lock screen */
export default function FlowerStage({ onReady, fade }: { onReady: (is: "no" | "yes" | "still") => void; fade: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(true);
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    const host = el.current!;
    let back: (() => void) | undefined;
    // let the first words paint before the flower is worked out
    const t = window.setTimeout(() => {
      const f = getFlower();
      if (!f) {
        setLive(false);
        ready.current("still");
        return;
      }
      back = borrow(host, (fl) => {
        if (reduced()) {
          // one still frame, drawn again only when the size changes
          const still = () => fl.draw();
          const ro = new ResizeObserver(() => requestAnimationFrame(still));
          ro.observe(host);
          fl.onFrame = null;
          return () => ro.disconnect();
        }
        fl.start();
        return () => fl.stop();
      });
      ready.current("yes");
    }, 30);
    const move = (e: PointerEvent) => {
      const f = getFlower();
      if (!f || f.canvas.parentElement !== host) return;
      const r = host.getBoundingClientRect();
      f.pointer(e.clientX - r.left, e.clientY - r.top, e.pointerType === "mouse" || e.pressure > 0);
    };
    const off = () => {
      const f = getFlower();
      if (f) f.pointer(0, 0, false);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", off, { passive: true });
    window.addEventListener("pointercancel", off, { passive: true });
    document.documentElement.addEventListener("pointerleave", off);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", off);
      window.removeEventListener("pointercancel", off);
      document.documentElement.removeEventListener("pointerleave", off);
      back?.();
      ready.current("no");
    };
  }, []);

  return (
    <div className={`fl-stage ${fade ? "fade" : ""}`} ref={el} aria-hidden>
      {/* phones without WebGL get a picture of it instead */}
      {!live && <RestingArt />}
    </div>
  );
}
