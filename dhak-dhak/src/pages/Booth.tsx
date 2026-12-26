import { useEffect, useRef, useState } from "preact/hooks";
import { flat, gallery, heart, stage } from "../app/director";
import { I } from "../app/icons";
import { play, tape } from "../app/sound";
import { calm, device, go, say } from "../app/state";
import { LAST } from "../content";
import { Outlines } from "../flat/Flat";
import { Mirror } from "../home/mirror";
import { buzz } from "../lib/haptic";
import { download, sendPicture } from "../lib/savepic";
import { known } from "../photos";
import { dropShot, keepShot, newId, shots, type Shot } from "./booth/keep";
import { cut, instant, strip, toBlob, TONES } from "./booth/look";
import { Live, useShow } from "./parts";

/* A photo booth made of gold. The frame is a mirror; it counts in heartbeats, and it takes the picture on the third one. */
type View = "door" | "live" | "name" | "kept";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** what this browser can record a small film with */
const FILM = (() => { try { return typeof MediaRecorder !== "undefined" && "captureStream" in HTMLCanvasElement.prototype ? ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "" : ""; } catch { return ""; } })();
const canvasOf = async (b: Blob) => { const im = await createImageBitmap(b), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); im.close(); return c; };

export function BoothPage() {
  const [view, setView] = useState<View>("door"), [kind, setKind] = useState<Shot["kind"]>("one"), [tone, setTone] = useState(0), [count, setCount] = useState(0), [done, setDone] = useState(0), [face, setFace] = useState<"user" | "environment">("user"), [two, setTwo] = useState(false), [why, setWhy] = useState(""), [text, setText] = useState(""), [shot, setShot] = useState<Shot | null>(null), [list, setList] = useState<Shot[]>([]), [urls, setUrls] = useState<string[]>([]), [card, setCard] = useState(""), [how, setHow] = useState<"gold" | "paper">("gold"), [busy, setBusy] = useState(false), [film, setFilm] = useState(false);
  const room = useRef({ x: 0, y: 0, w: innerWidth, h: innerHeight * .5 }).current, M = useRef<Mirror | null>(null), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), pics = useRef<HTMLCanvasElement[]>([]), here = useRef(true), pick = useRef<HTMLInputElement>(null), T = useRef(0);
  useShow(() => { if (flat.value) return null; const m = (M.current = new Mirror(heart, known(LAST.photo))); return { show: (t, dt) => { T.current = t; return m.play(t, dt, room, calm.value, gallery.value?.leaning); }, end: () => { m.close(); M.current = null; } }; });
  const reload = () => void shots().then((s) => here.current && setList(s)), stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => { here.current = true; reload(); return () => { here.current = false; stop(); }; }, []);
  useEffect(() => { const u = list.slice(0, 12).map((s) => URL.createObjectURL(s.blob)); setUrls(u); return () => u.forEach((q) => URL.revokeObjectURL(q)); }, [list]);
  useEffect(() => () => { if (card) URL.revokeObjectURL(card); }, [card]);
  useEffect(() => { if (M.current) M.current.tone = { rgb: TONES[tone].rgb, k: TONES[tone].k }; }, [tone, view]);
  useEffect(() => { if (M.current) M.current.away = view === "kept" && how === "paper"; }, [how, view]);

  const open = async (f = face) => {
    setWhy(""); stop(); if (!navigator.mediaDevices?.getUserMedia) { setWhy(`This browser keeps the camera closed here. Use a photo from your ${device} instead.`); return; } setBusy(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!here.current || !video.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!v.videoWidth) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), wait(4000)]); if (!here.current) return;
      setFace(f); M.current?.camera(v, f === "user"); setView("live"); play("pour", .8); void navigator.mediaDevices.enumerateDevices().then((d) => here.current && setTwo(d.filter((q) => q.kind === "videoinput").length > 1)).catch(() => {});
    } catch (e) { if (here.current) { setWhy((e as DOMException).name === "NotAllowedError" ? `The camera isn't allowed yet. Allow it in the address bar of the browser, or use a photo from your ${device}.` : `No camera answered. Use a photo from your ${device} instead.`); setView("door"); M.current?.empty(); } } finally { if (here.current) setBusy(false); }
  };
  const got = (list: HTMLCanvasElement[], now: boolean) => { pics.current = list; stop(); M.current?.keep(list, now); setText(""); setShot(null); setView("name"); };
  const take = async () => {
    if (count || !video.current?.videoWidth) return; const list: HTMLCanvasElement[] = [], n = kind === "strip" ? 3 : 1; setDone(0);
    // three beats of a calm heart, 72 in a minute, and then the picture
    for (let i = 0; i < n; i++) { for (let k = 3; k > 0; k--) { setCount(k); play("beat", 1.2); buzz([22, 90, 12]); M.current?.beat(); await wait(833); if (!here.current || !video.current || !stream.current) return; } setCount(0); list.push(cut(video.current, face === "user", tone)); play("shutter"); buzz(30); M.current?.snap(); setDone(i + 1); if (i < n - 1) { await wait(800); if (!here.current) return; } }
    got(list, true);
  };
  const fromPhone = async (f?: File) => { if (!f) return; try { const b = await createImageBitmap(f), c = cut(b, false, tone); b.close(); setKind("one"); got([c], false); play("page"); } catch { setWhy("This photo could not be opened. Try another one."); } };
  const show = async (s: Shot, fresh = false) => { setShot(s); setHow("gold"); setView("kept"); setKind(s.kind); const list = fresh ? pics.current : await Promise.all((s.parts ?? [s.blob]).map(canvasOf)); if (!here.current) return; pics.current = list; if (!fresh) M.current?.keep(list, false); const b = s.kind === "strip" ? s.blob : await toBlob(await instant(list[0], s.text, s.at)); if (here.current && b) setCard(URL.createObjectURL(b)); };
  const keep = async () => { if (busy) return; setBusy(true); try { const at = Date.now(), t = text.trim(), parts = (await Promise.all(pics.current.map((c) => toBlob(c)))).filter((b): b is Blob => !!b), blob = kind === "strip" ? await toBlob(await strip(pics.current, t, at)) : parts[0]; if (!blob) throw 0; const s: Shot = { id: newId(), at, kind, text: t, blob, ...(kind === "strip" ? { parts } : {}) }; await keepShot(s); await show(s, true); play("lock"); play("chime", 4); buzz([14, 60, 20]); M.current?.sparkle(); reload(); } catch { say("That did not work. Try once more."); } finally { if (here.current) setBusy(false); } };
  const again = () => { play("tap"); setShot(null); setCard(""); M.current?.empty(); setHow("gold"); void open(); }, leave = () => { setShot(null); setCard(""); setHow("gold"); setView("door"); stop(); M.current?.empty(); };
  /** the way it leaves: in its golden frame, or on paper */
  const picture = async () => { const m = M.current; if (how === "paper" || !m) return card ? await (await fetch(card)).blob() : null; const all = { x: 60, y: 40, w: 1080, h: 1420 }, was = { ...room }; let k = 0; return stage.still(() => m.play(T.current, 0, k++ ? was : all, true), 1200, 1500); };
  const file = `${(shot?.text || "dhak dhak").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "us"}.jpg`;
  const out = async (send: boolean) => { play("tap"); const b = await picture(); if (!b) { say("That did not work, sorry."); return; } if (send) { if ((await sendPicture(b, file, shot?.text)) === "saved") say("Saved to your pictures."); } else { download(b, file); say("Saved to your pictures."); } };
  /** six seconds of the golden frame in the light, with a heart beating */
  const record = async () => {
    const m = M.current; if (!m || film || !FILM) return; setFilm(true); m.full = true; play("fly", .7); await wait(1000); if (!here.current) return; const s = (stage.canvas as HTMLCanvasElement).captureStream(30), sound = tape(), parts: Blob[] = [];
    try { const rec = new MediaRecorder(new MediaStream([...s.getVideoTracks(), ...(sound?.stream.getAudioTracks() ?? [])]), { mimeType: FILM, videoBitsPerSecond: 1e7 }), over = new Promise<void>((r, no) => { rec.onstop = () => r(); rec.onerror = () => no(new Error("film")); }); rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.start(400); m.show(); m.sparkle(); play("dhak"); for (let i = 0; i < 6 && here.current; i++) { await wait(833); play("beat", 1.1); m.beat(); } await wait(500); if (rec.state !== "inactive") rec.stop(); await over; const b = new Blob(parts, { type: FILM.split(";")[0] }); if (b.size < 2000) throw 0; const name = file.replace(/jpg$/, FILM.includes("mp4") ? "mp4" : "webm"); if (here.current) { if ((await sendPicture(b, name)) === "saved") say("Your film is saved."); } }
    catch { say("This browser could not record it, sorry. The photo works."); } finally { s.getTracks().forEach((t) => t.stop()); sound?.off(); m.full = false; if (here.current) setFilm(false); }
  };
  const Taken = () => (list.length ? <ul class="bo-l" aria-label="Taken here">{list.slice(0, 12).map((s, i) => <li key={s.id}><button type="button" class={s.kind} aria-label={s.text || "A photo you took here"} aria-current={s.id === shot?.id} onClick={() => { play("page"); void show(s); }}>{urls[i] && <img src={urls[i]} alt="" />}</button></li>)}</ul> : null);
  return (
    <Live name="New photo" room={room} class={`bo on-${view}${film ? " film" : ""}`} over={<>{flat.value && view === "door" && <div class="fs"><Outlines /></div>}
      <video ref={video} class={flat.value && view === "live" ? "bo-v" : "bo-0"} playsInline muted autoplay aria-hidden="true" />
      {(view === "name" || view === "kept") && flat.value && !card && <span class="bo-f" ref={(el) => { if (el && pics.current[0]) el.replaceChildren(pics.current[0]); }} />}
      {view === "kept" && card && (how === "paper" || flat.value) && <img class={`bo-c ${kind}`} src={card} alt={shot?.text || "Your photo"} />}</>}>
      {view === "door" && <><h2>These two outlines are waiting</h2><p>{why || "Sit close. Closer. Then open the camera and fill them in."}</p><button type="button" class="go wide" disabled={busy} onClick={() => { play("tap"); void open(); }}><I n="camera" s={21} />{busy ? "Waking up the camera" : "Open the camera"}</button><div class="lns"><button type="button" class="ln" onClick={() => pick.current?.click()}>Use a photo from my {device}</button><button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints" }); }}>Prints and orders</button></div><Taken /></>}
      {view === "live" && <><div class="seg" role="radiogroup" aria-label="How many photos">{([["one", "One photo"], ["strip", "Three in a row"]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} class={kind === k ? "on" : ""} disabled={count > 0} onClick={() => { play("tap"); setKind(k); }}>{l}</button>)}</div>
        <div class="bo-b"><button type="button" class="bo-t" onClick={() => { play("tap"); setTone((tone + 1) % TONES.length); }} aria-label={`Look: ${TONES[tone].name}. Change it`}><i style={{ background: TONES[tone].css }} /><span>{TONES[tone].name}</span></button><button type="button" class={`bo-s${count ? " on" : ""}`} onClick={() => void take()} aria-label={kind === "strip" ? "Take three photos" : "Take the photo"}><b key={count}>{count || ""}</b></button>{two ? <button type="button" class="bo-t" disabled={count > 0} onClick={() => { play("tap"); void open(face === "user" ? "environment" : "user"); }}><i class="ic"><I n="flip" /></i><span>Turn round</span></button> : <span />}</div><p class="bo-p" role="status">{count ? (kind === "strip" ? `Photo ${done + 1} of 3` : "Hold still. Or don't.") : done && kind === "strip" && done < 3 ? "Another face, quick" : "It takes the picture on the third heartbeat"}</p></>}
      {view === "name" && <><h2>{kind === "strip" ? "Three of you two" : "Look at you two"}</h2><input class="bo-w" value={text} maxLength={34} placeholder="Write something under it" aria-label="Words under the photo" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") void keep(); }} /><div class="duo"><button type="button" class="go two" onClick={again}><I n="again" s={19} />Again</button><button type="button" class="go" disabled={busy} onClick={() => void keep()}><I n="check" s={20} />Keep it</button></div></>}
      {view === "kept" && shot && <>{!flat.value && <div class="seg" role="radiogroup" aria-label="How it looks">{([["gold", "In gold"], ["paper", shot.kind === "strip" ? "As a strip" : "As an instant photo"]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={how === k} class={how === k ? "on" : ""} onClick={() => { play(k === "paper" ? "page" : "chime", k === "paper" ? 1 : 3); setHow(k); }}>{l}</button>)}</div>}
        <div class="duo"><button type="button" class="go two" onClick={() => void out(false)}><I n="save" s={19} />Save it</button><button type="button" class="go" onClick={() => void out(true)}><I n="share" s={19} />Send it</button></div>{how === "gold" && FILM && !flat.value && <button type="button" class="go two wide" onClick={() => void record()}><I n="play" s={16} />Save it as a little film</button>}
        <div class="lns">{shot.kind === "one" && <button type="button" class="ln" onClick={() => { play("tap"); go({ id: "prints", photo: shot.id }); }}>Print it</button>}<button type="button" class="ln" onClick={again}>Take another</button><button type="button" class="ln" onClick={() => { play("tap"); void dropShot(shot.id).then(() => { reload(); leave(); }); }}>Throw it away</button></div></>}
      <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { void fromPhone(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
    </Live>
  );
}
