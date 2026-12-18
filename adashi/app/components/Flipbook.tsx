"use client";

import { useEffect, useRef, useState } from "react";
import { ALL, captions, thumb } from "../content";
import { openPhoto } from "../lib/events";
import { gsap, ScrollTrigger } from "../lib/gsap";

/* All 71 photos as a flipbook: scrolling turns the pages. */

// for the frames without a note of their own
const SOFT = ["us, again", "another favourite", "still my favourite view", "one more for the album", "this one too", "you, being you", "keep going, there’s more of us"];
export default function Flipbook() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      let cur = 0;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "+=320%",
        pin: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          const n = Math.min(ALL.length - 1, Math.floor(s.progress * ALL.length));
          if (n !== cur) {
            cur = n;
            setI(n);
          }
          gsap.set(".fb-ticks i", { "--p": s.progress });
        },
      });
      gsap.from(".fb-big span", { yPercent: 100, stagger: 0.1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 60%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  const id = ALL[i];
  return (
    <section className="flip" id="frames" ref={root}>
      <p className="label fb-label">(06) All seventy-one</p>
      <h2 className="fb-big" aria-label="Every frame">
        <span>Every</span>
        <span>frame</span>
      </h2>
      <button className="fb-frame" onClick={() => openPhoto(id)} data-cursor="Open" aria-label="Open this photo">
        {ALL.map((p, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p} src={thumb(p)} alt="" loading="lazy" className={k === i ? "on" : ""} />
        ))}
      </button>
      <div className="fb-count">
        <b>{String(i + 1).padStart(3, "0")}</b>
        <span>/ {String(ALL.length).padStart(3, "0")}</span>
      </div>
      <p className="fb-cap serif">{captions[id] || SOFT[i % SOFT.length]}</p>
      <div className="fb-ticks" aria-hidden>
        <i />
      </div>
    </section>
  );
}
