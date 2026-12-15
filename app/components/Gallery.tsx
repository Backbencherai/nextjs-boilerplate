"use client";

import { useState } from "react";
import { content } from "../content";
import Photo from "./Photo";
import Title from "./Title";

export default function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="gallery wine" id="memories">
      <header className="wrap gallery-head">
        <div>
          <p className="kicker">{content.photos.length} little moments</p>
          <Title text="Pages of" accent="us" />
        </div>
        <p className="lede">Keep scrolling and our story slides by. Tap any photo to open it.</p>
      </header>
      <div className="film">
        <div className="film-track">
          {content.photos.map((p, i) => (
            <button
              key={i}
              className="polaroid"
              data-cursor="Open"
              style={{ ["--r" as string]: `${[-6, 4, -3, 7, -5, 3, -7, 5][i % 8]}deg` }}
              onClick={() => setOpen(i)}
            >
              <span className="tape" />
              <Photo src={p.src} alt={p.caption} className="pol-img" />
              <span className="pol-cap">{p.caption}</span>
            </button>
          ))}
          <div className="film-end">
            <span>To be continued</span>
            <small>for the rest of our lives</small>
          </div>
        </div>
      </div>
      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)} data-lenis-prevent>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            <Photo src={content.photos[open].src} alt={content.photos[open].caption} className="lb-img" />
            <p>{content.photos[open].caption}</p>
            <div className="lb-nav">
              <button aria-label="Previous" onClick={() => setOpen((open - 1 + content.photos.length) % content.photos.length)}>←</button>
              <button onClick={() => setOpen(null)}>Close</button>
              <button aria-label="Next" onClick={() => setOpen((open + 1) % content.photos.length)}>→</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
