"use client";

import { useEffect, useRef, useState } from "react";
import { content } from "../content";

/* Floating hearts in the background, hearts on every tap, and optional music */
export default function Ambient() {
  const layer = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [hasMusic, setHasMusic] = useState(Boolean(content.music));

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = layer.current;
      if (!el) return;
      for (let k = 0; k < 6; k++) {
        const h = document.createElement("span");
        h.className = "tap-heart";
        h.textContent = "♥";
        h.style.left = `${e.clientX}px`;
        h.style.top = `${e.clientY}px`;
        h.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
        h.style.setProperty("--dy", `${-40 - Math.random() * 90}px`);
        h.style.setProperty("--s", `${0.6 + Math.random() * 0.8}`);
        el.appendChild(h);
        setTimeout(() => h.remove(), 1200);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      try {
        await a.play();
        setPlaying(true);
      } catch {
        setHasMusic(false);
      }
    }
  };

  return (
    <>
      <div className="float-hearts" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 53) % 100}%`,
              animationDuration: `${14 + ((i * 7) % 12)}s`,
              animationDelay: `${-((i * 3.7) % 20)}s`,
              fontSize: `${10 + ((i * 5) % 16)}px`,
            }}
          >
            ♥
          </span>
        ))}
      </div>
      <div ref={layer} className="tap-layer" aria-hidden />
      {hasMusic && (
        <>
          <audio ref={audio} src={content.music} loop onError={() => setHasMusic(false)} />
          <button className="music-btn" onClick={toggle} aria-label="Toggle music">
            {playing ? "❚❚ music" : "♪ play our song"}
          </button>
        </>
      )}
    </>
  );
}
