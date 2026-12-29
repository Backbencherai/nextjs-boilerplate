import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { change, flat, setShow } from "../app/director";
import { I } from "../app/icons";
import * as music from "../app/music";
import { awake } from "../app/phone";
import { thumb } from "../app/Pic";
import { play } from "../app/sound";
import { back, calm, mouse, say, shiver } from "../app/state";
import { halves } from "../content";
import { buzz } from "../lib/haptic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { Halves, Room, useDialog } from "./parts";
import { middle, now, SAID, scene, TOUCH, type Fit, type Place } from "./side/scene";
import { link } from "./two";

/* Two phones next to each other are one picture: half of us on each of them. */
const LINE = ["Now nobody can say where one ends", "and the other one begins."], NONE: Fit = { k: 1, x: 0, y: 0 };
/** two small phones that show what is going to happen */
function Try() {
  const [src, set] = useState(""), [x, , r0, r1] = halves.both, w = 172 / (2 * (r0 + r1)), top = 15; useEffect(() => { void thumb(halves.id, 640).then(set).catch(() => {}); }, []);
  // the round piece of the photo as a background: how wide all of it is, and where the piece begins (--u: one unit of this small picture)
  const at = { backgroundImage: src ? `linear-gradient(#a9b98f 10%, rgba(150,170,124,.55) 17%, rgba(120,146,96,0) 34%), url("${src}")` : "none", backgroundSize: `100% 100%, calc(${w.toFixed(1)}*var(--u)) auto`, backgroundPosition: `0 0, calc(${(86 - x * w).toFixed(1)}*var(--u)) calc(${top}*var(--u))` };
  return <div class={`sd-t${src ? " on" : ""}`} aria-hidden="true">{["l", "r"].map((s) => <span key={s} class={s}><span><i style={at} /></span></span>)}</div>;
}
/** the picture itself. Nothing is on it but water, and what one needs for a moment */
function Live({ place, end, swap }: { place: Place; end: () => void; swap: () => void }) {
  const el = useDialog<HTMLElement>(), [fit, setFit] = useState<Fit>(() => ({ ...NONE, ...load<Partial<Fit>>("dew-fit", {}) })), [bar, setBar] = useState(true), [said, setSaid] = useState(false), L = useRef({ fit, was: 0, said: false, off: 0 }).current, on = useRef(new Map<number, [number, number]>()).current, far = useRef(0), alone = place === "o";
  L.fit = fit; const stay = (ms = 5200) => { setBar(true); clearTimeout(L.off); L.off = window.setTimeout(() => setBar(false), ms); };
  useLayoutEffect(() => { setShow(() => { const q = now(); if (L.was < TOUCH && q >= TOUCH && q < TOUCH + 1) { play("melt", 1); if (shiver.value) buzz([14, 40, 22, 60, 10]); } if (L.was < 3 && q >= 3 && q < 4) play("roll", .8); L.was = q; const s = q > SAID[0] && q < SAID[1]; if (s !== L.said) { L.said = s; setSaid(s); } return scene(q, place, L.fit); }); return () => setShow(null); }, [place]);
  // one song from two phones is one too many: the right one keeps quiet
  useEffect(() => { stay(7000); awake(true); if (place === "r") music.level(0, 1); return () => { clearTimeout(L.off); awake(false); if (place === "r") music.level(.5, 2); }; }, [place]);
  useEffect(() => save("dew-fit", fit), [fit]);
  const hold = (f: Fit): Fit => ({ k: Math.min(1.7, Math.max(.6, f.k)), x: Math.min(70, Math.max(-70, f.x)), y: Math.min(innerHeight * .34, Math.max(-innerHeight * .30, f.y)) });
  const down = (e: PointerEvent) => { on.set(e.pointerId, [e.clientX, e.clientY]); far.current = on.size > 1 ? 99 : 0; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } };
  const move = (e: PointerEvent) => { const p = on.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], o = [...on].find(([id]) => id !== e.pointerId)?.[1]; far.current += Math.abs(dx) + Math.abs(dy); on.set(e.pointerId, [e.clientX, e.clientY]); if (o) { const a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 20) setFit((f) => hold({ ...f, k: (f.k * b) / a })); } else if (far.current > 7) setFit((f) => hold({ ...f, x: f.x + (alone ? 0 : dx), y: f.y + dy })); };
  const up = (e: PointerEvent) => { if (!on.delete(e.pointerId)) return; if (far.current > 7) { stay(); return; } far.current = 99; if (bar) { clearTimeout(L.off); setBar(false); } else stay(); if (!document.fullscreenElement && !mouse) void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}); };
  const size = (by: number) => { play("tap", .6); stay(); setFit((f) => hold({ ...f, k: f.k * by })); }, at = middle(place, fit, innerWidth, innerHeight);
  return <section class={`sd ${place}${bar ? " bar" : ""}`} role="dialog" aria-modal="true" aria-label="Side by side" tabIndex={-1} ref={el}>
    <div class="sd-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => { on.delete(e.pointerId); }} role="img" aria-label="Two drops roll towards each other and become one. Both of us are in it" />
    <p class={`sd-l${said && !bar ? " on" : ""}`} style={{ top: `${Math.min(innerHeight - 74, at.y + 268 * at.k)}px`, fontSize: `${Math.max(19, Math.min(34, 25 * at.k))}px` }}>{alone ? LINE.join(" ") : LINE[place === "l" ? 0 : 1]}</p>
    <div class="sd-h" inert={!bar}><button type="button" class="dr" aria-label="Back" onClick={() => { play("tap"); end(); }}><I n="prev" /></button></div>
    <div class="sd-f" inert={!bar}><p>{alone ? "It starts again every 24 seconds" : "Drag it until both halves fit"}</p><span><button type="button" class="dr" aria-label="Smaller" onClick={() => size(1 / 1.05)}><I n="minus" /></button><button type="button" class="dr" aria-label="Larger" onClick={() => size(1.05)}><I n="plus" /></button>{!alone && <button type="button" class="dr t" onClick={() => { play("switch"); swap(); stay(); }}>Other side</button>}</span></div>
  </section>;
}
export function SidePage({ code }: { code?: string }) {
  const came = code === "l" || code === "r" ? code : null, [place, setPlace] = useState<Place>(() => came ?? load<Place>("dew-side", "l")), [live, setLive] = useState(!!came && !flat.value), url = place === "o" ? null : link("side", place === "l" ? "r" : "l"), direct = useRef(!!came);
  useEffect(() => save("dew-side", place), [place]); useEffect(() => () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }, []);
  const start = () => { play("in", .8); if (!mouse) void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}); void change(() => setLive(true), .4, calm.value ? .2 : 1); }, end = () => { if (direct.current) { back(); return; } void change(() => setLive(false), .35, .6); };
  const send = async () => { if (!url) return; play("tap"); const r = await shareLink("Put your phone next to mine and open this:", url); if (r === "copied") say("Copied. Paste it in your chat."); };
  if (live) return <Live place={place} end={end} swap={() => setPlace(place === "l" ? "r" : "l")} />;
  return <Room name="Side by side" class="sb" foot={flat.value ? undefined : <><Halves label="Where this phone lies" of={[["l", "Left"], ["r", "Right"], ["o", "Only this one"]]} now={place} pick={setPlace} /><button type="button" class="bt go w" onClick={start}><I n="drop" s={20} />{place === "o" ? "Let them roll" : `Start, this one lies ${place === "l" ? "left" : "right"}`}</button></>}>
    <div class="sb-a"><Try /><div class="sb-t"><h2>Two phones, one picture</h2><p>Lay them next to each other. Half of us is on this one, half of us on the other one. Then leave it to the drops.</p></div>
    {flat.value ? <p class="sb-n">This needs a phone that can draw water. This one can't, sorry.</p> : place === "o" ? <p class="sb-n">With only one phone, both halves are on this screen.</p> : url && url.length > CODE_MOST ? <div class="sb-l"><p>The other phone gets its half with a link.</p><button type="button" class="bt" onClick={() => void send()}><I n="share" s={19} />Send the link</button></div> : url ? <div class="sb-c"><Code text={url} label="A code that opens the other half" /><button type="button" class="ln" onClick={() => void send()}>Send a link instead</button></div> : <p class="sb-n">Once this website is online, the other phone finds its half with a code. Until then, choose {"\u201c"}Only this one{"\u201d"}.</p>}</div>
  </Room>;
}
