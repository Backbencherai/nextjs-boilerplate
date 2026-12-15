"use client";

import { useMemo } from "react";
import { content } from "../content";
import Reveal, { useInView } from "./Reveal";

const COLS = 15;
const ROWS = 13;

export default function HeartMosaic() {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);
  const cells = useMemo(() => {
    const out: { c: number; r: number; d: number }[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = ((c + 0.5) / COLS) * 2.6 - 1.3;
        const y = 1.25 - ((r + 0.5) / ROWS) * 2.6;
        const v = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y;
        if (v <= 0) out.push({ c, r, d: Math.hypot(x, y - 0.2) });
      }
    }
    return out;
  }, []);
  const n = content.mosaicCount;
  return (
    <section className="section mosaic" id="heart">
      <Reveal>
        <p className="eyebrow">every photo we have</p>
        <h2 className="title">
          {n} photos, <span className="accent">one heart</span>
        </h2>
      </Reveal>
      <div ref={ref} className={`mosaic-grid ${inView ? "in" : ""}`} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {cells.map((cell, i) => (
          <span
            key={i}
            className="mosaic-cell"
            style={{
              gridColumn: cell.c + 1,
              gridRow: cell.r + 1,
              backgroundImage: `url(/photos/mosaic/${String((i * 7) % n).padStart(3, "0")}.jpg)`,
              animationDelay: `${Math.round(cell.d * 700)}ms, ${Math.round(cell.d * 700) + 1200}ms`,
            }}
          />
        ))}
      </div>
    </section>
  );
}
