"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { booth, thumb, us } from "../content";
import { CHANGED, deleteOrder, deleteShot, listOrders, listShots, newId, saveOrder, saveShot, STEPS, type Kind, type Order, type Shot, type Status } from "../lib/boothdb";
import { lockScroll } from "../lib/events";
import { gsap } from "../lib/gsap";
import { develop, FILTERS, findSize, grab, LOOKS, polaroid, SIZES, strip, toBlob, type FilterName } from "../lib/polaroid";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { Kicker } from "./ui";

/* The live booth: a real photo booth that uses the camera. Four-shot strips or
   single polaroids, a look for the film, a caption in handwriting. Keep them on
   a wall, print them, or order prints and follow the orders. Everything stays
   on this device. */

type View = Shot & { url: string };
type Tab = "camera" | "wall" | "orders";
type Result = { kind: Kind; frames: HTMLCanvasElement[]; filter: FilterName; when: number; caption: string; url: string; savedId?: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const STATUS_LABEL: Record<Status, string> = { placed: "order placed", printing: "printing", ready: "ready to pick up", delivered: "delivered ♡" };
const STATUS_NEXT: Record<Status, string> = { placed: "start printing", printing: "mark ready", ready: "mark delivered", delivered: "" };
const fmt = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toLowerCase();
const fileName = (s: { kind: Kind; created: number }) => `us-${s.kind}-${new Date(s.created).toISOString().slice(0, 16).replace(/[-:T]/g, "")}.jpg`;
const orderNo = (n: number) => `#${String(n).padStart(4, "0")}`;

function handFont() {
  const probe = document.querySelector(".hand") || document.body;
  return getComputedStyle(probe).fontFamily || "cursive";
}

function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** a real print: only the photos, at their size on paper */
function printPhotos(url: string, sizeId: string, copies: number) {
  const size = findSize(sizeId);
  let root = document.getElementById("print-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "print-root";
    document.body.appendChild(root);
  }
  root.innerHTML = "";
  const per = sizeId === "double" ? 2 : 1;
  const imgs: HTMLImageElement[] = [];
  for (let k = 0; k < copies * per; k++) {
    const img = new Image();
    img.src = url;
    img.alt = "";
    img.style.width = `${sizeId === "double" ? size.w / 2 : size.w}in`;
    root.appendChild(img);
    imgs.push(img);
  }
  const html = document.documentElement;
  const done = () => {
    html.classList.remove("printing");
    root!.innerHTML = "";
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  html.classList.add("printing");
  Promise.all(imgs.map((i) => i.decode().catch(() => {}))).then(() => window.print());
}

function orderText(o: Order) {
  const s = findSize(o.size);
  return [
    `print order ${orderNo(o.no)} (${fmt(o.created)})`,
    `${o.qty} × ${o.kind === "strip" ? "photo strip" : "polaroid"}, ${s.label} ${s.dims}, ${o.finish}`,
    `for: ${o.name}`,
    o.note ? `note: ${o.note}` : "",
    `status: ${STATUS_LABEL[o.status]}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function share(blob: Blob, name: string, text: string): Promise<"shared" | "saved"> {
  const file = new File([blob], name, { type: "image/jpeg" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text, title: "print order" });
      return "shared";
    } catch {
      /* closed the share sheet */
    }
  }
  try {
    await navigator.clipboard?.writeText(text);
  } catch {}
  const url = URL.createObjectURL(blob);
  download(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "saved";
}

/* ───────────────────────── the section on the page ───────────────────────── */

export default function LiveBooth() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Tab | null>(null);
  const [shots, setShots] = useState<View[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const urls = useRef(new Map<string, string>());

  const load = useCallback(async () => {
    const [s, o] = await Promise.all([listShots(), listOrders()]);
    const keep = new Set(s.map((x) => x.id));
    urls.current.forEach((u, id) => {
      if (!keep.has(id)) {
        URL.revokeObjectURL(u);
        urls.current.delete(id);
      }
    });
    setShots(
      s.map((x) => {
        let u = urls.current.get(x.id);
        if (!u) {
          u = URL.createObjectURL(x.blob);
          urls.current.set(x.id, u);
        }
        return { ...x, url: u };
      })
    );
    setOrders(o);
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener(CHANGED, load);
    const ctx = gsap.context(() => {
      gsap.from(".lv-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".lv-booth", { y: 90, rotation: -4, opacity: 0, duration: 1.2, ease: "back.out(1.3)", scrollTrigger: { trigger: ".lv-booth", start: "top 88%" } });
      gsap.from(".lv-wall > *", { y: 60, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".lv-wall", start: "top 88%" } });
    }, root);
    const map = urls.current;
    return () => {
      window.removeEventListener(CHANGED, load);
      ctx.revert();
      map.forEach((u) => URL.revokeObjectURL(u));
      map.clear();
    };
  }, [load]);

  const prints = orders.reduce((n, o) => n + o.qty, 0);
  const latest = shots.slice(0, 3);

  return (
    <section className="live" id="live" ref={root}>
      <div className="lv-curtain lv-curtain-l" aria-hidden />
      <div className="lv-curtain lv-curtain-r" aria-hidden />
      <div className="lv-head">
        <Kicker>chapter two · take two</Kicker>
        <h2 className="display">
          the <em>live</em> booth
        </h2>
        <p className="lv-sub">a real one this time. the camera’s on you: smile, get a polaroid, order prints.</p>
      </div>
      <div className="lv-stage">
        <div className="lv-booth">
          <div className="lv-sign">
            <span className="lv-bulbs" aria-hidden />
            <b>photos</b>
            <span className="hand">live ✦ 4 for a smile</span>
          </div>
          <div className="lv-cabin">
            <div className="lv-door">
              <span className="lv-drape" aria-hidden />
              <span className="lv-inside" aria-hidden>
                <i />
              </span>
            </div>
            <div className="lv-side">
              <span className="lv-slot" aria-hidden />
              <span className="lv-sample" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(booth[2])} alt="" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(booth[5])} alt="" />
              </span>
            </div>
          </div>
          <button className="lv-enter" onClick={() => setOpen("camera")} data-cursor="say cheese">
            <span>📸</span> step inside
          </button>
        </div>
        <div className="lv-wall">
          <p className="lv-wall-title hand">fresh off the booth</p>
          <div className="lv-pins">
            {[0, 1, 2].map((k) => {
              const s = latest[k];
              return s ? (
                <button key={s.id} className={`lv-pin lv-pin-${k} is-${s.kind}`} onClick={() => setOpen("wall")} data-cursor="see them all">
                  <span className="tape tape-pink" aria-hidden />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.url} alt={s.caption || "our polaroid"} />
                </button>
              ) : (
                <div key={k} className={`lv-pin lv-pin-${k} empty`} aria-hidden>
                  <span className="tape tape-sky" />
                  <span className="lv-empty-photo" />
                  <span className="hand">your photo here</span>
                </div>
              );
            })}
          </div>
          <div className="lv-stats">
            <button className="lv-stat" onClick={() => setOpen("wall")} data-cursor="open">
              <b>{shots.length}</b>
              <span>polaroids</span>
            </button>
            <button className="lv-stat" onClick={() => setOpen("orders")} data-cursor="open">
              <b>{orders.length}</b>
              <span>print orders</span>
            </button>
            <div className="lv-stat">
              <b>{prints}</b>
              <span>prints</span>
            </div>
          </div>
          <p className="lv-private">photos stay on this device. nothing is uploaded anywhere.</p>
        </div>
      </div>
      {open && createPortal(<BoothApp first={open} shots={shots} orders={orders} onClose={() => setOpen(null)} />, document.body)}
    </section>
  );
}

/* ───────────────────────── the booth, full screen ───────────────────────── */

function BoothApp({ first, shots, orders, onClose }: { first: Tab; shots: View[]; orders: Order[]; onClose: () => void }) {
  const app = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [tab, setTab] = useState<Tab>(first);
  const [cam, setCam] = useState<"idle" | "starting" | "live" | "denied" | "none">("idle");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [multi, setMulti] = useState(false);
  const [mode, setMode] = useState<Kind>("polaroid");
  const [filter, setFilter] = useState<FilterName>("film");
  const [count, setCount] = useState(0);
  const [taken, setTaken] = useState<string[]>([]);
  const [shooting, setShooting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [sheet, setSheet] = useState<{ shot: View } | null>(null);
  const [toast, setToast] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [developed, setDeveloped] = useState(false);
  const hand = useRef("cursive");

  const say = useCallback((t: string) => {
    setToast(t);
    window.setTimeout(() => setToast((x) => (x === t ? "" : x)), 2600);
  }, []);

  // ── camera ──
  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);
  const start = useCallback(
    async (face: "user" | "environment") => {
      stop();
      if (!navigator.mediaDevices?.getUserMedia) return setCam("none");
      setCam("starting");
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
        stream.current = s;
        const v = video.current;
        if (v) {
          v.srcObject = s;
          await v.play().catch(() => {});
        }
        setCam("live");
        const devs = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        setMulti(devs.filter((d) => d.kind === "videoinput").length > 1);
      } catch (e) {
        setCam((e as DOMException)?.name === "NotAllowedError" ? "denied" : "none");
      }
    },
    [stop]
  );

  useEffect(() => {
    lockScroll(true);
    document.documentElement.classList.add("booth-open");
    hand.current = handFont();
    void document.fonts?.load(`700 60px ${hand.current}`).catch(() => {});
    gsap.fromTo(app.current, { clipPath: "circle(0% at 50% 100%)" }, { clipPath: "circle(150% at 50% 100%)", duration: 0.8, ease: "power3.inOut", clearProps: "clipPath" });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      stop();
      lockScroll(false);
      document.documentElement.classList.remove("booth-open");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the camera only runs while the camera tab is open
  useEffect(() => {
    if (tab === "camera" && !result && cam === "idle") void start(facing);
    if (tab !== "camera" && stream.current) {
      stop();
      setCam("idle");
    }
  }, [tab, result, cam, facing, start, stop]);

  const close = () => {
    gsap.to(app.current, { opacity: 0, y: 30, duration: 0.35, ease: "power2.in", onComplete: onClose });
  };

  const flash = () => {
    const f = app.current?.querySelector(".bx-flash");
    if (f) gsap.fromTo(f, { opacity: 1 }, { opacity: 0, duration: 0.6, ease: "power2.out" });
    sfx.shutter();
    buzz(18);
  };

  const render = useCallback((r: Omit<Result, "url">) => {
    const c = r.kind === "strip" ? strip(r.frames, r.caption, hand.current, r.when) : polaroid(r.frames[0], r.caption, hand.current, r.when);
    return c.toDataURL("image/jpeg", 0.9);
  }, []);

  const finish = (frames: HTMLCanvasElement[], kind: Kind) => {
    frames.forEach((f) => develop(f, filter));
    const base = { kind, frames, filter, when: Date.now(), caption: kind === "strip" ? `${us.him} ♥ ${us.her}` : "us ♡" };
    setResult({ ...base, url: render(base) });
    setTaken([]);
  };

  const shoot = async () => {
    const v = video.current;
    if (busy.current || cam !== "live" || !v) return;
    busy.current = true;
    setShooting(true);
    const n = mode === "strip" ? 4 : 1;
    const aspect = mode === "strip" ? 4 / 3 : 1;
    const frames: HTMLCanvasElement[] = [];
    for (let i = 0; i < n; i++) {
      for (let k = i === 0 ? 3 : 2; k >= 1; k--) {
        setCount(k);
        sfx.beep();
        await wait(700);
      }
      setCount(0);
      flash();
      const f = grab(v, aspect, mode === "strip" ? 520 : 930, facing === "user");
      frames.push(f);
      setTaken((t) => [...t, f.toDataURL("image/jpeg", 0.6)]);
      await wait(n > 1 ? 500 : 150);
    }
    sfx.beep(true);
    finish(frames, mode);
    stop();
    setCam("idle");
    setShooting(false);
    busy.current = false;
  };

  // no camera? a photo from the phone works too
  const fromFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const imgs = await Promise.all(
      [...files].slice(0, 4).map(
        (f) =>
          new Promise<HTMLImageElement>((res, rej) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = rej;
            i.src = URL.createObjectURL(f);
          })
      )
    ).catch(() => []);
    if (!imgs.length) return say("that photo couldn’t be opened");
    const kind: Kind = imgs.length > 1 ? "strip" : mode;
    const aspect = kind === "strip" ? 4 / 3 : 1;
    const frames = Array.from({ length: kind === "strip" ? 4 : 1 }, (_, k) => grab(imgs[k % imgs.length], aspect, kind === "strip" ? 520 : 930, false));
    imgs.forEach((i) => URL.revokeObjectURL(i.src));
    stop();
    setCam("idle");
    finish(frames, kind);
  };

  // every view starts at its top
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [tab, result?.when]);

  // a print takes a moment to come up
  useEffect(() => {
    setDeveloped(false);
    if (!result?.when) return;
    const id = window.setTimeout(() => setDeveloped(true), 3900);
    return () => clearTimeout(id);
  }, [result?.when]);

  // the caption is written onto the print as you type
  useEffect(() => {
    if (!result) return;
    const id = window.setTimeout(() => {
      setResult((r) => (r ? { ...r, url: render(r) } : r));
    }, 220);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.caption]);

  const keep = async (): Promise<View | null> => {
    if (!result) return null;
    const existing = result.savedId && shots.find((s) => s.id === result.savedId);
    if (existing && existing.caption === result.caption) return existing;
    const c = result.kind === "strip" ? strip(result.frames, result.caption, hand.current, result.when) : polaroid(result.frames[0], result.caption, hand.current, result.when);
    const blob = await toBlob(c);
    const shot: Shot = { id: result.savedId ?? newId(), created: result.when, kind: result.kind, caption: result.caption, filter: result.filter, blob };
    await saveShot(shot);
    setResult((r) => (r ? { ...r, savedId: shot.id } : r));
    setFresh(shot.id);
    return { ...shot, url: URL.createObjectURL(blob) };
  };

  const retake = () => {
    setResult(null);
    setCam("idle");
  };

  const placeOrder = async (shot: View, f: { size: string; qty: number; finish: "glossy" | "matte"; name: string; note: string }) => {
    const no = orders.reduce((m, o) => Math.max(m, o.no), 0) + 1;
    const now = Date.now();
    const o: Order = { id: newId(), no, created: now, shotId: shot.id, kind: shot.kind, ...f, status: "placed", history: [{ status: "placed", at: now }] };
    await saveOrder(o);
    sfx.chime();
    setSheet(null);
    setResult(null);
    setTab("orders");
    setFresh(o.id);
    say(`order ${orderNo(no)} placed ♡`);
  };

  const advance = async (o: Order) => {
    const i = STEPS.indexOf(o.status);
    if (i >= STEPS.length - 1) return;
    const next = STEPS[i + 1];
    await saveOrder({ ...o, status: next, history: [...o.history, { status: next, at: Date.now() }] });
    if (next === "delivered") sfx.chime();
    else sfx.tick();
  };

  const shotOf = (id: string) => shots.find((s) => s.id === id);
  const isKept = !!result?.savedId && shotOf(result.savedId)?.caption === result.caption;

  return (
    <div className="bx" ref={app} role="dialog" aria-modal="true" aria-label="The live photo booth" data-lenis-prevent>
      <header className="bx-top">
        <p className="bx-title hand">the live booth</p>
        <nav className="bx-tabs" aria-label="Booth">
          {(
            [
              ["camera", "📸", "camera", 0],
              ["wall", "🖼", "polaroids", shots.length],
              ["orders", "🧾", "orders", orders.length],
            ] as const
          ).map(([id, icon, label, n]) => (
            <button key={id} className={`bx-tab ${tab === id ? "on" : ""}`} onClick={() => setTab(id)} aria-pressed={tab === id}>
              <span aria-hidden>{icon}</span>
              <b>{label}</b>
              {id !== "camera" && <i>{n}</i>}
            </button>
          ))}
        </nav>
        <button className="bx-close" onClick={close} aria-label="Close the booth">
          ×
        </button>
      </header>

      <div className="bx-body" ref={body}>
        {tab === "camera" && !result && (
          <div className="bx-cam">
            <div className={`bx-finder is-${mode}`}>
              <video ref={video} className={facing === "user" ? "mirror" : ""} style={{ filter: LOOKS[filter].css }} playsInline muted autoPlay />
              {cam !== "live" && (
                <div className="bx-nocam">
                  {cam === "starting" && <p className="hand">waking up the camera…</p>}
                  {cam === "idle" && (
                    <button className="bx-btn" onClick={() => start(facing)}>
                      turn the camera on
                    </button>
                  )}
                  {(cam === "denied" || cam === "none") && (
                    <>
                      <p className="hand">{cam === "denied" ? "the camera is blocked for this page." : "no camera here."}</p>
                      <p className="bx-small">{cam === "denied" ? "allow the camera in your browser’s settings, or use a photo instead:" : "use a photo instead:"}</p>
                      <button className="bx-btn" onClick={() => upload.current?.click()}>
                        choose a photo
                      </button>
                    </>
                  )}
                </div>
              )}
              {cam === "live" && <span className="bx-rec">● live</span>}
              {count > 0 && (
                <span className="bx-count" key={`${taken.length}-${count}`}>
                  {count}
                </span>
              )}
              {mode === "strip" && shooting && (
                <span className="bx-progress" aria-live="polite">
                  {[0, 1, 2, 3].map((k) => (
                    <i key={k} className={k < taken.length ? "done" : ""} />
                  ))}
                </span>
              )}
              <span className="bx-flash" aria-hidden />
            </div>

            <div className="bx-controls">
              <div className="bx-row bx-modes" role="radiogroup" aria-label="What to take">
                {(["polaroid", "strip"] as const).map((m) => (
                  <button key={m} className={`bx-chip ${mode === m ? "on" : ""}`} onClick={() => !shooting && setMode(m)} role="radio" aria-checked={mode === m}>
                    {m === "polaroid" ? "1 polaroid" : "strip of 4"}
                  </button>
                ))}
              </div>
              <div className="bx-row bx-filters" role="radiogroup" aria-label="Film">
                {FILTERS.map((f) => (
                  <button key={f} className={`bx-film ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)} role="radio" aria-checked={filter === f}>
                    <span style={{ filter: LOOKS[f].css }} aria-hidden>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb(booth[0])} alt="" />
                    </span>
                    {f}
                  </button>
                ))}
              </div>
              <div className="bx-row bx-shoot">
                <button className="bx-ghost" onClick={() => upload.current?.click()} aria-label="Use a photo instead">
                  🖼<span>photo</span>
                </button>
                <button className="bx-shutter" onClick={shoot} disabled={cam !== "live" || shooting} aria-label={mode === "strip" ? "Take four photos" : "Take a photo"}>
                  <span />
                </button>
                <button
                  className="bx-ghost"
                  onClick={() => {
                    const f = facing === "user" ? "environment" : "user";
                    setFacing(f);
                    void start(f);
                  }}
                  disabled={!multi || shooting}
                  aria-label="Switch camera"
                >
                  🔄<span>flip</span>
                </button>
              </div>
              <p className="bx-small center">{mode === "strip" ? "four photos, a little countdown before each one" : "3, 2, 1… smile"}</p>
            </div>
            {taken.length > 0 && (
              <div className="bx-taken" aria-hidden>
                {taken.map((t, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={t} alt="" />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "camera" && result && (
          <div className="bx-result">
            <div className={`bx-print is-${result.kind}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={result.when} src={result.url} alt="your new print" className="developing" />
            </div>
            <div className="bx-after">
              <p className="bx-kicker hand" aria-live="polite">{developed ? "all developed ♡" : "it’s developing…"}</p>
              <label className="bx-field">
                <span>write on it</span>
                <input value={result.caption} maxLength={42} onChange={(e) => setResult({ ...result, caption: e.target.value })} className="hand" />
              </label>
              <div className="bx-actions">
                <button
                  className="bx-btn primary"
                  onClick={async () => {
                    const v = await keep();
                    if (v) say("kept ♡ it’s on your polaroid wall");
                  }}
                >
                  {isKept ? "kept ♡" : "keep it ♡"}
                </button>
                <button
                  className="bx-btn"
                  onClick={async () => {
                    const v = await keep();
                    if (v) setSheet({ shot: v });
                  }}
                >
                  order prints
                </button>
                <button className="bx-btn" onClick={() => printPhotos(result.url, result.kind === "strip" ? "strip" : "classic", 1)}>
                  print now
                </button>
                <button className="bx-btn" onClick={() => download(result.url, fileName({ kind: result.kind, created: result.when }))}>
                  download
                </button>
              </div>
              <button className="bx-link" onClick={retake}>
                ↺ take another
              </button>
            </div>
          </div>
        )}

        {tab === "wall" && (
          <div className="bx-wall">
            {shots.length === 0 ? (
              <div className="bx-empty">
                <p className="hand">no polaroids yet.</p>
                <button className="bx-btn primary" onClick={() => setTab("camera")}>
                  📸 step into the booth
                </button>
              </div>
            ) : (
              <ul className="bx-grid">
                {shots.map((s) => (
                  <li key={s.id} className={`bx-card is-${s.kind} ${fresh === s.id ? "fresh" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.url} alt={s.caption || "our polaroid"} loading="lazy" />
                    <p className="bx-meta">
                      <b className="hand">{s.caption || "untitled"}</b>
                      <span>
                        {fmt(s.created)} · {s.filter}
                      </span>
                    </p>
                    <div className="bx-card-actions">
                      <button className="bx-btn small primary" onClick={() => setSheet({ shot: s })}>
                        order
                      </button>
                      <button className="bx-btn small" onClick={() => printPhotos(s.url, s.kind === "strip" ? "strip" : "classic", 1)}>
                        print
                      </button>
                      <button className="bx-btn small" onClick={() => download(s.url, fileName(s))}>
                        save
                      </button>
                      <button
                        className="bx-btn small danger"
                        onClick={() => {
                          if (window.confirm("throw this one away?")) void deleteShot(s.id);
                        }}
                        aria-label="Delete"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "orders" && (
          <div className="bx-orders">
            {orders.length === 0 ? (
              <div className="bx-empty">
                <p className="hand">no print orders yet.</p>
                <button className="bx-btn primary" onClick={() => setTab(shots.length ? "wall" : "camera")}>
                  {shots.length ? "pick a polaroid to print" : "📸 take one first"}
                </button>
              </div>
            ) : (
              <>
                <div className="bx-summary">
                  <span>
                    <b>{orders.length}</b> orders
                  </span>
                  <span>
                    <b>{orders.reduce((n, o) => n + o.qty, 0)}</b> prints
                  </span>
                  <span>
                    <b>{orders.filter((o) => o.status !== "delivered").length}</b> on the way
                  </span>
                  <span>
                    <b>{orders.filter((o) => o.status === "delivered").length}</b> delivered
                  </span>
                </div>
                <ul className="bx-list">
                  {orders.map((o) => {
                    const s = shotOf(o.shotId);
                    const size = findSize(o.size);
                    const step = STEPS.indexOf(o.status);
                    return (
                      <li key={o.id} className={`bx-order ${fresh === o.id ? "fresh" : ""}`}>
                        <div className="bx-o-photo">
                          {s ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s.url} alt="" />
                          ) : (
                            <span className="hand">photo deleted</span>
                          )}
                        </div>
                        <div className="bx-o-main">
                          <p className="bx-o-head">
                            <b>order {orderNo(o.no)}</b>
                            <span>{fmt(o.created)}</span>
                          </p>
                          <p className="bx-o-item">
                            {o.qty} × {o.kind === "strip" ? "photo strip" : "polaroid"} · {size.label} {size.dims} · {o.finish}
                          </p>
                          <p className="bx-o-for">
                            for <b className="hand">{o.name}</b>
                            {o.note && <span> · “{o.note}”</span>}
                          </p>
                          <ol className="bx-steps" aria-label={`Status: ${STATUS_LABEL[o.status]}`}>
                            {STEPS.map((st, k) => (
                              <li key={st} className={k <= step ? "done" : ""}>
                                <i />
                                <span>{STATUS_LABEL[st]}</span>
                              </li>
                            ))}
                          </ol>
                          <div className="bx-o-actions">
                            {o.status !== "delivered" && (
                              <button className="bx-btn small primary" onClick={() => advance(o)}>
                                {STATUS_NEXT[o.status]} →
                              </button>
                            )}
                            {s && (
                              <button className="bx-btn small" onClick={() => printPhotos(s.url, o.size, o.qty)}>
                                print {o.qty > 1 ? `all ${o.qty}` : "it"}
                              </button>
                            )}
                            {s && (
                              <button
                                className="bx-btn small"
                                onClick={async () => {
                                  const r = await share(s.blob, fileName(s), orderText(o));
                                  say(r === "shared" ? "sent ♡" : "photo saved, order details copied");
                                }}
                              >
                                send to {us.him}
                              </button>
                            )}
                            <button
                              className="bx-btn small danger"
                              onClick={() => {
                                if (window.confirm(`cancel order ${orderNo(o.no)}?`)) void deleteOrder(o.id);
                              }}
                            >
                              cancel
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      <input ref={upload} type="file" accept="image/*" multiple hidden onChange={(e) => void fromFiles(e.target.files).then(() => (e.target.value = ""))} />
      {sheet && <OrderSheet shot={sheet.shot} onCancel={() => setSheet(null)} onPlace={(f) => placeOrder(sheet.shot, f)} />}
      <p className={`bx-toast ${toast ? "on" : ""}`} role="status">
        {toast}
      </p>
    </div>
  );
}

/* ───────────────────────── ordering prints ───────────────────────── */

function OrderSheet({ shot, onCancel, onPlace }: { shot: View; onCancel: () => void; onPlace: (f: { size: string; qty: number; finish: "glossy" | "matte"; name: string; note: string }) => void }) {
  const sizes = SIZES[shot.kind];
  const [size, setSize] = useState<string>(shot.kind === "strip" ? "strip" : "classic");
  const [qty, setQty] = useState(1);
  const [finish, setFinish] = useState<"glossy" | "matte">("glossy");
  const [name, setName] = useState(us.her);
  const [note, setNote] = useState("");
  const card = useRef<HTMLFormElement>(null);

  useEffect(() => {
    gsap.from(card.current, { y: 60, opacity: 0, duration: 0.45, ease: "power3.out" });
  }, []);

  return (
    <div className="bx-sheet" role="dialog" aria-modal="true" aria-label="Order prints">
      <div className="bx-sheet-dim" onClick={onCancel} />
      <form
        className="bx-sheet-card"
        ref={card}
        onSubmit={(e) => {
          e.preventDefault();
          onPlace({ size, qty, finish, name: name.trim() || us.her, note: note.trim() });
        }}
      >
        <p className="bx-sheet-title hand">order prints</p>
        <div className="bx-sheet-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shot.url} alt="" className={`is-${shot.kind}`} />
          <div>
            <p className="bx-label">size</p>
            <div className="bx-opts">
              {sizes.map((s) => (
                <button type="button" key={s.id} className={`bx-chip ${size === s.id ? "on" : ""}`} onClick={() => setSize(s.id)} aria-pressed={size === s.id}>
                  {s.label}
                  <small>{s.dims}</small>
                </button>
              ))}
            </div>
            <p className="bx-label">how many</p>
            <div className="bx-qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer">
                −
              </button>
              <b aria-live="polite">{qty}</b>
              <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="One more">
                +
              </button>
            </div>
            <p className="bx-label">finish</p>
            <div className="bx-opts">
              {(["glossy", "matte"] as const).map((f) => (
                <button type="button" key={f} className={`bx-chip ${finish === f ? "on" : ""}`} onClick={() => setFinish(f)} aria-pressed={finish === f}>
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="bx-field">
          <span>for</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="bx-field">
          <span>a note for the printer (optional)</span>
          <textarea value={note} maxLength={160} rows={2} onChange={(e) => setNote(e.target.value)} placeholder="one for my wallet, one for the fridge" />
        </label>
        <div className="bx-actions">
          <button type="button" className="bx-btn" onClick={onCancel}>
            not now
          </button>
          <button type="submit" className="bx-btn primary">
            place order ♡
          </button>
        </div>
      </form>
    </div>
  );
}
