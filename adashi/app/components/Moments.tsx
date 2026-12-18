"use client";

import { useEffect, useRef, useState } from "react";
import { captions, moments, thumb } from "../content";
import { assetNow } from "../lib/asset";
import { openPhoto } from "../lib/events";
import { gsap, ScrollTrigger, touch } from "../lib/gsap";

/* An index of little moments. A photo follows the cursor over the list. */
export default function Moments() {
  const root = useRef<HTMLElement>(null);
  const prev = useRef<HTMLDivElement>(null);
  const prevImg = useRef<HTMLImageElement>(null);
  const [active, setActive] = useState(-1);
  const place = useRef<(x: number, y: number) => void>(() => {});

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".mo-row").forEach((row) => {
        gsap.from(row, { yPercent: 40, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: row, start: "top 92%" } });
        gsap.fromTo(row.querySelector(".mo-line"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: row, start: "top 92%" } });
      });
      gsap.from(".mo-head > *", { y: 30, opacity: 0, stagger: 0.08, duration: 0.9, scrollTrigger: { trigger: ".mo-head", start: "top 85%" } });
      // the floating photo never follows you out of the list
      ScrollTrigger.create({ trigger: ".mo-list", start: "top bottom", end: "bottom top", onToggle: (s) => !s.isActive && setActive(-1) });
    }, root);

    if (touch()) return () => ctx.revert();
    const xTo = gsap.quickTo(prev.current, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(prev.current, "y", { duration: 0.6, ease: "power3" });
    const rTo = gsap.quickTo(prev.current, "rotate", { duration: 0.8, ease: "power3" });
    let lx = 0;
    place.current = (x, y) => {
      gsap.set(prev.current, { x, y });
      xTo(x);
      yTo(y);
    };
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lx) * 0.6));
      lx = e.clientX;
    };
    const list = root.current!.querySelector(".mo-list")!;
    list.addEventListener("pointermove", move as EventListener);
    return () => {
      list.removeEventListener("pointermove", move as EventListener);
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    if (!prev.current) return;
    if (active < 0) {
      gsap.to(prev.current, { scale: 0, opacity: 0, duration: 0.35, ease: "power3.in" });
      return;
    }
    if (prevImg.current) prevImg.current.src = assetNow(thumb(moments[active]));
    gsap.to(prev.current, { scale: 1, opacity: 1, duration: 0.5, ease: "expo.out" });
    if (prevImg.current) gsap.fromTo(prevImg.current, { scale: 1.25 }, { scale: 1, duration: 0.7, ease: "expo.out" });
  }, [active]);

  return (
    <section className="moments" id="moments" ref={root}>
      <div className="mo-head">
        <p className="label">(04) Index</p>
        <h2 className="display">
          Little moments,
          <br />
          <em className="serif">catalogued</em>
        </h2>
        <p className="label right">{moments.length} entries · 0 regrets</p>
      </div>
      <ol className="mo-list" onPointerLeave={() => setActive(-1)}>
        {moments.map((id, i) => (
          <li key={id} className={`mo-row ${active === i ? "on" : ""}`}>
            <span className="mo-line" />
            <button
              onPointerEnter={(e) => {
                if (active < 0) place.current(e.clientX, e.clientY);
                setActive(i);
              }} onFocus={() => setActive(i)} onBlur={() => setActive(-1)} onClick={() => openPhoto(id, moments)} data-cursor="Open">
              <span className="mo-no">{String(i + 1).padStart(2, "0")}</span>
              <span className="mo-cap serif">{captions[id] || "us, being us"}</span>
              <span className="mo-file">IMG_{id}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="mo-thumb" src={thumb(id)} alt="" loading="lazy" />
              <span className="mo-arrow" aria-hidden>
                ↗
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="mo-preview" ref={prev} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={prevImg} src={thumb(moments[0])} alt="" />
      </div>
    </section>
  );
}
