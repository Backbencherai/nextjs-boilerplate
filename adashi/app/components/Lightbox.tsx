"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ALL, captions, full } from "../content";
import { assetNow } from "../lib/asset";
import { LIGHTBOX, lockScroll, type LightboxDetail } from "../lib/events";
import { gsap } from "../lib/gsap";

export default function Lightbox() {
  const [state, setState] = useState<{ list: string[]; i: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const { id, list } = (e as CustomEvent<LightboxDetail>).detail;
      const l = list?.length ? list : ALL;
      setState({ list: l, i: Math.max(0, l.indexOf(id)) });
    };
    window.addEventListener(LIGHTBOX, on);
    return () => window.removeEventListener(LIGHTBOX, on);
  }, []);

  const close = useCallback(() => {
    if (!root.current) return setState(null);
    gsap.to(root.current, { opacity: 0, duration: 0.35, ease: "power2.in", onComplete: () => setState(null) });
  }, []);

  const step = useCallback((d: number) => setState((s) => (s ? { ...s, i: (s.i + d + s.list.length) % s.list.length } : s)), []);

  const isOpen = state !== null;
  useEffect(() => {
    if (!isOpen) return;
    lockScroll(true);
    gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      lockScroll(false);
    };
  }, [isOpen, close, step]);

  const id = state ? state.list[state.i] : "";
  useEffect(() => {
    if (!id || !imgRef.current) return;
    gsap.fromTo(imgRef.current, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" });
  }, [id]);

  if (!state) return null;
  const n = state.list.length;
  return (
    <div
      className="lightbox"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Photo"
      onClick={(e) => e.target === e.currentTarget && close()}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      }}
    >
      <figure className="lb-figure">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} key={id} src={assetNow(full(id))} alt={captions[id] || "Us"} />
        <figcaption>
          <span className="lb-no">
            {String(state.i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          <span className="lb-cap serif">{captions[id] || "\u00a0"}</span>
        </figcaption>
      </figure>
      <button className="lb-btn lb-prev" onClick={() => step(-1)} aria-label="Previous photo" data-cursor="Prev">
        ←
      </button>
      <button className="lb-btn lb-next" onClick={() => step(1)} aria-label="Next photo" data-cursor="Next">
        →
      </button>
      <button className="lb-close" onClick={close} aria-label="Close" data-cursor="Close">
        Close
      </button>
    </div>
  );
}
