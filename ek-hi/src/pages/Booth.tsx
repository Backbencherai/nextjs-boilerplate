import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, go, say } from "../app/state";
import { decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { load, save } from "../lib/store";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { both, cut, inWindow, LOOKS, onPaper } from "./booth/look";
import { frame, toBlob, WALLS } from "./draw";
import { Balloon, HUE, Room, type Hue } from "./parts";

/* A window without anybody in it. Three balloons count down, and when the last one has burst, the two of them are in it. */
type View = "door" | "live" | "kept";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), COUNT = ["#E4173A", "#FFAA1F", "#F7468A"], BEAT = 800;
/** a canvas that was drawn somewhere else, shown here */
function Shown({ make, on, class: cls = "", label }: { make: () => Promise<HTMLCanvasElement>; on: unknown[]; class?: string; label?: string }) {
  const el = useRef<HTMLSpanElement>(null); useEffect(() => { let here = true; const t = setTimeout(() => void make().then((c) => { if (!here || !el.current) return; const q = document.createElement("canvas"); q.width = c.width; q.height = c.height; q.getContext("2d")!.drawImage(c, 0, 0); el.current.replaceChildren(q); }).catch(() => {}), 20); return () => { here = false; clearTimeout(t); }; }, on); return <span class={cls} ref={el} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
/** one of the three balloons, whole or in pieces */
function One({ i, gone }: { i: number; gone: boolean }) {
  const bits = useMemo(() => Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2 + Math.random() * .6, r = 60 + Math.random() * 70; return { "--x": `${Math.cos(a) * r}px`, "--y": `${Math.sin(a) * r + 26}px`, "--r": `${Math.random() * 540 - 270}deg`, background: COUNT[i] }; }), []);
  return <span class={`bo-1${gone ? " gone" : ""}`} style={{ left: `${[20, 50, 80][i]}%`, animationDelay: `${i * .08}s` }}><Balloon c={COUNT[i]} h={260} />{gone && bits.map((b, k) => <i key={k} style={b} />)}</span>;
}

export function BoothPage() {
  const [view, setView] = useState<View>("door"), [three, setThree] = useState(false), [look, setLook] = useState(0), [hue, setHue] = useState<Hue>(() => { const h = load<Hue>("hm-wall", "teal"); return WALLS.includes(h) ? h : "teal"; }), [count, setCount] = useState(-1), [done, setDone] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [busy, setBusy] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null), [text, setText] = useState(""), [how, setHow] = useState<"window" | "paper">("window"), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), later = useRef(0);
  const reload = () => void shots().then((s) => here.current && setList(s.slice(0, 24))), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => { here.current = true; reload(); return () => { here.current = false; stop(); }; }, []);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.pics[0])); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  // what is written and painted is kept without asking
  const store = (s: Shot, now = false) => { clearTimeout(later.current); later.current = window.setTimeout(() => void keepShot(s).then(reload), now ? 0 : 500); }, change = (p: Partial<Shot>) => { if (!shot) return; const s = { ...shot, ...p }; setShot(s); store(s); };
  const paint = (h: Hue) => { play("chalk", .5); setHue(h); save("hm-wall", h); change({ hue: h }); };

  const open = async (f = face) => {
    setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); setDone(0); setCount(-1); setView("live"); play("creak", .6); void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); } } finally { if (here.current) setBusy(false); }
  };
  const got = async (all: HTMLCanvasElement[]) => { pics.current = all; stop(); setText(""); setHow("window"); const blobs = (await Promise.all(all.map((c) => toBlob(c)))).filter((b): b is Blob => !!b); if (!here.current) return; const s: Shot = { id: newId(), at: Date.now(), text: "", hue, pics: blobs }; setShot(s); setView("kept"); play("chime", 4); if (blobs.length) store(s, true); };
  const take = async () => {
    if (count >= 0 || !video.current?.videoWidth) return; const all: HTMLCanvasElement[] = [], n = three ? 3 : 1; setDone(0); play("inflate", .7);
    for (let i = 0; i < n; i++) { for (let k = 3; k > 0; k--) { setCount(k); await wait(BEAT); if (!here.current || !video.current || !stream.current) return; play("pop", .9); buzz(14); } setCount(0); await wait(110); if (!here.current || !video.current) return; all.push(cut(video.current, face === "user", look)); play("shutter"); buzz(30); setDone(i + 1); if (i < n - 1) { await wait(900); if (!here.current) return; } }
    await wait(480); if (!here.current) return; setCount(-1); await got(all);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await decode(f), c = cut(b, false, look); if ("close" in b) b.close(); play("page"); await got([c]); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot) => { play("page"); const all = await Promise.all(s.pics.map(async (b) => { const im = await decode(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; })); if (!here.current) return; pics.current = all; setShot(s); setText(s.text); setHue(s.hue); setHow("window"); setView("kept"); };
  const leave = () => { setShot(null); pics.current = []; setDone(0); setView("door"); }, again = () => { play("tap"); leave(); void open(); }, make = () => (how === "window" ? inWindow : onPaper)(pics.current, text.trim(), shot!.at, hue);
  const out = async (send: boolean) => { if (busy) return; play("tap"); setBusy(true); try { const b = await toBlob(await make(), .95), name = `${(text || "hawai mahal").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`; if (!b) throw 0; if (send) { if ((await sendPicture(b, name)) === "saved") say("Saved to your pictures."); } else { download(b, name); say("Saved to your pictures."); } } catch { say("That did not work, sorry."); } finally { if (here.current) setBusy(false); } };
  const plate = view === "door" ? "For two" : count > 0 ? String(count) : count === 0 ? "Got you" : three ? "Three times" : "Smile", n = pics.current.length;

  return <Room name="New photo" hue={hue} class={`bo on-${view}`} foot={<div class="wn-i">
    {view === "door" && <><h2>This window is still empty</h2><p>{why || "Sit close. Closer. When the third balloon is gone, you're in it."}</p><button type="button" class="go wide" disabled={busy} onClick={() => { play("tap"); void open(); }}><I n="camera" s={21} />{busy ? "Waking up the camera" : "Open the camera"}</button><div class="lns"><button type="button" class="ln" onClick={() => pick.current?.click()}>Pick a photo instead</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div></>}
    {view === "live" && <><div class={`bo-q${count >= 0 ? " on" : ""}`}><div class="seg" role="radiogroup" aria-label="How many photos">{([[false, "One photo"], [true, "Three photos"]] as const).map(([k, l]) => <button key={l} type="button" role="radio" aria-checked={three === k} class={three === k ? "on" : ""} disabled={count >= 0} onClick={() => { play("tap"); setThree(k); }}>{l}</button>)}</div>
      <div class="bo-b"><button type="button" class="bo-t" onClick={() => { play("tap"); setLook((look + 1) % LOOKS.length); }} aria-label={`Look: ${LOOKS[look].name}. Change it`}><i style={{ background: LOOKS[look].dot }} /><span>{LOOKS[look].name}</span></button><button type="button" class="bo-s" disabled={count >= 0} onClick={() => void take()} aria-label={three ? "Take three photos" : "Take the photo"}><i /></button>{two ? <button type="button" class="bo-t" disabled={count >= 0} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><i class="ic"><I n="flip" /></i><span>Turn round</span></button> : <span />}</div>{count >= 0 && <div class="bo-3" aria-hidden="true">{[0, 1, 2].map((i) => <One key={`${done}${i}`} i={i} gone={count < 3 - i} />)}</div>}</div>
      <p class="bo-n" role="status">{count >= 0 ? (three ? (done === 3 ? "That was all three" : count === 0 ? "Another face, quick" : `Photo ${done + 1} of 3`) : "Hold still. Or don't.") : three ? "Three photos, three faces, one palace" : "It takes the picture when all three have burst"}</p></>}
    {view === "kept" && shot && <><label class="fld"><span class="sr">{how === "window" ? "What the plate says" : "Words under the photo"}</span><input value={text} maxLength={30} placeholder={how === "window" ? "Write something on the plate" : "Write something under it"} onInput={(e) => { const t = e.currentTarget.value; setText(t); change({ text: t.trim() }); }} /></label>
      <div class="seg" role="radiogroup" aria-label="How it looks">{([["window", n > 1 ? "In the palace" : "In the window"], ["paper", n > 1 ? "As a strip" : "As a polaroid"]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={how === k} class={how === k ? "on" : ""} onClick={() => { play("page", .8); setHow(k); }}>{l}</button>)}</div>
      {how === "window" && <div class="sws" role="radiogroup" aria-label="Paint the wall">{WALLS.map((h) => <button key={h} type="button" role="radio" aria-checked={hue === h} aria-label={h} style={{ "--c": HUE[h] }} onClick={() => paint(h)} />)}</div>}
      <div class="duo"><button type="button" class="go two" disabled={busy} onClick={() => void out(false)}><I n="save" s={19} />Save it</button>{canSendPictures() ? <button type="button" class="go" disabled={busy} onClick={() => void out(true)}><I n="share" s={19} />Send it</button> : <button type="button" class="go" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}><I n="print" s={19} />Print it</button>}</div>
      <div class="lns">{canSendPictures() && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={again}>Take another</button><button type="button" class="ln" onClick={() => { play("leak", .6); clearTimeout(later.current); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
    <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
  </div>}>
    <div class="bo-w">
      <div class="bo-f" hidden={view === "kept"}><div class="bo-h"><Balloon c="#F7468A" h={260} class="bo-0" /><Balloon c="#FFAA1F" h={260} class="bo-0 b" /><video ref={video} class={view === "live" ? "on" : ""} style={{ filter: LOOKS[look].css, transform: face === "user" ? "scaleX(-1)" : undefined }} playsInline muted autoplay aria-label="What the camera sees" /></div>{done > 0 && view === "live" && <i class={`bo-z${calm.value ? " soft" : ""}`} key={done} />}<Shown class="bo-i" make={() => frame("tall", hue)} on={[hue]} /><p class="bo-p"><b key={plate}>{plate}</b></p></div>
      {view === "kept" && shot && <Shown class={`bo-c ${how}${n > 1 ? " many" : ""}`} make={make} on={[shot.id, how, hue, text]} label={text || both()} />}
    </div>
    {view === "door" && list.length > 0 && <><h2 class="en pq"><s />Taken here<s /></h2><ul class="bo-l">{list.map((s, i) => <li key={s.id}><button type="button" aria-label={s.text || "A photo you took here"} onClick={() => void show(s)}><span class="fr w">{urls[i] && <img src={urls[i]} alt="" />}{s.pics.length > 1 && <b>3</b>}</span></button></li>)}</ul></>}
  </Room>;
}
