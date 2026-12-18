"use client";

import { useEffect, useRef } from "react";
import { BOTH, captions, heroPolaroids, us } from "../content";
import { onReveal, openPhoto } from "../lib/events";
import { Draggable, gsap, reduced, touch } from "../lib/gsap";
import { Doodle, Polaroid } from "./ui";

/* Their names, written by hand, with polaroids tossed all around.
   (On a computer the polaroids can be dragged around.) */
const SPOTS = [
  { r: -9, speed: 0.6 },
  { r: 6, speed: 0.35 },
  { r: -4, speed: 0.9 },
  { r: 8, speed: 0.45 },
  { r: -6, speed: 0.7 },
  { r: 4, speed: 1 },
];

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      gsap.set(".nm", { clipPath: "inset(-10% 100% -20% 0%)" });
      gsap.set(".hero .doodle path", { drawSVG: "0%" });
      gsap.set(".hero-kicker, .hero-sub, .hero-cue span", { opacity: 0, y: 14 });
      const pols = gsap.utils.toArray<HTMLElement>(".hp");
      pols.forEach((p, i) => gsap.set(p, { y: -window.innerHeight * 1.1, rotation: SPOTS[i].r + (i % 2 ? 30 : -30), opacity: 0 }));

      const off = onReveal(() => {
        const tl = gsap.timeline({ delay: 0.15 });
        tl.to(".hero-kicker", { opacity: 1, y: 0, duration: 0.7 })
          .to(".nm-1", { clipPath: "inset(-10% 0% -20% 0%)", duration: 1.1, ease: "power2.inOut" }, 0.3)
          .to(".nm-x path", { drawSVG: "100%", duration: 0.8, ease: "power1.inOut" }, 1.2)
          .to(".nm-2", { clipPath: "inset(-10% 0% -20% 0%)", duration: 1.3, ease: "power2.inOut" }, 1.6)
          .to(".hero-squiggle path", { drawSVG: "100%", duration: 0.9, ease: "power1.inOut" }, 2.6)
          .to(".hero-sub, .hero-cue span", { opacity: 1, y: 0, stagger: 0.15, duration: 0.8 }, 2.9)
          .to(".hero-deco path", { drawSVG: "100%", stagger: 0.12, duration: 0.7 }, 3);
        pols.forEach((p, i) =>
          tl.to(p, { y: 0, rotation: SPOTS[i].r, opacity: 1, duration: 1.1, ease: "back.out(1.15)" }, 0.9 + i * 0.22)
        );
      });

      // scroll: everything drifts at its own speed
      pols.forEach((p, i) =>
        gsap.to(p.querySelector(".hp-inner"), { yPercent: -60 * SPOTS[i].speed, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } })
      );
      gsap.to(".hero-center", { yPercent: 15, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
      gsap.fromTo(".hero-cue", { autoAlpha: 1 }, { autoAlpha: 0, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "25% top", scrub: true } });

      // the polaroids can be moved around (on a computer); a tap opens them
      if (!touch()) {
        pols.forEach((p) =>
          Draggable.create(p, {
            type: "x,y",
            inertia: true,
            bounds: el,
            zIndexBoost: true,
            onPress() {
              gsap.to(p, { scale: 1.06, duration: 0.25 });
            },
            onRelease() {
              gsap.to(p, { scale: 1, duration: 0.5, ease: "back.out(2)" });
            },
            onClick() {
              openPhoto(p.dataset.id!, BOTH);
            },
          })
        );
      } else {
        pols.forEach((p) => p.addEventListener("click", () => openPhoto(p.dataset.id!, BOTH)));
      }

      // on a computer the polaroids lean towards the mouse, nearer ones more
      let unmove = () => {};
      if (!touch() && !reduced()) {
        const q = { duration: 0.9, ease: "power3" };
        const tilts = pols.map((p, i) => {
          const card = p.querySelector<HTMLElement>(".polaroid")!;
          gsap.set(card, { transformPerspective: 800 });
          return {
            d: 0.5 + SPOTS[i].speed,
            x: gsap.quickTo(card, "x", q),
            y: gsap.quickTo(card, "y", q),
            rx: gsap.quickTo(card, "rotationX", q),
            ry: gsap.quickTo(card, "rotationY", q),
          };
        });
        const move = (e: PointerEvent) => {
          if (window.scrollY > window.innerHeight) return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          tilts.forEach((t) => {
            t.x(nx * 24 * t.d);
            t.y(ny * 16 * t.d);
            t.ry(nx * 18);
            t.rx(-ny * 14);
          });
        };
        window.addEventListener("pointermove", move);
        unmove = () => window.removeEventListener("pointermove", move);
      }
      return () => {
        off();
        unmove();
      };
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      {heroPolaroids.map((id, i) => (
        <div className={`hp hp-${i}`} key={id} data-id={id} data-cursor="drag me">
          <div className="hp-inner">
            <Polaroid id={id} caption={captions[id]} tape={i} />
          </div>
        </div>
      ))}
      <div className="hero-center">
        <p className="hero-kicker hand">a scrapbook of</p>
        <h1 className="hero-names" aria-label={`${us.him} and ${us.her}`}>
          <span className="nm nm-1">{us.him}</span>
          <span className="nm-x">
            <Doodle name="heart" />
          </span>
          <span className="nm nm-2">{us.her}</span>
        </h1>
        <Doodle name="squiggle" className="hero-squiggle" />
        <p className="hero-sub">
          {BOTH.length} photos of us · {us.languages} languages · {us.total.toLocaleString("en-US")} i love yous
        </p>
      </div>
      <Doodle name="sparkle" className="hero-deco d1" />
      <Doodle name="sparkle" className="hero-deco d2" />
      <Doodle name="star" className="hero-deco d3" />
      <Doodle name="heart" className="hero-deco d4" />
      <Doodle name="loop" className="hero-deco d5" />
      <p className="hero-cue hand">
        <span>scroll, there’s more of us ↓</span>
      </p>
    </section>
  );
}
