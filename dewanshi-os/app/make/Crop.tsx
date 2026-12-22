"use client";

import { useRef, useState } from "react";
import { G } from "../os/icons";
import { shrink } from "./made";

/** move the photo until both of them are in the picture, then it is cut there and made small */
export default function Crop({ src, yes, no, bad }: { src: string; yes: (pic: Uint8Array) => void; no: () => void; bad: () => void }) {
  const im = useRef<HTMLImageElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [at, setAt] = useState({ x: 0.5, y: 0.4, zoom: 1 });
  const [busy, setBusy] = useState(false);
  const held = useRef(new Map<number, { x: number; y: number }>());
  const gap = useRef(0);

  // how many times the photo is bigger than the frame, at this zoom
  const [w, h] = size ?? [4, 5];
  const k = Math.min(w / 4, h / 5);
  const [bw, bh] = [(w / (4 * k)) * at.zoom, (h / (5 * k)) * at.zoom];
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const zoomTo = (z: number) => setAt((a) => ({ ...a, zoom: Math.min(4, Math.max(1, z)) }));

  const move = (e: React.PointerEvent) => {
    const p = held.current.get(e.pointerId);
    const b = box.current?.getBoundingClientRect();
    if (!p || !b) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    held.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (held.current.size === 2) {
      const [m, n] = [...held.current.values()];
      const d = Math.hypot(m.x - n.x, m.y - n.y);
      if (gap.current) zoomTo(at.zoom * (d / gap.current));
      gap.current = d;
      return;
    }
    setAt((a) => ({ ...a, x: bw > 1.001 ? clamp(a.x - dx / (b.width * (bw - 1))) : 0.5, y: bh > 1.001 ? clamp(a.y - dy / (b.height * (bh - 1))) : 0.5 }));
  };
  const up = (e: React.PointerEvent) => {
    held.current.delete(e.pointerId);
    gap.current = 0;
  };
  const use = async () => {
    if (!im.current || busy) return;
    setBusy(true);
    const pic = await shrink(im.current, at).catch(() => null);
    if (pic) yes(pic);
    else bad();
  };

  return (
    <div className="mk-crop" role="dialog" aria-modal="true" aria-label="Move the photo into place">
      <div className="mk-crop-in">
        <h2>Both of you in the picture</h2>
        <div
          className="mk-frame"
          ref={box}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            held.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onWheel={(e) => zoomTo(at.zoom * (e.deltaY > 0 ? 0.94 : 1.06))}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={im}
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
            onError={bad}
            style={{ width: `${bw * 100}%`, height: `${bh * 100}%`, left: `${-(bw - 1) * at.x * 100}%`, top: `${-(bh - 1) * at.y * 100}%`, opacity: size ? 1 : 0 }}
          />
        </div>
        <label className="mk-zoom">
          <span>Closer</span>
          <input type="range" min={1} max={4} step={0.01} value={at.zoom} onChange={(e) => zoomTo(+e.target.value)} />
        </label>
        <div className="mk-foot">
          <button className="btn soft" onClick={no}>
            Cancel
          </button>
          <button className="btn" onClick={() => void use()} disabled={!size || busy}>
            <G n="check" /> Use this
          </button>
        </div>
      </div>
    </div>
  );
}
