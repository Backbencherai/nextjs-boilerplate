"use client";

import { useEffect, useRef, useState } from "react";
import { backs, captions, pile } from "../content";
import { Draggable, Flip, gsap, ScrollTrigger, seeded, touch } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { Kicker, Polaroid } from "./ui";

/* A pile of polaroids on a picnic blanket. Drag them, throw them, tap one to
   read what's written on the back. "Tidy up" lines them all up. */

const rnd = seeded(14);
const SPOTS = pile.map((_, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    // four across on a computer, two across on a phone; scattered, but
    // spaced so no photo hides another until you move it
    left: 1.6 + col * 25.3 + rnd() * 2,
    top: 1 + row * 32.8 + rnd() * 1.2,
    pl: 2.2 + (i % 2) * 50.6 + rnd() * 1,
    pt: 0.6 + Math.floor(i / 2) * 16.6 + rnd() * 0.3,
    rot: Math.round((rnd() - 0.5) * 14),
  };
});
// less tilt on a phone, where two have to fit side by side
const tilt = (i: number) => SPOTS[i].rot * (window.matchMedia("(max-width: 760px)").matches ? 0.55 : 1);
const pos = (i: number) =>
  ({ "--l": `${SPOTS[i].left}%`, "--t": `${SPOTS[i].top}%`, "--pl": `${SPOTS[i].pl}%`, "--pt": `${SPOTS[i].pt}%` }) as React.CSSProperties;

export default function Pile() {
  const root = useRef<HTMLElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [tidy, setTidy] = useState(false);
  const drags = useRef<Draggable[]>([]);

  useEffect(() => {
    const el = root.current!;
    const items = gsap.utils.toArray<HTMLElement>(".pl-item", el);
    items.forEach((it, i) => gsap.set(it, { rotation: tilt(i) }));
    const isTouch = touch();
    let z = 10;
    drags.current = items.map((it) => {
      const card = it.querySelector<HTMLElement>(".pl-card")!;
      return Draggable.create(it, {
        type: isTouch ? "x" : "x,y",
        inertia: true,
        bounds: area.current,
        allowNativeTouchScrolling: true,
        minimumMovement: 6,
        onPress() {
          it.style.zIndex = String(++z);
          gsap.to(it, { scale: 1.07, duration: 0.25 });
        },
        onRelease() {
          gsap.to(it, { scale: 1, duration: 0.6, ease: "back.out(2.4)" });
        },
        onClick() {
          const flipped = card.classList.toggle("flipped");
          sfx.tick();
          gsap.to(card, { rotationY: flipped ? 180 : 0, duration: 0.8, ease: "back.out(1.4)" });
        },
      })[0];
    });

    const ctx = gsap.context(() => {
      gsap.from(".pl-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 70%" } });
      gsap.from(".pl-item .pl-drop", {
        y: -window.innerHeight * 0.9,
        rotation: () => gsap.utils.random(-60, 60),
        opacity: 0,
        duration: 1,
        stagger: 0.08,
        ease: "back.out(1.1)",
        scrollTrigger: { trigger: ".pl-area", start: "top 75%" },
      });
    }, el);
    return () => {
      ctx.revert();
      drags.current.forEach((d) => d.kill());
    };
  }, []);

  const toggle = () => {
    const items = gsap.utils.toArray<HTMLElement>(".pl-item", root.current!);
    const state = Flip.getState(items);
    const next = !tidy;
    area.current!.classList.toggle("tidy", next);
    items.forEach((it, i) => gsap.set(it, { x: 0, y: 0, rotation: next ? 0 : tilt(i) }));
    drags.current.forEach((d) => d.update());
    Flip.from(state, {
      duration: 1,
      ease: "expo.inOut",
      stagger: 0.035,
      absolute: true,
      onComplete: () => {
        drags.current.forEach((d) => d.update());
        ScrollTrigger.refresh();
      },
    });
    setTidy(next);
  };

  return (
    <section className="pile" id="pile" ref={root}>
      <div className="pl-head">
        <Kicker>chapter five</Kicker>
        <h2 className="display">
          the <em>pile</em>
        </h2>
        <p className="pl-sub">
          <span className="only-mouse">drag them around, throw them, click one to read the back.</span>
          <span className="only-touch">slide them around, tap one to read the back.</span>
        </p>
        <button className="pl-tidy hand" onClick={toggle} data-cursor={tidy ? "mess it up" : "tidy up"}>
          {tidy ? "make a mess again ✿" : "tidy up ✧"}
        </button>
      </div>
      <div className="pl-area" ref={area}>
        {pile.map((id, i) => (
          <div className="pl-item" key={id} style={pos(i)} data-cursor="drag · tap to flip">
            <div className="pl-drop">
              <div className="pl-card">
                <div className="pl-front">
                  <Polaroid id={id} caption={captions[id]} tape={i} />
                </div>
                <div className="pl-back">
                  <p className="hand">{backs[id] || captions[id]}</p>
                  <span className="hand pl-sign">— A ♥ D</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
