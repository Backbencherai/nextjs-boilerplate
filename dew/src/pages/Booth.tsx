import { useEffect, useRef, useState } from "preact/hooks";
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, VideoTexture, type Texture } from "three";
import { flat } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, go, say, shiver } from "../app/state";
import { decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import type { Box, Pane } from "../world/pane";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { both, cut, LOOKS, onPaper, SHAPE } from "./booth/look";
import { toBlob } from "./draw";
import { Halves, useWide, Window } from "./parts";

/* A mirror after a hot shower. A heart is wiped into it, the two of them look out of it, and whatever a finger writes on the
   glass can stay in the photo. */
type View = "door" | "live" | "kept"; type How = Shot["how"];
/** the right half of a broad heart, from the notch down to the tip: two faces have to fit into it */
const HEART = Array.from({ length: 81 }, (_, i) => { const a = (i / 80) * Math.PI; return [Math.max(0, Math.sin(a)) ** 2.2, (-(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 2.5) / 14.5] as const; });
/** where that half begins and ends at this height (-1 above, 1 below) */
const span = (v: number) => { const c: number[] = []; for (let i = 1; i < HEART.length; i++) { const [x0, y0] = HEART[i - 1], [x1, y1] = HEART[i]; if ((y0 - v) * (y1 - v) <= 0 && y0 !== y1) c.push(x0 + ((x1 - x0) * (v - y0)) / (y1 - y0)); } return c.length > 1 ? [Math.min(...c), Math.max(...c)] : [0, c[0] ?? 0]; };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), BEAT = 880;
/** a canvas that was drawn somewhere else, shown here */
function Shown({ pic, class: cls = "", label }: { pic: HTMLCanvasElement | null; class?: string; label?: string }) { const el = useRef<HTMLSpanElement>(null); useEffect(() => { if (pic) el.current?.replaceChildren(pic); }, [pic]); return <span class={cls} ref={el} role={label ? "img" : undefined} aria-label={label} />; }
function mips<T extends Texture>(t: T): T { t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return t; }
const canvas = async (b: Blob) => { const im = await decode(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; };

export function BoothPage() {
  const big = useWide(), [view, setView] = useState<View>("door"), [three, setThree] = useState(false), [look, setLook] = useState(0), [count, setCount] = useState(-1), [done, setDone] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false), [flash, setFlash] = useState(0), [bare, setBare] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null), [text, setText] = useState(""), [how, setHow] = useState<How>("mist"), [pic, setPic] = useState<HTMLCanvasElement | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const P = useRef<Pane | null>(null), rim = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), fogs = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), later = useRef(0);
  const L = useRef({ free: [0, 0, 0, 0] as number[], wide: big, n: 0, busy: false, mode: "door" as View, wipe: 0, clear: 0, bare: false, open: 0, live: null as VideoTexture | null, pic: null as CanvasTexture | null, r: 1, t: 0, drew: 0, id: -1, x: 0, y: 0, squeak: 0, user: true }).current; L.busy = count >= 0; L.bare = bare;
  const reload = () => void shots().then((s) => here.current && setList(s.slice(0, 24))), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; L.live?.dispose(); L.live = null; };
  useEffect(() => { here.current = true; reload(); return () => { here.current = false; stop(); L.pic?.dispose(); L.pic = null; }; }, []);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL((s.how === "mist" && s.fog?.[0]) || s.pics[0])); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  // a phone that is turned gets a mirror that lies
  useEffect(() => { if (L.busy || view === "kept") return; L.wide = big; if (view === "live") steam(); }, [big, view]);
  // what is written is kept without asking
  const store = (s: Shot, now = false) => { clearTimeout(later.current); later.current = window.setTimeout(() => void keepShot(s).then(reload), now ? 0 : 500); }, change = (p: Partial<Shot>) => { if (!shot) return; const s = { ...shot, ...p }; setShot(s); store(s); };

  /* ---- the glass */
  const fit = (r: number, gap = 16): Box => { const [t, b, l, q] = L.free, W = innerWidth - l - q - gap * 2, H = innerHeight - t - b - gap, h = Math.min(H, W / r), w = h * r; return { x: l + gap + (W - w) / 2, y: t + gap * .3 + (H - h) / 2, w, h }; }, mirror = () => fit(L.wide ? SHAPE.wide : SHAPE.tall, 14);
  const all = () => ({ x: 0, y: L.free[0], w: innerWidth, h: innerHeight - L.free[0] });
  /** misty again, and somebody wipes a heart into it */
  function steam(heart = true) { const p = P.current; if (!p) return; p.mistIn(all()); p.runs = []; L.wipe = heart ? 0 : 2; setBare(false); }
  /** first a finger draws the heart, then a hand wipes it clear from top to bottom */
  const wiping = (p: Pane, dt: number) => {
    if (L.wipe >= 1) return; const b = mirror(), r = Math.max(12, b.w * .046), W = b.w * .475 - r, V = Math.min(b.h * .455, b.w * .56) - r, x0 = b.x + b.w / 2, y0 = b.y + b.h * .49, from = L.wipe; L.wipe = Math.min(1, L.wipe + dt / (calm.value ? .01 : 1.7)); const A = .46, at = (k: number): [number, number] => { const i = Math.min(159.99, k * 160), f = i % 1, q = (n: number) => { const [x, y] = HEART[n > 80 ? 160 - n : n]; return [n > 80 ? -x : x, y]; }, a = q(Math.floor(i)), c = q(Math.floor(i) + 1); return [x0 + W * (a[0] + (c[0] - a[0]) * f), y0 + V * (a[1] + (c[1] - a[1]) * f)]; };
    for (let k = from; k < Math.min(A, L.wipe); k += .006) { const a = at(k / A), c = at(Math.min(1, (k + .006) / A)); p.rub(a[0], a[1], c[0], c[1], r); }
    const R = r * 1.5, rows = Math.ceil((2 * V) / (R * .7)); for (let i = Math.floor(Math.max(0, from - A) / (1 - A) * rows); i < Math.floor(Math.max(0, L.wipe - A) / (1 - A) * rows); i++) { const v = (i + .5) / rows * 2 - 1, [q, a] = span(v), e = a * W - R * .5, s = q > 0 ? q * W + R * .5 : 0; if (e > s) for (const k of [-1, 1]) p.rub(x0 + k * s, y0 + v * V, x0 + k * e, y0 + v * V, R); }
    if (Math.random() < dt * 9) play("wipe", .5); if (L.wipe >= 1 && !calm.value) { const low = b.y + b.h - 10; for (const [k, s, w] of [[-.42, 3, .3], [.30, 3.4, .9]] as const) { const y = y0 + V * (.36 + .3 * (1 - Math.abs(k))) + r; p.run(x0 + k * W, y, s, w, Math.min(78, low - y)); } }
  };
  const tick = (p: Pane, t: number, dt: number, q: number) => {
    L.t = t; const { u } = p, f = rim.current; if (L.mode === "live" && L.live) {
      const b = mirror(); p.print(L.live, b, 0); u.uTurn.value.x = L.user ? 1 : 0; if (q > .3) wiping(p, dt); L.clear = Math.max(0, Math.min(1, L.clear + (L.bare ? dt / .7 : -dt / .35))); p.dry(L.clear > 0 ? { x: b.x - 30, y: b.y - 30, w: b.w + 60, h: b.h + 60 } : null, L.clear); if (f) { f.style.cssText = `left:${b.x - L.free[2]}px;top:${b.y - L.free[0]}px;width:${b.w}px;height:${b.h}px;opacity:1`; }
    } else if (L.mode === "kept" && L.pic) { const b = fit(L.r, 22); L.open = Math.min(1, L.open + dt / (calm.value ? .01 : 1.0)); p.look(null); u.uTurn.value.x = 0; p.print(L.pic, b, 0, .012); p.dry({ x: b.x - 26, y: b.y - 26, w: b.w + 52, h: b.h + 52 }, L.open >= 1 ? 1 : L.open * L.open * (3 - 2 * L.open)); if (f) f.style.opacity = "0"; }
    else { p.print(null, null); p.dry(null, 0); if (f) f.style.opacity = "0"; if (q > .8 && L.drew < 1) { const b = mirror(), s = b.w * .30, x = b.x + b.w / 2, y = b.y + b.h * .5, at = (k: number): [number, number] => { const a = k * 6.35; return [x + s * Math.sin(a) ** 3 * (1 + .03 * Math.sin(a * 3)), y - (s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16]; }; const from = L.drew; L.drew = Math.min(1, L.drew + dt / (calm.value ? .01 : .8)); for (let k = from; k < L.drew; k += .02) { const a = at(k), c = at(Math.min(L.drew, k + .02)); p.rub(a[0], a[1], c[0], c[1], 9); } if (L.drew >= 1 && !calm.value) p.run(x, y + s * 1.08, 3.4, .2, 50); } }
  };
  const down = (e: PointerEvent) => { if (L.mode !== "live" || L.bare || L.id >= 0 || e.button > 0) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = e.clientX; L.y = e.clientY; P.current?.dab(L.x, L.y, 10.5); play("wipe", .3); };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const l = e.getCoalescedEvents?.() ?? []; for (const c of l.length ? l : [e]) { P.current?.rub(L.x, L.y, c.clientX, c.clientY, 10.5); L.x = c.clientX; L.y = c.clientY; } if (e.timeStamp - L.squeak > 170) { L.squeak = e.timeStamp; play("wipe", .4); if (shiver.value) buzz(4); } }, up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; const b = mirror(), far = b.y + b.h - L.y - 20; if (far > 8 && L.y > b.y && Math.random() < .5) P.current?.run(L.x, L.y + 9, 2.4 + Math.random() * 1.6, .3 + Math.random(), Math.min(far, 20 + Math.random() * 90)); };

  /** draws it the way it will be */
  const compose = (h: How, words: string, at: number) => onPaper(h === "mist" && fogs.current.length ? fogs.current : pics.current, words.trim(), at);
  const stand = async (h: How, words: string, at: number, fresh: boolean) => { const me = ++L.n, c = await compose(h, words, at); if (!here.current || me !== L.n) return; setPic(c); if (flat.value) return; const t = mips(new CanvasTexture(c)); L.pic?.dispose(); L.pic = t; L.r = c.width / c.height; if (fresh) { L.open = 0; P.current?.mistIn(all()); } L.mode = "kept"; };
  const again = useRef(0); const redraw = (h: How, words: string, soon = false) => { if (!shot) return; clearTimeout(again.current); again.current = window.setTimeout(() => void stand(h, words, shot.at, false), soon ? 0 : 260); };

  const open = async (f = face) => {
    setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); L.user = f === "user"; setDone(0); setCount(-1); setView("live"); L.wide = big; if (!flat.value) { const t = mips(new VideoTexture(v)); L.live = t; L.mode = "live"; const R = big ? SHAPE.wide : SHAPE.tall, a = v.videoWidth / v.videoHeight; if (a > R) { t.repeat.x = R / a; t.offset.x = (1 - R / a) / 2; } else { t.repeat.y = a / R; t.offset.y = (1 - a / R) / 2; } P.current?.part([t.offset.x, t.offset.y, t.repeat.x, t.repeat.y]); P.current?.look(LOOKS[look].m); steam(); } void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (import.meta.env.DEV) console.log("camera", String(e)); if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); L.mode = "door"; } } finally { if (here.current) setBusy(false); }
  };
  /** the same moment once more, with the mist and everything that is written in it */
  const misted = async (c: HTMLCanvasElement) => { const p = P.current; if (!p || L.bare || L.mode !== "live") return null; const b = mirror(), t = mips(new CanvasTexture(c)), { u } = p, was = u.uTurn.value.x; p.part(null); p.look(null); u.uTurn.value.x = 0; p.print(t, b, 0); p.dry(null, 0); const job = p.still(b, c.width, c.height, L.t).catch(() => null); u.uTurn.value.x = was; const v = L.live; if (v) p.part([v.offset.x, v.offset.y, v.repeat.x, v.repeat.y]); p.look(LOOKS[look].m); t.dispose(); return job; };
  const got = async (all: HTMLCanvasElement[], foggy: Blob[]) => { pics.current = all; fogs.current = await Promise.all(foggy.map(canvas)); stop(); P.current?.part(null); setText(""); const at = Date.now(), lies = all[0].width > all[0].height, h: How = foggy.length ? "mist" : "clear"; setHow(h); await stand(h, "", at, true); const blobs = (await Promise.all(all.map((c) => toBlob(c)))).filter((b): b is Blob => !!b); if (!here.current) return; const s: Shot = { id: (lies ? "w" : "t") + newId(), at, text: "", how: h, pics: blobs, ...(foggy.length ? { fog: foggy } : {}) }; setShot(s); setView("kept"); play("air", .5); setTimeout(() => play("chime", 4), 420); if (blobs.length) store(s, true); };
  const take = async () => {
    if (count >= 0 || !video.current?.videoWidth) return; const all: HTMLCanvasElement[] = [], foggy: Blob[] = [], n = three ? 3 : 1; setDone(0);
    for (let i = 0; i < n; i++) {
      for (let k = 3; k > 0; k--) { setCount(k); play("plink", 1 - k * .2); if (shiver.value) buzz(12); await wait(BEAT); if (!here.current || !video.current || !stream.current) return; }
      // the screen turns white for a moment: that is the light for two faces in a dark room
      setCount(0); setFlash((f) => f + 1); await wait(170); if (!here.current || !video.current) return; const c = cut(video.current, face === "user", look, L.wide); all.push(c); play("shutter"); if (shiver.value) buzz(30); const f = await misted(c); if (f) foggy.push(f); setDone(i + 1); if (i < n - 1) { await wait(1000); if (!here.current) return; }
    }
    if (n > 1) await wait(240); if (!here.current) return; await got(all, foggy.length === all.length ? foggy : []); setCount(-1);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await decode(f), c = cut(b, false, look, b.width > b.height * 1.1); if ("close" in b) b.close(); await got([c], []); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot) => { play("tap"); pics.current = await Promise.all(s.pics.map(canvas)); fogs.current = await Promise.all((s.fog ?? []).map(canvas)); if (!here.current) return; setShot(s); setText(s.text); setHow(s.how); await stand(s.how, s.text, s.at, true); play("air", .5); setView("kept"); };
  const leave = () => { L.n++; clearTimeout(again.current); setShot(null); pics.current = []; fogs.current = []; setDone(0); setPic(null); L.mode = "door"; L.drew = 0; P.current?.mistIn(all()); setView("door"); }, more = () => { play("tap"); leave(); void open(); };
  const out = async (send: boolean) => { if (busy || !shot) return; play("tap"); setBusy(true); try { const b = await toBlob(await compose(how, text, shot.at), .95), name = `${(text || "in the mirror").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (!b) throw 0; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { if (here.current) setBusy(false); } };
  const sending = canSendPictures(), counting = count >= 0;

  return <Window name="New photo" class={`bo on-${view}`} make={() => ({ lay: (p, f) => { P.current = p; L.free = f; L.drew = L.mode === "door" ? 0 : 1; if (L.mode === "live") { if (L.live) p.part([L.live.offset.x, L.live.offset.y, L.live.repeat.x, L.live.repeat.y]); L.wipe = 0; } }, tick, end: (p) => { p.part(null); p.look(null); } })}
    over={<div class="bo-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i class="bo-f" ref={rim} /><video ref={video} class={flat.value && view === "live" ? "on" : ""} style={{ filter: LOOKS[look].css, transform: face === "user" ? "scaleX(-1)" : undefined, aspectRatio: String(big ? SHAPE.wide : SHAPE.tall) }} playsInline muted autoplay aria-label="What the camera sees" />{flat.value && view === "kept" && <Shown pic={pic} class="bo-c" label={text || both()} />}</div>}>
    {view === "door" && <><h2>This mirror is all steamed up</h2><p class="bo-w" role="status">{why || "Open the camera and you both look out of a heart. Whatever you write on the glass can stay in the photo."}</p><button type="button" class="bt go bo-g" disabled={busy} onClick={() => { play("tap"); void open(); }}><I n="camera" s={21} />{busy ? "Waking up the camera" : "Open the camera"}</button><div class="lns"><button type="button" class="ln" onClick={() => pick.current?.click()}>Pick a photo</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div>
      {list.length > 0 && <ul class="bo-l" aria-label="Taken here">{list.map((s, i) => <li key={s.id}><button type="button" aria-label={s.text || "A photo you took here"} onClick={() => void show(s)}>{urls[i] && <img src={urls[i]} alt="" />}{s.pics.length > 1 && <b>3</b>}</button></li>)}</ul>}</>}
    {view === "live" && <><div class={counting ? "bo-h" : "bo-m"}><Halves label="How many photos" of={[["one", "One photo"], ["three", "Three photos"]]} now={three ? "three" : "one"} pick={(v) => setThree(v === "three")} /></div>
      <div class={`bo-b${counting ? " on" : ""}`}><button type="button" class="bo-t" onClick={() => { play("tap"); const k = (look + 1) % LOOKS.length; setLook(k); P.current?.look(LOOKS[k].m); }} aria-label={`Look: ${LOOKS[look].name}. Change it`}><i><b style={{ background: LOOKS[look].dot }} /></i><span>{LOOKS[look].name}</span></button>
        <button type="button" class="bo-s" disabled={counting} onClick={() => void take()} aria-label={three ? "Take three photos" : "Take the photo"}><span class={counting ? "on" : ""}>{counting ? [3, 2, 1].map((k) => <i key={k} class={count < k ? "off" : count === k ? "now" : ""} />) : <I n="camera" s={28} />}</span></button>
        {two ? <button type="button" class="bo-t" disabled={counting} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><i><I n="flip" /></i><span>Turn it</span></button> : <span />}</div>
      {counting || flat.value ? <p class="nn" role="status">{counting ? (three ? (done === 3 ? "That was all three" : count === 0 ? "Another face, quick" : `Photo ${done + 1} of 3`) : "Three drops. Hold still. Or don't.") : three ? "Three photos, three faces" : "It counts to three, in drops"}</p>
        : <div class="lns bo-n"><button type="button" class="ln" onClick={() => { play("breath", 1); steam(false); }}>Breathe on it</button><button type="button" class="ln" onClick={() => { if (bare) { play("breath", .8); steam(); } else { play("wipe", 1); setBare(true); } }}>{bare ? "Steam it up again" : "Wipe it all clear"}</button></div>}</>}
    {view === "kept" && shot && <><label class="fld bo-m"><span class="sr">Words on it</span><input value={text} maxLength={30} placeholder="Write something below it" onInput={(e) => { const t = e.currentTarget.value; setText(t); change({ text: t.trim() }); redraw(how, t); }} /></label>
      {!!shot.fog?.length && <div class="bo-m"><Halves label="How it looks" of={[["mist", "With the mist"], ["clear", "Without it"]]} now={how} pick={(k) => { setHow(k); change({ how: k }); redraw(k, text, true); }} /></div>}
      <div class="duo bo-m"><button type="button" class="bt" disabled={busy} onClick={() => void out(false)}><I n="save" s={19} />Save it</button>{sending ? <button type="button" class="bt go" disabled={busy} onClick={() => void out(true)}><I n="share" s={19} />Send it</button> : <button type="button" class="bt go" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}><I n="print" s={19} />Print it</button>}</div>
      <div class="lns">{sending && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={more}>Take another</button><button type="button" class="ln" onClick={() => { play("wipe"); clearTimeout(later.current); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
    <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
    {flash > 0 && <i class={`bo-z${calm.value ? " soft" : ""}`} key={flash} />}
  </Window>;
}
