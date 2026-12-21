"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { BOTH, full, thumb } from "../content";
import { FILTERS, LOOKS, develop, grab, polaroid, strip, toBlob, type FilterName } from "../lib/polaroid";
import { deleteShot, listShots, newId, saveShot, CHANGED, type Kind, type Shot } from "../lib/boothdb";
import { loadImage } from "../lib/asset";
import { load, save } from "../lib/store";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { pick, useEsc, useLocal, useToast } from "./ui";

const CAPTIONS = ["us, today ♡", "my favourite view", "smile for me", "cutest person alive", "you + me", "proof that you’re cute", "save this one forever", "the prettiest girl"];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function handFont() {
  const probe = document.createElement("span");
  probe.className = "hand";
  document.body.appendChild(probe);
  const ff = getComputedStyle(probe).fontFamily;
  probe.remove();
  try {
    await document.fonts.load(`700 66px ${ff}`);
  } catch {}
  return ff;
}

type Result = { shot: Shot; url: string; frames: HTMLCanvasElement[] };

/* Camera: a photo booth that prints polaroids and strips into Photos */
export default function Camera({ visible }: AppProps) {
  const os = useOS();
  const [want, setWant] = useState(() => load<boolean>("dos-cam-ok", false));
  const [live, setLive] = useState(false);
  const [err, setErr] = useState("");
  const [retry, setRetry] = useState(0);
  const [mode, setMode] = useLocal<Kind>("dos-cam-mode", "polaroid");
  const [look, setLook] = useLocal<FilterName>("dos-cam-look", "rosy");
  const [timer, setTimer] = useLocal<number>("dos-cam-timer", 0);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [multi, setMulti] = useState(false);
  const [count, setCount] = useState(0);
  const [frameNo, setFrameNo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [toast, show] = useToast();
  const video = useRef<HTMLVideoElement>(null);
  const alive = useRef(true);

  useEsc(!!result || picking, () => (result ? setResult(null) : setPicking(false)));

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // the camera runs only while the app is on screen
  useEffect(() => {
    if (!visible || !want) return;
    let dead = false;
    let stream: MediaStream | null = null;
    setErr("");
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErr(window.isSecureContext ? "This browser can’t open the camera." : "The camera only works when the site is opened over https.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1600 }, height: { ideal: 1200 } }, audio: false });
        if (dead) return stream.getTracks().forEach((t) => t.stop());
        const v = video.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => {});
        }
        save("dos-cam-ok", true);
        setLive(true);
        navigator.mediaDevices
          .enumerateDevices()
          .then((d) => !dead && setMulti(d.filter((x) => x.kind === "videoinput").length > 1))
          .catch(() => {});
      } catch (e) {
        if (dead) return;
        const name = (e as DOMException)?.name;
        save("dos-cam-ok", false);
        setErr(name === "NotAllowedError" ? "Camera access is turned off for this site." : name === "NotFoundError" ? "There’s no camera on this device." : "The camera couldn’t start. It may be in use by another app.");
      }
    })();
    return () => {
      dead = true;
      stream?.getTracks().forEach((t) => t.stop());
      if (video.current) video.current.srcObject = null;
      setLive(false);
    };
  }, [visible, want, facing, retry]);

  // the newest print, for the little thumbnail
  useEffect(() => {
    let url: string | null = null;
    const refresh = () =>
      listShots().then((list) => {
        if (url) URL.revokeObjectURL(url);
        url = list[0] ? URL.createObjectURL(list[0].blob) : null;
        setLast(url);
      });
    refresh();
    window.addEventListener(CHANGED, refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => () => {
    if (result) URL.revokeObjectURL(result.url);
  }, [result]);

  const print = async (frames: HTMLCanvasElement[], kind: Kind) => {
    const hand = await handFont();
    const caption = pick(CAPTIONS);
    const now = Date.now();
    const c = kind === "strip" ? strip(frames, caption, hand, now) : polaroid(frames[0], caption, hand, now);
    const blob = await toBlob(c);
    const shot: Shot = { id: newId(), created: now, kind, caption, filter: look, blob };
    await saveShot(shot);
    if (!alive.current) return;
    setResult({ shot, url: URL.createObjectURL(blob), frames });
  };

  const shoot = async () => {
    const v = video.current;
    if (busy || !v || !v.videoWidth) return;
    setBusy(true);
    const n = mode === "strip" ? 4 : 1;
    const frames: HTMLCanvasElement[] = [];
    try {
      for (let k = 0; k < n; k++) {
        if (n > 1) setFrameNo(k + 1);
        const secs = n > 1 ? (k === 0 ? Math.max(3, timer) : 2) : timer;
        for (let s = secs; s > 0; s--) {
          setCount(s);
          sfx.beep(s === 1);
          await wait(1000);
          if (!alive.current || !video.current?.videoWidth) throw new Error("gone");
        }
        setCount(0);
        sfx.shutter();
        buzz(25);
        setFlash((f) => f + 1);
        const shot = grab(v, n > 1 ? 4 / 3 : 1, n > 1 ? 520 : 930, facing === "user");
        frames.push(develop(shot, look));
        if (k < n - 1) await wait(350);
      }
      await print(frames, mode);
    } catch {
      /* the camera went away mid-shot */
    } finally {
      if (alive.current) {
        setBusy(false);
        setCount(0);
        setFrameNo(0);
      }
    }
  };

  const fromPhotos = async (ids: string[]) => {
    setPicking(false);
    setChosen([]);
    setBusy(true);
    try {
      const imgs = await Promise.all(ids.map((id) => loadImage(full(id))));
      const kind: Kind = ids.length >= 4 ? "strip" : "polaroid";
      const frames = imgs.map((im) => develop(grab(im, kind === "strip" ? 4 / 3 : 1, kind === "strip" ? 520 : 930, false), look));
      sfx.shutter();
      setFlash((f) => f + 1);
      await print(frames, kind);
    } catch {
      show("That photo didn’t load. Try another one.");
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const recaption = async (caption: string) => {
    if (!result || caption === result.shot.caption) return;
    const hand = await handFont();
    const c = result.shot.kind === "strip" ? strip(result.frames, caption, hand, result.shot.created) : polaroid(result.frames[0], caption, hand, result.shot.created);
    const blob = await toBlob(c);
    const shot = { ...result.shot, caption, blob };
    await saveShot(shot);
    if (alive.current) setResult({ shot, url: URL.createObjectURL(blob), frames: result.frames });
    show("Caption saved");
  };

  const share = async () => {
    if (!result) return;
    const file = new File([result.shot.blob], `us-${result.shot.id}.jpg`, { type: "image/jpeg" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: result.shot.caption });
      else show("Sharing isn’t available here. Use Download.");
    } catch {}
  };

  const remove = async () => {
    if (!result) return;
    await deleteShot(result.shot.id);
    setResult(null);
    show("Print deleted");
  };

  const mirror = facing === "user";
  const strips = mode === "strip";

  return (
    <div className={`app cm-app ${strips ? "is-strip" : "is-pola"}`}>
      <div className="cm-top">
        <div className="seg cm-seg" role="radiogroup" aria-label="What to print">
          {(["polaroid", "strip"] as Kind[]).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} className={mode === m ? "on" : ""} onClick={() => !busy && setMode(m)}>
              {m === "polaroid" ? "Polaroid" : "Strip of 4"}
            </button>
          ))}
        </div>
        <button className={`cm-chip ${timer ? "on" : ""}`} onClick={() => setTimer(timer ? 0 : 3)} aria-pressed={!!timer} aria-label={timer ? "Timer: 3 seconds" : "Timer: off"}>
          <G n="timer" />
          {timer ? "3s" : "Off"}
        </button>
      </div>

      <div className="cm-main">
        <div className="cm-vf">
          <div className={`cm-frame ${strips ? "strip" : "pola"}`}>
            <div className="cm-view">
              <video ref={video} playsInline muted autoPlay className={mirror ? "mirror" : ""} style={{ filter: LOOKS[look].css, opacity: live ? 1 : 0 }} aria-label="Camera preview" />
              {live && <i className="cm-grid" aria-hidden="true" />}
              {!live && (
                <div className="cm-off">
                  {!want && !err && (
                    <>
                      <span className="cm-off-ic">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.6c.3-.4.8-.7 1.3-.7h2.8c.5 0 1 .3 1.3.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                          <circle cx="12" cy="12.4" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        </svg>
                      </span>
                      <b>Our photo booth</b>
                      <p>Take a polaroid or a strip of four. They print into Photos and stay on this device.</p>
                      <button className="btn" onClick={() => setWant(true)}>
                        Turn on camera
                      </button>
                      <button className="link cm-alt" onClick={() => setPicking(true)}>
                        or use a photo of us
                      </button>
                    </>
                  )}
                  {want && !err && <span className="cm-spin" aria-label="Starting the camera" />}
                  {err && (
                    <>
                      <b>No camera right now</b>
                      <p>{err}</p>
                      <button
                        className="btn"
                        onClick={() => {
                          setWant(true);
                          setRetry((r) => r + 1);
                        }}
                      >
                        Try again
                      </button>
                      <button className="link cm-alt" onClick={() => setPicking(true)}>
                        use a photo of us instead
                      </button>
                    </>
                  )}
                </div>
              )}
              {count > 0 && (
                <span className="cm-count" key={`${frameNo}-${count}`} aria-live="assertive">
                  {count}
                </span>
              )}
              {frameNo > 0 && <span className="cm-frameno">{frameNo} of 4</span>}
              {flash > 0 && <i className="cm-flash" key={flash} aria-hidden="true" />}
            </div>
            {!strips && <span className="cm-say hand">say cheese ♡</span>}
          </div>
        </div>

        <div className="cm-looks" role="radiogroup" aria-label="Look">
          {FILTERS.map((f) => (
            <button key={f} role="radio" aria-checked={look === f} className={`cm-look ${look === f ? "on" : ""}`} onClick={() => setLook(f)}>
              <i className={`cm-swatch s-${f.replace("&", "")}`} aria-hidden="true" />
              {f}
            </button>
          ))}
        </div>

        <div className="cm-rail">
          <button className="cm-last" onClick={(e) => os.open("photos", { tab: "albums", album: "booth" }, e.currentTarget)} aria-label="Open the photo booth album" disabled={!last}>
            {last ? <img src={last} alt="" /> : <G n="image" />}
          </button>
          <button className={`cm-shutter ${busy ? "busy" : ""}`} onClick={shoot} disabled={!live || busy} aria-label={strips ? "Take a strip of four" : "Take a polaroid"}>
            <i />
          </button>
          <button className="cm-flip" onClick={() => setFacing(facing === "user" ? "environment" : "user")} disabled={!live || busy || !multi} aria-label="Switch camera">
            <G n="flip" />
          </button>
        </div>
      </div>

      {picking && (
        <div className="cm-pick" role="dialog" aria-label="Choose a photo of us">
          <div className="cm-pick-head">
            <div>
              <b>{strips ? "Pick 4 photos" : "Pick a photo"}</b>
              <small>{strips ? `${chosen.length} of 4 chosen` : `it prints with the ${look} look`}</small>
            </div>
            <button className="btn soft sm" onClick={() => (setPicking(false), setChosen([]))}>
              Cancel
            </button>
          </div>
          <div className="cm-pick-grid">
            {BOTH.map((id) => {
              const on = chosen.indexOf(id);
              return (
                <button
                  key={id}
                  className={on >= 0 ? "on" : ""}
                  onClick={() => {
                    if (!strips) return fromPhotos([id]);
                    const next = on >= 0 ? chosen.filter((x) => x !== id) : chosen.length < 4 ? [...chosen, id] : chosen;
                    setChosen(next);
                  }}
                  aria-pressed={strips ? on >= 0 : undefined}
                  aria-label={`Photo ${id}`}
                >
                  <img src={thumb(id)} alt="" loading="lazy" />
                  {on >= 0 && <span>{on + 1}</span>}
                </button>
              );
            })}
          </div>
          {strips && (
            <div className="cm-pick-foot">
              <button className="btn block" disabled={chosen.length < 4} onClick={() => fromPhotos(chosen)}>
                Print the strip
              </button>
            </div>
          )}
        </div>
      )}

      {result && <Print key={result.shot.id} r={result} onClose={() => setResult(null)} onCaption={recaption} onShare={share} onDelete={remove} onPhotos={(el) => os.open("photos", { tab: "albums", album: "booth" }, el)} />}
      {toast}
    </div>
  );
}

function Print({ r, onClose, onCaption, onShare, onDelete, onPhotos }: { r: Result; onClose: () => void; onCaption: (c: string) => void; onShare: () => void; onDelete: () => void; onPhotos: (el: Element) => void }) {
  const [cap, setCap] = useState(r.shot.caption);
  const sent = useRef(r.shot.caption);
  const commit = () => {
    const c = cap.trim() || sent.current;
    if (c === sent.current) return;
    sent.current = c;
    onCaption(c);
  };
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  const name = `${r.shot.kind === "strip" ? "photo-strip" : "polaroid"}-${new Date(r.shot.created).toISOString().slice(0, 10)}.jpg`;
  return (
    <div className="cm-print" role="dialog" aria-label="Your print">
      <div className={`cm-paper ${r.shot.kind}`}>
        <img src={r.url} alt={`Print: ${r.shot.caption}`} />
        <i className="cm-dev" aria-hidden="true" />
      </div>
      <form
        className="cm-cap"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <input value={cap} maxLength={36} onChange={(e) => setCap(e.target.value)} onBlur={commit} aria-label="Write on the print" className="hand" enterKeyHint="done" />
        <span className="cm-cap-pen" aria-hidden="true">
          <G n="wand" />
        </span>
      </form>
      <p className="cm-saved">
        <G n="check" /> Saved to Photos · only on this device
      </p>
      <div className="cm-acts">
        <button className="cm-act" onClick={onDelete} aria-label="Delete this print">
          <G n="trash" />
          <span>Delete</span>
        </button>
        <a className="cm-act" href={r.url} download={name}>
          <G n="download" />
          <span>Save</span>
        </a>
        {canShare && (
          <button className="cm-act" onClick={onShare}>
            <G n="share" />
            <span>Share</span>
          </button>
        )}
        <button className="cm-act" onClick={(e) => onPhotos(e.currentTarget)}>
          <G n="image" />
          <span>Photos</span>
        </button>
      </div>
      <button className="btn block cm-done" onClick={onClose} autoFocus>
        Take another
      </button>
    </div>
  );
}
