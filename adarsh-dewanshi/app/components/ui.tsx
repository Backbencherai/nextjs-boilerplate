import type { CSSProperties, ReactNode } from "react";
import { thumb, full } from "../content";
import { focus, ratio } from "../data/ratio";

/* Small pieces of the scrapbook: polaroids, washi tape and hand-drawn doodles. */

export const DOODLES = {
  heart: { vb: "0 0 100 100", d: "M50 84C30 70 10 55 12 34 14 18 32 12 44 22c3 3 5 6 6 9 1-3 3-6 6-9 12-10 30-4 32 12 2 21-18 36-38 50" },
  sparkle: { vb: "0 0 100 100", d: "M50 8c3 30 10 38 42 42-32 4-39 12-42 42-3-30-10-38-42-42 32-4 39-12 42-42z" },
  squiggle: { vb: "0 0 220 40", d: "M4 26C24 8 40 38 62 22S100 6 120 24s38 14 58-2 28-6 38 4" },
  underline: { vb: "0 0 220 30", d: "M4 18c50-10 120-12 212-6M30 25c40-5 90-6 150-3" },
  arrow: { vb: "0 0 130 80", d: "M8 66C30 20 80 8 118 34M100 20l19 15-22 8" },
  circle: { vb: "0 0 200 90", d: "M30 22C70 4 170 6 188 38c16 32-70 48-120 44C20 78 2 56 22 32 40 12 90 8 120 12" },
  box: { vb: "0 0 50 50", d: "M7 9c12-2 24-1 36 0 1 11 2 22 0 33-12 1-23 1-35 0-1-11-2-22-1-33z" },
  check: { vb: "0 0 50 50", d: "M10 26c5 5 8 10 12 15 6-13 14-26 26-38" },
  star: { vb: "0 0 100 100", d: "M50 10l11 26 28 3-21 19 6 28-24-15-24 15 6-28-21-19 28-3z" },
  loop: { vb: "0 0 160 60", d: "M4 44c30 4 50-30 40-34S20 30 46 40s70-34 60-36-20 30 8 34 36-16 42-14" },
};
export type DoodleName = keyof typeof DOODLES;

export function Doodle({ name, className = "", style }: { name: DoodleName; className?: string; style?: CSSProperties }) {
  const d = DOODLES[name];
  return (
    <svg className={`doodle doodle-${name} ${className}`} viewBox={d.vb} style={style} aria-hidden fill="none">
      <path d={d.d} />
    </svg>
  );
}

const TAPES = ["pink", "sky", "butter", "sage", "dots"] as const;
export function Tape({ kind = 0, className = "" }: { kind?: number; className?: string }) {
  return <span className={`tape tape-${TAPES[kind % TAPES.length]} ${className}`} aria-hidden />;
}

export function Polaroid({
  id,
  caption,
  size = "thumb",
  tape,
  className = "",
  style,
  children,
}: {
  id: string;
  caption?: string;
  size?: "thumb" | "full";
  tape?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  // each polaroid keeps something of its photo's shape, within reason
  const r = Math.min(1.3, Math.max(0.76, ratio[id] ?? 0.8));
  return (
    <figure className={`polaroid ${className}`} style={{ "--r": r, ...style } as CSSProperties} data-id={id}>
      {tape !== undefined && <Tape kind={tape} />}
      <div className="pol-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={size === "full" ? full(id) : thumb(id)} alt={caption || "us"} loading="lazy" draggable={false} style={{ objectPosition: focus[id] || "50% 40%" }} />
      </div>
      {caption !== undefined && <figcaption className="hand">{caption}</figcaption>}
      {children}
    </figure>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`kicker hand ${className}`}>{children}</p>;
}
