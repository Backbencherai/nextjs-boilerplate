"use client";

import { useMemo } from "react";
import { content } from "../content";
import Title from "./Title";

const COLS = 15;
const ROWS = 13;

export default function HeartMosaic() {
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
    <section className="band paper mosaic" id="heart">
      <header className="sec-head">
        <p className="kicker">Every photo we have</p>
        <Title text={`${n} photos,`} accent="one heart" />
      </header>
      <div className="mosaic-grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {cells.map((cell, i) => (
          <span
            key={i}
            className="mosaic-cell"
            style={{
              gridColumn: cell.c + 1,
              gridRow: cell.r + 1,
              backgroundImage: `url(/photos/mosaic/${String((i * 7) % n).padStart(3, "0")}.jpg)`,
            }}
          />
        ))}
      </div>
    </section>
  );
}
