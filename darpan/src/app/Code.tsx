import { useMemo } from "preact/hooks";
import { qr, qrPath } from "../lib/qr";

/** a longer text makes squares too small for a camera */
export const CODE_MOST = 1100;
/** a square code for a phone that is in the same room */
export function Code({ text, label, under = "Scan it with the other phone" }: { text: string; label: string; under?: string }) {
  const c = useMemo(() => { const q = qr(text); return q && qrPath(q); }, [text]); if (!c) return <p>This one is too long for a code. Send the link instead.</p>;
  return <figure class="code"><svg viewBox={`0 0 ${c.box} ${c.box}`} role="img" aria-label={label} shape-rendering="crispEdges"><rect width={c.box} height={c.box} fill="#fdf6e4" /><path d={c.d} fill="#3b0b11" /></svg><figcaption>{under}</figcaption></figure>;
}
