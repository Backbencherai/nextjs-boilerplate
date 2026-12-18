"use client";

import { Fragment, useEffect, useRef } from "react";
import { reasons, thumb } from "../content";
import { openPhoto } from "../lib/events";
import { gsap } from "../lib/gsap";

const ids = reasons.map((r) => r.id);

/* Reasons, as a stack of cards: each new one slides over the last. */
export default function Reasons() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".rs-card");
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (next) {
          gsap.to(card.querySelector(".rs-inner"), {
            scale: 0.92,
            yPercent: -2,
            ease: "none",
            scrollTrigger: { trigger: next, start: "top bottom", end: "top 12%", scrub: true },
          });
        }
        gsap.from(card.querySelectorAll(".rs-text .w"), {
          yPercent: 110,
          stagger: 0.04,
          duration: 1,
          ease: "expo.out",
          scrollTrigger: { trigger: card, start: "top 70%" },
        });
        gsap.fromTo(card.querySelector(".rs-photo img"), { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "top 12%", scrub: true } });
      });
      gsap.from(".rs-head > *", { y: 30, opacity: 0, stagger: 0.08, duration: 0.9, scrollTrigger: { trigger: ".rs-head", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="reasons" id="reasons" ref={root}>
      <div className="rs-head">
        <p className="label">(05) Reasons</p>
        <h2 className="display">
          A very short list
          <br />
          <em className="serif">of why it’s you</em>
        </h2>
        <p className="label right">(I’d need a lot more websites)</p>
      </div>
      <div className="rs-stack">
        {reasons.map((r, i) => (
          <article className={`rs-card c${i % 4}`} key={r.id} style={{ top: `calc(var(--nav-h) + ${i * 12}px)` }}>
            <div className="rs-inner">
              <div className="rs-top">
                <span>R/{String(i + 1).padStart(2, "0")}</span>
                <span>
                  {String(i + 1).padStart(2, "0")} of {String(reasons.length).padStart(2, "0")}
                </span>
              </div>
              <h3 className="rs-text">
                {r.text.split(" ").map((w, j) => (
                  <Fragment key={j}>
                    <span className="wm">
                      <span className="w">{w}</span>
                    </span>{" "}
                  </Fragment>
                ))}
              </h3>
              <button className="rs-photo" onClick={() => openPhoto(r.id, ids)} data-cursor="Open" aria-label="Open photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(r.id)} alt="" loading="lazy" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
