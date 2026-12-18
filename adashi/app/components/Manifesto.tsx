"use client";

import { useEffect, useRef } from "react";
import { manifesto, site, thumb } from "../content";
import { openPhoto } from "../lib/events";
import { gsap, ScrollTrigger, SplitText } from "../lib/gsap";

function Pill({ id }: { id: string }) {
  return (
    <button className="pill-photo" onClick={() => openPhoto(id)} data-cursor="View" aria-label="Open photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(id)} alt="" loading="lazy" />
    </button>
  );
}

const STATS = [
  { n: site.total, label: "times I wrote it" },
  { n: site.languages, label: "languages" },
  { n: 71, label: "photographs of us" },
];

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // words light up as you read
      SplitText.create(".mani-text", {
        type: "words",
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.words,
            { opacity: 0.14 },
            {
              opacity: 1,
              stagger: 0.1,
              ease: "none",
              scrollTrigger: { trigger: ".mani-text", start: "top 78%", end: "bottom 55%", scrub: true },
            }
          ),
      });
      gsap.utils.toArray<HTMLElement>(".pill-photo").forEach((p, i) =>
        gsap.fromTo(
          p,
          { scale: 0, rotate: i % 2 ? 14 : -14 },
          { scale: 1, rotate: i % 2 ? 4 : -4, ease: "back.out(2)", duration: 0.9, scrollTrigger: { trigger: p, start: "top 82%" } }
        )
      );
      // numbers count up
      gsap.utils.toArray<HTMLElement>(".stat b").forEach((b) => {
        const to = Number(b.dataset.n);
        const o = { v: 0 };
        ScrollTrigger.create({
          trigger: b,
          start: "top 88%",
          once: true,
          onEnter: () =>
            gsap.to(o, { v: to, duration: 2.2, ease: "expo.out", onUpdate: () => (b.textContent = Math.round(o.v).toLocaleString("en-US")) }),
        });
      });
      gsap.from(".mani-head > *", { y: 24, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".mani-head", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  const [a, b, c] = manifesto.pills;
  return (
    <section className="manifesto" id="idea" ref={root}>
      <div className="mani-head row">
        <p className="label">(01) The idea</p>
        <p className="label right">Est. the day we met</p>
      </div>
      <p className="mani-text">
        One night I wrote <Pill id={a} /> “I love you” {site.total.toLocaleString("en-US")} times, in {site.languages} languages <Pill id={b} />,
        because saying it once never felt like enough. So here is the story of us <Pill id={c} />, told in every photograph we kept.
      </p>
      <div className="stats">
        {STATS.map((s) => (
          <div className="stat" key={s.label}>
            <b data-n={s.n}>0</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
