import { useEffect, useRef, useState } from "preact/hooks";
import { us } from "../content";
import { I } from "../app/icons";
import { covered } from "../app/director";
import { play } from "../app/sound";
import { calm, device, go, say } from "../app/state";
import { buzz } from "../lib/haptic";
import { download, sendPicture } from "../lib/savepic";
import { photos } from "../photos";
import { HAND } from "./laws/pen";
import { Helmets } from "./moon/Helmets";
import { dropShot, keepShot, newId, shots, type Shot } from "./moon/keep";
import { make, ready, toBlob } from "./moon/make";
import { Ground } from "./parts";

/* A photo booth on the Moon. One photo or three in a row; the picture falls slowly, develops while it falls, and one can write on it. */
type Step = "door" | "name" | "kept";
const LOOKS = [["As it is", "none"], ["Moon film", "contrast(1.08) saturate(.94) sepia(.06) brightness(1.03)"], ["Silver", "grayscale(1) contrast(1.14) brightness(1.04)"], ["Golden hour", "sepia(.32) contrast(1.04) saturate(1.28)"]] as const;
const R = .8, WIDE = 1.24, W = 1080;
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** the same colours on a canvas; not every browser knows filters there. The Moon film also has the small crosses of the real Moon photos */
function tint(c: HTMLCanvasElement, look: number) {
  if (!look) return c; const g = c.getContext("2d")!, { width: w, height: h } = c, d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = p[i], a = p[i + 1], b = p[i + 2], l = .3 * r + .59 * a + .11 * b, m = look === 2 ? [l, l, l] : look === 3 ? [r + (l * 1.1 - r) * .3 + 6, a + (l * .95 - a) * .28, b + (l * .7 - b) * .42] : [l + (r - l) * .94 + 5, l + (a - l) * .95 + 1, l + (b - l) * .94 - 3], k = look === 1 ? 1.08 : look === 2 ? 1.14 : 1.05; p[i] = (m[0] - 128) * k + 131; p[i + 1] = (m[1] - 128) * k + 131; p[i + 2] = (m[2] - 128) * k + 131; }
  g.putImageData(d, 0, 0); if (look === 1) { g.strokeStyle = "#10101c"; g.lineWidth = w * .0026; g.globalAlpha = .72; const s = w * .017, n = 4, m = Math.round((n * h) / w); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const x = (i / (n + 1)) * w, y = (j / (m + 1)) * h; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); } g.globalAlpha = 1; } return c;
}
/** cuts the middle out of the camera picture, or of a photo */
function cut(src: HTMLVideoElement | ImageBitmap, ratio: number, flip: boolean) {
  const v = src instanceof HTMLVideoElement, sw = v ? src.videoWidth : src.width, sh = v ? src.videoHeight : src.height, c = document.createElement("canvas"); c.width = W; c.height = Math.round(W / ratio); const g = c.getContext("2d", { willReadFrequently: true })!, k = Math.min(sw, sh * ratio), kh = k / ratio;
  if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.imageSmoothingQuality = "high"; g.drawImage(src, (sw - k) / 2, (sh - kh) * .42, k, kh, 0, 0, W, c.height); g.setTransform(1, 0, 0, 1, 0, 0); return c;
}
const dice = (q: number) => () => (q = (q * 16807) % 2147483647) / 2147483647;
/** three in a row on a piece of night */
async function strip(pics: HTMLCanvasElement[], text: string) {
  await ready(); const w = 760, m = 44, pw = w - m * 2, ph = Math.round(pw / WIDE), h = m + pics.length * (ph + 26) + 134, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; const f = g.createLinearGradient(0, 0, w * .4, h); f.addColorStop(0, "#1b2050"); f.addColorStop(1, "#0a0c26"); g.fillStyle = f; g.fillRect(0, 0, w, h); const r = dice(11); for (let i = 0; i < 260; i++) { g.globalAlpha = .3 + r() * .7; g.fillStyle = r() > .7 ? "#ffd9b0" : "#e3eaff"; g.beginPath(); g.arc(r() * w, r() * h, .7 + Math.pow(r(), 6) * 3, 0, 7); g.fill(); } g.globalAlpha = 1; pics.forEach((p, i) => g.drawImage(p, m, m + i * (ph + 26), pw, ph));
  g.fillStyle = "#ffe6bd"; g.textAlign = "center"; g.font = `400 54px ${HAND}`; g.fillText(text || `${us.from} and ${us.her}`, w / 2, h - 76, pw); g.fillStyle = "#c9d0f2"; g.font = "500 24px Figtree, sans-serif"; g.fillText(`Taken on the Moon, ${day(Date.now())}`, w / 2, h - 36, pw); return c;
}
/** the way it leaves this phone: one photo gets its white frame and the words on it */
async function framed(s: Shot): Promise<Blob> {
  if (s.kind === "strip") return s.blob; await ready(); const b = await createImageBitmap(s.blob), m = 66, foot = 214, c = document.createElement("canvas"); c.width = b.width + m * 2; c.height = b.height + m + foot; const g = c.getContext("2d")!; g.fillStyle = "#fdfbf6"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, m, m); b.close(); g.textAlign = "center"; g.fillStyle = "#2b2038"; g.font = `400 88px ${HAND}`; g.fillText(s.text || "us, on the Moon", c.width / 2, c.height - 104, c.width - m * 2); g.fillStyle = "#6a6280"; g.font = "500 32px Figtree, sans-serif"; g.fillText(day(s.at), c.width / 2, c.height - 44); return (await toBlob(c)) ?? s.blob;
}

/** the ground of the Moon, one piece that fits to itself on every side */
let ground = "";
function regolith() {
  if (ground) return ground; const n = 320, r = dice(97), H = new Float32Array(n * n), at = (x: number, y: number) => ((y + n) % n) * n + ((x + n) % n); for (const [q, k] of [[8, 1], [20, .55], [48, .32], [110, .22]]) { const v = Float32Array.from({ length: q * q }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * q, w = (y / n) * q, a = Math.floor(u), b = Math.floor(w), s = u - a, t = w - b, S = s * s * (3 - 2 * s), T = t * t * (3 - 2 * t), g = (i: number, j: number) => v[((b + j) % q) * q + ((a + i) % q)]; H[y * n + x] += k * ((g(0, 0) * (1 - S) + g(1, 0) * S) * (1 - T) + (g(0, 1) * (1 - S) + g(1, 1) * S) * T); } }
  for (let i = 0; i < 46; i++) { const cx = r() * n, cy = r() * n, R = 3 + Math.pow(r(), 3) * 30, m = Math.ceil(R * 1.5); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const d = Math.hypot(x, y) / R; if (d < 1.5) H[at(Math.round(cx) + x, Math.round(cy) + y)] += R * .075 * (d < 1 ? d * d * 1.25 - 1 : .25 * Math.exp(-(d - 1) * 7)); } }
  const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!, d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = H[at(x + 1, y)] - H[at(x - 1, y)], dy = H[at(x, y + 1)] - H[at(x, y - 1)], l = Math.max(-1, Math.min(1, (dx * .75 + dy) * -2.1)), o = (y * n + x) * 4, k = 1 + l * (l < 0 ? .20 : .09) + (r() - .5) * .035; d.data[o] = 214 * k; d.data[o + 1] = 209 * k; d.data[o + 2] = 226 * k; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); return (ground = `url(${c.toDataURL("image/png")})`);
}

/** the camera takes the whole screen */
function Camera({ kind, done, no }: { kind: Shot["kind"]; done: (p: HTMLCanvasElement[]) => void; no: (why?: string) => void }) {
  const [look, setLook] = useState(1), [count, setCount] = useState(0), [taken, setTaken] = useState(0), [flash, setFlash] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [live, setLive] = useState(false), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), here = useRef(true), el = useRef<HTMLDivElement>(null), n = kind === "strip" ? 3 : 1;
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => {
    let mine = true; stop(); setLive(false); if (!navigator.mediaDevices?.getUserMedia) { no(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; }
    void navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then((s) => { if (!mine) { s.getTracks().forEach((t) => t.stop()); return; } stream.current = s; const v = video.current!; v.srcObject = s; void v.play().catch(() => {}); setLive(true); void navigator.mediaDevices.enumerateDevices().then((d) => setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {}); })
      .catch((e: DOMException) => mine && no(e.name === "NotAllowedError" ? `The camera is not allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`));
    return () => { mine = false; stop(); };
  }, [face]);
  useEffect(() => { here.current = true; covered.value = true; el.current?.focus({ preventScroll: true }); const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); no(); } }; addEventListener("keydown", key, true); return () => { here.current = false; covered.value = false; removeEventListener("keydown", key, true); }; }, []);
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const take = async () => {
    if (count || !video.current?.videoWidth) return; const got: HTMLCanvasElement[] = []; setTaken(0);
    for (let i = 0; i < n; i++) { for (let k = 3; k > 0; k--) { setCount(k); play("tick"); await wait(820); if (!here.current || !video.current) return; } setCount(0); play("shutter"); buzz(30); setFlash((f) => f + 1); got.push(tint(cut(video.current, n > 1 ? WIDE : R, face === "user"), look)); setTaken(i + 1); await wait(n > 1 && i < n - 1 ? 900 : 420); if (!here.current) return; }
    stop(); done(got);
  };
  return (
    <div class="cam" role="dialog" aria-modal="true" aria-label="Camera" tabIndex={-1} ref={el}>
      <div class={`cam-v ${n > 1 ? "wide" : ""}`} style={{ "--r": n > 1 ? WIDE : R }}><video ref={video} playsInline muted autoplay class={`${face === "user" ? "flip" : ""}${live ? " on" : ""}`} style={{ filter: LOOKS[look][1] }} />{look === 1 && <span class={`cross ${n > 1 ? "w" : ""}`} aria-hidden="true">{Array.from({ length: n > 1 ? 12 : 20 }, (_, i) => <i key={i} />)}</span>}{count > 0 && <b class="cam-c" key={`${taken}-${count}`}>{count}</b>}{flash > 0 && !calm.value && <i class="cam-x" key={flash} />}</div>
      <p class="cam-s" role="status">{!live ? "Waking up the camera" : n > 1 ? `Photo ${Math.min(3, taken + 1)} of 3` : "Three seconds, then smile"}</p>
      <div class="cam-l" role="radiogroup" aria-label="Look">{LOOKS.map(([l], i) => <button key={l} type="button" role="radio" aria-checked={look === i} class={look === i ? "on" : ""} onClick={() => { play("tap"); setLook(i); }}>{l}</button>)}</div>
      <div class="cam-b"><button class="round" type="button" aria-label="Close the camera" onClick={() => no()}><I n="close" /></button><button class="snap" type="button" disabled={count > 0 || !live} aria-label={n > 1 ? "Take three photos" : "Take the photo"} onClick={() => void take()} />{two ? <button class="round" type="button" aria-label="Turn the camera round" onClick={() => setFace(face === "user" ? "environment" : "user")}><I n="flip" /></button> : <span />}</div>
    </div>
  );
}

/** three prints in a fan, as a way into the shop */
function Fan() { const el = useRef<HTMLSpanElement>(null); useEffect(() => { let here = true; void (async () => { const list: HTMLCanvasElement[] = []; for (const it of [{ what: "poster", look: 2, photo: photos[7] ?? photos[0], text: "" }, { what: "polaroid", look: 0, photo: photos[5] ?? photos[0], text: "" }, { what: "poster", look: 0, photo: photos[0], text: "" }] as const) list.push(await make(it, 220)); if (here) el.current?.replaceChildren(...list); })().catch(() => {}); return () => { here = false; }; }, []); return <span class="fan" ref={el} aria-hidden="true" />; }

export function MoonPage() {
  const [step, setStep] = useState<Step>("door"), [kind, setKind] = useState<Shot["kind"]>("one"), [cam, setCam] = useState(false), [why, setWhy] = useState(""), [pics, setPics] = useState<HTMLCanvasElement[]>([]), [text, setText] = useState(""), [shot, setShot] = useState<Shot | null>(null), [pic, setPic] = useState<{ u: string; w: number; h: number } | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]);
  const pick = useRef<HTMLInputElement>(null), still = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), here = useRef(true), again = () => void shots().then((s) => here.current && setList(s));
  useEffect(() => { here.current = true; again(); const g = box.current?.closest<HTMLElement>(".gr-g"); if (g) g.style.setProperty("--dust", regolith()); return () => { here.current = false; }; }, []);
  useEffect(() => { const u = list.map((s) => URL.createObjectURL(s.blob)); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.u); }, [pic]);
  /** shows a kept photo, once it can really be seen */
  const show = async (s: Shot) => { const u = URL.createObjectURL(s.blob), im = new Image(); im.src = u; try { await im.decode(); } catch { /* then it comes a moment later */ } if (!here.current) { URL.revokeObjectURL(u); return; } setKind(s.kind); setShot(s); setPic({ u, w: im.naturalWidth || 1080, h: im.naturalHeight || 1350 }); setStep("kept"); };
  useEffect(() => { if (step === "name") still.current?.replaceChildren(...pics); }, [pics, step]);
  const up = () => { const g = box.current?.closest(".gr"); if (g) g.scrollTo({ top: Math.max(0, (box.current!.getBoundingClientRect().top - g.getBoundingClientRect().top) + g.scrollTop - 84), behavior: calm.value ? "auto" : "smooth" }); box.current?.closest(".gr-g")?.scrollTo({ top: 0 }); };
  const landed = (p: HTMLCanvasElement[]) => { setCam(false); setPics(p); setText(""); setStep("name"); play("page"); setTimeout(up, 60); if (!calm.value) { setTimeout(() => { if (here.current) { play("land", .8); buzz(18); } }, 1900); } };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await createImageBitmap(f), c = cut(b, R, false); b.close(); setKind("one"); landed([c]); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const keep = async () => { const c = kind === "strip" ? await strip(pics, text.trim()) : pics[0], b = await toBlob(c); if (!b) { say("That did not work. Try once more."); return; } const s: Shot = { id: newId(), at: Date.now(), kind, text: text.trim(), blob: b }; await keepShot(s); await show(s); play("stamp", .6); buzz([14, 60, 20]); again(); };
  const file = (s: Shot) => `${(s.text || "us on the moon").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`, restart = () => { play("tap"); setShot(null); setPics([]); setText(""); setStep("door"); setCam(true); };
  const Rack = () => { const rest = list.map((s, i) => ({ s, u: urls[i] })).filter((q) => !(step === "kept" && q.s.id === shot?.id)); return rest.length ? <div class="rack"><h3>Taken here</h3><ul>{rest.map(({ s, u }, i) => <li key={s.id} style={{ "--t": `${[-4, 3, -2, 5, -3][i % 5]}deg` }}><button type="button" class={s.kind} aria-label={s.text || "A photo from the Moon"} onClick={() => { play("tap"); void show(s).then(() => setTimeout(up, 40)); }}>{u && <img src={u} alt="" />}</button></li>)}</ul></div> : null; };
  return (
    <Ground name="The Moon" tone="t-moon" low>
      <div class={`mo is-${step}`} ref={box}>
        <div class={`po ${kind === "strip" && step !== "door" ? "strip" : "one"} ${step === "name" ? "fall" : ""}`} key={step === "name" ? "n" : "s"}>
          <div class="po-p">{step === "door" ? <Helmets /> : step === "name" ? <div class="po-s" ref={still} /> : pic && <img src={pic.u} width={pic.w} height={pic.h} alt={shot?.text || "Your photo from the Moon"} />}</div>
          {step === "name" ? <input class="po-t" value={text} maxLength={kind === "strip" ? 30 : 26} placeholder="Write on it" aria-label="Words on the photo" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") void keep(); }} /> : !(step === "kept" && kind === "strip") && <p class="po-t">{step === "door" ? "two seats, no air" : shot?.text || "us, on the Moon"}</p>}
        </div>
        <div class="mo-c">
          {step === "door" && <>
            <h2>Sit close. Closer.</h2>
            <div class="seg" role="radiogroup" aria-label="What kind of photo">{([["one", "One photo"], ["strip", "Three in a row"]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} class={kind === k ? "on" : ""} onClick={() => { play("tap"); setKind(k); }}>{l}</button>)}</div>
            <button class="go wide" type="button" onClick={() => { play("tap"); setWhy(""); setCam(true); }}><I n="camera" s={21} />Open the camera</button>
            <div class="also"><button type="button" onClick={() => pick.current?.click()}>Use a photo from my {device}</button></div>
            <p class="fine" role="status">{why || `Everything you take stays on this ${device}.`}</p>
          </>}
          {step === "name" && <><h2>It falls slowly up here</h2><p>There is room for a few words under it.</p><div class="duo"><button class="go two" type="button" onClick={restart}><I n="again" s={19} />Again</button><button class="go" type="button" onClick={() => void keep()}><I n="check" s={20} />Keep it</button></div></>}
          {step === "kept" && shot && <>
            <h2>Kept on the Moon</h2><p>No wind, no rain. It will look like this in a million years.</p>
            {shot.kind === "one" && <button class="go wide" type="button" onClick={() => { play("tap"); go({ page: { id: "prints", photo: shot.id } }); }}><I n="bag" s={20} />Make a print of it</button>}
            <div class="duo"><button class="go two" type="button" onClick={async () => { play("tap"); if ((await sendPicture(await framed(shot), file(shot), shot.text)) === "saved") say("Saved to your pictures."); }}><I n="share" s={19} />Send it</button><button class="go two" type="button" onClick={async () => { play("tap"); download(await framed(shot), file(shot)); say("Saved to your pictures."); }}><I n="save" s={19} />Save it</button></div>
            <div class="also"><button type="button" onClick={restart}>Take another</button><button type="button" onClick={() => { play("tap"); void dropShot(shot.id).then(() => { setShot(null); setStep("door"); again(); }); }}>Throw it away</button></div>
          </>}
        </div>
      </div>
      <Rack />
      <button class="shopc" type="button" onClick={() => { play("tap"); go({ page: { id: "prints" } }); }}><Fan /><span><b>The print shop</b>Posters, postcards and polaroids of us. Paid in hugs.</span><I n="next" /></button>
      <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
      {cam && <Camera kind={kind} done={landed} no={(w) => { setCam(false); if (w) setWhy(w); }} />}
    </Ground>
  );
}

