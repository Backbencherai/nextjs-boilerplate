import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../../app/icons";
import { play } from "../../app/sound";
import { RING } from "./become";
import { SHAPE } from "./site";

const W = 720, H = Math.round(W / SHAPE);
/** a photo is pulled into place, then it is cut there. Many mirrors are round, so there is a circle for the faces */
export function Crop({ src, done, no }: { src: string; done: (cut: string) => void; no: () => void }) {
  const im = useRef<HTMLImageElement>(null), box = useRef<HTMLDivElement>(null), el = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number] | null>(null), [at, setAt] = useState({ x: .5, y: .35, zoom: 1 }), [bad, setBad] = useState(false);
  const held = useRef(new Map<number, [number, number]>()), gap = useRef(0);
  // how many times the photo is bigger than its window
  const [w, h] = size ?? [W, H], k = Math.min(w / W, h / H), bw = (w / k / W) * at.zoom, bh = (h / k / H) * at.zoom, unit = (v: number) => Math.min(1, Math.max(0, v)), zoomTo = (z: number) => setAt((a) => ({ ...a, zoom: Math.min(5, Math.max(1, z)) }));
  useEffect(() => { const was = document.activeElement as HTMLElement | null; el.current?.focus({ preventScroll: true }); const f = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); no(); } }; addEventListener("keydown", f, true); return () => { removeEventListener("keydown", f, true); was?.focus?.({ preventScroll: true }); }; }, []);
  const move = (e: PointerEvent) => {
    const p = held.current.get(e.pointerId), b = box.current?.getBoundingClientRect(); if (!p || !b) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; held.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (held.current.size === 2) { const [m, n] = [...held.current.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); if (gap.current) { const q = d / gap.current; setAt((a) => ({ ...a, zoom: Math.min(5, Math.max(1, a.zoom * q)) })); } gap.current = d; return; }
    setAt((a) => ({ ...a, x: bw > 1.001 ? unit(a.x - dx / (b.width * (bw - 1))) : .5, y: bh > 1.001 ? unit(a.y - dy / (b.height * (bh - 1))) : .5 }));
  };
  const up = (e: PointerEvent) => { held.current.delete(e.pointerId); gap.current = 0; };
  const cut = () => { const i = im.current; if (!i || !size) return; play("shutter", .7); const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; const sw = w / bw, sh = h / bh; g.drawImage(i, (w - sw) * at.x, (h - sh) * at.y, sw, sh, 0, 0, W, H); done(c.toDataURL("image/jpeg", .86)); };
  return <div class="cp" role="dialog" aria-modal="true" aria-label="Pull the photo into its frame" tabIndex={-1} ref={el}>
    <div class="cp-h"><h2>{bad ? "This photo can't be opened here" : "Pull it into the mirror"}</h2><p>{bad ? "Try another one, or a screenshot of it." : "Both faces inside the circle, please. Some mirrors are round."}</p></div>
    {!bad && <><div class="cp-f" ref={box} onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } held.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => { e.preventDefault(); zoomTo(at.zoom * (e.deltaY > 0 ? .94 : 1.06)); }}>
      <img ref={im} src={src} alt="" draggable={false} onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} onError={() => setBad(true)} style={{ width: `${bw * 100}%`, height: `${bh * 100}%`, left: `${-(bw - 1) * at.x * 100}%`, top: `${-(bh - 1) * at.y * 100}%`, opacity: size ? 1 : 0 }} /><i style={{ left: `${(RING[0] - RING[2]) * 100}%`, width: `${RING[2] * 200}%`, top: `${(RING[1] - RING[2] * SHAPE) * 100}%`, height: `${RING[2] * SHAPE * 200}%` }} />
    </div>
    <label class="cp-z"><I n="minus" s={18} /><input class="rng" type="range" min={1} max={5} step={.01} value={at.zoom} aria-label="Closer" style={{ "--v": `${(at.zoom - 1) * 25}%` }} onInput={(e) => zoomTo(+e.currentTarget.value)} /><I n="plus" s={18} /></label></>}
    <div class="duo"><button class="bt" type="button" onClick={no}>{bad ? "Close" : "Cancel"}</button>{!bad && <button class="bt go" type="button" disabled={!size} onClick={cut}><I n="check" s={20} />Use it</button>}</div>
  </div>;
}
