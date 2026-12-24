import { useEffect, useRef, useState } from "preact/hooks";
import { us } from "../../content";
import { url } from "../../engine/assets";
import { buzz } from "../../lib/haptic";
import { download, sendPicture } from "../../lib/savepic";
import { I } from "../icons";
import { Scr } from "../Scr";
import { play } from "../sound";
import { guest } from "../make/become";
import { calm, device, open, say } from "../state";
import { HAND } from "../deed/pen";
import { dropShot, keepShot, newId, shots, type Shot } from "./keep";
import { ready, toBlob } from "./make";

/* The portrait studio: a camera behind the peacock frame. One portrait, or a strip of three;
   then it gets a title and is hung. */

type Step = "door" | "live" | "name" | "hung";
const LOOKS = [["As it is", "none"], ["Gallery", "contrast(1.06) saturate(1.10) sepia(.10) brightness(1.03)"], ["Silver", "grayscale(1) contrast(1.12) brightness(1.04)"], ["Old gold", "sepia(.52) contrast(1.04) saturate(1.15)"]] as const;
const R = 0.667;      // the opening of the frame, width by height

/** the same colours on a canvas; browsers that cannot do it draw it pixel by pixel */
function tint(g: CanvasRenderingContext2D, w: number, h: number, look: number) {
  if (!look) return; const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], a = p[i + 1], b = p[i + 2], l = 0.3 * r + 0.59 * a + 0.11 * b, s: [number, number, number] = [l * 1.09, l * 0.94, l * 0.74];
    const m = look === 2 ? [l, l, l] : look === 3 ? [r + (s[0] - r) * 0.52, a + (s[1] - a) * 0.52, b + (s[2] - b) * 0.52] : [l + (r - l) * 1.1 + 4, l + (a - l) * 1.09, l + (b - l) * 1.02 - 5], k = look === 2 ? 1.12 : 1.06;
    p[i] = (m[0] - 128) * k + 133; p[i + 1] = (m[1] - 128) * k + 132; p[i + 2] = (m[2] - 128) * k + 131;
  }
  g.putImageData(d, 0, 0);
}
/** cuts the middle out of the camera picture (or of a photo) */
function cut(src: HTMLVideoElement | ImageBitmap, ratio: number, w: number, flip: boolean) {
  const sw = src instanceof HTMLVideoElement ? src.videoWidth : src.width, sh = src instanceof HTMLVideoElement ? src.videoHeight : src.height, h = Math.round(w / ratio), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!, k = Math.min(sw, sh * ratio), kh = k / ratio; if (flip) { g.translate(w, 0); g.scale(-1, 1); } g.imageSmoothingQuality = "high"; g.drawImage(src, (sw - k) / 2, (sh - kh) * 0.42, k, kh, 0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0); return c;
}
async function strip(pics: HTMLCanvasElement[], text: string) {
  await ready(); const w = 760, m = 44, pw = w - m * 2, ph = Math.round(pw / 1.24), h = m + pics.length * (ph + 26) + 128, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, w, h); pics.forEach((p, i) => g.drawImage(p, m, m + i * (ph + 26), pw, ph));
  g.fillStyle = "#33241a"; g.textAlign = "center"; g.font = `400 52px ${HAND}`; g.fillText(text || `${us.from} and ${us.her}`, w / 2, h - 74, pw); g.fillStyle = "#7a6248"; g.font = "400 25px Halant, serif"; g.fillText(`Taken in the museum, ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, w / 2, h - 34, pw); return c;
}

function Rack({ list, onOpen }: { list: Shot[]; onOpen: (s: Shot) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.blob)); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  if (!list.length) return null;
  return <div class="rack"><h2>Taken here</h2><ul>{list.map((s, i) => <li key={s.id}><button type="button" onClick={() => { play("tap"); onOpen(s); }} aria-label={s.text || "A portrait"}>{urls[i] && <img src={urls[i]} alt="" />}</button></li>)}</ul></div>;
}

export function Studio() {
  const [step, setStep] = useState<Step>("door"), [kind, setKind] = useState<"one" | "strip">("one"), [look, setLook] = useState(1), [count, setCount] = useState(0), [flash, setFlash] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [why, setWhy] = useState("");
  const [pics, setPics] = useState<HTMLCanvasElement[]>([]), [text, setText] = useState(""), [shot, setShot] = useState<Shot | null>(null), [src, setSrc] = useState(""), [list, setList] = useState<Shot[]>([]), [two, setTwo] = useState(false), [taken, setTaken] = useState(0);
  const video = useRef<HTMLVideoElement>(null), frame = useRef<HTMLImageElement>(null), stream = useRef<MediaStream | null>(null), here = useRef(true), pick = useRef<HTMLInputElement>(null);
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  const again = () => void shots().then((s) => here.current && setList(s));
  useEffect(() => { void url("/art/frame-cut.webp").then((u) => { if (frame.current) frame.current.src = u; }).catch(() => {}); }, []);
  useEffect(() => { here.current = true; again(); return () => { here.current = false; stop(); }; }, []);
  useEffect(() => { if (!shot) { setSrc(""); return; } const u = URL.createObjectURL(shot.blob); setSrc(u); return () => URL.revokeObjectURL(u); }, [shot]);

  const camera = async (f = face) => {
    setWhy(""); stop();
    if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. You can hang a picture from your ${device} instead.`); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      if (!here.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; setStep("live"); void navigator.mediaDevices.enumerateDevices().then((d) => setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
      requestAnimationFrame(() => { const v = video.current; if (v) { v.srcObject = s; void v.play().catch(() => {}); } });
    } catch (e) { setWhy((e as DOMException).name === "NotAllowedError" ? "The camera is not allowed yet. Allow it in the address bar of the browser, or hang a picture from your " + device + "." : `No camera answered. You can hang a picture from your ${device} instead.`); }
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const take = async () => {
    if (count || !video.current?.videoWidth) return; const got: HTMLCanvasElement[] = [], n = kind === "strip" ? 3 : 1; setTaken(0);
    for (let i = 0; i < n; i++) {
      for (let k = 3; k > 0; k--) { setCount(k); play("tick"); await wait(820); if (!here.current || !video.current) return; }
      setCount(0); play("shutter"); buzz(30); setFlash((f) => f + 1);
      const c = cut(video.current, kind === "strip" ? 1.24 : R, 1080, face === "user"); tint(c.getContext("2d")!, c.width, c.height, look); got.push(c); setTaken(i + 1); await wait(n > 1 && i < n - 1 ? 900 : 420); if (!here.current) return;
    }
    stop(); setPics(got); setStep("name");
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await createImageBitmap(f); const c = cut(b, R, 1080, false); b.close(); tint(c.getContext("2d")!, c.width, c.height, look); setKind("one"); setPics([c]); setStep("name"); play("page"); } catch { setWhy("This picture could not be opened. Try another one."); } };
  const hang = async () => { const c = kind === "strip" ? await strip(pics, text.trim()) : pics[0], b = await toBlob(c); if (!b) { say("That did not work. Try once more."); return; } const s: Shot = { id: newId(), at: Date.now(), kind, text: text.trim(), blob: b }; await keepShot(s); setShot(s); setStep("hung"); play("hammer"); buzz([20, 240, 20, 220, 26]); again(); };
  const name = (s: Shot) => `${(s.text || "portrait").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "portrait"}.jpg`;
  const restart = () => { setShot(null); setPics([]); setText(""); setTaken(0); void camera(); };
  const still = pics[0], stillEl = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = stillEl.current; if (!e || step !== "name") return; e.replaceChildren(...pics); }, [pics, step]);

  return (
    <Scr title="The portrait studio" tone="t-green">
      <div class={`st is-${step}`}>
        <div class="st-f">
          <div class={`st-o ${kind === "strip" && step !== "door" ? "strip" : ""}`}>
            {step === "door" && <p class="st-e">This frame is waiting for your next picture</p>}
            {step === "live" && <><video ref={video} playsInline muted autoplay class={face === "user" ? "flip" : ""} style={{ filter: LOOKS[look][1] }} />{count > 0 && <b class="st-c" key={`${taken}-${count}`}>{count}</b>}{flash > 0 && !calm.value && <i class="st-x" key={flash} />}</>}
            {step === "name" && still && <div class="st-s" ref={stillEl} />}
            {step === "hung" && src && <img class="st-i" src={src} alt={shot?.text || "Your new portrait"} />}
          </div>
          <img class="st-g" ref={frame} alt="" draggable={false} />
          {step === "hung" && <p class="brass">{shot?.text || "Us, today"}<small>{new Date(shot!.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</small></p>}
        </div>
        <div class="st-t">
          {step === "door" && <>
            <h2>Sit close, look at the birds</h2>
            <div class="pick" role="radiogroup" aria-label="What kind of picture">{([["one", "One portrait"], ["strip", "Strip of three"]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} class={kind === k ? "on" : ""} onClick={() => { play("tap"); setKind(k); }}>{l}</button>)}</div>
            <button class="btn gold wide" type="button" onClick={() => { play("tap"); void camera(); }}><I n="camera" s={21} />Open the camera</button>
            <div class="also"><button type="button" onClick={() => pick.current?.click()}>Use a picture from my {device}</button></div>
            {why && <p role="status">{why}</p>}
            <p class="fine">Everything you take stays on this {device}.</p>
          </>}
          {step === "live" && <>
            <div class="pick small" role="radiogroup" aria-label="Look">{LOOKS.map(([l], i) => <button key={l} type="button" role="radio" aria-checked={look === i} class={look === i ? "on" : ""} onClick={() => { play("tap"); setLook(i); }}>{l}</button>)}</div>
            <div class="snap">{two ? <button class="round" type="button" aria-label="Turn the camera round" onClick={() => { const f = face === "user" ? "environment" : "user"; setFace(f); void camera(f); }}><I n="flip" /></button> : <span />}<button class="snap-b" type="button" disabled={count > 0} aria-label={kind === "strip" ? "Take three pictures" : "Take the picture"} onClick={() => void take()} /><button class="round" type="button" aria-label="Close the camera" onClick={() => { stop(); setStep("door"); }}><I n="close" /></button></div>
            <p class="fine" role="status">{kind === "strip" ? `Picture ${Math.min(3, taken + 1)} of 3` : "Three seconds, then smile"}</p>
          </>}
          {step === "name" && <>
            <h2>What should the plate say?</h2>
            <form onSubmit={(e) => { e.preventDefault(); void hang(); }}><input value={text} maxLength={34} placeholder="Us, not even trying" aria-label="Title of the picture" onInput={(e) => setText(e.currentTarget.value)} /><div class="two"><button class="btn line" type="button" onClick={restart}><I n="again" s={19} />Take it again</button><button class="btn gold" type="submit">Hang it</button></div></form>
          </>}
          {step === "hung" && shot && <>
            <h2>It hangs</h2>
            <p>The newest work in the museum. You will find it on the map, and on a lantern over the lake.</p>
            {!guest && <button class="btn gold wide" type="button" onClick={() => { play("tap"); open({ id: "shop", photo: shot.id }); }}><I n="bag" s={20} />Order a print of it</button>}
            <div class="two"><button class="btn line" type="button" onClick={async () => { if ((await sendPicture(shot.blob, name(shot), shot.text)) === "saved") say("Saved to your pictures."); }}><I n="share" s={19} />Send it</button><button class="btn line" type="button" onClick={() => { download(shot.blob, name(shot)); say("Saved to your pictures."); }}><I n="save" s={19} />Save it</button></div>
            <div class="also"><button type="button" onClick={restart}>Take another</button><button type="button" onClick={() => { void dropShot(shot.id).then(() => { setShot(null); setStep("door"); again(); say("Taken off the wall."); }); }}>Take it down</button></div>
          </>}
          {step !== "live" && <Rack list={list.filter((s) => s.id !== shot?.id || step !== "hung")} onOpen={(s) => { setKind(s.kind); setShot(s); setStep("hung"); }} />}
          <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
        </div>
      </div>
    </Scr>
  );
}
