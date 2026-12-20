"use client";

import { useEffect, useRef, useState } from "react";
import { us } from "../content";
import { enter, reveal } from "../lib/events";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { Doodle } from "./ui";

/* The opening: a sealed envelope. Tap the wax seal, it cracks, the flap opens,
   the letter slides out and the scrapbook appears behind it. */
export default function Envelope() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".env", { y: 60, rotation: -4, opacity: 0, duration: 1.4, ease: "expo.out", delay: 0.15 });
      gsap.from(".env-top > *", { y: 24, opacity: 0, stagger: 0.12, duration: 1.1, ease: "power3.out", delay: 0.3 });
      gsap.from(".env-bottom > *", { y: 16, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", delay: 0.9 });
      gsap.to(".env-float-wrap", { y: -10, rotation: 0.8, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.5 });
      gsap.to(".seal", { scale: 1.07, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.utils.toArray<HTMLElement>(".env-bubble").forEach((h, i) => {
        gsap.fromTo(
          h,
          { y: "15vh", opacity: 0 },
          { y: "-115vh", opacity: 1, duration: 10 + (i % 4) * 2, ease: "none", repeat: -1, delay: i * 1.1, keyframes: { opacity: [0, 0.8, 0.8, 0] } }
        );
        gsap.to(h, { x: (i % 2 ? 1 : -1) * 30, duration: 2 + (i % 3), ease: "sine.inOut", yoyo: true, repeat: -1 });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const open = (quiet: boolean) => {
    if (busy.current || !root.current) return;
    busy.current = true;
    enter(quiet); // inside the tap, so the song may start
    if (!quiet) sfx.crack(true);
    buzz([15, 40, 25]);
    const q = gsap.utils.selector(root);
    gsap.killTweensOf(q(".env-float-wrap, .seal"));
    const f = reduced() ? 0.4 : 1;
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => {
        reveal();
        setGone(true);
      },
    });
    tl.to(q(".env-bottom"), { opacity: 0, y: 12, duration: 0.3 * f })
      .to(q(".env-float-wrap"), { y: 0, rotation: 0, duration: 0.3 * f }, 0)
      .to(q(".seal"), { scale: 1.18, duration: 0.12, ease: "power1.out" }, 0)
      .to(q(".seal-l"), { x: -34, y: 90, rotation: -70, opacity: 0, duration: 0.8 * f, ease: "power2.in" }, 0.14)
      .to(q(".seal-r"), { x: 34, y: 100, rotation: 60, opacity: 0, duration: 0.8 * f, ease: "power2.in" }, 0.14)
      .to(q(".env-flap"), { rotationX: 180, duration: 0.75 * f }, 0.4 * f)
      .set(q(".env-flap"), { zIndex: 1 }, 0.78 * f)
      .to(q(".env-letter"), { yPercent: -58, duration: 0.9 * f, ease: "power3.out" }, 0.95 * f)
      .to(q(".env-top"), { opacity: 0, y: -30, duration: 0.6 * f }, 1.5 * f)
      .to(q(".env-pocket, .env-back, .env-flap"), { y: "80vh", rotation: 6, duration: 1 * f, ease: "power3.in" }, 1.75 * f)
      .to(q(".env-letter"), { yPercent: -40, scale: 2.6, opacity: 0, duration: 1.1 * f, ease: "power2.in" }, 1.9 * f)
      .to(root.current, { opacity: 0, duration: 0.7 * f }, 2.45 * f);
  };

  if (gone) return null;
  return (
    <div className="envelope" ref={root}>
      <div className="env-bubbles" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="env-bubble" style={{ left: `${(i * 37) % 100}%`, fontSize: `${14 + ((i * 7) % 18)}px` }}>
            ♥
          </span>
        ))}
      </div>
      <div className="env-top">
        <p className="hand">a little something for</p>
        <h1>{us.her}</h1>
        <p className="hand small">
          from {us.him}, with {us.total.toLocaleString("en-US")} i love yous
        </p>
      </div>
      <div className="env-float-wrap">
        <div className="env">
          <div className="env-back" />
          <div className="env-letter">
            <p className="hand">to: {us.her}</p>
            <Doodle name="heart" className="env-heart" />
            <p className="hand">from: {us.him}</p>
          </div>
          <svg className="env-pocket" viewBox="0 0 155 100" preserveAspectRatio="none" aria-hidden>
            <polygon points="0,0 80,57 0,100" className="pk-side" />
            <polygon points="155,0 75,57 155,100" className="pk-side" />
            <polygon points="0,100 77.5,46 155,100" className="pk-bottom" />
          </svg>
          <svg className="env-flap" viewBox="0 0 155 60" preserveAspectRatio="none" aria-hidden>
            <polygon points="0,0 155,0 77.5,60" />
          </svg>
          <button className="seal" onClick={() => open(false)} aria-label="Break the seal and open" data-cursor="open me">
            <span className="seal-l">
              <i>{us.monogram}</i>
            </span>
            <span className="seal-r">
              <i>{us.monogram}</i>
            </span>
          </button>
        </div>
      </div>
      <div className="env-bottom">
        <p className="hand">tap the seal to open ♡</p>
        <p className="env-sound">sound on 🎧</p>
        <button className="env-quiet" onClick={() => open(true)}>
          or open it quietly
        </button>
      </div>
    </div>
  );
}
