"use client";

import { useEffect, useRef } from "react";
import { full, letter, us } from "../content";
import { openPhoto } from "../lib/events";
import { gsap, reduced, ScrollTrigger, SplitText } from "../lib/gsap";
import { Doodle, Kicker } from "./ui";

/* The letter, on lined paper, writing itself line by line with a fountain
   pen following the words, then signing off. */

// where an element sits inside the paper, ignoring the paper's own tilt
function offset(el: HTMLElement, stop: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== stop) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}
// how wide the handwriting on a line really is
function inkWidth(el: HTMLElement) {
  const r = document.createRange();
  r.selectNodeContents(el);
  return r.getBoundingClientRect().width;
}
export default function Letter() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".lt-paper", { y: 120, rotation: 5, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: ".lt-paper", start: "top 85%" } });
      gsap.from(".lt-photo", { rotation: 22, x: 80, opacity: 0, duration: 1.2, ease: "back.out(1.4)", scrollTrigger: { trigger: ".lt-paper", start: "top 60%" } });
      if (reduced()) return;

      const paper = root.current!.querySelector<HTMLElement>(".lt-paper")!;
      const pen = root.current!.querySelector<HTMLElement>(".lt-pen")!;
      let writing: gsap.core.Timeline | null = null;
      SplitText.create(".lt-write", {
        type: "lines",
        autoSplit: true,
        onSplit(self) {
          const lines = self.lines as HTMLElement[];
          const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
          tl.set(lines, { clipPath: "inset(-30% 100% -30% 0%)" }, 0)
            .set(".lt-sign p", { opacity: 0, y: 14 }, 0)
            .set(".lt-sign .doodle path", { drawSVG: "0%" }, 0)
            .set(pen, { autoAlpha: 0 }, 0);
          let t = 0.1;
          lines.forEach((line, i) => {
            const o = offset(line, paper);
            const full = Math.max(1, line.offsetWidth);
            const w = Math.min(full, Math.max(16, inkWidth(line)));
            const y = o.y + line.offsetHeight * 0.72;
            const dur = 0.18 + w / 640;
            if (i === 0) tl.set(pen, { x: o.x, y, autoAlpha: 1 }, t);
            else {
              // lift the pen and carry it to the start of the next line
              const gap = line.parentElement !== lines[i - 1].parentElement ? 0.22 : 0.06;
              tl.to(pen, { x: o.x, y, duration: 0.2, ease: "power2.inOut" }, t);
              t += 0.2 + gap;
            }
            tl.to(line, { clipPath: `inset(-30% ${(1 - w / full) * 100}% -30% 0%)`, duration: dur }, t)
              .to(pen, { x: o.x + w, duration: dur }, t)
              .to(pen, { keyframes: { y: [y, y - 3, y + 1, y - 2, y] }, duration: dur }, t)
              .set(line, { clipPath: "inset(-30% 0% -30% 0%)" }, t + dur);
            t += dur;
          });
          // sign off, then put the pen down
          const name = paper.querySelector<HTMLElement>(".lt-name")!;
          const n = offset(name, paper);
          tl.to(".lt-sign p", { opacity: 1, y: 0, stagger: 0.25, duration: 0.5, ease: "power2.out" }, t + 0.15)
            .to(pen, { x: n.x + name.offsetWidth * 0.2, y: n.y + name.offsetHeight * 0.75, duration: 0.45, ease: "power2.inOut" }, t + 0.1)
            .to(pen, { x: n.x + name.offsetWidth, duration: 0.7, ease: "power1.inOut" }, t + 0.6)
            .to(".lt-sign .doodle path", { drawSVG: "100%", duration: 0.8, stagger: 0.2, ease: "power1.inOut" }, t + 0.7)
            .to(pen, { x: "+=60", y: "+=50", rotation: 12, autoAlpha: 0, duration: 0.6, ease: "power2.in" }, t + 1.6);
          if (writing && writing.progress() > 0) tl.progress(writing.progress()).play();
          writing = tl;
          return tl;
        },
      });
      ScrollTrigger.create({ trigger: ".lt-body", start: "top 72%", once: true, onEnter: () => writing?.play() });
      // someone scrolling past in a hurry: finish writing quicker
      ScrollTrigger.create({ trigger: ".lt-sign", start: "top 75%", once: true, onEnter: () => writing?.timeScale(2.5) });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="letter" id="letter" ref={root}>
      <Kicker className="lt-kicker">chapter thirteen</Kicker>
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
        <svg className="lt-pen" viewBox="0 0 64 64" aria-hidden>
          <g transform="rotate(36 32 64)">
            <rect x="26" y="-10" width="12" height="44" rx="5" fill="#2b2421" />
            <rect x="26" y="25" width="12" height="5" fill="#ffd37a" />
            <rect x="35.2" y="-7" width="2.6" height="22" rx="1.2" fill="#ffd37a" />
            <path d="M27 31h10l-3 19-2 14-2-14z" fill="#e2bd62" />
            <path d="M32 45v16" stroke="#2b2421" strokeWidth="0.9" />
            <circle cx="32" cy="44" r="1.4" fill="#2b2421" />
          </g>
        </svg>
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
