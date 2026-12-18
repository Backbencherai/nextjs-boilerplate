"use client";

import { useEffect, useRef } from "react";
import { full, letter, site } from "../content";
import { openPhoto } from "../lib/events";
import { gsap, SplitText } from "../lib/gsap";

export default function Letter() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      SplitText.create(".lt-body p, .lt-greet", {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, { yPercent: 105, duration: 1.1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: ".lt-body", start: "top 75%" } }),
      });
      gsap.fromTo(
        ".lt-photo",
        { rotate: -14, yPercent: 20, opacity: 0 },
        { rotate: -5, yPercent: 0, opacity: 1, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".lt-photo", start: "top 85%" } }
      );
      gsap.to(".lt-photo", { yPercent: -14, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.from(".lt-sign > *", { y: 30, opacity: 0, stagger: 0.12, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".lt-sign", start: "top 90%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="letter" id="letter" ref={root}>
      <div className="row lt-headrow">
        <p className="label">(08) A letter</p>
        <p className="label right">
          From: {site.from} · To: {site.to}
        </p>
      </div>
      <div className="lt-grid">
        <button className="lt-photo" onClick={() => openPhoto(letter.photo)} data-cursor="Read">
          <span className="tape" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full(letter.photo)} alt="The note I'll keep forever" loading="lazy" />
        </button>
        <div className="lt-text">
          <p className="lt-greet serif">{letter.greeting}</p>
          <div className="lt-body">
            {letter.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="lt-sign">
            <span className="serif">{letter.signoff},</span>
            <b>{site.from}</b>
          </div>
        </div>
      </div>
    </section>
  );
}
