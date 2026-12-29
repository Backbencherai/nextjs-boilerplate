import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { VideoTexture, type Texture } from "three";
import type { FrameAct } from "../acts/frame";
import { flat, frames } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, go, say, shiver } from "../app/state";
import { asks, us } from "../content";
import { decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { load, save } from "../lib/store";
import { Look } from "../story/look";
import { clamp, ease } from "../story/track";
import { sheet } from "../world/frame";
import { LOOKS, type Part } from "../world/looks";
import { both, cut, empty, glass, onPaper, seen, SHAPE } from "./booth/card";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { toBlob } from "./draw";
import { useWide, Window } from "./parts";
import { backOf, pens } from "./sheet";

/* The mirror in the carved frame is a real one now: it shows whoever stands in front of the phone. One can ask it something.
   Three flames burn, it looks very closely, and then it turns round and has written its answer on its back. */
type View = "door" | "live" | "ask" | "kept"; const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), BEAT = 900, named = (s: string) => s.replaceAll("{from}", us.from);
/** what is written below it: as high as the words need */
export function Words({ value, set, label, most = 46, hint }: { value: string; set: (t: string) => void; label: string; most?: number; hint: string }) { const el = useRef<HTMLTextAreaElement>(null), fit = () => { const e = el.current; if (!e) return; e.style.height = "0"; e.style.height = `${Math.min(74, e.scrollHeight + 2)}px`; }; useEffect(() => { fit(); void document.fonts.ready.then(fit); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]); return <textarea ref={el} class="in wd" rows={1} value={value} maxLength={most} aria-label={label} placeholder={hint} enterkeyhint="done" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} onInput={(e) => set(e.currentTarget.value.replace(/\s*\n\s*/g, " "))} />; }
/** a canvas that was drawn somewhere else, shown here */
function Shown({ pic, class: cls = "", label }: { pic: HTMLCanvasElement | null; class?: string; label?: string }) { const el = useRef<HTMLSpanElement>(null); useEffect(() => { if (pic) el.current?.replaceChildren(pic); }, [pic]); return <span class={cls} ref={el} role={label ? "img" : undefined} aria-label={label} />; }
const canvasOf = async (b: Blob) => { const im = await decode(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; };
/** five small mirrors: how it looks at you */
export function LookRow({ now, pick, off }: { now: number; pick: (k: number) => void; off?: boolean }) { return <div class="lk" role="radiogroup" aria-label="How the mirror looks at you">{LOOKS.map((l, k) => (flat.value && k > 1 ? null : <button key={l.name} type="button" role="radio" aria-checked={now === k} aria-label={l.name} disabled={off} onClick={() => { if (k !== now) { play("ting", .3); if (shiver.value) buzz(5); pick(k); } }}><i class={`lk-${k}`} /></button>))}</div>; }
/** three flames on their wicks. n: how many of them burn */
const Flames = ({ n }: { n: number }) => <div class="fl" aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 30 48" class={i < n ? "on" : ""}><path d="M15 44v-7" stroke="#d8a65a" stroke-width="2.2" stroke-linecap="round" /><path class="a" d="M15 38C7 37 6 27 11 18c2-4 4-8 4.500-15C22 10 24 20 23 28c-.6 6-4 10-8 10z" fill="#ff9a2e" /><path class="b" d="M15 36c-4-.6-4.800-6-2-12 1.200-2.800 2.400-5 2.800-9 3.400 5 4.200 10 3.600 14-.5 4-2.200 7-4.400 7z" fill="#fff1bd" /></svg>)}</div>;

export function BoothPage({ kept }: { kept?: string }) {
  const big = useWide(), [view, setView] = useState<View>("door"), [three, setThree] = useState(false), [look, setLook] = useState(0), [ask, setAsk] = useState(() => load("darpan-ask", 0) % asks.length), [count, setCount] = useState(-1), [done, setDone] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false), [told, setTold] = useState(false), [flash, setFlash] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null), [text, setText] = useState(""), [pic, setPic] = useState<HTMLCanvasElement | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), raws = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), later = useRef(0), said = useRef(-1), see = useMemo(() => new Look(), []);
  const L = useRef({ act: null as FrameAct | null, mode: "door" as View, wide: big, look: 0, user: true, live: null as VideoTexture | null, part: [0, 0, 1, 1] as Part, still: null as Texture | null, back: null as Texture | null, idle: null as Texture | null, t: 0, n: 0, id: -1, x: 0, lift: 0 }).current; L.look = look;
  const reload = () => void shots().then((s) => here.current && setList(s.slice(0, 24))), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; L.live?.dispose(); L.live = null; }, drop = (k: "still" | "back" | "idle") => { L[k]?.dispose(); L[k] = null; };
  useEffect(() => { here.current = true; reload(); void pens(); return () => { here.current = false; stop(); drop("still"); drop("back"); drop("idle"); }; }, []);
  useEffect(() => { if (flat.value) return; let on = true; void empty(big).then((c) => { if (!on || !here.current) return; drop("idle"); L.idle = sheet(c); if (L.act && L.mode === "door") L.act.clear = 0; }); return () => { on = false; }; }, [big]);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.pics[0])); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  /** the part of the camera picture that fits into the mirror */
  const aim = () => { const v = video.current; if (!v?.videoWidth) return; const R = L.wide ? SHAPE.wide : SHAPE.tall, a = v.videoWidth / v.videoHeight; L.part = a > R ? [(1 - R / a) / 2, 0, R / a, 1] : [0, (1 - a / R) / 2, 1, a / R]; };
  // a phone that is turned gets a mirror that lies
  useEffect(() => { if (count >= 0 || view === "kept" || view === "ask") return; L.wide = big; aim(); }, [big, view]);
  useEffect(() => { save("darpan-ask", ask); }, [ask]);
  // what is written is kept without asking
  const store = (s: Shot, now = false) => { clearTimeout(later.current); later.current = window.setTimeout(() => void keepShot(s).then(reload), now ? 0 : 500); }, change = (p: Partial<Shot>) => { if (!shot) return; const s = { ...shot, ...p }; setShot(s); store(s); };

  const make = () => {
    const f = (L.act = frames); f.ratio = () => (L.wide ? SHAPE.wide : SHAPE.tall); f.last = 0; f.a = f.goal = f.v = 0; f.held = false; f.close = 0; f.lift = L.lift = 0; f.clear = 0; f.photo = () => (L.mode === "live" ? (glass()?.picture ?? null) : (L.still ?? L.idle)); f.back = () => L.back; f.passed = () => play("ting", .10);
    let box = [0, 0, 0, 0]; return { lay: (free: number[]) => { box = free; f.box = L.wide ? [free[0] + 4, free[1] + 20, free[2] + 10, free[3] + 6] : [free[0], free[1] + 10, free[2], free[3]]; }, tick: (t: number, dt: number) => { L.t = t; if (L.mode === "live" && L.live) glass()?.live(L.live, L.part, L.user, L.look, t, L.wide ? SHAPE.wide : SHAPE.tall); const on = L.mode === "kept" ? 0 : 1; f.clear += (on - f.clear) * (calm.value ? 1 : Math.min(1, dt * (on ? 2.6 : 5))); L.lift = clamp(L.lift + (L.mode === "kept" ? dt : -dt) / (calm.value ? .01 : .8)); f.lift = ease.both(L.lift); const l = f.look(see.clean(), t, dt), k = f.lift; /* the paper is in front now, and the light stands behind it */ if (k > 0) { const w = innerWidth, h = innerHeight; l.restX += (((box[2] + (w - box[3])) / w - 1) - l.restX) * k; l.restY += ((1 - (box[0] + (h - box[1])) / h) - .10 - l.restY) * k; } return l; }, end: () => { f.end(); L.act = null; } };
  };
  // the mirror hangs on a chain: a finger can turn it a little
  const down = (e: PointerEvent) => { if ((L.mode !== "door" && L.mode !== "live") || L.id >= 0 || e.button > 0 || !L.act) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = e.clientX; L.act.held = true; }, move = (e: PointerEvent) => { if (e.pointerId !== L.id || !L.act) return; const d = (e.clientX - L.x) / Math.min(innerWidth * .62, 460); L.act.a = -.36 * Math.tanh(d * 1.4); L.act.v = 0; }, up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (L.act) { L.act.held = false; if (Math.abs(L.act.a) > .06) play("swing", .5); } };

  /** draws it the way it will be */
  const stand = async (words: string, at: number) => { const me = ++L.n, c = await onPaper(pics.current, words.trim(), at); if (here.current && me === L.n) setPic(c); };
  const again = useRef(0), redraw = (words: string, soon = false) => { if (!shot) return; clearTimeout(again.current); again.current = window.setTimeout(() => void stand(words, shot.at), soon ? 0 : 260); };
  /** something else than the last time */
  const answer = () => { const a = asks[ask].a; let k = Math.floor(Math.random() * a.length); if (k === said.current) k = (k + 1) % a.length; said.current = k; return named(a[k]); };

  const open = async (f = face) => {
    setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); L.user = f === "user"; setDone(0); setCount(-1); L.wide = big; aim(); drop("still"); if (!flat.value) { const t = new VideoTexture(v); t.colorSpace = ""; t.generateMipmaps = false; L.live = t; } if (L.act) L.act.clear = 0; L.mode = "live"; setView("live"); play("glow", .6); void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (import.meta.env.DEV) console.log("camera", String(e)); if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); L.mode = "door"; } } finally { if (here.current) setBusy(false); }
  };
  /** it has seen enough. It turns round, and there is something written on its back */
  const got = async (all: HTMLCanvasElement[]) => {
    raws.current = all; pics.current = all.map((c) => seen(c, look)); stop(); const words = answer(), at = Date.now(), lies = all[0].width > all[0].height, ratio = all[0].width / all[0].height; setText(words); const paper = stand(words, at);
    if (!flat.value) { drop("still"); L.still = sheet(pics.current[pics.current.length - 1]); L.wide = lies; if (L.act) L.act.clear = 1; } L.mode = "ask"; setTold(false); setView("ask");
    if (!flat.value && !calm.value) { await wait(850); if (!here.current) return; await pens(); drop("back"); L.back = sheet(backOf(words, ratio, 4 + (at % 7))); if (L.act) L.act.goal = 1; play("swing", 1); if (shiver.value) buzz([6, 200, 10]); setTimeout(() => play("pen", 1), 700); setTimeout(() => { play("pen", .8); if (here.current) setTold(true); }, 1050); await wait(3100); } else await wait(500);
    await paper; if (!here.current) return; const [b, r] = await Promise.all([Promise.all(pics.current.map((c) => toBlob(c))), Promise.all(all.map((c) => toBlob(c)))]); if (!here.current) return; const s: Shot = { id: (lies ? "w" : "t") + newId(), at, text: words, look, pics: b.filter((q): q is Blob => !!q), raw: r.filter((q): q is Blob => !!q) }; setShot(s); L.mode = "kept"; setView("kept"); play("paper", 1); if (s.pics.length) store(s, true);
  };
  const take = async () => {
    if (count >= 0 || !video.current?.videoWidth) return; const all: HTMLCanvasElement[] = [], n = three ? 3 : 1; setDone(0);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { setCount(k + 1); play("flare", .7); if (shiver.value) buzz(12); await wait(BEAT); if (!here.current || !video.current || !stream.current) return; }
      // the screen turns white for a moment: that is the light for two faces in a dark room
      setFlash((f) => f + 1); await wait(170); if (!here.current || !video.current) return; all.push(cut(video.current, face === "user", L.wide)); play("shutter"); if (shiver.value) buzz(30); setCount(0); setDone(i + 1); if (i < n - 1) { await wait(1000); if (!here.current) return; }
    }
    await wait(200); if (!here.current) return; setCount(-1); await got(all);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await decode(f), c = cut(b, false, b.width > b.height * 1.1); if ("close" in b) b.close(); await got([c]); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot) => { play("tap"); pics.current = await Promise.all(s.pics.map(canvasOf)); raws.current = await Promise.all((s.raw ?? []).map(canvasOf)); if (!here.current) return; setShot(s); setText(s.text); setLook(s.look); await stand(s.text, s.at); L.mode = "kept"; setView("kept"); play("paper", .8); };
  /** the same moment, seen with other eyes */
  const relook = async (k: number) => { if (!shot || !raws.current.length) return; setLook(k); pics.current = raws.current.map((c) => seen(c, k)); await stand(text, shot.at); const b = (await Promise.all(pics.current.map((c) => toBlob(c)))).filter((q): q is Blob => !!q); if (b.length) change({ look: k, pics: b }); };
  // it was taken in front of a real mirror a moment ago
  useEffect(() => { if (kept) void shots().then((l) => { const s = l.find((q) => q.id === kept); if (s && here.current) void show(s); }); }, []);
  const leave = () => { L.n++; clearTimeout(again.current); setShot(null); pics.current = []; raws.current = []; setDone(0); setPic(null); drop("still"); if (L.act) { L.act.goal = 0; L.act.a = 0; L.act.v = 0; L.act.clear = 0; } L.mode = "door"; setView("door"); }, more = () => { play("tap"); leave(); void open(); }, askAgain = () => { const w = answer(); play("pen", 1); if (shiver.value) buzz(6); setText(w); change({ text: w }); redraw(w, true); };
  const out = async (send: boolean) => { if (busy || !shot) return; play("tap"); setBusy(true); try { const b = await toBlob(await onPaper(pics.current, text.trim(), shot.at), .95), name = `${(text || "in the mirror").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (!b) throw 0; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { if (here.current) setBusy(false); } };
  const sending = canSendPictures(), counting = count >= 0, turn = (d: number) => { play("tap"); setAsk((ask + d + asks.length) % asks.length); };

  return <Window name="Ask the mirror" class={`bo on-${view}`} make={make}
    over={<div class="bo-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><video ref={video} class={flat.value && view === "live" ? "on" : ""} style={{ filter: LOOKS[look].css, transform: face === "user" ? "scaleX(-1)" : undefined, aspectRatio: String(big ? SHAPE.wide : SHAPE.tall) }} playsInline muted autoplay aria-label="What the mirror sees" />{view === "kept" && <Shown key={shot?.id} pic={pic} class="bo-c" label={text || both()} />}{flash > 0 && <i class={`bo-z${calm.value ? " soft" : ""}`} key={flash} />}</div>}>
    {view === "door" && <><h2>Ask it anything</h2><p class="bo-w" role="status">{why || "It has seen a lot of faces, and it only ever says nice things. Open the camera, and it will look at you."}</p><button type="button" class="bt go bo-g" disabled={busy} onClick={() => { play("tap"); void open(); }}><I n="camera" s={21} />{busy ? "Waking it up" : "Open the camera"}</button><div class="lns"><button type="button" class="ln" onClick={() => pick.current?.click()}>Pick a photo</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div>
      {list.length > 0 && <ul class="bo-l" aria-label="What it has seen so far">{list.map((s, i) => <li key={s.id}><button type="button" aria-label={s.text || "A photo you took here"} onClick={() => void show(s)}>{urls[i] && <img src={urls[i]} alt="" />}{s.pics.length > 1 && <b>3</b>}</button></li>)}</ul>}</>}
    {view === "live" && <><div class={`bo-q${counting ? " off" : ""}`}><button type="button" class="mi" aria-label="Another question" onClick={() => turn(-1)} disabled={counting}><I n="prev" s={19} /></button><p role="status">{counting ? (three ? (done === 3 ? "That was all three." : count === 0 ? "Another face, quick!" : `Photo ${done + 1} of 3`) : "Three flames. Hold still.") : named(asks[ask].q)}</p><button type="button" class="mi" aria-label="The next question" onClick={() => turn(1)} disabled={counting}><I n="next" s={19} /></button></div>
      {counting ? <Flames n={count} /> : <LookRow now={look} pick={setLook} />}
      <div class="bo-b"><button type="button" class={`mi bo-3${three ? " on" : ""}`} aria-pressed={three} aria-label={three ? "Three photos. Take only one" : "One photo. Take three"} disabled={counting} onClick={() => { play("switch"); setThree(!three); }}>{three ? "3 ×" : "1 ×"}</button><button type="button" class="bt go bo-s" disabled={counting} onClick={() => void take()}><I n="mirror" s={22} />Ask it</button>{two ? <button type="button" class="mi" aria-label="The other camera" disabled={counting} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><I n="flip" /></button> : <button type="button" class="mi" aria-label="Close the camera" disabled={counting} onClick={() => { play("tap"); stop(); L.mode = "door"; setView("door"); }}><I n="close" /></button>}</div></>}
    {view === "ask" && <p class="lead bo-a" role="status">{calm.value || flat.value ? text : told ? "And mirrors never lie." : "It is thinking about it."}</p>}
    {view === "kept" && shot && <><div class="bo-t"><Words value={text} label="What the mirror said" hint="Write something below it" set={(t) => { setText(t); change({ text: t.trim() }); redraw(t); }} /><button type="button" class="mi" aria-label="Ask it once more" onClick={askAgain}><I n="again" s={20} /></button></div>
      {raws.current.length > 0 && <LookRow now={look} pick={(k) => void relook(k)} />}
      <div class="ph-b"><button type="button" class="bt" disabled={busy} onClick={() => void out(false)}><I n="save" s={19} />Save it</button>{sending ? <button type="button" class="bt go" disabled={busy} onClick={() => void out(true)}><I n="share" s={19} />Send it</button> : <button type="button" class="bt go" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}><I n="print" s={19} />Print it</button>}</div>
      <div class="lns">{sending && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={more}>Ask again</button><button type="button" class="ln" onClick={() => { play("no", .6); clearTimeout(later.current); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
    <input ref={pick} class="unseen" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
  </Window>;
}
