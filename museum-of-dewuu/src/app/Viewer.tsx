import { useEffect, useRef, useState } from "preact/hooks";
import { catalogue, works } from "../content";
import { file, url } from "../engine/assets";
import { photos, ratio } from "../photos";
import { download } from "../lib/savepic";
import { show } from "./director";
import { I } from "./icons";
import { guest } from "./make/become";
import { toBay } from "./Plan";
import { Scr } from "./Scr";
import { play } from "./sound";
import { mode, open } from "./state";

/** her eyes right in front of the picture: pinch, pull, double tap, wheel */
export function Viewer({ photo }: { photo: string }) {
  const c = catalogue[photo], i = photos.indexOf(photo), box = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null), [src, setSrc] = useState(""), [near, setNear] = useState(false);
  const at = useRef({ x: 0, y: 0, k: 1 }), pts = useRef(new Map<number, [number, number]>()), tap = useRef({ t: 0, x: 0, y: 0 }), swipe = useRef<[number, number] | null>(null);
  const turn = (d: number) => { play("page", 0.6); open({ id: "work", photo: photos[(i + d + photos.length) % photos.length] }); };
  const put = (soft = false) => { const e = img.current, b = box.current; if (!e || !b) return; const p = at.current, w = e.clientWidth, h = e.clientHeight, mx = Math.max(0, (w * p.k - b.clientWidth) / 2), my = Math.max(0, (h * p.k - b.clientHeight) / 2); if (p.k <= 1.01) { p.k = 1; p.x = p.y = 0; } else { p.x = Math.max(-mx, Math.min(mx, p.x)); p.y = Math.max(-my, Math.min(my, p.y)); } e.style.transition = soft ? "transform .35s cubic-bezier(.2,.7,.2,1)" : "none"; e.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.k})`; if (near !== p.k > 1) setNear(p.k > 1); };
  /** zoom so that the point under the finger stays where it is */
  const zoom = (k: number, cx: number, cy: number, soft = false) => { const r = box.current!.getBoundingClientRect(), p = at.current, x = cx - r.left - r.width / 2, y = cy - r.top - r.height / 2, n = Math.max(1, Math.min(6, k)); p.x = x - ((x - p.x) * n) / p.k; p.y = y - ((y - p.y) * n) / p.k; p.k = n; put(soft); };
  useEffect(() => { let here = true; setSrc(""); at.current = { x: 0, y: 0, k: 1 }; put(); url(`/photos/${photo}.webp`).then((u) => here && setSrc(u)).catch(() => {}); return () => { here = false; }; }, [photo]);
  useEffect(() => { const b = box.current!, f = (e: WheelEvent) => { e.preventDefault(); zoom(at.current.k * Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY); }; b.addEventListener("wheel", f, { passive: false }); return () => b.removeEventListener("wheel", f); }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [photo]);
  const down = (e: PointerEvent) => { try { box.current!.setPointerCapture(e.pointerId); } catch { /* fine */ } pts.current.set(e.pointerId, [e.clientX, e.clientY]); swipe.current = pts.current.size === 1 && at.current.k === 1 ? [e.clientX, e.clientY] : null; };
  const move = (e: PointerEvent) => {
    const m = pts.current, was = m.get(e.pointerId); if (!was) return;
    if (m.size === 2) { const [a, b] = [...m.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), x0 = (a[0] + b[0]) / 2, y0 = (a[1] + b[1]) / 2; m.set(e.pointerId, [e.clientX, e.clientY]); const [p, q] = [...m.values()], d1 = Math.hypot(p[0] - q[0], p[1] - q[1]), x1 = (p[0] + q[0]) / 2, y1 = (p[1] + q[1]) / 2; at.current.x += x1 - x0; at.current.y += y1 - y0; zoom((at.current.k * d1) / (d0 || 1), x1, y1); return; }
    m.set(e.pointerId, [e.clientX, e.clientY]);
    if (at.current.k > 1) { at.current.x += e.clientX - was[0]; at.current.y += e.clientY - was[1]; put(); }
  };
  const up = (e: PointerEvent) => {
    if (!pts.current.delete(e.pointerId)) return; const s = swipe.current; swipe.current = null; if (at.current.k > 1 && at.current.k < 1.06) { at.current.k = 1; put(true); }
    if (s && Math.abs(e.clientX - s[0]) > 60 && Math.abs(e.clientX - s[0]) > Math.abs(e.clientY - s[1]) * 1.4) { turn(e.clientX < s[0] ? 1 : -1); return; }
    const t = tap.current; if (e.timeStamp - t.t < 320 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 30) { zoom(at.current.k > 1 ? 1 : 2.6, e.clientX, e.clientY, true); t.t = 0; } else tap.current = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  const bay = works.findIndex((w) => w.hang.some((h) => h.photo === photo) || w.flip?.includes(photo)), r = ratio(photo);
  return (
    <Scr title={c.title} tone="t-dark" bare side={<span class="vw-n">{i + 1} of {photos.length}</span>}>
      <div class={`vw ${near ? "near" : ""}`}>
        <div class="vw-p" ref={box} style={{ "--r": r }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><img ref={img} key={photo} src={src || undefined} class={src ? "on" : ""} alt={c.title} draggable={false} /></div>
        <div class="vw-t">
          <div class="plq-b"><h2>{c.title}</h2><p class="plq-m">{c.medium}</p><p class="plq-t">{c.text}</p></div>
          <div class="vw-b">
            <button class="round" type="button" aria-label="Picture before" onClick={() => turn(-1)}><I n="prev" /></button>
            {guest ? <button class="btn line" type="button" onClick={async () => { play("tap"); download(await file(`/photos/${photo}.webp`), `${c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "picture"}.webp`); }}>Save it</button> : <button class="btn line" type="button" onClick={() => { play("tap"); open({ id: "shop", photo }); }}>Order a print</button>}
            {mode.value === "home" && bay >= 0 && show.value && <button class="btn line" type="button" onClick={() => { play("page"); toBay(bay); }}>Walk to it</button>}
            <button class="round" type="button" aria-label="Next picture" onClick={() => turn(1)}><I n="next" /></button>
          </div>
        </div>
      </div>
    </Scr>
  );
}
