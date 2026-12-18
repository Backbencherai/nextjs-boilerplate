"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "../content";
import { lockScroll, onReveal, scrollToTarget } from "../lib/events";
import { gsap, ScrollTrigger } from "../lib/gsap";
import Menu from "./Menu";
import Sound from "./Sound";

export default function Nav() {
  const bar = useRef<HTMLElement>(null);
  const prog = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(bar.current, { autoAlpha: 0, y: -16 });
      const off = onReveal(() => gsap.to(bar.current, { autoAlpha: 1, y: 0, duration: 1, delay: 0.6, ease: "power3.out" }));
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (s) => prog.current && (prog.current.style.transform = `scaleX(${s.progress})`),
      });
      return off;
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    lockScroll(open);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    if (open) window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <header className={`nav ${open ? "is-open" : ""}`} ref={bar}>
        <a
          className="nav-mark"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setOpen(false);
            scrollToTarget(0);
          }}
          data-cursor="Top"
        >
          {site.name}
          <sup>©</sup>
        </a>
        <p className="nav-tag">{site.tagline}</p>
        <div className="nav-right">
          <Sound />
          <button className="nav-menu" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-cursor={open ? "Close" : "Menu"}>
            <span className="nav-menu-label">{open ? "Close" : "Menu"}</span>
            <span className="burger" aria-hidden>
              <i />
              <i />
            </span>
          </button>
        </div>
        <span className="nav-prog" aria-hidden>
          <span ref={prog} />
        </span>
      </header>
      <Menu open={open} onClose={() => setOpen(false)} />
    </>
  );
}
