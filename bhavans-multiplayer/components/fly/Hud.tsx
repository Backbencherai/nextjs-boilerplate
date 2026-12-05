"use client";
/* Everything on screen over the 3D world: instruments, your partner's status, love buttons, chat,
   live news, weather, festivals, touch controls and the settings sheet. */
import { CalendarHeart, Camera, Clock, Cloud, Flame, Hand, Heart, House, LogOut, Menu as MenuIcon, MessageCircle, Mic, MicOff, Moon, Newspaper, PartyPopper, PlaneLanding, Share2, Sun, Users, Video, Volume2, Wind, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PlaneKind, TimeMode, WxMode } from "@/lib/couple/types";
import { GFX_META, type Gfx } from "@/components/roam/PostFX";
import { HUDDOM, MODE_META, type CamMode, type Ctl, type Mode } from "./Game";
import { trainState } from "./Rail";
import { PLANES } from "./flight";
import { prefs, savePrefs, touch } from "./input";
import { WX_META, compass, wxKind, type FestivalInfo, type News } from "./live";
import { shareSky } from "./net";
export { shareSky };
import { clockAt, moonName } from "./sky";
import { S } from "./state";
import { GFX_ICON, HeartMark, Ico, MODE_ICON, PointerTip, TIME_ICON, ToastIcon, WXMODE_ICON, WX_ICON } from "./ui";

export const LIVERIES = ["#3a86ff", "#ff5fa2", "#e0464e", "#ffbe0b", "#06d6a0", "#8338ec", "#ffffff", "#1d3557"];
const QUICK = ["Follow me! ✈️", "Love you ❤️", "Look left 👈", "Look right 👉", "Race you! 🏁", "Let's land 🛬", "Beautiful view 😍", "Miss you 🥺"];
const TIMES: { id: TimeMode; icon: string; name: string }[] = [
  { id: "live", icon: "🕒", name: "Live" },
  { id: "dawn", icon: "🌅", name: "Sunrise" },
  { id: "day", icon: "☀️", name: "Day" },
  { id: "sunset", icon: "🌇", name: "Sunset" },
  { id: "night", icon: "🌙", name: "Night" },
];
const WXS: { id: WxMode; icon: string; name: string }[] = [
  { id: "live", icon: "📡", name: "Live" },
  { id: "clear", icon: "☀️", name: "Clear" },
  { id: "cloudy", icon: "☁️", name: "Cloudy" },
  { id: "rain", icon: "🌧️", name: "Rain" },
  { id: "snow", icon: "🌨️", name: "Snow" },
  { id: "storm", icon: "⛈️", name: "Storm" },
];

type Snap = {
  mode: Mode;
  speed: number;
  alt: number;
  agl: number;
  th: number;
  vs: number;
  stall: boolean;
  ground: boolean;
  crashed: boolean;
  status: string;
  partnerHere: boolean;
  partnerOn: boolean;
  partnerMode: Mode;
  dist: number;
  hearts: number;
  together: number;
  clock: string;
  riding: boolean;
  mic: boolean;
  stop: string;
  eta: number;
  atStation: boolean;
};

const STOPS = ["Airport", "Town Centre", "Zoo"];
function useHud(ctl: Ctl) {
  const [s, set] = useState<Snap | null>(null);
  useEffect(() => {
    const tick = () => {
      const f = ctl.flight;
      const l = ctl.link;
      const m = l.meta;
      const tr = trainState[ctl.trainK];
      set({
        mode: ctl.mode,
        speed: ctl.mode === "car" ? Math.abs(ctl.car.speed) * 3.6 : ctl.mode === "train" ? tr.v * 3.6 : f.speed * 3.6,
        alt: f.p.y,
        agl: f.agl,
        th: f.throttle,
        vs: f.vel.y,
        stall: f.stalling && !f.onGround,
        ground: f.onGround,
        crashed: !!f.crashed,
        status: l.status,
        partnerHere: S.partnerOn || (!!l.partner && Date.now() - l.partnerSeen < 15000),
        partnerOn: S.partnerOn,
        partnerMode: ctl.partnerMode,
        dist: S.partnerOn ? ctl.me.p.distanceTo(ctl.partner.p) : 0,
        hearts: m?.hearts ?? 0,
        together: ctl.together,
        clock: m ? clockAt(Date.now(), m.loc.tz) : "",
        riding: ctl.riding,
        mic: l.micOn,
        stop: STOPS[tr.next] ?? "",
        eta: tr.eta,
        atStation: tr.station >= 0,
      });
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [ctl]);
  return s;
}

const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
const fmtEta = (s: number) => (s < 60 ? `${Math.max(0, Math.round(s))} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s`);
const DOING: Record<Mode, string> = { plane: "flying", car: "driving", train: "on the train" };
/** What the camera button calls each view, per vehicle. */
export const CAM_NAMES: Record<Mode, Record<CamMode, string>> = {
  plane: { chase: "Chase", cockpit: "Cockpit", couple: "Both of us", flyby: "Flyby" },
  car: { chase: "Chase", cockpit: "Driver's seat", couple: "Both of us", flyby: "Roadside" },
  train: { chase: "Outside", cockpit: "Window seat", couple: "Driver's cab", flyby: "Trackside" },
};

export function Hud({ ctl, news, fest, gfx, setGfx, onPlane, onLeave, onForget }: { ctl: Ctl; news: News[]; fest: FestivalInfo; gfx: Gfx; setGfx: (g: Gfx) => void; onPlane: (k: PlaneKind, livery: string) => void; onLeave: () => void; onForget: () => void }) {
  const s = useHud(ctl);
  const [, bump] = useState(0);
  const [menu, setMenu] = useState(false);
  const [chat, setChat] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [cam, setCam] = useState<CamMode>(ctl.camMode);
  const [camTip, setCamTip] = useState("");
  const coarse = typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;
  useEffect(() => {
    ctl.onToast = () => bump((x) => x + 1);
    ctl.link.onChange = () => bump((x) => x + 1);
    ctl.onMode = () => {
      setCam(ctl.camMode);
      bump((x) => x + 1);
    };
  }, [ctl]);
  // keyboard shortcuts
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (!ctl.started) return;
      if (e.code === "KeyC") cycleCam();
      if (e.code === "Digit1") ctl.setMode("plane");
      if (e.code === "Digit2") ctl.setMode("car");
      if (e.code === "Digit3") ctl.setMode("train");
      if (e.code === "KeyH") ctl.trail = ((ctl.trail + 1) % 3) as 0 | 1 | 2;
      if (e.code === "Space" && ctl.mode !== "car") ctl.emote("heart");
      if (e.code === "KeyJ") ctl.emote("heart");
      if (e.code === "KeyG") ctl.emote("wave");
      if (e.code === "KeyK") ctl.emote("kiss");
      if (e.code === "KeyT") (e.preventDefault(), setChat(true));
      if (e.code === "KeyP") snap();
      if (e.code === "KeyL") ctl.lantern();
      if (e.code === "KeyX") ctl.firework();
      if (e.code === "KeyV") void ctl.link.setMic(!ctl.link.micOn);
      if (e.code === "Escape") setMenu((m) => !m);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  const tipT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycleCam = () => {
    const order: CamMode[] = ["chase", "cockpit", "couple", "flyby"];
    const n = order[(order.indexOf(ctl.camMode) + 1) % order.length];
    ctl.camMode = n;
    setCam(n);
    setCamTip(CAM_NAMES[ctl.mode][n]);
    if (tipT.current) clearTimeout(tipT.current);
    tipT.current = setTimeout(() => setCamTip(""), 1400);
  };
  const snap = () => {
    ctl.photo = (url) => {
      if (url) {
        setPhoto(url);
        ctl.link.send({ k: "photo" });
      }
    };
  };
  const m = ctl.link.meta;
  const partner = ctl.partnerName;
  const mode = s?.mode ?? ctl.mode;
  const statusText = !s
    ? ""
    : s.status === "replaced"
      ? "Opened on another device"
      : s.status === "offline"
        ? "Reconnecting…"
        : s.partnerOn
          ? s.mode === "train" && s.partnerMode === "train" && s.dist < 5
            ? `${partner} is next to you`
            : `${partner} · ${DOING[s.partnerMode]} · ${fmtDist(s.dist)}`
          : s.partnerHere
            ? `${partner} is getting ready`
            : `Waiting for ${partner} · ${m?.code ?? ""}`;
  void news;
  void fest;
  const warn =
    s && ctl.started && mode === "plane" && !s.crashed
      ? s.stall
        ? "Stall: nose down, more power"
        : s.agl < 60 && s.vs < -6 && !s.ground
          ? "Pull up"
          : s.ground && s.speed < 5 && s.th < 0.05
            ? coarse
              ? "Slide power up to roll"
              : "Hold Shift for power"
            : s.ground && s.speed > 50
              ? coarse
                ? "Pull the stick down to lift off"
                : "W / ↑ to lift off"
              : ""
      : "";

  return (
    <div className={`sk-hud mode-${mode}`}>
      {/* top: the two of you, and the menu */}
      <div className="sk-top">
        <div className="sk-couple">
          <b>
            {m?.names[0] ?? "Adarsh"} <HeartMark size={13} className="sk-heartbeat" /> {m?.names[1] ?? "Dewanshi"}
          </b>
          <small>
            <i className={`sk-dot ${s?.status ?? ""}`} /> {statusText}
          </small>
        </div>
        <button className="sk-round" onClick={() => setMenu(true)} aria-label="Menu">
          <Ico i={MenuIcon} size={20} />
        </button>
      </div>

      {/* at most two quiet notes at a time */}
      <div className="sk-toasts">
        {ctl.toasts.slice(-2).map((t) => (
          <div key={t.id} className={`sk-toast ${t.big ? "big" : ""}`}>
            <ToastIcon icon={t.icon} /> <span>{t.text}</span>
          </div>
        ))}
      </div>

      <div className="sk-arrow" ref={(el) => void (HUDDOM.arrow = el)}>
        <div className="sk-arrow-tip">
          <PointerTip />
        </div>
        <small>
          <HeartMark size={9} /> {partner}
        </small>
      </div>

      {/* one small readout */}
      {s && ctl.started && (
        <div className="sk-read">
          {mode === "train" ? (
            <>
              <b>{s.atStation ? `At the platform` : `Next: ${s.stop}`}</b>
              <small>{s.atStation ? `Departs in ${fmtEta(s.eta)}` : `${Math.round(s.speed)} km/h · ${fmtEta(s.eta)}`}</small>
            </>
          ) : (
            <>
              <b>
                {Math.round(s.speed)}
                <i> km/h</i>
              </b>
              {mode === "plane" && <small>{Math.round(s.alt)} m up</small>}
            </>
          )}
          {s.together > 1 && (
            <span className="sk-tog" title="Together">
              <em style={{ width: `${Math.min(100, s.together)}%` }} />
            </span>
          )}
        </div>
      )}
      {warn && <div className="sk-warn">{warn}</div>}
      {camTip && <div className="sk-camtip">{camTip}</div>}

      {/* one tidy bar: how you travel, and the few things you do most */}
      {ctl.started && (
        <div className="sk-bar2">
          <div className="sk-veh" role="group" aria-label="Travel by">
            {(Object.keys(MODE_META) as Mode[]).map((k) => (
              <button key={k} className={mode === k ? "on" : ""} onClick={() => ctl.setMode(k)} title={`${MODE_META[k].name} (${k === "plane" ? 1 : k === "car" ? 2 : 3})`}>
                <Ico i={MODE_ICON[k]} size={20} />
              </button>
            ))}
          </div>
          <i className="sk-sep" />
          <button className="love" onClick={() => ctl.emote("heart")} title="Send love (J)" aria-label="Send love">
            <Heart size={20} fill="currentColor" strokeWidth={0} />
          </button>
          <button onClick={() => setChat(true)} title="Message (T)" aria-label="Message">
            <Ico i={MessageCircle} size={20} />
          </button>
          <button onClick={snap} title="Photo (P)" aria-label="Photo">
            <Ico i={Camera} size={20} />
          </button>
          <button onClick={cycleCam} title={`Camera: ${CAM_NAMES[mode][cam]} (C)`} aria-label="Change camera">
            <Ico i={Video} size={20} />
          </button>
          <button onClick={() => void ctl.link.setMic(!ctl.link.micOn)} className={s?.mic ? "on" : ""} title="Voice (V)" aria-label={s?.mic ? "Mute voice" : "Talk"}>
            <Ico i={s?.mic ? Mic : MicOff} size={20} />
          </button>
        </div>
      )}

      {coarse && ctl.started && !s?.riding && mode !== "train" && <TouchControls ctl={ctl} mode={mode} />}
      {!coarse && ctl.started && <DragLook ctl={ctl} />}

      {chat && <ChatBox ctl={ctl} onClose={() => setChat(false)} />}
      {newsOpen && <NewsSheet news={news} onClose={() => setNewsOpen(false)} />}
      {photo && <PhotoSheet url={photo} names={m?.names ?? ["", ""]} onClose={() => setPhoto(null)} />}
      {menu && <Menu ctl={ctl} gfx={gfx} setGfx={setGfx} onPlane={onPlane} onClose={() => setMenu(false)} onLeave={onLeave} onForget={onForget} live={s} fest={fest} onNews={() => (setMenu(false), setNewsOpen(true))} />}
      {s?.status === "replaced" && (
        <div className="sk-modal">
          <div className="sk-card">
            <h3>Opened somewhere else</h3>
            <p>This seat in your sky is now being used on another device or tab.</p>
            <button className="sk-btn" onClick={() => location.reload()}>
              Play here instead
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── touch: left stick, right throttle ───────── */
function TouchControls({ ctl, mode }: { ctl: Ctl; mode: Mode }) {
  const car = mode === "car";
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [thr, setThr] = useState(Math.round(ctl.flight.throttle * 100));
  const thrRef = useRef<HTMLDivElement>(null);
  const R = 58;
  const move = (x: number, y: number) => {
    let dx = x - origin.current.x;
    let dy = y - origin.current.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx *= R / d;
      dy *= R / d;
    }
    touch.x = dx / R;
    touch.y = dy / R;
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const setThrottle = (clientY: number) => {
    const r = thrRef.current?.getBoundingClientRect();
    if (!r) return;
    const v = Math.min(1, Math.max(0, 1 - (clientY - r.top) / r.height));
    touch.throttle = v;
    setThr(Math.round(v * 100));
  };
  useEffect(() => {
    touch.throttle = car ? 0 : ctl.flight.throttle;
    setThr(Math.round((touch.throttle ?? 0) * 100));
    return () => {
      touch.active = false;
      touch.x = touch.y = 0;
      touch.throttle = null;
    };
  }, [ctl, car]);
  return (
    <>
      <div
        className="sk-stick"
        onPointerDown={(e) => {
          id.current = e.pointerId;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          const r = base.current!.getBoundingClientRect();
          origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          touch.active = true;
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => e.pointerId === id.current && move(e.clientX, e.clientY)}
        onPointerUp={() => {
          id.current = null;
          touch.active = false;
          touch.x = touch.y = 0;
          if (knob.current) knob.current.style.transform = "";
        }}
        onPointerCancel={() => {
          id.current = null;
          touch.active = false;
          touch.x = touch.y = 0;
          if (knob.current) knob.current.style.transform = "";
        }}
      >
        <div className="sk-stick-base" ref={base}>
          <div className="sk-stick-knob" ref={knob} />
          <small>{car ? "steer · ↑ go" : prefs.invert ? "↓ climb" : "↑ climb"}</small>
        </div>
      </div>
      <div
        className="sk-throttle"
        ref={thrRef}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          setThrottle(e.clientY);
        }}
        onPointerMove={(e) => e.buttons && setThrottle(e.clientY)}
        onPointerUp={() => {
          if (!car) return;
          touch.throttle = 0; // the gas pedal springs back
          setThr(0);
        }}
      >
        <em style={{ height: `${thr}%` }} />
        <b>{thr}%</b>
        <small>{car ? "Gas" : "Power"}</small>
      </div>
      {(car || ctl.flight.onGround) && (
        <button className="sk-brake" onPointerDown={() => (touch.brake = true)} onPointerUp={() => (touch.brake = false)} onPointerLeave={() => (touch.brake = false)}>
          Brake
        </button>
      )}
    </>
  );
}

/** Desktop: drag with the mouse to look around (springs back after a moment). */
function DragLook({ ctl }: { ctl: Ctl }) {
  useEffect(() => {
    let down = false;
    let lx = 0;
    let ly = 0;
    const canvas = document.querySelector(".sk-canvas canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const d = (e: PointerEvent) => {
      down = true;
      lx = e.clientX;
      ly = e.clientY;
    };
    const m = (e: PointerEvent) => {
      if (!down) return;
      ctl.look.yaw -= (e.clientX - lx) * 0.006;
      ctl.look.pitch = Math.max(-0.9, Math.min(0.9, ctl.look.pitch - (e.clientY - ly) * 0.004));
      ctl.look.at = S.time;
      lx = e.clientX;
      ly = e.clientY;
    };
    const u = () => (down = false);
    canvas.addEventListener("pointerdown", d);
    window.addEventListener("pointermove", m);
    window.addEventListener("pointerup", u);
    return () => {
      canvas.removeEventListener("pointerdown", d);
      window.removeEventListener("pointermove", m);
      window.removeEventListener("pointerup", u);
    };
  }, [ctl]);
  return null;
}

function ChatBox({ ctl, onClose }: { ctl: Ctl; onClose: () => void }) {
  const [t, setT] = useState("");
  const send = (x: string) => {
    ctl.chat(x);
    onClose();
  };
  return (
    <div className="sk-modal" onClick={onClose}>
      <div className="sk-card" onClick={(e) => e.stopPropagation()}>
        <div className="sk-card-head">
          <h3>Message {ctl.partnerName}</h3>
          <button className="sk-x" onClick={onClose} aria-label="Close">
            <Ico i={X} size={16} />
          </button>
        </div>
        <div className="sk-quick">
          {QUICK.map((q) => (
            <button key={q} onClick={() => send(q)}>
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(t);
          }}
          className="sk-row"
        >
          <input autoFocus value={t} maxLength={140} onChange={(e) => setT(e.target.value)} placeholder="Type a message…" />
          <button className="sk-btn" type="submit">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

function NewsSheet({ news, onClose }: { news: News[]; onClose: () => void }) {
  return (
    <div className="sk-modal" onClick={onClose}>
      <div className="sk-card sk-scroll" onClick={(e) => e.stopPropagation()}>
        <div className="sk-card-head">
          <h3>Live headlines</h3>
          <button className="sk-x" onClick={onClose} aria-label="Close">
            <Ico i={X} size={16} />
          </button>
        </div>
        <p className="sk-muted">World and India, refreshed every 10 minutes. Tap one to read it.</p>
        <ul className="sk-news-list">
          {news.map((n) => (
            <li key={n.title}>
              {n.link ? (
                <a href={n.link} target="_blank" rel="noreferrer noopener">
                  {n.title}
                </a>
              ) : (
                <span>{n.title}</span>
              )}
              <small>
                {n.src}
                {n.at ? ` · ${new Date(n.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
              </small>
            </li>
          ))}
        </ul>
        <button className="sk-btn ghost" onClick={onClose}>
          Back to the sky
        </button>
      </div>
    </div>
  );
}

function PhotoSheet({ url, names, onClose }: { url: string; names: [string, string]; onClose: () => void }) {
  const file = `sky-for-two-${names[0]}-${names[1]}-${new Date().toISOString().slice(0, 10)}.jpg`.replace(/\s+/g, "-");
  const share = async () => {
    try {
      const blob = await (await fetch(url)).blob();
      const f = new File([blob], file, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: `${names[0]} ❤ ${names[1]}` });
    } catch {}
  };
  return (
    <div className="sk-modal" onClick={onClose}>
      <div className="sk-card" onClick={(e) => e.stopPropagation()}>
        <h3 className="sk-serif" style={{ fontSize: 28 }}>
          Our moment
        </h3>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="A photo from the sky" className="sk-photo" />
        <div className="sk-row">
          <a className="sk-btn" href={url} download={file}>
            Save
          </a>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button className="sk-btn ghost" onClick={share}>
              Share
            </button>
          )}
          <button className="sk-btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}


function Menu({ ctl, gfx, setGfx, onPlane, onClose, onLeave, onForget, live, fest, onNews }: { ctl: Ctl; gfx: Gfx; setGfx: (g: Gfx) => void; onPlane: (k: PlaneKind, livery: string) => void; onClose: () => void; onLeave: () => void; onForget: () => void; live: Snap | null; fest: FestivalInfo; onNews: () => void }) {
  const wx = S.wx;
  const kind = wx ? wxKind(wx.code) : "clear";
  const m = ctl.link.meta;
  const [, bump] = useState(0);
  const [msg, setMsg] = useState("");
  const [names, setNames] = useState<[string, string]>(m?.names ?? ["Adarsh", "Dewanshi"]);
  const [vol, setVol] = useState(ctl.sound.volume);
  const p = ctl.profile;
  const set = (fn: () => void) => {
    fn();
    savePrefs();
    bump((x) => x + 1);
  };
  return (
    <div className="sk-modal" onClick={onClose}>
      <div className="sk-card sk-scroll sk-menu" onClick={(e) => e.stopPropagation()}>
        <div className="sk-card-head">
          <h3 className="sk-serif" style={{ fontSize: 28, display: "flex", alignItems: "center", gap: 8 }}>
            {m?.names[0]} <HeartMark size={16} /> {m?.names[1]}
          </h3>
          <button className="sk-x" onClick={onClose} aria-label="Close">
            <Ico i={X} size={16} />
          </button>
        </div>
        <div className="sk-row">
          <button
            className="sk-btn"
            onClick={async () => {
              const r = await shareSky(m!.code, m!.names);
              setMsg(r === "copied" ? "Link copied. Send it to your partner" : r === "shared" ? "Shared" : "Couldn't share. The code is " + m!.code);
            }}
          >
            <Ico i={Share2} size={16} /> Share our sky
          </button>
          <span className="sk-code">{m?.code}</span>
        </div>
        {msg && <p className="sk-muted">{msg}</p>}

        <h4>Right now</h4>
        <div className="sk-live-list">
          <span>
            <Ico i={Clock} size={14} /> {live?.clock}
          </span>
          {S.cel && (
            <span title={moonName(S.cel.moonAge)}>
              {S.cel.sunAlt > 0 ? (
                <>
                  <Ico i={Sun} size={14} /> Sun {Math.round(S.cel.sunAlt)}° up
                </>
              ) : (
                <>
                  <Ico i={Moon} size={14} /> {moonName(S.cel.moonAge)}
                </>
              )}
            </span>
          )}
          {wx && (
            <span title={WX_META[kind].name}>
              <Ico i={WX_ICON[kind]} size={14} /> {Math.round(wx.temp)}°C <Ico i={Wind} size={14} style={{ marginLeft: 4 }} /> {Math.round(wx.wind)} km/h {compass(wx.windDir)}
              {!wx.live && <span style={{ opacity: 0.6, padding: 0, border: 0, background: "none" }}>· offline</span>}
            </span>
          )}
          {fest.now.map((f) => (
            <span key={f.id}>
              <Ico i={CalendarHeart} size={14} /> {f.name} today
            </span>
          ))}
          {!fest.now.length && fest.next[0] && (
            <span>
              <Ico i={CalendarHeart} size={14} /> {fest.next[0].name} in {fest.next[0].inDays} days
            </span>
          )}
          <span>
            <Heart size={14} fill="var(--sk-pink)" strokeWidth={0} /> {live?.hearts ?? 0} hearts together
          </span>
          <button className="sk-btn ghost" onClick={onNews}>
            <Ico i={Newspaper} size={15} /> Headlines
          </button>
        </div>

        <h4>Go somewhere</h4>
        <div className="sk-seg">
          {(Object.keys(MODE_META) as Mode[]).map((k) => (
            <button key={k} className={ctl.mode === k ? "on" : ""} onClick={() => (ctl.setMode(k), onClose())}>
              <Ico i={MODE_ICON[k]} size={16} /> {k === "plane" ? "Fly" : k === "car" ? "Drive a car" : "Ride the train"}
            </button>
          ))}
        </div>
        <p className="sk-muted">The train runs Airport · Town Centre · Zoo. The zoo is south-west of the town: lions, tigers, elephants, giraffes, penguins and a dino park.</p>

        <h4>Love and fun</h4>
        <div className="sk-seg">
          <button onClick={() => (ctl.emote("wave"), onClose())}>
            <Ico i={Hand} size={15} /> Wave
          </button>
          <button onClick={() => (ctl.emote("kiss"), onClose())}>
            <Ico i={Heart} size={15} /> Kiss
          </button>
          <button onClick={() => (ctl.lantern(), onClose())}>
            <Ico i={Flame} size={15} /> Lantern
          </button>
          <button onClick={() => (ctl.firework(), onClose())}>
            <Ico i={PartyPopper} size={15} /> Fireworks
          </button>
          {ctl.mode === "plane" && (
            <button className={ctl.trail ? "on" : ""} onClick={() => set(() => (ctl.trail = ((ctl.trail + 1) % 3) as 0 | 1 | 2))}>
              <Ico i={ctl.trail === 2 ? Heart : Wind} size={15} /> {ctl.trail === 2 ? "Heart trail" : ctl.trail === 1 ? "Smoke trail" : "No trail"}
            </button>
          )}
          {ctl.mode === "plane" && (live?.partnerOn || ctl.riding) && (
            <button className={ctl.riding ? "on" : ""} onClick={() => (ctl.ride(!ctl.riding), onClose())}>
              <Ico i={Users} size={15} /> {ctl.riding ? "Fly my own plane" : `Ride with ${ctl.partnerName}`}
            </button>
          )}
        </div>

        <h4>My plane and car colour</h4>
        <div className="sk-planes">
          {(Object.keys(PLANES) as PlaneKind[]).map((k) => (
            <button key={k} className={p.plane === k ? "on" : ""} onClick={() => onPlane(k, p.livery)}>
              <b>{PLANES[k].name}</b>
              <small>{PLANES[k].blurb}</small>
            </button>
          ))}
        </div>
        <div className="sk-swatches">
          {LIVERIES.map((c) => (
            <button key={c} style={{ background: c }} className={p.livery === c ? "on" : ""} onClick={() => onPlane(p.plane, c)} aria-label={`Colour ${c}`} />
          ))}
        </div>

        <h4>Time of day (both of you)</h4>
        <div className="sk-seg">
          {TIMES.map((t) => (
            <button key={t.id} className={m?.time === t.id ? "on" : ""} onClick={() => void ctl.link.meta_({ time: t.id }).then(() => bump((x) => x + 1))}>
              <Ico i={TIME_ICON[t.id]} size={15} /> {t.name}
            </button>
          ))}
        </div>
        <h4>Weather (both of you)</h4>
        <div className="sk-seg">
          {WXS.map((t) => (
            <button key={t.id} className={(m?.wx ?? "live") === t.id ? "on" : ""} onClick={() => void ctl.link.meta_({ wx: t.id }).then(() => bump((x) => x + 1))}>
              <Ico i={WXMODE_ICON[t.id]} size={15} /> {t.name}
            </button>
          ))}
        </div>

        <h4>Graphics</h4>
        <div className="sk-seg">
          {(Object.keys(GFX_META) as Gfx[]).map((g) => (
            <button key={g} className={gfx === g ? "on" : ""} onClick={() => setGfx(g)}>
              <Ico i={GFX_ICON[g]} size={15} /> {GFX_META[g].name}
            </button>
          ))}
        </div>
        <h4>Flying</h4>
        <label className="sk-toggle">
          <input type="checkbox" checked={prefs.assist} onChange={(e) => set(() => (prefs.assist = e.target.checked))} /> Flight assist (levels the wings for you)
        </label>
        <label className="sk-toggle">
          <input type="checkbox" checked={prefs.invert} onChange={(e) => set(() => (prefs.invert = e.target.checked))} /> Pilot controls (pull back to climb)
        </label>
        <label className="sk-toggle">
          <Ico i={Volume2} size={17} /> Sound
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={vol}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVol(v);
              ctl.sound.setVolume(v);
            }}
          />
        </label>
        <div className="sk-row">
          <button className="sk-btn ghost" onClick={() => (ctl.respawn("runway"), onClose())}>
            <Ico i={PlaneLanding} size={16} /> Back to the runway
          </button>
          <button className="sk-btn ghost" onClick={() => (ctl.respawn("air"), onClose())}>
            <Ico i={Cloud} size={16} /> Into the sky
          </button>
        </div>

        <h4>Names</h4>
        <div className="sk-row">
          <input value={names[0]} maxLength={20} onChange={(e) => setNames([e.target.value, names[1]])} aria-label="First name" />
          <HeartMark size={15} />
          <input value={names[1]} maxLength={20} onChange={(e) => setNames([names[0], e.target.value])} aria-label="Second name" />
          <button className="sk-btn ghost" onClick={() => void ctl.link.meta_({ names }).then(() => setMsg("Names saved"))}>
            Save
          </button>
        </div>

        <h4>Keys</h4>
        <p className="sk-muted sk-keys">
          1 fly · 2 drive · 3 train. Flying: W/S climb/dive, A/D bank, Q/E rudder, Shift/R more power, Ctrl/F less, B brakes. Driving: W/S gas and brake, A/D steer, Space handbrake. C camera · J love · G wave · K kiss · T message · L lantern · X fireworks · H trail · P photo · V voice · drag to look around. Game controllers work too.
        </p>
        <div className="sk-row">
          <button className="sk-btn ghost" onClick={onLeave}>
            <Ico i={House} size={16} /> Home
          </button>
          <button className="sk-btn ghost" onClick={onForget}>
            <Ico i={LogOut} size={16} /> Leave this sky
          </button>
        </div>
        <button className="sk-btn" onClick={onClose}>
          Back
        </button>
        <p className="sk-muted">
          Plane and tree models: Sketchfab artists (CC-BY), ground and wall textures: Poly Haven (CC0); town buildings and distant trees made in Blender. <a href="/credits/">Credits</a>
        </p>
      </div>
    </div>
  );
}

