"use client";

import { useEffect, useRef, useState } from "react";
import { site, thumb } from "../content";
import { scrollToTarget } from "../lib/events";
import { gsap } from "../lib/gsap";

export const SECTIONS = [
  { id: "idea", label: "The idea", photo: "014" },
  { id: "chapters", label: "Chapters", photo: "004" },
  { id: "around", label: "Around us", photo: "053" },
  { id: "moments", label: "Moments", photo: "046" },
  { id: "reasons", label: "Reasons", photo: "056" },
  { id: "frames", label: "Frames", photo: "060" },
  { id: "wall", label: "The wall", photo: "040" },
  { id: "letter", label: "A letter", photo: "055" },
  { id: "sayit", label: "Say it", photo: "069" },
];

export default function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [hover, setHover] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(root.current, { clipPath: "inset(0% 0% 100% 0%)", visibility: "hidden" });
      tl.current = gsap
        .timeline({ paused: true })
        .set(root.current, { visibility: "visible" })
        .to(root.current, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "expo.inOut" })
        .fromTo(".menu-link span", { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.04, ease: "expo.out" }, 0.35)
        .fromTo(".menu-foot > *, .menu-photo", { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.05 }, 0.55);
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (open) tl.current?.timeScale(1).play();
    else tl.current?.timeScale(1.6).reverse();
  }, [open]);

  const go = (id: string) => {
    onClose();
    setTimeout(() => scrollToTarget(`#${id}`), 450);
  };

  return (
    <div className="menu" ref={root} aria-hidden={!open}>
      <nav className="menu-list">
        {SECTIONS.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`menu-link ${hover === i ? "is-on" : ""}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onClick={(e) => {
              e.preventDefault();
              go(s.id);
            }}
            tabIndex={open ? 0 : -1}
            data-cursor="Go"
          >
            <span>
              <small>{String(i + 1).padStart(2, "0")}</small>
              {s.label}
            </span>
          </a>
        ))}
      </nav>
      <div className="menu-photo" aria-hidden>
        {SECTIONS.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s.id} src={thumb(s.photo)} alt="" className={hover === i ? "is-on" : ""} loading="lazy" />
        ))}
      </div>
      <div className="menu-foot">
        <span>{site.name}©</span>
        <span>{site.total.toLocaleString("en-US")} × I love you</span>
        <span>{site.languages} languages</span>
      </div>
    </div>
  );
}
