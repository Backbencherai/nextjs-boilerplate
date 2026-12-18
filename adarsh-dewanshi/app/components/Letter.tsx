"use client";

import { useEffect, useRef } from "react";
import { full, letter, us } from "../content";
import { openPhoto } from "../lib/events";
import { gsap, SplitText } from "../lib/gsap";
import { Doodle, Kicker } from "./ui";

/* The letter, on lined paper, writing itself line by line. */
export default function Letter() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".lt-sign .doodle path", { drawSVG: "0%" });
      gsap.from(".lt-paper", { y: 120, rotation: 5, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: ".lt-paper", start: "top 85%" } });
      gsap.from(".lt-photo", { rotation: 22, x: 80, opacity: 0, duration: 1.2, ease: "back.out(1.4)", scrollTrigger: { trigger: ".lt-paper", start: "top 60%" } });
      SplitText.create(".lt-write", {
        type: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.lines,
            { clipPath: "inset(-20% 100% -20% 0%)" },
            {
              clipPath: "inset(-20% 0% -20% 0%)",
              duration: 0.9,
              stagger: 0.45,
              ease: "none",
              scrollTrigger: { trigger: ".lt-body", start: "top 70%" },
            }
          ),
      });
      gsap.timeline({ scrollTrigger: { trigger: ".lt-sign", start: "top 88%" } })
        .from(".lt-sign p", { opacity: 0, y: 14, stagger: 0.2, duration: 0.6 })
        .to(".lt-sign .doodle path", { drawSVG: "100%", duration: 0.9, stagger: 0.2, ease: "power1.inOut" });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="letter" id="letter" ref={root}>
      <Kicker className="lt-kicker">chapter seven</Kicker>
      <div className="lt-paper">
        <button className="lt-photo" onClick={() => openPhoto(letter.photo)} data-cursor="read it">
          <span className="clip" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full(letter.photo)} alt="The note" loading="lazy" draggable={false} />
        </button>
        <p className="lt-greet hand lt-write">{letter.greeting}</p>
        <div className="lt-body">
          {letter.body.map((p, i) => (
            <p key={i} className="hand lt-write">
              {p}
            </p>
          ))}
        </div>
        <div className="lt-sign">
          <p className="hand">{letter.signoff}</p>
          <p className="hand lt-name">
            {us.him}
            <Doodle name="heart" />
          </p>
          <Doodle name="squiggle" className="lt-under" />
        </div>
      </div>
    </section>
  );
}
