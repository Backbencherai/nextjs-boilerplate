import { useEffect, useRef, useState } from "preact/hooks";
import { VideoTexture, type Texture } from "three";
import { flat } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, go, say, shiver } from "../app/state";
import { captions, main, poses } from "../content";
import { bitmap, decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { load, save } from "../lib/store";
import { crop, known, ratio } from "../photos";
import { drawn } from "../world/things";
import { levels, LOOKS, type Levels, type Part } from "../world/looks";
import { both, cut, eye, lens, onPaper, seen, SHAPE } from "./booth/card";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { Stand } from "./booth/stand";
import { toBlob } from "./draw";
import { useWide, Window } from "./parts";

/* The camera. Whoever stands in front of the phone appears on the cubes. The dot is the button: it hops three times, and on
   the last landing the picture is taken. What comes out lies on real paper, with a red full stop. */
type View = "door" | "live" | "kept"; const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), BEAT = 860, tick = (p: number | number[]) => { if (shiver.value) buzz(p); };
/** what is written below it: as high as the words need */
export function Words({ value, set, label, most = 46, hint }: { value: string; set: (t: string) => void; label: string; most?: number; hint: string }) { const el = useRef<HTMLTextAreaElement>(null), fit = () => { const e = el.current; if (!e) return; e.style.height = "0"; e.style.height = `${Math.min(84, e.scrollHeight + 2)}px`; }; useEffect(() => { fit(); void document.fonts.ready.then(fit); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]); return <textarea ref={el} class="in wd" rows={1} value={value} maxLength={most} aria-label={label} placeholder={hint} enterkeyhint="done" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} onInput={(e) => set(e.currentTarget.value.replace(/\s*\n\s*/g, " "))} />; }
/** a canvas that was drawn somewhere else, shown here */
function Shown({ pic, class: cls = "", label }: { pic: HTMLCanvasElement | null; class?: string; label?: string }) { const el = useRef<HTMLSpanElement>(null); useEffect(() => { if (pic) { el.current?.replaceChildren(pic); el.current?.style.setProperty("--r", String(pic.width / pic.height)); } }, [pic]); return <span class={cls} ref={el} role={label ? "img" : undefined} aria-label={label} />; }
const canvasOf = async (b: Blob) => { const im = await decode(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; };
/** five small pegs: how it looks at you */
export function LookRow({ now, pick, off }: { now: number; pick: (k: number) => void; off?: boolean }) { return <div class="lk" role="radiogroup" aria-label="How the picture looks">{LOOKS.map((l, k) => (flat.value && k > 2 ? null : <button key={l.name} type="button" role="radio" aria-checked={now === k} disabled={off} onClick={() => { if (k !== now) { play("switch"); tick(5); pick(k); } }}><i class={`lk-${k}`} /><span>{l.name}</span></button>))}</div>; }
/** how many pictures: one, a strip of three, four of them */
const MANY = [1, 3, 4] as const, ICON = { 1: <rect x="4" y="3" width="16" height="18" rx="1.5" />, 3: <><rect x="8" y="2.500" width="8" height="5" rx="1" /><rect x="8" y="9.500" width="8" height="5" rx="1" /><rect x="8" y="16.500" width="8" height="5" rx="1" /></>, 4: <><rect x="3.500" y="3.500" width="7.500" height="7.500" rx="1" /><rect x="13" y="3.500" width="7.500" height="7.500" rx="1" /><rect x="3.500" y="13" width="7.500" height="7.500" rx="1" /><rect x="13" y="13" width="7.500" height="7.500" rx="1" /></> };

export function BoothPage({ kept }: { kept?: string }) {
  const big = useWide(), [view, setView] = useState<View>("door"), [many, setMany] = useState<1 | 3 | 4>(() => load<1 | 3 | 4>("bindu-many", 1)), [look, setLook] = useState(0), [count, setCount] = useState(-1), [done, setDone] = useState(0), [pose, setPose] = useState(""), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false), [flash, setFlash] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null), [text, setText] = useState(""), [pic, setPic] = useState<HTMLCanvasElement | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), raws = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), knob = useRef<HTMLButtonElement>(null), later = useRef(0), said = useRef(-1);
  const L = useRef({ s: null as Stand | null, mode: "door" as View, wide: big, look: 0, user: true, live: null as VideoTexture | null, on: false, part: [0, 0, 1, 1] as Part, mine: [] as Texture[], t: 0, n: 0, lev: 0, goal: [0, 1, .86] as Levels }).current; L.look = look;
  const reload = () => void shots().then((s) => here.current && setList(s.slice(0, 24))), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; L.on = false; L.live?.dispose(); L.live = null; };
  useEffect(() => { here.current = true; reload(); return () => { here.current = false; clearTimeout(later.current); stop(); L.mine.forEach((t) => t.dispose()); }; }, []);
  useEffect(() => { save("bindu-many", many); }, [many]);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.pics[0])); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  /** what the cubes show while nobody looks into the camera: one of the photos, because there should be more like it */
  const sign = async () => { const id = main.under.booth, wide = known(id) ? ratio(id) > 1.1 : big, w = wide ? 1120 : 840, h = Math.round(w / (wide ? SHAPE.wide : SHAPE.tall)); let t: Texture; if (known(id)) { const im = await bitmap(`/photos/${id}.webp`, false), [x, y, a, b] = crop(id, w / h); t = drawn(w, h, (g) => { g.imageSmoothingQuality = "high"; g.drawImage(im, x * im.width, y * im.height, a * im.width, b * im.height, 0, 0, w, h); }); im.close(); } else { const c = lens(w, h); t = drawn(w, h, (g) => g.drawImage(c, 0, 0)); } if (!here.current) { t.dispose(); return; } L.mine.push(t); if (L.mode === "door") { L.s?.turnTo(wide); L.s?.show(t); } };
  /** the part of the camera picture that fits onto the cubes */
  const aim = () => { const v = video.current; if (!v?.videoWidth) return; const R = L.wide ? SHAPE.wide : SHAPE.tall, a = v.videoWidth / v.videoHeight; L.part = a > R ? [(1 - R / a) / 2, 0, R / a, 1] : [0, (1 - a / R) / 2, 1, a / R]; };
  // a phone that is turned gets a picture that lies
  useEffect(() => { if (count >= 0 || view === "kept") return; if (view === "door") { if (!flat.value) void sign(); return; } L.wide = big; L.s?.turnTo(big); aim(); }, [big, view]);
  const make = () => {
    const s = (L.s = new Stand(L.wide)); s.heard = (what) => play("cubes", what === "fly" ? 1.5 : 1); s.each = (t, dt) => { L.t = t; if (!L.on || !L.live) return; const e = eye()!; if (t - L.lev > .7 && video.current) { L.lev = t; L.goal = levels(video.current); } const k = 1 - Math.exp(-dt * 2); e.lev.x += (L.goal[0] - e.lev.x) * k; e.lev.y += (L.goal[1] - e.lev.y) * k; e.lev.z += (L.goal[2] - e.lev.z) * k; s.show(e.live(L.live, L.part, L.user, L.look, t, L.wide ? SHAPE.wide : SHAPE.tall)); };
    return { lay: (a: [number, number, number, number]) => s.lay(a), tick: (t: number, dt: number) => { s.on = L.mode !== "kept"; const v = s.tick(t, dt), b = knob.current; if (b) { const [x, y, r] = s.spot(), q = r + 16; b.style.transform = `translate(${(x - q).toFixed(1)}px,${(y - q).toFixed(1)}px)`; b.style.width = b.style.height = `${(q * 2).toFixed(1)}px`; } return v; }, end: () => { s.end(); L.s = null; } };
  };
  // what is written is kept without asking
  const store = (s: Shot, now = false) => { clearTimeout(later.current); later.current = window.setTimeout(() => void keepShot(s).then(reload), now ? 0 : 500); }, change = (p: Partial<Shot>) => { if (!shot) return; const s = { ...shot, ...p }; setShot(s); store(s); };
  /** draws it the way it will be */
  const stand = async (words: string, at: number) => { const me = ++L.n, c = await onPaper(pics.current, words.trim(), at); if (here.current && me === L.n) setPic(c); };
  const again = useRef(0), redraw = (words: string, soon = false) => { if (!shot) return; clearTimeout(again.current); again.current = window.setTimeout(() => void stand(words, shot.at), soon ? 0 : 260); };
  /** something else than the last time */
  const next = () => { let k = Math.floor(Math.random() * captions.length); if (k === said.current) k = (k + 1) % captions.length; said.current = k; return captions[k]; };

  const open = async (f = face) => {
    if (busy) return; setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); L.user = f === "user"; setDone(0); setCount(-1); L.wide = big; L.s?.turnTo(big); aim(); if (!flat.value) { const t = new VideoTexture(v); t.colorSpace = ""; t.generateMipmaps = false; L.live = t; L.lev = -9; L.goal = levels(v); eye()?.lev.set(...L.goal); L.on = true; } L.mode = "live"; setView("live"); void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (import.meta.env.DEV) console.log("camera", String(e)); if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); L.mode = "door"; } } finally { if (here.current) setBusy(false); }
  };
  const got = async (all: HTMLCanvasElement[]) => {
    raws.current = all; pics.current = all.map((c) => seen(c, look)); const words = next(), at = Date.now(), lies = all[0].width > all[0].height; setText(words); await stand(words, at); stop(); if (!here.current) return; const [b, r] = await Promise.all([Promise.all(pics.current.map((c) => toBlob(c))), Promise.all(all.map((c) => toBlob(c)))]); if (!here.current) return;
    const s: Shot = { id: (lies ? "w" : "t") + newId(), at, text: words, look, pics: b.filter((q): q is Blob => !!q), raw: r.filter((q): q is Blob => !!q) }; setShot(s); L.mode = "kept"; setView("kept"); play("paper", 1); setTimeout(() => play("print"), 360); if (s.pics.length) store(s, true);
  };
  const take = async () => {
    if (count >= 0 || !video.current?.videoWidth) return; const all: HTMLCanvasElement[] = [], first = Math.floor(Math.random() * poses.length); setDone(0);
    for (let i = 0; i < many; i++) {
      setPose(poses[(first + i * 3) % poses.length]); for (let k = 0; k < 3; k++) { setCount(k + 1); if (!calm.value) L.s?.hop(k); play("note", 61 + [0, 4, 7][k] + .34); tick(12); await wait(BEAT); if (!here.current || !video.current || !stream.current) return; }
      // the screen turns white for a moment: that is the light for two faces in a dark room
      setFlash((f) => f + 1); await wait(150); if (!here.current || !video.current) return; all.push(cut(video.current, face === "user", L.wide)); play("shutter"); tick(30); setCount(0); setDone(i + 1); if (i < many - 1) { await wait(950); if (!here.current) return; }
    }
    await wait(260); if (!here.current) return; setCount(-1); await got(all);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await decode(f), c = cut(b, false, b.width > b.height * 1.1); if ("close" in b) b.close(); await got([c]); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot) => { play("tap"); stop(); pics.current = await Promise.all(s.pics.map(canvasOf)); raws.current = await Promise.all((s.raw ?? []).map(canvasOf)); if (!here.current) return; setShot(s); setText(s.text); setLook(s.look); await stand(s.text, s.at); L.mode = "kept"; setView("kept"); play("paper", .8); };
  /** the same moment with another look */
  const relook = async (k: number) => { if (!shot || !raws.current.length) return; setLook(k); pics.current = raws.current.map((c) => seen(c, k)); await stand(text, shot.at); const b = (await Promise.all(pics.current.map((c) => toBlob(c)))).filter((q): q is Blob => !!q); if (b.length) change({ look: k, pics: b }); };
  useEffect(() => { if (kept) void shots().then((l) => { const s = l.find((q) => q.id === kept); if (s && here.current) void show(s); }); }, []);
  const leave = () => { L.n++; clearTimeout(again.current); setShot(null); pics.current = []; raws.current = []; setDone(0); setPic(null); L.mode = "door"; setView("door"); }, more = () => { play("tap"); leave(); void open(); }, other = () => { const w = next(); play("pen", 1); tick(6); setText(w); change({ text: w }); redraw(w, true); };
  const out = async (send: boolean) => { if (busy || !shot) return; play("tap"); setBusy(true); try { const b = await toBlob(await onPaper(pics.current, text.trim(), shot.at), .95), name = `${(text || "the two of us").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (!b) throw 0; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } } catch { say("That didn't work, sorry."); } finally { if (here.current) setBusy(false); } };
  const sending = canSendPictures(), counting = count >= 0, press = () => { if (view === "door") { play("tap"); void open(); } else void take(); };

  return <Window name="Camera" class={`bo on-${view}`} make={make}
    over={<div class="bo-o"><video ref={video} class={flat.value && view === "live" ? "on" : ""} style={{ filter: LOOKS[look].css, transform: face === "user" ? "scaleX(-1)" : undefined, aspectRatio: String(big ? SHAPE.wide : SHAPE.tall) }} playsInline muted autoplay aria-label="What the camera sees" />{view === "kept" && <Shown key={shot?.id} pic={pic} class="bo-c" label={text || both()} />}{view !== "kept" && <button type="button" ref={knob} class={`bo-k${flat.value ? " flat" : ""}`} aria-label={view === "door" ? "Open the camera" : "Take the picture"} disabled={busy || counting} onClick={press}>{flat.value && <i class="dt" />}</button>}{flash > 0 && <i class={`bo-z${calm.value ? " soft" : ""}`} key={flash} />}</div>}>
    {view === "door" && <><h2>We need more like this one.</h2><p class="bo-w" role="status">{why || "Press the dot, and the cubes show the two of you."}</p><button type="button" class="bt" disabled={busy} onClick={press}><I n="camera" s={21} />{busy ? "Opening it" : "Open the camera"}</button><div class="lns"><button type="button" class="ln" onClick={() => pick.current?.click()}>Pick a photo</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div>
      {list.length > 0 && <ul class="bo-l" aria-label="What was taken here so far">{list.map((s, i) => <li key={s.id}><button type="button" aria-label={s.text || "A photo you took here"} onClick={() => void show(s)}>{urls[i] && <img src={urls[i]} alt="" />}{s.pics.length > 1 && <b>{s.pics.length}</b>}</button></li>)}</ul>}</>}
    {view === "live" && <><p class="bo-q" role="status" key={pose + done}>{counting ? (done === many ? "That's it." : count === 0 ? "Next one, quick!" : pose) : many === 1 ? "Ready? Press the dot." : `${many} in a row. Press the dot.`}</p><div class="bo-n" aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} class={counting && count >= k ? "on" : ""} />)}</div>
      <LookRow now={look} pick={setLook} off={counting} />
      <div class="bo-b"><div class="bo-m" role="radiogroup" aria-label="How many pictures">{MANY.map((m) => <button key={m} type="button" role="radio" aria-checked={many === m} aria-label={m === 1 ? "One picture" : m === 3 ? "A strip of three" : "Four pictures"} disabled={counting} onClick={() => { if (m !== many) { play("switch"); setMany(m); } }}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.900" aria-hidden="true">{ICON[m]}</svg></button>)}</div>{two && <button type="button" class="kn" aria-label="The other camera" disabled={counting} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><I n="flip" /></button>}<button type="button" class="kn" aria-label="Close the camera" disabled={counting} onClick={() => { play("tap"); stop(); L.mode = "door"; setView("door"); }}><I n="close" /></button></div></>}
    {view === "kept" && shot && <><div class="bo-t"><Words value={text} label="What is written below it" hint="Write something below it" set={(t) => { setText(t); change({ text: t.trim() }); redraw(t); }} /><button type="button" class="kn" aria-label="Another sentence" onClick={other}><I n="again" s={20} /></button></div>
      {raws.current.length > 0 && <LookRow now={look} pick={(k) => void relook(k)} />}
      <div class="duo"><button type="button" class="bt" disabled={busy} onClick={() => void out(false)}><I n="save" s={20} />Save it</button>{sending ? <button type="button" class="bt go" disabled={busy} onClick={() => void out(true)}><I n="share" s={20} />Send it</button> : <button type="button" class="bt go" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}><I n="print" s={20} />Print it</button>}</div>
      <div class="lns">{sending && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={more}>One more</button><button type="button" class="ln" onClick={() => { play("no", .6); clearTimeout(later.current); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
    <input ref={pick} class="unseen" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
  </Window>;
}
