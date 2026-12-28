import { useEffect, useRef, useState } from "preact/hooks";
import { air, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, go, say, shiver } from "../app/state";
import { decode } from "../engine/assets";
import { Glass } from "../home/glass";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { BASE, both, cut, inTiles, LOOKS, onPaper } from "./booth/look";
import { toBlob } from "./draw";
import { Halves, useWide, Window } from "./parts";

/* A mirror of small tiles with nobody in it. A domino counts down, the dots fall away one by one, and then the two of them
   are on a tile of their own. */
type View = "door" | "live" | "kept";
type How = Shot["how"];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), BEAT = 850;
/** a canvas that was drawn somewhere else, shown here */
function Shown({ pic, class: cls = "", label }: { pic: HTMLCanvasElement | null; class?: string; label?: string }) { const el = useRef<HTMLSpanElement>(null); useEffect(() => { if (pic) el.current?.replaceChildren(pic); }, [pic]); return <span class={cls} ref={el} role={label ? "img" : undefined} aria-label={label} />; }

export function BoothPage() {
  const big = useWide(), [view, setView] = useState<View>("door"), [three, setThree] = useState(false), [look, setLook] = useState(0), [count, setCount] = useState(-1), [done, setDone] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false), [flash, setFlash] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null), [text, setText] = useState(""), [how, setHow] = useState<How>("paper"), [pic, setPic] = useState<HTMLCanvasElement | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const G = useRef<Glass | null>(null), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), later = useRef(0), L = useRef({ wide: big, n: 0, busy: false }).current; L.busy = count >= 0;
  const reload = () => void shots().then((s) => here.current && setList(s.slice(0, 24))), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => { here.current = true; reload(); return () => { here.current = false; stop(); }; }, []);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.pics[0])); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  // a phone that is turned gets a mirror that lies
  useEffect(() => { if (L.busy || view === "kept") return; L.wide = big; G.current?.lay(big); }, [big, view]);
  // what is written is kept without asking
  const store = (s: Shot, now = false) => { clearTimeout(later.current); later.current = window.setTimeout(() => void keepShot(s).then(reload), now ? 0 : 500); }, change = (p: Partial<Shot>) => { if (!shot) return; const s = { ...shot, ...p }; setShot(s); store(s); };

  /** draws it the way it will be */
  const compose = (h: How, words: string, at: number) => (h === "paper" ? onPaper : inTiles)(pics.current, words.trim(), at);
  const stand = async (h: How, words: string, at: number, fresh: boolean) => { const me = ++L.n, c = await compose(h, words, at); if (!here.current || me !== L.n) return; if (G.current) G.current.photo(c, BASE[h], fresh); else setPic(c); };
  const again = useRef(0); const redraw = (h: How, words: string, soon = false) => { if (!shot) return; clearTimeout(again.current); again.current = window.setTimeout(() => void stand(h, words, shot.at, false), soon ? 0 : 260); };

  const open = async (f = face) => {
    setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); setDone(0); setCount(-1); setView("live"); G.current?.lay(big); L.wide = big; G.current?.live(v, f === "user", LOOKS[look].m); void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (import.meta.env.DEV) console.log("camera", String(e)); if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); G.current?.off(); } } finally { if (here.current) setBusy(false); }
  };
  const got = async (all: HTMLCanvasElement[]) => { pics.current = all; stop(); setText(""); const at = Date.now(), wide = all[0].width > all[0].height; await stand(how, "", at, true); const blobs = (await Promise.all(all.map((c) => toBlob(c)))).filter((b): b is Blob => !!b); if (!here.current) return; const s: Shot = { id: (wide ? "w" : "t") + newId(), at, text: "", how, pics: blobs }; setShot(s); setView("kept"); play("rise"); setTimeout(() => play("chime", 4), 420); if (blobs.length) store(s, true); };
  const take = async () => {
    if (count >= 0 || !video.current?.videoWidth) return; const all: HTMLCanvasElement[] = [], n = three ? 3 : 1; setDone(0);
    for (let i = 0; i < n; i++) {
      for (let k = 3; k > 0; k--) { setCount(k); play("hit", 4 - k); if (shiver.value) buzz(12); await wait(BEAT); if (!here.current || !video.current || !stream.current) return; }
      // the screen turns white for a moment: that is the light for two faces in a dark room
      setCount(0); setFlash((f) => f + 1); await wait(170); if (!here.current || !video.current) return; all.push(cut(video.current, face === "user", look, L.wide)); play("shutter"); if (shiver.value) buzz(30); setDone(i + 1); if (i < n - 1) { await wait(1000); if (!here.current) return; }
    }
    if (n > 1) await wait(240); if (!here.current) return; await got(all); setCount(-1);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await decode(f), c = cut(b, false, look, b.width > b.height * 1.1); if ("close" in b) b.close(); await got([c]); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot) => { play("tap"); const all = await Promise.all(s.pics.map(async (b) => { const im = await decode(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; })); if (!here.current) return; pics.current = all; setShot(s); setText(s.text); setHow(s.how); await stand(s.how, s.text, s.at, true); play("rise"); setView("kept"); };
  const leave = () => { L.n++; clearTimeout(again.current); setShot(null); pics.current = []; setDone(0); setPic(null); G.current?.away(); setView("door"); }, more = () => { play("tap"); leave(); void open(); };
  const out = async (send: boolean) => { if (busy || !shot) return; play("tap"); setBusy(true); try { const b = await toBlob(await compose(how, text, shot.at), .95), name = `${(text || "ek hi").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (!b) throw 0; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { if (here.current) setBusy(false); } };
  const n = count > 0 ? count : 0, sending = canSendPictures();

  return <Window name="New photo" hue="pink" class={`bo on-${view}`}
    make={() => { if (flat.value || !home.value) return null; const g = (G.current = new Glass(air, home.value, film, big)); if (import.meta.env.DEV) Object.assign(window, { __glass: g }); g.told = (w) => { if (w === "stand") play("up", .4); else if (w === "lies") play("place", .5); }; play("rain", .55); return { show: (t, dt) => g.at(t, dt), look: (f) => { g.free = f; }, end: () => { g.close(); G.current = null; } }; }}
    over={<div class="bo-o" onPointerDown={() => { const r = G.current?.poke(); if (r === "knock") play("knock", .8); else if (r) play("topple"); }}><video ref={video} class={view === "live" ? "on" : ""} style={{ filter: LOOKS[look].css, transform: face === "user" ? "scaleX(-1)" : undefined, aspectRatio: big ? "1.389" : ".72" }} playsInline muted autoplay aria-label="What the camera sees" />{flat.value && view === "kept" && <Shown pic={pic} class="bo-c" label={text || both()} />}</div>}>
    {view === "door" && <><h2>This mirror is still empty</h2><p class="bo-w" role="status">{why || "Sit close. Closer. When the third dot has fallen, you're in it."}</p><button type="button" class="tl bt red bo-g" disabled={busy} onClick={() => { play("tap"); void open(); }}><I n="camera" s={21} />{busy ? "Waking up the camera" : "Open the camera"}</button><div class="lnk"><button type="button" class="ln" onClick={() => pick.current?.click()}>Pick a photo</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div>
      {list.length > 0 && <ul class="bo-l" aria-label="Taken here">{list.map((s, i) => <li key={s.id}><button type="button" class="tl" aria-label={s.text || "A photo you took here"} onClick={() => void show(s)}>{urls[i] && <img src={urls[i]} alt="" />}{s.pics.length > 1 && <b>3</b>}</button></li>)}</ul>}</>}
    {view === "live" && <><div class={count >= 0 ? "bo-h" : "bo-m"}><Halves label="How many photos" of={[["one", "One photo"], ["three", "Three photos"]]} now={three ? "three" : "one"} pick={(v) => setThree(v === "three")} /></div>
      <div class={`bo-b${count >= 0 ? " on" : ""}`}><button type="button" class="bo-t" onClick={() => { play("tap"); const k = (look + 1) % LOOKS.length; setLook(k); G.current?.tone(LOOKS[k].m); }} aria-label={`Look: ${LOOKS[look].name}. Change it`}><i class="tl"><b style={{ background: LOOKS[look].dot }} /></i><span>{LOOKS[look].name}</span></button><button type="button" class="bo-s" disabled={count >= 0} onClick={() => void take()} aria-label={three ? "Take three photos" : "Take the photo"}><span class={`tl d${n}`} key={count}>{Array.from({ length: Math.max(1, n) }, (_, i) => <i key={i} />)}</span></button>{two ? <button type="button" class="bo-t" disabled={count >= 0} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><i class="tl"><I n="flip" /></i><span>Turn it</span></button> : <span />}</div>
      <p class="nn" role="status">{count >= 0 ? (three ? (done === 3 ? "That was all three" : count === 0 ? "Another face, quick" : `Photo ${done + 1} of 3`) : "Hold still. Or don't.") : three ? "Three photos, three faces" : "It counts to three, in dominoes"}</p></>}
    {view === "kept" && shot && <><label class="fld"><span class="sr">Words on it</span><input value={text} maxLength={30} placeholder="Write something on it" onInput={(e) => { const t = e.currentTarget.value; setText(t); change({ text: t.trim() }); redraw(how, t); }} /></label>
      <div class="bo-m"><Halves label="How it looks" of={[["paper", "As a polaroid"], ["tiles", "In dominoes"]]} now={how} pick={(k) => { setHow(k); change({ how: k }); redraw(k, text, true); }} /></div>
      <div class="duo bo-m"><button type="button" class="tl bt" disabled={busy} onClick={() => void out(false)}><I n="save" s={19} />Save it</button>{sending ? <button type="button" class="tl bt red" disabled={busy} onClick={() => void out(true)}><I n="share" s={19} />Send it</button> : <button type="button" class="tl bt red" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}><I n="print" s={19} />Print it</button>}</div>
      <div class="lnk">{sending && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={more}>Take another</button><button type="button" class="ln" onClick={() => { play("slide"); clearTimeout(later.current); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
    <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
    {flash > 0 && <i class={`bo-z${calm.value ? " soft" : ""}`} key={flash} />}
  </Window>;
}
