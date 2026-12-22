"use client";

import { useMemo } from "react";
import { qr, qrPath } from "../lib/qr";

/** a longer text makes squares too small for a camera */
export const CODE_MOST = 1100;

/** a square code for a phone that is in the same room */
export default function Code({ text, label }: { text: string; label: string }) {
  const c = useMemo(() => {
    const q = qr(text);
    return q && qrPath(q);
  }, [text]);
  if (!c) return <p className="pp-code-no">This one is too long for a code. Send the link instead.</p>;
  return (
    <figure className="pp-code">
      <svg viewBox={`0 0 ${c.box} ${c.box}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={c.box} height={c.box} fill="#fff" />
        <path d={c.d} fill="#1c0a13" />
      </svg>
      <figcaption>Point the other phone’s camera at it</figcaption>
    </figure>
  );
}
