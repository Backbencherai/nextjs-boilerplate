"use client";
/* Everything on screen over the 3D world: instruments, your partner's status, love buttons, chat,
   live news, weather, festivals, touch controls and the settings sheet. */
import { useEffect, useRef, useState } from "react";
import type { PlaneKind, TimeMode, WxMode } from "@/lib/couple/types";
import { GFX_META, type Gfx } from "@/components/roam/PostFX";
import { CAM_META, HUDDOM, type CamMode, type Ctl } from "./Game";
import { PLANES } from "./flight";
import { prefs, savePrefs, touch } from "./input";
import { WX_META, compass, wxKind, type FestivalInfo, type News } from "./live";
import { shareSky } from "./net";
export { shareSky };
import { clockAt, moonIcon, moonName } from "./sky";
import { S } from "./state";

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
  speed: number;
  alt: number;
  agl: number;
  hdg: number;
  th: number;
  vs: number;
  stall: boolean;
  ground: boolean;
  crashed: boolean;
  status: string;
  partnerHere: boolean;
  partnerFlying: boolean;
  dist: number;
  hearts: number;
  together: number;
  clock: string;
  riding: boolean;
  partnerRiding: boolean;
  nextRing: string;
  ringDist: number;
  mic: boolean;
};

function useHud(ctl: Ctl) {
  const [s, set] = useState<Snap | null>(null);
  useEffect(() => {
    const tick = () => {
      const f = ctl.flight;
      const l = ctl.link;
      const m = l.meta;
      const ring = ctl.rings[ctl.nextRing];
      set({
        speed: f.speed * 3.6,
        alt: f.p.y,
        agl: f.agl,
        hdg: f.hdg,
        th: f.throttle,
        vs: f.vel.y,
        stall: f.stalling && !f.onGround,
        ground: f.onGround,
        crashed: !!f.crashed,
        status: l.status,
        partnerHere: S.partnerOn || (!!l.partner && Date.now() - l.partnerSeen < 15000),
        partnerFlying: S.partnerOn,
        dist: S.partnerOn ? ctl.me.p.distanceTo(ctl.partner.p) : 0,
        hearts: m?.hearts ?? 0,
        together: ctl.together,
        clock: m ? clockAt(Date.now(), m.loc.tz) : "",
        riding: ctl.riding,
        partnerRiding: ctl.partnerRiding,
        nextRing: ring?.name ?? "",
        ringDist: ring ? Math.hypot(ring.x - f.p.x, ring.z - f.p.z) : 0,
        mic: l.micOn,
      });
    };
    tick();
    const id = setInterval(tick, 220);
    return () => clearInterval(id);
  }, [ctl]);
  return s;
}

const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

export function Hud({ ctl, news, fest, gfx, setGfx, onPlane, onLeave, onForget }: { ctl: Ctl; news: News[]; fest: FestivalInfo; gfx: Gfx; setGfx: (g: Gfx) => void; onPlane: (k: PlaneKind, livery: string) => void; onLeave: () => void; onForget: () => void }) {
  const s = useHud(ctl);
  const [, bump] = useState(0);
  const [menu, setMenu] = useState(false);
  const [chat, setChat] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [cam, setCam] = useState<CamMode>(ctl.camMode);
  const [trail, setTrail] = useState(ctl.trail);
  const coarse = typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;
  useEffect(() => {
    ctl.onToast = () => bump((x) => x + 1);
    ctl.link.onChange = () => bump((x) => x + 1);
  }, [ctl]);
  // keyboard shortcuts
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (!ctl.started) return;
      if (e.code === "KeyC") cycleCam();
      if (e.code === "KeyH") toggleTrail();
      if (e.code === "Space") ctl.emote("heart");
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
  const cycleCam = () => {
    const order: CamMode[] = ["chase", "cockpit", "couple", "flyby"];
    const n = order[(order.indexOf(ctl.camMode) + 1) % order.length];
    ctl.camMode = n;
    setCam(n);
  };
  const toggleTrail = () => {
    const n = ((ctl.trail + 1) % 3) as 0 | 1 | 2;
    ctl.trail = n;
    setTrail(n);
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
  const wx = S.wx;
  const kind = wx ? wxKind(wx.code) : "clear";
  const statusText = !s
    ? ""
    : s.status === "replaced"
      ? "This sky was opened on another device"
      : s.status === "offline"
        ? "Reconnecting…"
        : s.partnerFlying
          ? `${partner} is flying with you · ${fmtDist(s.dist)}`
          : s.partnerHere
            ? `${partner} is here, getting ready`
            : `Waiting for ${partner} · code ${m?.code ?? ""}`;
  const head = news[Math.floor((Date.now() / 12000) % Math.max(1, news.length))];

  return (
    <div className="sk-hud">
      {/* top: the two of you */}
      <div className="sk-top">
        <button className="sk-round" onClick={onLeave} aria-label="Leave">
          ←
        </button>
        <div className="sk-couple">
          <b>
            {m?.names[0] ?? "Adarsh"} <span className="sk-heartbeat">❤</span> {m?.names[1] ?? "Dewanshi"}
          </b>
          <small>
            <i className={`sk-dot ${s?.status ?? ""}`} /> {statusText}
            {s?.status === "direct" ? " · direct link" : s?.status === "relay" ? " · via server" : ""}
          </small>
        </div>
        <button className="sk-round" onClick={() => setMenu(true)} aria-label="Menu">
          ☰
        </button>
      </div>
      <div className="sk-chips">
        <span className="sk-chip">🕒 {s?.clock}</span>
        {S.cel && (
          <span className="sk-chip" title={moonName(S.cel.moonAge)}>
            {S.cel.sunAlt > 0 ? `☀️ Sun ${Math.round(S.cel.sunAlt)}°` : `${moonIcon(S.cel.moonAge)} ${moonName(S.cel.moonAge)}`}
          </span>
        )}
        {wx && (
          <span className="sk-chip">
            {WX_META[kind].icon} {Math.round(wx.temp)}°C · 💨 {Math.round(wx.wind)} km/h {compass(wx.windDir)}
            {!wx.live && " (offline)"}
          </span>
        )}
        {m && m.wx !== "live" && <span className="sk-chip">🎛️ {WXS.find((w) => w.id === m.wx)?.name}</span>}
        {fest.now.map((f) => (
          <span className="sk-chip fest" key={f.id}>
            {f.icon} {f.name} today
          </span>
        ))}
        {!fest.now.length && fest.next[0] && (
          <span className="sk-chip">
            {fest.next[0].icon} {fest.next[0].name} in {fest.next[0].inDays}d
          </span>
        )}
        <span className="sk-chip love">💗 {s?.hearts ?? 0}</span>
      </div>

      {/* toasts */}
      <div className="sk-toasts">
        {ctl.toasts.map((t) => (
          <div key={t.id} className={`sk-toast ${t.big ? "big" : ""}`}>
            <span>{t.icon}</span> {t.text}
          </div>
        ))}
      </div>

      {/* partner arrow when they're off screen */}
      <div className="sk-arrow" ref={(el) => void (HUDDOM.arrow = el)}>
        <div className="sk-arrow-tip">➤</div>
        <small>❤ {partner}</small>
      </div>

      {/* instruments */}
      {s && ctl.started && (
        <div className="sk-inst">
          <div>
            <small>Speed</small>
            <b>{Math.round(s.speed)}</b>
            <i>km/h</i>
          </div>
          <div>
            <small>Altitude</small>
            <b>{Math.round(s.alt)}</b>
            <i>m</i>
          </div>
          <div className="sk-hdg">
            <small>Heading</small>
            <b>{String(Math.round(s.hdg) % 360).padStart(3, "0")}°</b>
            <i>{compass(s.hdg)}</i>
          </div>
          <div className="sk-thr">
            <small>Power</small>
            <span>
              <em style={{ width: `${Math.round(s.th * 100)}%` }} />
            </span>
          </div>
          <div className="sk-tog" title="Fly close together to fill">
            <small>Together</small>
            <span>
              <em style={{ width: `${Math.min(100, s.together)}%` }} />
            </span>
          </div>
        </div>
      )}
      {s && ctl.started && !s.crashed && (
        <div className="sk-warn">
          {s.stall ? "⚠️ STALL · lower the nose, add power" : s.agl < 60 && s.vs < -6 && !s.ground ? "⚠️ PULL UP" : s.ground && s.speed < 5 && s.th < 0.05 ? (coarse ? "Push power up ↑ to start rolling" : "Hold Shift (or R) for power") : s.ground && s.speed > 50 ? (coarse ? "Pull the stick down to lift off" : "Press W / ↑ to lift off") : ""}
        </div>
      )}
      {s && ctl.started && s.nextRing && !s.riding && (
        <div className="sk-ring">
          💗 Next ring: <b>{s.nextRing}</b> · {fmtDist(s.ringDist)}
        </div>
      )}

      {/* love and fun */}
      {ctl.started && (
        <div className="sk-emotes">
          <button onClick={() => ctl.emote("heart")} title="Send love (Space)">
            ❤️
          </button>
          <button onClick={() => ctl.emote("wave")} title="Wave (G)">
            👋
          </button>
          <button onClick={() => ctl.emote("kiss")} title="Kiss (K)">
            😘
          </button>
          <button onClick={() => setChat(true)} title="Message (T)">
            💬
          </button>
          <button onClick={() => ctl.lantern()} title="Sky lantern (L)">
            🏮
          </button>
          <button onClick={() => ctl.firework()} title="Fireworks (X)">
            🎆
          </button>
          <button onClick={toggleTrail} className={trail ? "on" : ""} title="Trail (H)">
            {trail === 2 ? "💗" : trail === 1 ? "💨" : "〰️"}
          </button>
          <button onClick={cycleCam} title="Camera (C)">
            {CAM_META[cam].icon}
          </button>
          <button onClick={snap} title="Photo (P)">
            📸
          </button>
          <button onClick={() => void ctl.link.setMic(!ctl.link.micOn)} className={s?.mic ? "on" : ""} title="Voice (V)">
            {s?.mic ? "🎙️" : "🔇"}
          </button>
          {(s?.partnerFlying || s?.riding) && (
            <button onClick={() => ctl.ride(!ctl.riding)} className={s?.riding ? "on" : ""} title={`Ride with ${partner}`}>
              🤝
            </button>
          )}
        </div>
      )}

      {/* news ticker */}
      {head && (
        <button className="sk-news" onClick={() => setNewsOpen(true)}>
          <span>📰 {head.src}</span>
          <b key={head.title}>{head.title}</b>
        </button>
      )}

      {coarse && ctl.started && !s?.riding && <TouchControls ctl={ctl} />}
      {!coarse && ctl.started && <DragLook ctl={ctl} />}

      {chat && <ChatBox ctl={ctl} onClose={() => setChat(false)} />}
      {newsOpen && <NewsSheet news={news} onClose={() => setNewsOpen(false)} />}
      {photo && <PhotoSheet url={photo} names={m?.names ?? ["", ""]} onClose={() => setPhoto(null)} />}
      {menu && <Menu ctl={ctl} gfx={gfx} setGfx={setGfx} onPlane={onPlane} onClose={() => setMenu(false)} onLeave={onLeave} onForget={onForget} />}
      {s?.status === "replaced" && (
        <div className="sk-modal">
          <div className="sk-card">
            <h3>Opened somewhere else</h3>
            <p>This seat in your sky is now being used on another device or tab.</p>
            <button className="sk-btn" onClick={() => location.reload()}>
              Fly here instead
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── touch: left stick, right throttle ───────── */
function TouchControls({ ctl }: { ctl: Ctl }) {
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
    touch.throttle = ctl.flight.throttle;
    return () => {
      touch.active = false;
      touch.x = touch.y = 0;
      touch.throttle = null;
    };
  }, [ctl]);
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
          <small>{prefs.invert ? "↓ climb" : "↑ climb"}</small>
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
      >
        <em style={{ height: `${thr}%` }} />
        <b>{thr}%</b>
        <small>Power</small>
      </div>
      {ctl.flight.onGround && (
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
        <h3>Message {ctl.partnerName}</h3>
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
        <h3>📰 Live headlines</h3>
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
        <h3>📸 Our moment</h3>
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


function Menu({ ctl, gfx, setGfx, onPlane, onClose, onLeave, onForget }: { ctl: Ctl; gfx: Gfx; setGfx: (g: Gfx) => void; onPlane: (k: PlaneKind, livery: string) => void; onClose: () => void; onLeave: () => void; onForget: () => void }) {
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
        <h3>Our sky · {m?.code}</h3>
        <div className="sk-row">
          <button
            className="sk-btn"
            onClick={async () => {
              const r = await shareSky(m!.code, m!.names);
              setMsg(r === "copied" ? "Link copied. Send it to your partner" : r === "shared" ? "Shared" : "Couldn't share. The code is " + m!.code);
            }}
          >
            Share our sky
          </button>
          <span className="sk-code">{m?.code}</span>
        </div>
        {msg && <p className="sk-muted">{msg}</p>}

        <h4>My plane</h4>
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
              {t.icon} {t.name}
            </button>
          ))}
        </div>
        <h4>Weather (both of you)</h4>
        <div className="sk-seg">
          {WXS.map((t) => (
            <button key={t.id} className={(m?.wx ?? "live") === t.id ? "on" : ""} onClick={() => void ctl.link.meta_({ wx: t.id }).then(() => bump((x) => x + 1))}>
              {t.icon} {t.name}
            </button>
          ))}
        </div>

        <h4>Graphics</h4>
        <div className="sk-seg">
          {(Object.keys(GFX_META) as Gfx[]).map((g) => (
            <button key={g} className={gfx === g ? "on" : ""} onClick={() => setGfx(g)}>
              {GFX_META[g].icon} {GFX_META[g].name}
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
          🔊 Sound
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
            🛬 Back to the runway
          </button>
          <button className="sk-btn ghost" onClick={() => (ctl.respawn("air"), onClose())}>
            ☁️ Into the sky
          </button>
        </div>

        <h4>Names</h4>
        <div className="sk-row">
          <input value={names[0]} maxLength={20} onChange={(e) => setNames([e.target.value, names[1]])} aria-label="First name" />
          <span>❤</span>
          <input value={names[1]} maxLength={20} onChange={(e) => setNames([names[0], e.target.value])} aria-label="Second name" />
          <button className="sk-btn ghost" onClick={() => void ctl.link.meta_({ names }).then(() => setMsg("Names saved"))}>
            Save
          </button>
        </div>

        <h4>Keys</h4>
        <p className="sk-muted sk-keys">
          W/S or ↑/↓ climb/dive · A/D or ←/→ bank · Q/E rudder · Shift/R more power · Ctrl/F less · B brakes · C camera · Space love · G wave · K kiss · T message · L lantern · X fireworks · H trail · P photo · V voice. Game controllers work too.
        </p>
        <div className="sk-row">
          <button className="sk-btn ghost" onClick={onLeave}>
            🏠 Home
          </button>
          <button className="sk-btn ghost" onClick={onForget}>
            Leave this sky
          </button>
        </div>
        <button className="sk-btn" onClick={onClose}>
          Back to flying
        </button>
        <p className="sk-muted">
          Plane and tree models: Sketchfab artists (CC-BY), ground textures: Poly Haven (CC0). <a href="/credits/">Credits</a>
        </p>
      </div>
    </div>
  );
}

