"use client";

import { useEffect, useState } from "react";
import { glideTo } from "./events";

export const SECTIONS: [string, string][] = [
  ["flower", "The flower"],
  ["story", "How it was made"],
  ["languages", "117 languages"],
  ["cards", "Love cards"],
  ["reasons", "Reasons"],
  ["bouquet", "Bouquet"],
  ["memories", "Memories"],
  ["heart", "Our heart"],
  ["secret", "A secret"],
  ["letter", "The letter"],
  ["say-it-back", "Say it back"],
  ["end", "Forever"],
];

/* Side navigator: one dot per screen, arrow keys glide between screens */
export default function SectionNav() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(els.indexOf(e.target as HTMLElement));
        });
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    els.forEach((el) => io.observe(el));

    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.classList.contains("locked")) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      const cur = els.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5;
      });
      if (["ArrowDown", "PageDown"].includes(e.key) && cur < els.length - 1) {
        e.preventDefault();
        glideTo(els[cur + 1]);
      } else if (["ArrowUp", "PageUp"].includes(e.key) && cur > 0) {
        e.preventDefault();
        glideTo(els[cur - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <nav className="secnav" aria-label="Screens">
      <span className="secnav-count">
        {String(active + 1).padStart(2, "0")}
        <small>/{SECTIONS.length}</small>
      </span>
      <ul>
        {SECTIONS.map(([id, label], i) => (
          <li key={id}>
            <button className={i === active ? "on" : ""} onClick={() => glideTo(`#${id}`)} aria-label={label} aria-current={i === active}>
              <span className="secnav-label">{label}</span>
              <i />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
