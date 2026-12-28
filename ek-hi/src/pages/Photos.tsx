import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { back, go, say, swap } from "../app/state";
import { us } from "../content";
import { decode, file } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { hung, photo, ratio } from "../photos";
import { Balloon, Room, skyNow, useArt, useDialog } from "./parts";
import { guest } from "./yours/become";

const WOOD = ["w", "t", "g", "b"], PARTY = ["#E4173A", "#FF86B4", "#FFAA1F", "#F7468A", "#12A39C", "#FF7322", "#2F86E4", "#F23A5C"];
/** pictures in rows of the same height, as wide as the wall: of all ways to break the row the most even one */
function rows(list: string[], W: number, want: number, gap: number, edge: number, most: number) {
  const n = list.length, best = [0], cut = [0], high = [0]; for (let j = 1; j <= n; j++) { best[j] = Infinity; let sum = 0; for (let i = j - 1; i >= 0 && j - i <= 7; i--) { sum += ratio(list[i]); const k = j - i, h0 = (W - (k - 1) * gap - k * 2 * edge) / sum, h = Math.min(h0, most), c = best[i] + Math.log(h0 / want) ** 2 * (h0 < want ? 1.7 : 1) + .02; if (h > 60 && c < best[j]) { best[j] = c; cut[j] = i; high[j] = h; } } }
  const out: { ids: string[]; h: number }[] = []; for (let j = n; j > 0; j = cut[j]) out.unshift({ ids: list.slice(cut[j], j), h: high[j] }); return out;
}
const jpg = async (id: string) => { const b = await decode(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); if ("close" in b) b.close(); return new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); };

/** one of them, carried by three balloons */
function Carried({ all, n }: { all: string[]; n: number }) {
  const el = useDialog<HTMLElement>(), art = useArt({ "--sky": skyNow }), [past, setPast] = useState<{ id: string; d: number; key: number } | null>(null), [dir, setDir] = useState(1), id = all[n], from = useRef<[number, number] | null>(null), box = useRef<HTMLDivElement>(null), [room, setRoom] = useState([0, 0]);
  useLayoutEffect(() => { const look = () => { const r = box.current!; setRoom([r.clientWidth, r.clientHeight]); }; look(); const o = new ResizeObserver(look); o.observe(box.current!); return () => o.disconnect(); }, []);
  const turn = (d: number) => { const m = (n + d + all.length) % all.length; play("paper", .6); play("leave", .35); buzz(6); setDir(d); setPast({ id, d, key: Date.now() }); swap({ id: "photos", n: m }); };
  useEffect(() => { if (!past) return; const t = setTimeout(() => setPast(null), 900); return () => clearTimeout(t); }, [past]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [n]);
  const out = async (send: boolean) => { play("tap"); const b = await jpg(id).catch(() => null); if (!b) return say("That did not work, sorry."); const name = `${photo(id).note.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } };
  const Hung = ({ id: k, cls }: { id: string; cls: string }) => {
    const r = ratio(k), up = Math.min(150, room[1] * .26), e = 17, H = Math.max(80, Math.min(room[1] - up - e * 2 - 6, (room[0] - e * 2 - 8) / r, 1240)), W = H * r, b = up * .62, i = all.indexOf(k);
    return <figure class={`cy ${cls}`} style={{ width: `${W + e * 2}px`, paddingTop: `${up}px` }}><div class="cy-b" style={{ height: `${up}px` }}>{[-1, 0, 1].map((x) => <Balloon key={x} c={PARTY[(i * 3 + x + 4) % PARTY.length]} h={300} style={{ height: `${b}px`, left: `calc(50% + ${x * b * .62}px)`, top: x ? "11%" : "0", transform: `translateX(-50%) rotate(${x * 15}deg)`, zIndex: x ? 0 : 1 }} />)}<svg viewBox="-50 0 100 100" preserveAspectRatio="none"><path d="M0 100L0 60M0 100L-20 66M0 100L20 66" vector-effect="non-scaling-stroke" transform={`scale(${100 / Math.max(1, W + e * 2) * (b / 32)} 1)`} /></svg></div><div class={`fr ${WOOD[i % 4]}`} style={{ width: `${W + e * 2}px`, height: `${H + e * 2}px` }}><Pic id={k} h={1240} now /></div></figure>;
  };
  return <section class="cr" role="dialog" aria-modal="true" aria-label="One photo" tabIndex={-1} ref={el} style={art} onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button")) from.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const f = from.current; from.current = null; if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1); }} onPointerCancel={() => { from.current = null; }}>
    <header class="rm-h"><button type="button" class="rd" aria-label="Back to the wall" onClick={() => { play("tap"); back(); }}><I n="prev" /></button><p class="en cr-n">{n + 1} of {all.length}</p><span class="rm-r"><button type="button" class="rd" aria-label={canSendPictures() ? "Send this photo" : "Save this photo"} onClick={() => void out(canSendPictures())}><I n={canSendPictures() ? "share" : "save"} /></button></span></header>
    <div class="cr-p" ref={box}>{room[0] > 0 && <><Hung key={id} id={id} cls={`in${dir > 0 ? "" : " l"}`} />{past && past.id !== id && <Hung key={past.key} id={past.id} cls={`off${past.d > 0 ? "" : " r"}`} />}</>}</div>
    <footer class="cr-f"><button type="button" class="rd" aria-label="The one before" onClick={() => turn(-1)}><I n="prev" /></button><p class="nt" key={id} aria-live="polite">{photo(id).note}</p><button type="button" class="rd" aria-label="The next one" onClick={() => turn(1)}><I n="next" /></button></footer>
  </section>;
}
export function PhotosPage({ n }: { n?: number }) {
  const walls = useMemo(hung, []), all = useMemo(() => walls.flatMap((w) => w[1]), []), box = useRef<HTMLDivElement>(null), [W, setW] = useState(0);
  useLayoutEffect(() => { const look = () => setW(box.current!.clientWidth); look(); const o = new ResizeObserver(look); o.observe(box.current!); return () => o.disconnect(); }, []);
  const small = W < 640, gap = small ? 14 : 34, edge = small ? 11 : 15, want = small ? 226 : Math.min(330, Math.max(250, W * .25)), most = small ? 380 : 440; let i = 0;
  return <><div inert={n !== undefined}><Room name="Photos" hue="pink" class="ph">
    <p class="ph-h">{guest ? `Everything from the way up hangs here now, ${us.pet}.` : "Every single picture has both of us in it. That was the only rule."}</p>
    <div class="ph-w" ref={box}>{W > 0 && walls.map(([t, ids]) => <section key={t}>{t && <h2 class="en pq"><s />{t}<s /></h2>}{rows(ids, W, want, gap, edge, most).map((r, k) => <div class="ph-r" key={k} style={{ gap: `${gap}px` }}>{r.ids.map((id) => { const m = i++; return <button type="button" key={id} class="hg" style={{ width: `${r.h * ratio(id) + edge * 2}px`, "--t": `${[-.7, .5, -.35, .8, .3, -.55][m % 6]}deg` }} aria-label={`Look at: ${photo(id).note}`} onClick={() => { play("tap"); buzz(8); go({ id: "photos", n: m }); }}><svg class="hg-t" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 8L6 100M50 8L94 100" vector-effect="non-scaling-stroke" /></svg><i /><span class={`fr ${WOOD[m % 4]}`} style={{ height: `${r.h + edge * 2}px`, "--e": `${edge}px` }}><Pic id={id} h={small ? 620 : 900} /></span><em class="nt">{photo(id).note}</em></button>; })}</div>)}</section>)}</div>
    <p class="ph-h">There's still a lot of wall left.</p>
  </Room></div>{n !== undefined && <Carried all={all} n={Math.min(n, all.length - 1)} />}</>;
}
