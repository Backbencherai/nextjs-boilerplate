"use client";
/*
 * Sky for Two: the front page. Made for Adarsh and Dewanshi; any couple can make their own sky,
 * share the code or link, and fly together. The background is the real sky right now.
 */
import { ArrowRight, CalendarHeart, Clock, CloudSun, Download, Heart, MapPin, Moon, Newspaper, Plane, PlaneTakeoff, Share2, Smartphone, Sparkles, Sun, Sunrise, Users, Wind, type LucideIcon } from "lucide-react";
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import { normCode, validCode, type Loc, type RoomMeta, type Seat } from "@/lib/couple/types";
import { CALM, compass, fetchNews, fetchWeather, festivalInfo, wxKind, type FestivalInfo, type News, type Weather } from "./live";
import { api, forgetRoom, lastRoom, saveRoom, savedRooms, shareSky, shareUrl, type Saved } from "./net";
import { celestial, clockAt, guessLoc, moonName, palette } from "./sky";
import { HeartMark, Ico, WX_ICON } from "./ui";
import "./fly.css";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function Landing() {
  const [loc, setLoc] = useState<Loc | null>(null);
  const [rooms, setRooms] = useState<Saved[]>([]);
  const [tab, setTab] = useState<"make" | "join">("make");
  const [made, setMade] = useState<Saved | null>(null);
  useEffect(() => {
    setLoc(guessLoc());
    setRooms(Object.values(savedRooms()));
    const q = new URLSearchParams(location.search);
    const c = normCode(q.get("c") || "");
    if (validCode(c)) location.replace(`/fly/?c=${c}`);
    // opened from the installed app's icon: straight back into your sky
    else if (q.get("source") === "app" && lastRoom()) location.replace(`/fly/?c=${lastRoom()!.code}`);
  }, []);

  return (
    <div className="sk-land">
      <LiveSky loc={loc} />
      <main className="sk-land-main">
        <header className="sk-land-top">
          <div className="sk-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon-192.png" alt="" />
            Sky for Two
          </div>
          <InstallButton />
        </header>

        <section className="sk-hero">
          <div>
            <p className="sk-kicker">A live sky for the two of you</p>
            <h1>
              Adarsh <HeartMark /> Dewanshi
            </h1>
            <p className="sk-lede">
              Two planes, one sky. Take off from the same runway, fly wing to wing over forests, beaches, a little town and the sea, chase heart rings, light lanterns and watch the real sunset and moon rise
              together, from anywhere.
            </p>
            {loc && <LiveStrip loc={loc} />}
          </div>

          <div className="sk-card">
            {made ? (
              <Made room={made} />
            ) : (
              <>
                {rooms.length > 0 && (
                  <>
                    <h3>Our skies</h3>
                    <div className="sk-skies">
                      {rooms.map((r) => (
                        <a key={r.code} className="sk-sky-item" href={`/fly/?c=${r.code}`}>
                          <span>
                            <Ico i={Plane} size={18} />
                          </span>
                          <span>
                            <b>
                              {r.names[0]} <HeartMark size={12} /> {r.names[1]}
                            </b>
                            <small>
                              Code {r.code} · you fly as {r.names[r.seat === "a" ? 0 : 1]}
                            </small>
                          </span>
                          <span>
                            Fly <Ico i={ArrowRight} size={15} />
                          </span>
                        </a>
                      ))}
                    </div>
                  </>
                )}
                <div className="sk-tabs">
                  <button className={tab === "make" ? "on" : ""} onClick={() => setTab("make")}>
                    Make our sky
                  </button>
                  <button className={tab === "join" ? "on" : ""} onClick={() => setTab("join")}>
                    I have a code
                  </button>
                </div>
                {tab === "make" ? <MakeSky loc={loc} onMade={(r) => (setMade(r), setRooms(Object.values(savedRooms())))} /> : <JoinSky />}
              </>
            )}
          </div>
        </section>

        <section>
          <h2 className="sk-section-title">Everything, together</h2>
          <p className="sk-muted" style={{ margin: "0 0 18px", fontSize: 15 }}>
            Fly, drive or ride the train over one shared island, in the real sky above where you live.
          </p>
          <div className="sk-feats">
          {FEATS.map((f) => (
            <div className="sk-feat" key={f.t}>
              <span>
                <Ico i={f.i} size={19} />
              </span>
              <b>{f.t}</b>
              <p>{f.d}</p>
            </div>
          ))}
          </div>
        </section>

        <footer className="sk-foot">
          <span>
            Made with <HeartMark size={11} /> for Adarsh &amp; Dewanshi. Any couple can make their own sky.
          </span>
          <a href="/nation/">Bhavan&apos;s Multiplayer (nation game)</a>
          <a href="/credits/">Credits</a>
          {rooms.length > 0 && (
            <button
              className="sk-link"
              style={{ background: "none", border: 0, padding: 0 }}
              onClick={() => {
                if (!confirm("Forget every sky saved on this device? You can join again with the codes.")) return;
                for (const r of rooms) forgetRoom(r.code);
                setRooms([]);
              }}
            >
              Forget skies on this device
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}

const FEATS: { i: LucideIcon; t: string; d: string }[] = [
  { i: Users, t: "Fly together, live", d: "See each other's plane in real time, wing to wing. A direct link between your two phones, with a server fallback so it always works." },
  { i: Heart, t: "Heart rings & love", d: "14 glowing rings around the island. Fly through one together and it counts triple. Send hearts, waves, kisses and little messages mid-air." },
  { i: Sunrise, t: "The real sky", d: "The sun and moon sit exactly where they are right now where you live, with the real moon phase, stars and Milky Way at night." },
  { i: CloudSun, t: "Live weather & wind", d: "Real clouds, rain, snow, fog and wind from your city's weather. The trees sway, the windsock turns and the sea gets choppy." },
  { i: Sparkles, t: "Festivals & news", d: "Diwali diyas and lanterns, New Year fireworks and more on the real dates, plus live headlines on a banner plane and in the sky." },
  { i: Smartphone, t: "Install it", d: "Add it to your home screen and it opens full screen like an app. Works on phones, tablets and computers, with touch, keyboard or a controller." },
];

function MakeSky({ loc, onMade }: { loc: Loc | null; onMade: (r: Saved) => void }) {
  const [a, setA] = useState("Adarsh");
  const [b, setB] = useState("Dewanshi");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const make = async () => {
    setBusy(true);
    setErr("");
    const r = await api<{ code: string; seat: Seat; token: string; meta: RoomMeta }>({ act: "create", name: a, partner: b, loc: loc ?? guessLoc() });
    setBusy(false);
    if (!r.ok) return setErr(r.err === "offline" ? "You seem to be offline. Connect and try again." : "Couldn't make the sky right now. Try again in a moment.");
    const saved: Saved = { code: r.code, token: r.token, seat: r.seat, names: r.meta.names };
    saveRoom(saved);
    onMade(saved);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void make();
      }}
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
    >
      <label className="sk-field">
        Your names
        <span className="sk-names">
          <input value={a} maxLength={20} onChange={(e) => setA(e.target.value)} aria-label="Your name" placeholder="You" />
          <span>
            <HeartMark size={16} />
          </span>
          <input value={b} maxLength={20} onChange={(e) => setB(e.target.value)} aria-label="Your partner's name" placeholder="Your partner" />
        </span>
      </label>
      {loc && (
        <p className="sk-muted" style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
          <Ico i={MapPin} size={14} style={{ marginTop: 2 }} />
          <span>
          Sky over {loc.place}
          {loc.country ? `, ${loc.country}` : ""}: real sun, moon, weather and festivals from there.
          </span>
        </p>
      )}
      <button className="sk-btn big" disabled={busy || !a.trim() || !b.trim()}>
        {busy ? (
          "Making your sky…"
        ) : (
          <>
            <Ico i={Plane} size={18} /> Make our sky
          </>
        )}
      </button>
      {err && <p className="sk-err">{err}</p>}
      <p className="sk-muted">You&apos;ll get a 6-letter code and a link. Send it to your partner and they join your sky.</p>
    </form>
  );
}

function JoinSky() {
  const [code, setCode] = useState("");
  const ok = validCode(code);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) location.href = `/fly/?c=${code}`;
      }}
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
    >
      <label className="sk-field">
        The code your partner sent
        <input className="sk-code-in" value={code} onChange={(e) => setCode(normCode(e.target.value))} placeholder="ABC234" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      </label>
      <button className="sk-btn big" disabled={!ok}>
        Join their sky <Ico i={ArrowRight} size={17} />
      </button>
      <p className="sk-muted">Or just open the link they sent you.</p>
    </form>
  );
}

function Made({ room }: { room: Saved }) {
  const [msg, setMsg] = useState("");
  const url = shareUrl(room.code);
  const qr = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }, [url]);
  return (
    <>
      <p className="sk-kicker">Your sky is ready</p>
      <h3 className="sk-serif" style={{ fontSize: 30, display: "flex", alignItems: "center", gap: 8 }}>
        {room.names[0]} <HeartMark size={18} /> {room.names[1]}
      </h3>
      <p className="sk-muted">Send this to {room.names[1]}. They open the link (or type the code) and land in your sky.</p>
      <div className="sk-qr">
        <span dangerouslySetInnerHTML={{ __html: qr }} style={{ display: "contents" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="sk-code">{room.code}</span>
          <button
            className="sk-btn ghost"
            onClick={async () => {
              const r = await shareSky(room.code, room.names);
              setMsg(r === "copied" ? "Link copied!" : r === "shared" ? "Sent!" : `Code: ${room.code}`);
            }}
          >
            <Ico i={Share2} size={16} /> Share link
          </button>
          {msg && <small className="sk-muted">{msg}</small>}
        </div>
      </div>
      <a className="sk-btn big" href={`/fly/?c=${room.code}`}>
        <Ico i={PlaneTakeoff} size={18} /> Take off now
      </a>
    </>
  );
}

function InstallButton() {
  const [can, setCan] = useState(false);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || !!(navigator as unknown as { standalone?: boolean }).standalone;
    setDone(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const w = window as unknown as { __bhvInstall?: BIP };
    if (w.__bhvInstall) setCan(true);
    const on = (e: Event) => {
      e.preventDefault();
      w.__bhvInstall = e as BIP;
      setCan(true);
    };
    const flag = () => setCan(true);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("bhv-installable", flag);
    const inst = () => setDone(true);
    window.addEventListener("appinstalled", inst);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("bhv-installable", flag);
      window.removeEventListener("appinstalled", inst);
    };
  }, []);
  if (done) return null;
  const go = async () => {
    const w = window as unknown as { __bhvInstall?: BIP };
    if (w.__bhvInstall) {
      await w.__bhvInstall.prompt();
      const c = await w.__bhvInstall.userChoice.catch(() => ({ outcome: "" }));
      if (c.outcome === "accepted") setDone(true);
      w.__bhvInstall = undefined;
      setCan(false);
    } else setHint(true);
  };
  return (
    <>
      <button className="sk-btn ghost" onClick={go}>
        <Ico i={Download} size={16} /> {can ? "Install the game" : "Get the app"}
      </button>
      {hint && (
        <div className="sk-modal" style={{ position: "fixed" }} onClick={() => setHint(false)}>
          <div className="sk-card" onClick={(e) => e.stopPropagation()}>
            <h3>Install Sky for Two</h3>
            {ios ? (
              <p>
                In Safari, tap <b>Share</b> (the square with the arrow), then <b>Add to Home Screen</b>. It opens full screen like a normal app.
              </p>
            ) : (
              <p>
                In Chrome or Edge, open the browser menu <b>⋮</b> and choose <b>Install app</b> (or <b>Add to Home screen</b> on Android). On a computer there&apos;s also an install icon at the right of the address bar.
              </p>
            )}
            <p className="sk-muted">Installed, it opens straight into your sky, full screen, and loads faster next time.</p>
            <button className="sk-btn" onClick={() => setHint(false)}>
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Live chips: the local time, sun or moon, the real weather, today's festival and the top headline. */
function LiveStrip({ loc }: { loc: Loc }) {
  const [now, setNow] = useState(Date.now());
  const [wx, setWx] = useState<Weather | null>(null);
  const [news, setNews] = useState<News | null>(null);
  const [fest, setFest] = useState<FestivalInfo>({ now: [], next: [] });
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    void fetchWeather(loc).then(setWx);
    void fetchNews().then((n) => setNews(n[0] ?? null));
    setFest(festivalInfo(loc.country));
    return () => clearInterval(id);
  }, [loc]);
  const cel = celestial(now, loc, "live");
  const w = wx ?? CALM;
  const kind = wxKind(w.code);
  return (
    <div className="sk-live" style={{ marginTop: 18 }}>
      <span className="sk-chip">
        <Ico i={Clock} size={14} /> {clockAt(now, loc.tz)} in {loc.place}
      </span>
      <span className="sk-chip" title={moonName(cel.moonAge)}>
        {cel.sunAlt > 0 ? (
          <>
            <Ico i={Sun} size={14} /> Sun {Math.round(cel.sunAlt)}° up
          </>
        ) : (
          <>
            <Ico i={Moon} size={14} /> {moonName(cel.moonAge)}
          </>
        )}
      </span>
      {wx && (
        <span className="sk-chip">
          <Ico i={WX_ICON[kind]} size={14} /> {Math.round(w.temp)}°C <Ico i={Wind} size={14} style={{ marginLeft: 4 }} /> {Math.round(w.wind)} km/h {compass(w.windDir)}
          {!w.live && <span style={{ opacity: 0.6 }}>· offline</span>}
        </span>
      )}
      {fest.now.map((f) => (
        <span className="sk-chip fest" key={f.id}>
          <Ico i={CalendarHeart} size={14} /> {f.name} today
        </span>
      ))}
      {!fest.now.length && fest.next[0] && (
        <span className="sk-chip">
          <Ico i={CalendarHeart} size={14} /> {fest.next[0].name} in {fest.next[0].inDays} days
        </span>
      )}
      {news && (
        <a className="sk-chip" href={news.link || undefined} target="_blank" rel="noreferrer noopener" style={{ color: "inherit", textDecoration: "none", whiteSpace: "normal" }}>
          <Ico i={Newspaper} size={14} /> {news.title}
        </a>
      )}
    </div>
  );
}

/** The page background: the real sky colour right now, stars at night, and two little planes with a heart trail. */
function LiveSky({ loc }: { loc: Loc | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !loc) return;
    const ctx = cv.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let W = 0;
    let H = 0;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const resize = () => {
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener("resize", resize);
    const stars = Array.from({ length: 160 }, (_, i) => ({ x: (Math.sin(i * 91.7) * 0.5 + 0.5) % 1, y: ((Math.sin(i * 47.3) * 0.5 + 0.5) % 1) * 0.75, s: 0.5 + ((i * 7) % 5) * 0.3, p: i * 1.7 }));
    const hearts: { x: number; y: number; t: number }[] = [];
    let cel = celestial(Date.now(), loc, "live");
    let pal = palette(cel.sunAlt, 0.2, 0, 0);
    let lastCel = 0;
    const css = (c: { r: number; g: number; b: number }, k = 1) => `rgb(${Math.round(Math.min(1, c.r * k) * 255)},${Math.round(Math.min(1, c.g * k) * 255)},${Math.round(Math.min(1, c.b * k) * 255)})`;
    const plane = (x: number, y: number, s: number, col: string, tilt: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(s, s);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(10, -3, -14, -2);
      ctx.lineTo(-18, -8);
      ctx.lineTo(-20, -8);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-20, 2);
      ctx.lineTo(-14, 2);
      ctx.quadraticCurveTo(10, 3, 18, 0);
      ctx.fill();
      ctx.fillRect(-2, -1, 6, 14);
      ctx.fillRect(-2, -13, 6, 12);
      ctx.restore();
    };
    const draw = (ms: number) => {
      const t = ms / 1000;
      if (ms - lastCel > 30000) {
        lastCel = ms;
        cel = celestial(Date.now(), loc, "live");
        pal = palette(cel.sunAlt, 0.2, 0, 0);
      }
      // a slightly deeper, richer version of the 3D sky so the cards stay readable
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, css(pal.zenith, 0.7));
      g.addColorStop(0.65, css(pal.horizon, 0.8));
      g.addColorStop(1, css(pal.horizonSun, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(6,8,24,0.28)";
      ctx.fillRect(0, 0, W, H);
      if (pal.stars > 0.02) {
        for (const s of stars) {
          ctx.globalAlpha = pal.stars * (0.55 + 0.45 * Math.sin(t * 1.3 + s.p));
          ctx.fillStyle = "#fff";
          ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
        }
        ctx.globalAlpha = 1;
      }
      // the sun or moon low on the right
      const up = cel.sunAlt > -4;
      const lift = Math.max(-0.1, Math.min(0.55, (up ? cel.sunAlt : cel.moonAlt) / 60));
      // the hero text and the sign-up card fill the middle, so the sun or moon sits in the clear top-right corner
      const narrow = W < 640;
      const by = narrow ? H * (0.24 - lift * 0.14) : H * (0.2 - lift * 0.1);
      const bx = W * (narrow ? 0.84 : 0.92);
      const r = (up ? 34 : 22) * (narrow ? 0.6 : 1);
      const glow = ctx.createRadialGradient(bx, by, 0, bx, by, r * 5);
      glow.addColorStop(0, up ? "rgba(255,226,170,0.6)" : "rgba(220,230,255,0.35)");
      glow.addColorStop(1, "rgba(255,220,170,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(bx - r * 5, by - r * 5, r * 10, r * 10);
      ctx.fillStyle = up ? "#fff1cf" : "#eef2ff";
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      // two planes looping around each other, leaving hearts
      const speed = reduce ? 0 : 1;
      const cx = ((t * 38 * speed) % (W + 300)) - 150;
      const cy = H * 0.3 + Math.sin(t * 0.5) * 30;
      const ax = cx + Math.cos(t * 1.4) * 34;
      const ay = cy + Math.sin(t * 1.4) * 16;
      const bx2 = cx - Math.cos(t * 1.4) * 34;
      const by2 = cy - Math.sin(t * 1.4) * 16;
      if (!reduce && (hearts.length === 0 || t - hearts[hearts.length - 1].t > 0.25)) hearts.push({ x: cx - 30, y: cy, t });
      while (hearts.length && t - hearts[0].t > 6) hearts.shift();
      ctx.font = "14px system-ui";
      ctx.textAlign = "center";
      for (const h of hearts) {
        const age = t - h.t;
        ctx.globalAlpha = Math.max(0, 0.75 - age / 8);
        ctx.fillText("❤", h.x, h.y - age * 6);
      }
      ctx.globalAlpha = 1;
      plane(ax, ay, 0.9, "#cfe3ff", Math.cos(t * 1.4) * 0.12);
      plane(bx2, by2, 0.9, "#ffd1e4", -Math.cos(t * 1.4) * 0.12);
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
    };
  }, [loc]);
  return (
    <div className="sk-land-sky">
      <canvas ref={ref} />
    </div>
  );
}
