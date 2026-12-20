"use client";

import { useEffect, useRef } from "react";
import { BOTH, captions, thumb, us } from "../content";
import { openPhoto, scrollToTarget } from "../lib/events";
import { gsap } from "../lib/gsap";

export default function Footer() {
  const plane = useRef<SVGSVGElement>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".ft-cell", {
        scale: 0.3,
        rotation: () => gsap.utils.random(-30, 30),
        opacity: 0,
        duration: 0.7,
        ease: "back.out(1.8)",
        stagger: { each: 0.03, from: "random" },
        scrollTrigger: { trigger: ".ft-sheet", start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);
  const fly = () => {
    if (!plane.current) return;
    gsap
      .timeline()
      .to(plane.current, {
        motionPath: { path: [{ x: 60, y: -40 }, { x: 0, y: -160 }, { x: -80, y: -60 }, { x: 40, y: -window.innerHeight }], curviness: 1.5, autoRotate: 45 },
        duration: 1.4,
        ease: "power2.in",
      })
      .set(plane.current, { x: 0, y: 0, rotation: 0, opacity: 0 })
      .to(plane.current, { opacity: 1, duration: 0.6, delay: 1.2 });
    setTimeout(() => scrollToTarget(0), 450);
  };
  return (
    <footer className="foot" ref={root}>
      <div className="ft-sheet-wrap">
        <p className="hand ft-sheet-title">every photo of us, all {BOTH.length} of them</p>
        <div className="ft-sheet">
          {BOTH.map((id, i) => (
            <span className="ft-cell" key={id}>
              <button className="ft-thumb" style={{ "--i": i } as React.CSSProperties} onClick={() => openPhoto(id, BOTH)} data-cursor="open" aria-label={captions[id]}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(id)} alt="" loading="lazy" draggable={false} />
              </button>
            </span>
          ))}
        </div>
      </div>
      <button className="ft-plane" onClick={fly} data-cursor="fly to the top">
        <svg ref={plane} viewBox="0 0 64 64" aria-hidden>
          <path d="M4 30 60 6 44 58 30 38zM30 38l30-32M30 38l-4 16 10-10" />
        </svg>
        <span className="hand">send me back to the top</span>
      </button>
      <p className="ft-made hand">
        made with {us.total.toLocaleString("en-US")} i love yous
        <br />
        by {us.him}, for {us.her} ♡
      </p>
      <p className="ft-hint hand">psst: hold the stamp up top for a secret, or double-tap anywhere ♡</p>
      <p className="ft-small">
        {us.monogram} · {us.languages} languages · one us
      </p>
    </footer>
  );
}
