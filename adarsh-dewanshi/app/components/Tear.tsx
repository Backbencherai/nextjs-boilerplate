import type { CSSProperties } from "react";

/* The bottom edge of one chapter's paper, torn by hand and hanging over the
   next one, with the white fibres of the tear showing. */

const PAPER = {
  hero: "var(--grain), radial-gradient(circle, rgba(43, 36, 33, 0.09) 1.2px, transparent 1.6px) 0 0 / 26px 26px, var(--cream)",
  words: "var(--grain), #130a0b",
  booth: "var(--grain), radial-gradient(circle, rgba(200, 36, 58, 0.13) 2.2px, transparent 2.7px) 0 0 / 28px 28px, var(--butter)",
  live: "var(--grain), #26080f",
  story: "var(--grain), linear-gradient(90deg, var(--night) 45%, #30244e)",
  book: "var(--grain), var(--sage)",
  pile: "var(--grain), linear-gradient(90deg, rgba(200, 36, 58, 0.08) 50%, transparent 0) 0 0 / 44px 44px, linear-gradient(rgba(200, 36, 58, 0.08) 50%, transparent 0) 0 0 / 44px 44px, #f7e1de",
  memory: "var(--grain), #17473a",
  jar: "var(--grain), var(--sky)",
  sayit: "var(--grain), #fbe3d2",
  bouquet: "var(--grain), #d8e9dd",
  reasons: "var(--grain), var(--desk)",
  coupons: "var(--grain), radial-gradient(circle, rgba(90, 55, 25, 0.1) 1px, transparent 1.5px) 0 0 / 14px 14px, #d8b48a",
  openwhen: "var(--grain), #2c4a78",
  letter: "var(--grain), var(--lav)",
  question: "var(--grain), #ae1e34",
};

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function edges(seed: number) {
  const r = rand(seed);
  const paper: string[] = [];
  const fibre: string[] = [];
  let x = 0;
  let y = 8;
  while (x < 100) {
    // mostly small teeth, now and then a longer rip
    y = Math.min(24, Math.max(3, y + (r() - 0.5) * (r() < 0.15 ? 16 : 7)));
    paper.push(`${x.toFixed(2)}% ${y.toFixed(1)}px`);
    fibre.push(`${x.toFixed(2)}% ${(y + 1.5 + r() * 3.5).toFixed(1)}px`);
    x += 0.5 + r() * 1.3;
  }
  paper.push(`100% ${y.toFixed(1)}px`);
  fibre.push(`100% ${(y + 3).toFixed(1)}px`);
  const poly = (pts: string[]) => `polygon(0 0, 100% 0, ${pts.reverse().join(", ")})`;
  return { paper: poly(paper), fibre: poly(fibre) };
}

export default function Tear({ from, seed }: { from: keyof typeof PAPER; seed: number }) {
  const e = edges(seed);
  return (
    <div className={`tear tear-${from}`} aria-hidden>
      <div className="tear-in">
        <i className="tear-fibre" style={{ clipPath: e.fibre } as CSSProperties} />
        <i className="tear-paper" style={{ clipPath: e.paper, background: PAPER[from] } as CSSProperties} />
      </div>
    </div>
  );
}
