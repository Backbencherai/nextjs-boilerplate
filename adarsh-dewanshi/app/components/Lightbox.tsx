"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BOTH, captions, full } from "../content";
import { assetNow } from "../lib/asset";
import { LIGHTBOX, lockScroll, type LightboxDetail } from "../lib/events";
import { gsap } from "../lib/gsap";

/* Any photo, big, as a polaroid. Arrows, keys or a swipe for the next one. */
export default function Lightbox() {
  const [state, setState] = useState<{ list: string[]; i: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const sx = useRef<number | null>(null);
  const dir = useRef(1);

  useEffect(() => {
    const on = (e: Event) => {
      const { id, list } = (e as CustomEvent<LightboxDetail>).detail;
      const l = list?.length ? list : BOTH;
      setState({ list: l, i: Math.max(0, l.indexOf(id)) });
    };
    window.addEventListener(LIGHTBOX, on);
    return () => window.removeEventListener(LIGHTBOX, on);
  }, []);

  const close = useCallback(() => {
    if (!root.current) return setState(null);
    gsap.to(card.current, { y: 60, rotation: 6, opacity: 0, duration: 0.35, ease: "power2.in" });
    gsap.to(root.current, { opacity: 0, duration: 0.4, delay: 0.1, onComplete: () => setState(null) });
  }, []);
  const step = useCallback((d: number) => {
    dir.current = d;
    setState((s) => (s ? { ...s, i: (s.i + d + s.list.length) % s.list.length } : s));
  }, []);

  const open = state !== null;
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    document.documentElement.classList.add("modal");
    gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      lockScroll(false);
      document.documentElement.classList.remove("modal");
    };
  }, [open, close, step]);

  const id = state ? state.list[state.i] : "";
  useEffect(() => {
    if (!id || !card.current) return;
    const r = (state!.i % 2 ? 1.5 : -1.5) as number;
    gsap.fromTo(card.current, { x: 80 * dir.current, rotation: r + 8 * dir.current, opacity: 0 }, { x: 0, rotation: r, opacity: 1, duration: 0.7, ease: "expo.out" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!state) return null;
  return (
    <div
      className="lightbox"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Photo"
      onClick={(e) => e.target === e.currentTarget && close()}
      onTouchStart={(e) => (sx.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (sx.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? sx.current) - sx.current;
        sx.current = null;
        if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      }}
    >
      <figure className="lb-card" ref={card} key={id}>
        <span className="tape tape-pink" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetNow(full(id))} alt={captions[id] || "us"} />
        <figcaption className="hand">{captions[id] || "us ♡"}</figcaption>
        <span className="lb-no">
          {state.i + 1} / {state.list.length}
        </span>
      </figure>
      <button className="lb-btn lb-prev" onClick={() => step(-1)} aria-label="Previous photo" data-cursor="previous">
        ←
      </button>
      <button className="lb-btn lb-next" onClick={() => step(1)} aria-label="Next photo" data-cursor="next">
        →
      </button>
      <button className="lb-close hand" onClick={close} aria-label="Close" data-cursor="close">
        close ×
      </button>
    </div>
  );
}
