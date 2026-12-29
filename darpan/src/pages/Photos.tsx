import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CanvasTexture, Texture } from "three";
import type { FrameAct } from "../acts/frame";
import { flat, frames, home, stage } from "../app/director";
import { them } from "../app/guest";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, go, say, shiver } from "../app/state";
import { us } from "../content";
import { decode, file } from "../engine/assets";
import { tex } from "../engine/tex";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { photo, photos, ratio } from "../photos";
import { Look } from "../story/look";
import { clamp, ease } from "../story/track";
import { sheet } from "../world/frame";
import { Room, Window } from "./parts";
import { backOf, pens } from "./sheet";

/* Every photo hangs on a chain in a carved frame. Turn it round, and there is something written on the back. */
const jpg = async (id: string) => { const b = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); if ("close" in b) b.close(); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };
/** the sheet from the back, on a dark ground */
const note = async (id: string, n: number) => { await pens(); const s = backOf(photo(id).note, ratio(id), n, 1300), c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const g = c.getContext("2d")!; g.fillStyle = "#2a0f0a"; g.fillRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };
const nameOf = (id: string) => `${photo(id).note.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`;
/** all of them, none of them cut */
function All({ pick }: { pick: (id: string) => void }) {
  return <Room name="All of us" class="al"><p class="lead">{them.here ? `Everything so far, ${us.pet}.` : "Both of us in every single one. That was the only rule."}</p><div class="al-g">{photos.map((p) => <button type="button" key={p.id} aria-label={`Look at: ${p.note}`} style={{ "--r": ratio(p.id) }} onClick={() => pick(p.id)}><Pic id={p.id} h={ratio(p.id) > 1 ? 420 : 620} /></button>)}</div><p class="lead">There is room for more on this wall.</p></Room>;
}
export function PhotosPage({ n, all }: { n?: number; all?: boolean }) {
  const ids = useMemo(() => photos.map((p) => p.id), []), first = useMemo(() => n ?? Math.max(0, ids.indexOf(home.value?.shown ?? "")), []), [side, set] = useState(first * 2), [busy, setBusy] = useState(false), i = Math.min(ids.length - 1, side >> 1), turned = side % 2 === 1, last = ids.length * 2 - 1;
  const L = useRef({ side: first * 2, act: null as FrameAct | null, here: true, texs: new Map<number, Texture | null>(), backs: new Map<number, CanvasTexture>(), id: -1, x: 0, x0: 0, y0: 0, t: 0, v: 0, far: 0, a0: 0, since: 0 }).current, look = useMemo(() => new Look(), []);
  /** turns it to this side. Two sides belong to every photo: the photo, and what is written on its back */
  const to = (k: number) => { const m = clamp(k, 0, last), by = Math.abs(m - L.side); if (L.act) L.act.goal = m; if (!by) return; L.side = m; set(m); play("swing", .55); if (shiver.value) buzz(6); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (all) return; const d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); to(Math.abs(d) === 2 ? (L.side >> 1) * 2 + d : L.side + d); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [all]);
  useEffect(() => { L.here = true; void pens().then(() => { for (const t of L.backs.values()) t.dispose(); L.backs.clear(); }); return () => { L.here = false; for (const t of L.texs.values()) t?.dispose(); for (const t of L.backs.values()) t.dispose(); L.texs.clear(); L.backs.clear(); }; }, []);
  /** the photo itself, and the next ones already */
  const want = (k: number) => { if (k < 0 || k >= ids.length || L.texs.has(k)) return; L.texs.set(k, null); void tex(`/photos/${ids[k]}.webp`, { mips: true, sharp: 8 }).then((t) => { if (!L.here || Math.abs(k - (L.side >> 1)) > 3) { t.dispose(); L.texs.delete(k); } else { stage.gl.initTexture(t); L.texs.set(k, t); } }).catch(() => L.texs.delete(k)); };
  const written = (k: number) => { let t = L.backs.get(k); if (!t && k >= 0 && k < ids.length) { t = sheet(backOf(photo(ids[k]).note, ratio(ids[k]), k + 1)); L.backs.set(k, t); for (const [m, old] of L.backs) if (Math.abs(m - (L.side >> 1)) > 2) { old.dispose(); L.backs.delete(m); } } return t ?? null; };
  const make = () => {
    const f = (L.act = frames); f.ratio = (k) => ratio(ids[k]); f.last = ids.length - 1; f.photo = (k) => L.texs.get(k) ?? home.value?.has(ids[k]) ?? null; f.back = written; f.a = f.goal = L.side; f.v = 0; f.held = false; f.passed = () => play("ting", .10); const cut = !all && L.side === first * 2 && ids[first] === home.value?.shown && !calm.value; f.close = cut ? 1 : 0;
    return { lay: (free: number[]) => { f.box = free; }, tick: (t: number, dt: number, q: number) => { const k = L.side >> 1; for (const d of [0, 1, -1, 2]) want(k + d); for (const [m, t] of L.texs) if (t && Math.abs(m - k) > 3) { t.dispose(); L.texs.delete(m); } f.close = cut ? 1 - ease.both(clamp((q - .06) / 1.25)) : 0; return f.look(look.clean(), t, dt); }, end: () => { f.end(); void home.value?.keep(ids[L.side >> 1]); L.act = null; } };
  };
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0 || !L.act) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = L.x0 = e.clientX; L.y0 = e.clientY; L.t = L.since = e.timeStamp; L.v = L.far = 0; L.a0 = L.act.a; };
  const wide = () => Math.min(innerWidth * .62, 460);
  const move = (e: PointerEvent) => { const f = L.act; if (e.pointerId !== L.id || !f) return; const dx = e.clientX - L.x; L.far = Math.max(L.far, Math.abs(e.clientX - L.x0)); L.v = L.v * .6 + (dx / Math.max(1, e.timeStamp - L.t)) * .4; L.t = e.timeStamp; L.x = e.clientX; if (L.far < 7) return; f.held = true; let a = L.a0 - (e.clientX - L.x0) / wide(); if (a < 0) a *= .3; if (a > last) a = last + (a - last) * .3; f.v = (a - f.a) / .03; f.a = a; };
  const up = (e: PointerEvent) => { const f = L.act; if (e.pointerId !== L.id || !f) return; L.id = -1; f.held = false; if (L.far < 7) { if (e.type === "pointerup" && e.timeStamp - L.since < 600) to(turned ? side - 1 : side + 1); return; } f.v = clamp((-L.v * 1000) / wide(), -9, 9); const near = Math.round(f.a + f.v * .16), k = clamp(near === L.side && Math.abs(f.a - L.side) > .22 ? L.side + Math.sign(f.a - L.side) : near, L.side - 1, L.side + 1); if (k === L.side) f.goal = k; else to(k); };
  const out = async () => { if (busy) return; play("tap"); setBusy(true); try { const id = ids[i], b = turned ? await note(id, i + 1) : await jpg(id); if (!b) throw 0; if (canSendPictures()) { if ((await sendPicture(b, nameOf(id))) === "saved") say("Saved to your pictures."); } else { download(b, nameOf(id)); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { setBusy(false); } };
  const sends = canSendPictures();
  if (all) return <All pick={(id) => { play("tap"); const k = ids.indexOf(id) * 2; L.side = k; set(k); back(); }} />;
  return <Window name="Photos" class={`ph${turned ? " turned" : ""}`} make={make} side={<button type="button" class="mi" aria-label="All photos at once" onClick={() => { play("tap"); go({ id: "photos", all: true }); }}><I n="grid" /></button>}
    over={<div class="ph-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{flat.value && <figure key={side}>{turned ? <p>{photo(ids[i]).note}</p> : <Pic id={ids[i]} h={1100} now />}</figure>}</div>}>
    <p class="unseen" aria-live="polite">{photo(ids[i]).note}</p>
    <div class="ph-b"><button type="button" class="mi" aria-label="The photo before" disabled={i === 0} onClick={() => to((i - 1) * 2)}><I n="prev" /></button><button type="button" class="bt go" onClick={() => to(turned ? side - 1 : side + 1)}><I n="flip" s={20} />{turned ? "Back to the photo" : "Turn it round"}</button><button type="button" class="mi" aria-label="The next photo" disabled={i === ids.length - 1} onClick={() => to((i + 1) * 2)}><I n="next" /></button></div>
    <div class="ph-c"><span>{i + 1} of {ids.length}</span><button type="button" class="ln" disabled={busy} onClick={() => void out()}><I n={sends ? "share" : "save"} s={18} />{sends ? "Send" : "Save"} {turned ? "the note" : "the photo"}</button></div>
  </Window>;
}
