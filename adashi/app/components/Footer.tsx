"use client";

import { useEffect, useRef } from "react";
import { site } from "../content";
import { LANGUAGES } from "../data/languages";
import { scrollToTarget } from "../lib/events";
import { gsap } from "../lib/gsap";

export default function Footer() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".ft-marq-inner", { xPercent: -50, ease: "none", duration: 90, repeat: -1 });
      gsap.from(".ft-word span", {
        yPercent: 100,
        stagger: 0.06,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: ".ft-word", start: "top 95%" },
      });
      gsap.from(".ft-note > *", { y: 30, opacity: 0, stagger: 0.1, duration: 1, scrollTrigger: { trigger: ".ft-note", start: "top 85%" } });
      // the name does a little wave under the cursor
      gsap.utils.toArray<HTMLElement>(".ft-word span").forEach((s) => {
        s.addEventListener("pointerenter", () =>
          gsap.fromTo(s, { y: 0 }, { keyframes: [{ y: "-0.12em", duration: 0.25, ease: "power2.out" }, { y: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" }] })
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const marq = LANGUAGES.map((l) => l.text).join("  ♥  ");
  return (
    <footer className="foot" ref={root}>
      <div className="ft-marq" aria-hidden>
        <div className="ft-marq-inner">
          <span>{marq}  ♥  </span>
          <span>{marq}  ♥  </span>
        </div>
      </div>
      <div className="ft-note">
        <p className="serif">
          You scrolled all the way down.
          <br />
          That’s how far I’d go for you.
        </p>
        <button className="pill pill-light" onClick={() => scrollToTarget(0)} data-cursor="Again">
          Back to the top ↑
        </button>
      </div>
      <h2 className="ft-word" aria-label={site.name}>
        {Array.from(site.name).map((c, i) => (
          <span key={i} aria-hidden>
            {c}
          </span>
        ))}
      </h2>
      <div className="ft-base">
        <span>
          {site.name}© — Vol. 01
        </span>
        <span>
          {site.total.toLocaleString("en-US")} I love yous · {site.languages} languages · 71 photographs
        </span>
        <span>Made by hand, for you</span>
      </div>
    </footer>
  );
}
