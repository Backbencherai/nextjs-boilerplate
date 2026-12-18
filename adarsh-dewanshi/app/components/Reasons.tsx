"use client";

import { useEffect, useRef } from "react";
import { reasons, thumb, us } from "../content";
import { openPhoto } from "../lib/events";
import { gsap } from "../lib/gsap";
import { Doodle, Kicker } from "./ui";

/* A page torn from a notebook: things I love about you, ticked off one by one. */
const ids = reasons.map((r) => r.id);

export default function Reasons() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".rs-tick path, .rs-title-line path, .rs-circle path", { drawSVG: "0%" });
      gsap.from(".rs-paper", { y: 100, rotation: -4, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".rs-paper", start: "top 85%" } });
      gsap.to(".rs-title-line path", { drawSVG: "100%", duration: 1, ease: "power1.inOut", scrollTrigger: { trigger: ".rs-title", start: "top 75%" } });
      gsap.utils.toArray<HTMLElement>(".rs-item").forEach((li) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: li, start: "top 72%" } });
        tl.to(li.querySelector(".rs-tick path"), { drawSVG: "100%", duration: 0.45, ease: "power2.out" })
          .from(li.querySelector(".rs-text"), { opacity: 0.25, duration: 0.4 }, 0)
          .from(li.querySelector(".rs-sticker"), { scale: 0, rotation: -40, duration: 0.7, ease: "back.out(2.2)" }, 0.15);
      });
      gsap.to(".rs-circle path", { drawSVG: "100%", duration: 1.1, ease: "power1.inOut", scrollTrigger: { trigger: ".rs-more", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="reasons" id="reasons" ref={root}>
      <Kicker className="rs-kicker">chapter seven</Kicker>
      <div className="rs-paper">
        <span className="tape tape-sage" aria-hidden />
        <span className="tape tape-pink t2" aria-hidden />
        <div className="rs-holes" aria-hidden>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <h2 className="rs-title hand">
          things i love about you
          <Doodle name="underline" className="rs-title-line" />
        </h2>
        <ol className="rs-list">
          {reasons.map((r, i) => (
            <li className="rs-item" key={r.id}>
              <span className="rs-box">
                <Doodle name="box" />
                <Doodle name="check" className="rs-tick" />
              </span>
              <span className="rs-text hand">{r.text}</span>
              <button className={`rs-sticker s${i % 4}`} onClick={() => openPhoto(r.id, ids)} data-cursor="aww" aria-label="Open photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(r.id)} alt="" loading="lazy" draggable={false} />
              </button>
            </li>
          ))}
          <li className="rs-more hand">
            + {(us.total - reasons.length).toLocaleString("en-US")} more
            <span className="rs-circle-wrap">
              (i’m still counting)
              <Doodle name="circle" className="rs-circle" />
            </span>
          </li>
        </ol>
      </div>
    </section>
  );
}
