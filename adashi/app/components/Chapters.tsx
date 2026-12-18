"use client";

import { useEffect, useRef } from "react";
import { chapters, full } from "../content";
import { ratio } from "../data/ratio";
import { openPhoto } from "../lib/events";
import { gsap } from "../lib/gsap";

const ids = chapters.map((c) => c.id);

/* Eleven chapters on a track that slides sideways while you scroll down.
   On phones they simply stack. */
export default function Chapters() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      { wide: "(min-width: 900px)", narrow: "(max-width: 899px)" },
      (c) => {
        const { wide } = c.conditions as { wide: boolean };
        const el = root.current!;
        const tr = track.current!;
        if (wide) {
          const dist = () => tr.scrollWidth - window.innerWidth;
          const slide = gsap.to(tr, {
            x: () => -dist(),
            ease: "none",
            scrollTrigger: { trigger: el, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
          });
          gsap.utils.toArray<HTMLElement>(".ch").forEach((ch) => {
            const img = ch.querySelector("img");
            const meta = ch.querySelectorAll(".ch-meta > *");
            if (img)
              gsap.fromTo(img, { xPercent: -7 }, { xPercent: 7, ease: "none", scrollTrigger: { trigger: ch, containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
            gsap.from(meta, { y: 40, opacity: 0, stagger: 0.07, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ch, containerAnimation: slide, start: "left 78%" } });
          });
          gsap.to(".ch-bar i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: () => "+=" + dist(), scrub: true } });
        } else {
          gsap.utils.toArray<HTMLElement>(".ch").forEach((ch) => {
            const box = ch.querySelector(".ch-photo");
            const img = ch.querySelector("img");
            gsap.fromTo(box, { clipPath: "inset(18% 10% 18% 10%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: ch, start: "top 95%", end: "top 35%", scrub: true } });
            gsap.fromTo(img, { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ch, start: "top 95%", end: "top 35%", scrub: true } });
            gsap.from(ch.querySelectorAll(".ch-meta > *"), { y: 30, opacity: 0, stagger: 0.07, duration: 0.8, scrollTrigger: { trigger: ch, start: "top 70%" } });
          });
        }
      },
      root
    );
    return () => mm.revert();
  }, []);

  return (
    <section className="chapters" id="chapters" ref={root}>
      <div className="ch-track" ref={track}>
        <div className="ch-intro">
          <p className="label">(02) Chapters</p>
          <h2 className="display">
            Eleven
            <br />
            chapters
            <br />
            <em className="serif">of us,</em>
            <br />
            so far
          </h2>
          <p className="ch-hint">Keep scrolling →</p>
        </div>
        {chapters.map((c, i) => {
          const r = Math.min(1.45, Math.max(0.74, ratio[c.id] ?? 0.75));
          return (
            <article className={`ch ${i % 2 ? "ch-low" : ""}`} key={c.id} style={{ "--r": r } as React.CSSProperties}>
              <button className="ch-photo" onClick={() => openPhoto(c.id, ids)} data-cursor="Open" aria-label={`Open ${c.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={full(c.id)} alt={c.title} loading="lazy" />
              </button>
              <div className="ch-meta">
                <span className="ch-no">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="serif">{c.title}</h3>
                <p>{c.note}</p>
              </div>
            </article>
          );
        })}
        <div className="ch-outro">
          <p className="serif">to be continued…</p>
          <span className="label">(forever, hopefully)</span>
        </div>
      </div>
      <div className="ch-bar" aria-hidden>
        <i />
      </div>
    </section>
  );
}
