"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { onBuilt } from "./events";

/* When the opening film ends the page builds itself around the flower: a layout grid
   draws in, the header and the hero copy fly into place letter by letter, then the grid dissolves. */
export default function Assemble() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const h1 = document.querySelector<HTMLElement>(".hero-copy h1");
    // split the headline into letters once
    if (h1 && !h1.dataset.split) {
      h1.dataset.split = "1";
      h1.setAttribute("aria-label", h1.textContent || "");
      const walk = (node: Node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            (n.textContent || "").split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
              const w = document.createElement("span");
              w.className = "hw";
              w.setAttribute("aria-hidden", "true");
              Array.from(part).forEach((ch) => {
                const c = document.createElement("span");
                c.className = "hc";
                c.textContent = ch;
                w.appendChild(c);
              });
              frag.appendChild(w);
            });
            n.parentNode!.replaceChild(frag, n);
          } else walk(n);
        });
      };
      walk(h1);
    }

    const q = (s: string) => gsap.utils.toArray<HTMLElement>(s);
    const head = q(".site-head > .mark, .site-head > .links"); // the music button stays visible during the film
    const chars = q(".hero-copy h1 .hc");
    const bits = q(".hero-copy .kicker, .hero-sub, .hero-stats dt, .hero-stats dd, .hero-steps li, .hero-actions");
    const rules = q(".asm-grid i");
    if (reduce) {
      gsap.set(".asm-grid", { display: "none" });
      return;
    }
    gsap.set(head, { y: -30, opacity: 0 });
    gsap.set(chars, {
      opacity: 0,
      x: () => gsap.utils.random(-260, 260),
      y: () => gsap.utils.random(-220, 220),
      rotate: () => gsap.utils.random(-90, 90),
      scale: () => gsap.utils.random(0.3, 1.8),
    });
    gsap.set(bits, { opacity: 0, y: 24 });
    gsap.set(".hero-stats", { "--line": 0 });
    gsap.set(rules, { scaleY: 0 });

    return onBuilt(() => {
      const tl = gsap.timeline({ delay: 0.25 });
      tl.to(rules, { scaleY: 1, duration: 0.9, stagger: 0.04, ease: "power3.inOut" })
        .to(".asm-label", { opacity: 1, duration: 0.3 }, 0.3)
        .to(head, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out" }, 0.5)
        .to(chars, { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, duration: 1.4, stagger: { each: 0.018, from: "random" }, ease: "expo.out" }, 0.7)
        .to(".hero-stats", { "--line": 1, duration: 1, ease: "power3.inOut" }, 1.4)
        .to(bits, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: "power3.out" }, 1.5)
        .to(".asm-label", { opacity: 0, duration: 0.4 }, 2.4)
        .to(rules, { scaleY: 0, transformOrigin: "bottom", duration: 0.9, stagger: 0.03, ease: "power3.inOut" }, 2.5)
        .set(".asm-grid", { display: "none" });
    }, true);
  }, []);

  return (
    <div className="asm-grid" aria-hidden>
      {Array.from({ length: 13 }, (_, i) => (
        <i key={i} style={{ left: `${(i / 12) * 100}%` }} />
      ))}
      <span className="asm-label">assembling · 22,000 words · 117 languages · 1 heart</span>
    </div>
  );
}
