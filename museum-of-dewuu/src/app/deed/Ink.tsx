import { useEffect, useRef } from "preact/hooks";
import { PAD, type Sig } from "../../lib/ink";
import { drawInk, handName } from "./pen";

/** a signature, as wide as the place it stands in */
export function Ink({ sig, color, name = "" }: { sig: Sig; color: string; name?: string }) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = el.current!, draw = () => { const w = Math.round(c.clientWidth * Math.min(3, devicePixelRatio)); if (!w) return; c.width = w; c.height = Math.round(w / PAD); const g = c.getContext("2d")!; if (sig.typed) handName(g, name, 0, 0, w, color); else drawInk(g, sig.ink, 0, 0, w, color); };
    const o = new ResizeObserver(draw); o.observe(c); return () => o.disconnect();
  }, [sig, color, name]);
  return <canvas ref={el} style={{ display: "block", width: "100%", aspectRatio: String(PAD) }} />;
}
