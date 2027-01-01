import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { flat } from "../app/director";
import { them } from "../app/guest";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, go, say, shiver } from "../app/state";
import { us } from "../content";
import { decode, file } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { photo, photos, ratio } from "../photos";
import { clamp } from "../story/script";
import { Room, Window } from "./parts";
import { Wall } from "./photos/wall";

/* All our photos, on wooden cubes. */
const jpg = async (id: string) => { const b = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); if ("close" in b) b.close(); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };
const nameOf = (id: string) => `${photo(id).note.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`;
/** the one she looked at last */
let last = 0;
/** all of them, none of them cut */
function All({ pick }: { pick: (id: string) => void }) {
  return <Room name="All of us" c="#f5d98c" class="al" lead={them.here ? `Everything so far, ${us.pet}.` : "Both of us in every single one. That was the only rule."}><div class="al-g">{photos.map((p, i) => <button type="button" key={p.id} aria-label={`Look at: ${p.note}`} style={{ "--r": ratio(p.id), "--t": `${((i * 47) % 5) - 2}deg` }} onClick={() => pick(p.id)}><Pic id={p.id} h={ratio(p.id) > 1 ? 420 : 620} /></button>)}</div><p class="lead">There's room for more on this table.</p></Room>;
}
export function PhotosPage({ n, all }: { n?: number; all?: boolean }) {
  const ids = useMemo(() => photos.map((p) => p.id), []), [i, set] = useState(() => clamp(n ?? last, 0, ids.length - 1)), [busy, setBusy] = useState(false), W = useRef<Wall | null>(null), f = useRef({ id: -1, x0: 0, y0: 0, x: 0, t: 0, v: 0, far: 0, rail: false, since: 0 }).current, heard = useRef(0);
  useEffect(() => { last = i; }, [i]);
  const to = (k: number) => { const m = clamp(k, 0, ids.length - 1); if (m === i) { if (m !== k) play("no"); return; } set(m); W.current?.to(m); if (shiver.value) buzz(6); };
  useEffect(() => { if (all) return; const key = (e: KeyboardEvent) => { const d = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); to(i + d); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [all, i]);
  const make = () => { const w = (W.current = new Wall(ids, i)); w.on = (k, what) => { set(k); const now = performance.now(); if (what === "drag") { if (now - heard.current > 55) { heard.current = now; play("tick", .5); if (shiver.value) buzz(4); } } else play("cubes", what === "fly" ? 1.5 : 1); }; return { lay: (a: [number, number, number, number]) => w.lay(a), tick: (t: number, dt: number, q: number) => w.tick(t, dt, q), end: () => { w.end(); W.current = null; } }; };
  const X = (e: PointerEvent) => (e.clientX / innerWidth) * 2 - 1, Y = (e: PointerEvent) => 1 - (e.clientY / innerHeight) * 2, wide = () => Math.min(innerWidth * .8, 520);
  const down = (e: PointerEvent) => { if (e.button > 0 || f.id >= 0) return; f.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } f.x0 = f.x = e.clientX; f.y0 = e.clientY; f.t = f.since = e.timeStamp; f.v = f.far = 0; const r = W.current?.onRail(X(e), Y(e)) ?? null; f.rail = r !== null; if (r !== null) { play("pick", .6); W.current!.push(r); } };
  const move = (e: PointerEvent) => { if (e.pointerId !== f.id) return; const w = W.current; f.far = Math.max(f.far, Math.abs(e.clientX - f.x0)); f.v = f.v * .6 + ((e.clientX - f.x) / Math.max(1, e.timeStamp - f.t)) * .4; f.x = e.clientX; f.t = e.timeStamp; if (f.rail) w?.push(w.onRail(X(e), Y(e), true)); else if (f.far > 8) w?.stroke((e.clientX - f.x0) / wide()); };
  const up = (e: PointerEvent) => { if (e.pointerId !== f.id) return; f.id = -1; const w = W.current; if (f.rail) { w?.push(null); play("land", .7); return; } const by = (e.clientX - f.x0) / wide(), fast = (f.v * 1000) / innerWidth; if (w) { if (f.far > 8) w.drop(by, e.type === "pointerup" ? fast : 0); else if (e.type === "pointerup" && e.timeStamp - f.since < 600) to(i === ids.length - 1 ? 0 : e.clientX < innerWidth * .3 && i ? i - 1 : i + 1); } else if (Math.abs(by) > .2) to(i - Math.sign(by)); };
  const out = async () => { if (busy) return; play("tap"); setBusy(true); try { const id = ids[i], b = await jpg(id); if (!b) throw 0; if (canSendPictures()) { if ((await sendPicture(b, nameOf(id))) === "saved") say("Saved to your pictures."); } else { download(b, nameOf(id)); say("Saved to your pictures."); } } catch { say("That didn't work, sorry."); } finally { setBusy(false); } };
  if (all) return <All pick={(id) => { play("tap"); last = ids.indexOf(id); back(); }} />;
  return <Window name="Photos" class="ph" make={make} side={<button type="button" class="kn" aria-label="All photos at once" onClick={() => { play("tap"); go({ id: "photos", all: true }); }}><I n="grid" /></button>}
    over={<div class="ph-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{flat.value && <Pic key={i} id={ids[i]} h={1100} now />}</div>}>
    <p class="ph-n" aria-live="polite" key={i} dir="auto">{photo(ids[i]).note}</p>
    <div class="ph-b"><button type="button" class="kn" aria-label="The photo before" disabled={i === 0} onClick={() => to(i - 1)}><I n="prev" /></button><span class="ph-c">{i + 1} of {ids.length}</span><button type="button" class="kn" aria-label="The next photo" disabled={i === ids.length - 1} onClick={() => to(i + 1)}><I n="next" /></button></div>
    <div class="ph-d"><button type="button" class="ln" disabled={busy} onClick={() => void out()}><I n={canSendPictures() ? "share" : "save"} s={19} />{canSendPictures() ? "Send it" : "Save it"}</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: ids[i] }); }}><I n="print" s={19} />Print it</button></div>
  </Window>;
}
