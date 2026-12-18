"use client";

import { useEffect, useRef, useState } from "react";
import { us } from "../content";
import { lockScroll, onReveal, scrollToTarget } from "../lib/events";
import { gsap, ScrollTrigger } from "../lib/gsap";
import Sound from "./Sound";

export const CHAPTERS: { id: string; label: string; extra?: boolean }[] = [
  { id: "words", label: "22,000 i love yous" },
  { id: "booth", label: "the photo booth" },
  { id: "live", label: "the live booth (camera)", extra: true },
  { id: "story", label: "our story, so far" },
  { id: "book", label: "our little book" },
  { id: "pile", label: "the pile of polaroids" },
  { id: "jar", label: "the jar of 117" },
  { id: "reasons", label: "things i love about you" },
  { id: "letter", label: "a letter" },
  { id: "question", label: "one question" },
];

export default function Nav() {
  const bar = useRef<HTMLElement>(null);
  const fill = useRef<SVGRectElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(bar.current, { autoAlpha: 0, y: -20 });
      gsap.set(".cassette", { autoAlpha: 0, y: 30 });
      const off = onReveal(() => {
        gsap.to(bar.current, { autoAlpha: 1, y: 0, duration: 1, delay: 1.2, ease: "back.out(1.6)" });
        gsap.to(".cassette", { autoAlpha: 1, y: 0, duration: 1, delay: 1.5, ease: "back.out(1.6)" });
      });
      // the heart fills up as you scroll
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (s) => fill.current?.setAttribute("y", String(100 - s.progress * 100)),
      });
      return off;
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    lockScroll(open);
    if (open) {
      gsap.set(".contents", { display: "grid" });
      gsap.fromTo(".contents-dim", { opacity: 0 }, { opacity: 1, duration: 0.4 });
      gsap.fromTo(card.current, { yPercent: -130, rotation: -10 }, { yPercent: 0, rotation: 2, duration: 0.9, ease: "back.out(1.2)" });
      gsap.fromTo(".ct-list li", { x: 30, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.05, delay: 0.35, duration: 0.5 });
    } else {
      gsap.to(card.current, { yPercent: -130, rotation: 8, duration: 0.5, ease: "power3.in" });
      gsap.to(".contents-dim", { opacity: 0, duration: 0.4, delay: 0.15, onComplete: () => void gsap.set(".contents", { display: "none" }) });
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    setTimeout(() => scrollToTarget(id === "top" ? 0 : `#${id}`), 420);
  };

  return (
    <>
      <header className="nav" ref={bar}>
        <button className="stamp" onClick={() => go("top")} data-cursor="to the top" aria-label="Back to the top">
          <span>{us.monogram}</span>
        </button>
        <div className="nav-right">
          <Sound />
          <svg className="nav-heart" viewBox="0 0 100 100" aria-hidden>
            <defs>
              <clipPath id="hfill">
                <rect ref={fill} x="0" y="100" width="100" height="100" />
              </clipPath>
            </defs>
            <path className="h-out" d="M50 86C28 70 8 55 10 33 12 17 31 10 43 21c3 3 6 6 7 9 1-3 4-6 7-9 12-11 31-4 33 12 2 22-18 37-40 53z" />
            <path className="h-in" clipPath="url(#hfill)" d="M50 86C28 70 8 55 10 33 12 17 31 10 43 21c3 3 6 6 7 9 1-3 4-6 7-9 12-11 31-4 33 12 2 22-18 37-40 53z" />
          </svg>
          <button className="nav-contents hand" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-cursor="open">
            {open ? "close ×" : "contents"}
          </button>
        </div>
      </header>
      <div className="contents" style={{ display: "none" }} aria-hidden={!open}>
        <div className="contents-dim" onClick={() => setOpen(false)} />
        <div className="ct-card" ref={card}>
          <span className="tape tape-butter" aria-hidden />
          <p className="ct-title hand">contents</p>
          <ol className="ct-list">
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  className="hand"
                  onClick={(e) => {
                    e.preventDefault();
                    go(c.id);
                  }}
                  tabIndex={open ? 0 : -1}
                  data-cursor="go"
                >
                  <span>{c.label}</span>
                  <i />
                  <b>{c.extra ? "✦" : CHAPTERS.slice(0, i + 1).filter((x) => !x.extra).length}</b>
                </a>
              </li>
            ))}
          </ol>
          <p className="ct-foot hand">
            {us.him} ♥ {us.her}
          </p>
        </div>
      </div>
    </>
  );
}
