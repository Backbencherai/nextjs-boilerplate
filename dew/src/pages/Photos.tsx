import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Texture } from "three";
import { flat } from "../app/director";
import { them } from "../app/guest";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, go, mouse, say, shiver } from "../app/state";
import { us } from "../content";
import { decode, file } from "../engine/assets";
import { tex } from "../engine/tex";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { photo, photos, ratio } from "../photos";
import type { Box, Pane } from "../world/pane";
import { Room, Window } from "./parts";

/* Every photo stands behind misted glass and clears up by itself. Whoever breathes on it can write something over it. */
const jpg = async (id: string) => { const b = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); if ("close" in b) b.close(); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };
const nameOf = (id: string) => `${photo(id).note.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`;
/** all of them, none of them cut */
function All({ pick }: { pick: (id: string) => void }) {
  return <Room name="All of us" class="al"><p class="lead">{them.here ? `Everything so far, ${us.pet}.` : "Both of us in every single one. That was the only rule."}</p><div class="al-g">{photos.map((p) => <button type="button" key={p.id} aria-label={`Look at: ${p.note}`} style={{ "--r": ratio(p.id) }} onClick={() => pick(p.id)}><Pic id={p.id} h={ratio(p.id) > 1 ? 420 : 620} /></button>)}</div><p class="lead">There's room for more.</p></Room>;
}
export function PhotosPage({ n, all }: { n?: number; all?: boolean }) {
  const ids = useMemo(() => photos.map((p) => p.id), []), [i, set] = useState(Math.min(n ?? 0, ids.length - 1)), [misty, setMisty] = useState(false), [wrote, setWrote] = useState(false), [busy, setBusy] = useState(false), P = useRef<Pane | null>(null);
  const L = useRef({ i, now: -1, open: 0, dx: 0, misty: false, idle: 0, free: [0, 0, 0, 0] as number[], id: -1, x: 0, y: 0, x0: 0, t: 0, v: 0, far: 0, squeak: 0, texs: new Map<number, Texture | null>(), box: null as Box | null, from: 0, here: true }).current;
  const to = (k: number) => { const m = Math.max(0, Math.min(ids.length - 1, k)); if (m === L.i) return; L.from = Math.sign(m - L.i); L.i = m; set(m); if (L.misty) clearUp(); play("air", .35); }, clearUp = () => { L.misty = false; setMisty(false); setWrote(false); };
  const breathe = () => { if (L.misty) { play("tap"); clearUp(); return; } play("breath", 1); if (shiver.value) buzz([4, 30, 4, 30, 4]); L.misty = true; L.idle = 0; setMisty(true); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (all) return; if (e.key === "ArrowRight" || e.key === "ArrowUp") to(L.i + 1); else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to(L.i - 1); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [all]);
  useEffect(() => { L.here = true; return () => { L.here = false; for (const t of L.texs.values()) t?.dispose(); L.texs.clear(); }; }, []);
  /** the photo itself, and the next ones already */
  const want = (k: number) => { if (k < 0 || k >= ids.length || L.texs.has(k)) return; L.texs.set(k, null); void tex(`/photos/${ids[k]}.webp`, { mips: true, sharp: 4 }).then((t) => { if (!L.here || Math.abs(k - L.i) > 3) { t.dispose(); L.texs.delete(k); } else L.texs.set(k, t); }).catch(() => L.texs.delete(k)); };
  const place = (k: number): Box => { const [top, low, left, right] = L.free, W = innerWidth - left - right, H = innerHeight - top - low, e = Math.min(12, W * .022), r = ratio(ids[k]), h = Math.min(H - 2 * e - 10, (W - 2 * e - (W < 700 ? 26 : 60)) / r), w = h * r; return { x: left + (W - w) / 2 - e, y: top + (H - h) / 2 - e, w: w + 2 * e, h: h + 2 * e }; };
  const tick = (p: Pane, _t: number, dt: number, q: number) => {
    want(L.i); want(L.i + 1); want(L.i - 1); const slow = calm.value, near = L.now === L.i, k = near && L.texs.get(L.now) && !L.misty && q > .5 ? 1 - Math.min(1, Math.abs(L.dx) / (innerWidth * .42)) : 0; L.open = L.open < k ? Math.min(k, L.open + dt / (slow ? .3 : 1.0)) : Math.max(k, L.open - dt / (L.misty ? .55 : .26));
    if (!near && L.open <= .001 && L.texs.get(L.i)) { L.now = L.i; if (L.id < 0) L.dx = L.from * innerWidth * .10; p.u.uClear.value.y = 1 + L.now * 3.7; for (const [m, t] of L.texs) if (Math.abs(m - L.i) > 3 && t) { t.dispose(); L.texs.delete(m); } if (L.box) p.mistIn({ x: 0, y: L.free[0], w: innerWidth, h: innerHeight - L.free[0] }); }
    if (L.id < 0) L.dx *= Math.exp(-dt * 7); const t = L.now >= 0 ? L.texs.get(L.now) : null; if (!t) { p.print(null, null); p.dry(null, 0); return; }
    const b = place(L.now); b.x += L.dx; L.box = b; const e = Math.min(12, (innerWidth - L.free[2] - L.free[3]) * .022), o = slow ? L.open : L.open * L.open * (3 - 2 * L.open); p.print(t, b, e, ((L.now * 7.3) % 1 - .5) * .016); p.dry({ x: b.x - 24, y: b.y - 24, w: b.w + 48, h: b.h + 48 }, L.open >= 1 ? 1 : o);
    // nobody has written for a while: it dries, as every window does
    if (L.misty && L.id < 0) { L.idle += dt; if (L.idle > 14) clearUp(); } if (!L.misty && L.open >= .999 && wrote) p.mistIn({ x: 0, y: L.free[0], w: innerWidth, h: innerHeight - L.free[0] });
  };
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0 || flat.value) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = L.x0 = e.clientX; L.y = e.clientY; L.t = e.timeStamp; L.v = L.far = 0; if (L.misty) { P.current?.dab(L.x, L.y, 11); L.idle = 0; if (!wrote) setWrote(true); } };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const dx = e.clientX - L.x; if (L.misty) { for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { P.current?.rub(L.x, L.y, c.clientX, c.clientY, 11); L.x = c.clientX; L.y = c.clientY; } if (e.timeStamp - L.squeak > 160) { L.squeak = e.timeStamp; play("wipe", .3); } return; } L.far += Math.abs(dx); L.v = L.v * .6 + (dx / Math.max(1, e.timeStamp - L.t)) * .4; L.t = e.timeStamp; L.x = e.clientX; L.y = e.clientY; let d = L.x - L.x0; if ((d > 0 && L.i === 0) || (d < 0 && L.i === ids.length - 1)) d *= .3; if (Math.abs(d) > 6) L.dx = d; };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (L.misty) { L.idle = 0; if (Math.random() < .6) P.current?.run(L.x, L.y + 10, 2.4 + Math.random() * 1.4, .3 + Math.random()); return; } const d = L.x - L.x0; if (Math.abs(d) > innerWidth * .16 || (Math.abs(L.v) > .45 && Math.abs(d) > 24)) to(L.i - Math.sign(d)); };
  const out = async () => {
    if (busy) return; play("tap"); setBusy(true); try {
      const id = ids[L.i], p = P.current, written = misty && wrote && p && L.box; let b: Blob | null; if (written) { const r = ratio(id), e = Math.min(12, (innerWidth - L.free[2] - L.free[3]) * .022), h = r > 1 ? 900 : 1360, w = Math.round(h * r), f = p.u.uFrame.value; const lean = f.w; f.w = 0; b = await p.still({ x: L.box!.x + e, y: L.box!.y + e, w: L.box!.w - 2 * e, h: L.box!.h - 2 * e }, w, h); f.w = lean; } else b = await jpg(id);
      if (!b) throw 0; if (canSendPictures()) { if ((await sendPicture(b, nameOf(id))) === "saved") say("Saved to your pictures."); } else { download(b, nameOf(id)); say("Saved to your pictures."); }
    } catch { say("That did not work, sorry."); } finally { setBusy(false); }
  };
  const sends = canSendPictures();
  if (all) return <All pick={(id) => { play("tap"); to(ids.indexOf(id)); L.from = 0; back(); }} />;
  return <Window name="Photos" class={`ph${misty ? " misty" : ""}`} side={<button type="button" class="dr" aria-label="All photos at once" onClick={() => { play("tap"); go({ id: "photos", all: true }); }}><I n="grid" /></button>}
    make={() => (Object.assign(L, { open: 0, now: -1, id: -1, dx: 0 }), { lay: (p, f) => { P.current = p; L.free = f; L.box = null; if (import.meta.env.DEV) Object.assign(window, { __ph: L }); }, tick })}
    over={<div class="ph-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{flat.value && <figure key={i}><Pic id={ids[i]} h={1100} now /></figure>}</div>}>
    <p class="nt" key={misty ? "m" : i} aria-live="polite">{misty ? (wrote ? "It dries by itself. Like all our windows." : `Now write something on it with ${mouse ? "the mouse" : "your finger"}.`) : photo(ids[i]).note}</p>
    <div class="ph-b"><button type="button" class="dr k" aria-label="The one before" disabled={i === 0} onClick={() => to(i - 1)}><I n="prev" /></button>{!flat.value && <button type="button" class="bt" onClick={breathe}><I n={misty ? "again" : "breath"} s={20} />{misty ? "Let it clear" : "Breathe on it"}</button>}<button type="button" class={`bt${misty && wrote ? " go" : ""}`} aria-label={sends ? "Send this photo" : "Save this photo"} disabled={busy} onClick={() => void out()}><I n={sends ? "share" : "save"} s={20} />{sends ? "Send" : "Save"}</button><button type="button" class="dr k" aria-label="The next one" disabled={i === ids.length - 1} onClick={() => to(i + 1)}><I n="next" /></button></div>
    <p class="nn">{i + 1} of {ids.length}</p>
  </Window>;
}
