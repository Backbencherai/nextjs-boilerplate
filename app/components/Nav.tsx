"use client";

import { useEffect, useState } from "react";
import { content } from "../content";
import MusicPlayer from "./MusicPlayer";
import { glideTo } from "./events";

const LINKS = [
  ["#story", "Story"],
  ["#languages", "Languages"],
  ["#cards", "Cards"],
  ["#reasons", "Reasons"],
  ["#memories", "Memories"],
  ["#secret", "Secret"],
  ["#letter", "Letter"],
];

export default function Nav() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`site-head ${solid ? "solid" : ""}`}>
      <a
        href="#flower"
        className="mark"
        onClick={(e) => {
          e.preventDefault();
          glideTo("#flower");
        }}
      >
        For <em>{content.to}</em>
      </a>
      <nav className="links" aria-label="Sections">
        {LINKS.map(([h, l]) => (
          <a
            key={h}
            href={h}
            onClick={(e) => {
              e.preventDefault();
              glideTo(h);
            }}
          >
            {l}
          </a>
        ))}
      </nav>
      <MusicPlayer />
    </header>
  );
}
