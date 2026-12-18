"use client";

import { useEffect, useRef } from "react";
import { full, hero, site } from "../content";
import { onReveal } from "../lib/events";
import { gsap, SplitText, touch } from "../lib/gsap";

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      const split = SplitText.create(".hero-word", { type: "chars", mask: "chars" });
      gsap.set(split.chars, { yPercent: 110 });
      gsap.set(".hero-top > *, .hero-foot > *", { opacity: 0, y: 18 });

      const off = onReveal(() => {
        gsap.to(split.chars, { yPercent: 0, duration: 1.4, stagger: 0.07, ease: "expo.out" });
        gsap.to(".hero-top > *, .hero-foot > *", { opacity: 1, y: 0, duration: 1, stagger: 0.08, delay: 0.35, ease: "power3.out" });
      });

      // scroll: the photo sinks and grows, the name lifts away
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } })
        .to(".hero-img", { scale: 1.16, yPercent: 10, ease: "none" }, 0)
        .to(".hero-word", { yPercent: -45, ease: "none" }, 0)
        .to(".hero-shade", { opacity: 1, ease: "none" }, 0)
        .to(".hero-top, .hero-foot", { opacity: 0, ease: "none", duration: 0.4 }, 0);

      // pointer: the photo leans a little toward the cursor
      if (!touch()) {
        const xTo = gsap.quickTo(".hero-media", "xPercent", { duration: 1.2, ease: "power3" });
        const yTo = gsap.quickTo(".hero-media", "yPercent", { duration: 1.2, ease: "power3" });
        const move = (e: PointerEvent) => {
          xTo((e.clientX / window.innerWidth - 0.5) * -2);
          yTo((e.clientY / window.innerHeight - 0.5) * -2);
        };
        el.addEventListener("pointermove", move);
        return () => {
          el.removeEventListener("pointermove", move);
          off();
        };
      }
      return off;
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img wide" src={full(hero.wide)} alt="The two of us on a night out" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img tall" src={full(hero.tall)} alt="The two of us at garba night" loading="lazy" />
      </div>
      <div className="hero-shade" />
      <div className="hero-top">
        <p>(Vol. 01)</p>
        <p className="serif">
          A love story,
          <br />
          in motion
        </p>
      </div>
      <h1 className="hero-word" aria-label={site.name}>
        {site.name}
      </h1>
      <div className="hero-foot">
        <p>
          71 photographs
          <br />
          {site.languages} languages
          <br />
          {site.total.toLocaleString("en-US")} times
        </p>
        <p className="cue">
          Scroll <i />
        </p>
      </div>
    </section>
  );
}
