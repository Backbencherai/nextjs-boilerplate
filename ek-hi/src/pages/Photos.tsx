import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { air, flat, home } from "../app/director";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, go, say, shiver } from "../app/state";
import { us } from "../content";
import { decode, file } from "../engine/assets";
import { them } from "../app/guest";
import { Row } from "../home/row";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { hung, photo } from "../photos";
import { Room, Window } from "./parts";

const jpg = async (id: string) => { const b = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); if ("close" in b) b.close(); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };
/** two photos make one domino. They lie there the way one lays them in a game: one across, two upright */
function All({ pick }: { pick: (id: string) => void }) {
  const walls = useMemo(hung, []); let i = 0;
  return <Room name="All photos" hue="red" class="al"><p class="lead">{them.here ? `Everything from the way here, ${us.pet}.` : "Both of us in every single one. That was the only rule."}</p>
    {walls.map(([t, ids]) => { const pairs = Array.from({ length: Math.ceil(ids.length / 2) }, (_, k) => ids.slice(k * 2, k * 2 + 2)); return <section key={t}>{t && <h2>{t}</h2>}<div class="dos">{pairs.map((p, k) => <div key={p[0]} class={`tl do${k % 3 === 0 ? " l" : ""}`} style={{ "--i": Math.min(12, i++) }}>{[0, 1].map((h) => p[h] ? <button type="button" key={h} aria-label={`Look at: ${photo(p[h]).note}`} onClick={() => pick(p[h])}><Pic id={p[h]} box={1} h={620} /></button> : <span key={h} class="do-h"><svg viewBox="-7 -6 14 13" aria-hidden="true"><path d="M0 5.600S-5.700 2-5.700-1.900A3.100 3.100 0 010-3.600a3.100 3.100 0 015.700 1.700C5.700 2 0 5.600 0 5.600z" fill="#c4122f" /></svg></span>)}<i class="pin" /></div>)}</div></section>; })}
    <p class="lead">There's a lot of salt left. We'll need it.</p></Room>;
}
/** every photo on a tile of its own, one behind the other */
export function PhotosPage({ n, all }: { n?: number; all?: boolean }) {
  const ids = useMemo(() => hung().flatMap((w) => w[1]), []), [i, set] = useState(Math.min(n ?? 0, ids.length - 1)), R = useRef<Row | null>(null), L = useRef({ i, id: -1, x: 0, y: 0, t: 0, v: 0, far: false }).current;
  const to = (k: number, jump = false) => { const m = Math.max(0, Math.min(ids.length - 1, k)); if (m === L.i && !jump) { R.current?.knock(.5); play("rock"); return; } L.i = m; set(m); if (jump) R.current?.jump(m); else R.current?.to(m); if (flat.value) play("topple"); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (all) return; if (e.key === "ArrowRight" || e.key === "ArrowUp") to(L.i + 1); else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to(L.i - 1); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [all]);
  const out = async () => { play("tap"); const id = ids[L.i], b = await jpg(id).catch(() => null); if (!b) return say("That did not work, sorry."); const name = `${photo(id).note.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (canSendPictures()) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } };
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = e.clientX; L.y = e.clientY; L.t = e.timeStamp; L.v = 0; L.far = false; };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const dx = e.clientX - L.x, dy = e.clientY - L.y, d = Math.abs(dx) >= Math.abs(dy) ? dx : dy; if (Math.abs(d) > 7) L.far = true; if (!L.far) return; const k = -d / innerWidth, now = Math.max(1, e.timeStamp - L.t) / 1000; L.v = k / now; R.current?.pull(k); };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (!L.far) { const X = (e.clientX / innerWidth) * 2 - 1, Y = 1 - (e.clientY / innerHeight) * 2; if (R.current?.under(X, Y)) { R.current.knock(.9); play("knock", .8); if (shiver.value) buzz([9, 40, 6]); } return; } R.current?.let(L.v); if (R.current && R.current.now !== L.i) { L.i = R.current.now; set(L.i); } };
  return <><div inert={all}><Window name="Photos" hue="red" class="ph" side={<button type="button" class="tl rd" aria-label="All photos at once" onClick={() => { play("tap"); go({ id: "photos", all: true }); }}><I n="grid" /></button>}
    make={() => { if (flat.value || !home.value) return null; const r = (R.current = new Row(air, home.value, ids, L.i)); if (import.meta.env.DEV) Object.assign(window, { __row: r }); r.fell = (_, standing) => { play(standing ? "up" : "drop", standing ? .5 : 1); if (!standing && shiver.value) buzz([16, 30, 8]); }; return { show: (t, dt) => r.at(t, dt), look: (f) => { r.free = f; }, end: () => { r.close(); R.current = null; } }; }}
    over={<div class="ph-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{flat.value && <figure class="tl red" key={i}><Pic id={ids[i]} h={1100} now /></figure>}</div>}>
    <p class="nt" key={i} aria-live="polite">{photo(ids[i]).note}</p>
    <div class="trio"><button type="button" class="tl rd" aria-label="The one before" disabled={i === 0} onClick={() => to(i - 1)}><I n="prev" /></button><button type="button" class="tl bt" onClick={() => void out()}><I n={canSendPictures() ? "share" : "save"} s={20} />{canSendPictures() ? "Send it" : "Save it"}</button><button type="button" class="tl rd red" aria-label="The next one" disabled={i === ids.length - 1} onClick={() => to(i + 1)}><I n="next" /></button></div>
    <p class="nn">{i + 1} of {ids.length}</p>
  </Window></div>{all && <All pick={(id) => { play("tap"); to(ids.indexOf(id), true); back(); }} />}</>;
}
