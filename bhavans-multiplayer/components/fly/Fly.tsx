"use client";
/*
 * Sky for Two: the flight page. Opens your saved sky (or joins one from a shared link), builds Sky Island,
 * connects the two planes, and keeps the sky, weather, festivals and news live.
 */
import { useProgress } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { normCode, validCode, type PlaneKind, type Profile, type RoomMeta, type Seat } from "@/lib/couple/types";
import { loadGfx, saveGfx, type Gfx } from "@/components/roam/PostFX";
import { Particles, releaseLantern, rocket } from "./Effects";
import { PLANES } from "./flight";
import { Ctl, Game } from "./Game";
import { Railway } from "./Rail";
import { Zoo, zooLawn } from "./Zoo";
import { Hud, LIVERIES, shareSky } from "./Hud";
import { ArrowRight, CarFront, Cloud, Keyboard, PlaneTakeoff, Share2, Smartphone, TrainFront } from "lucide-react";
import { HeartMark, Ico } from "./ui";
import { bindKeys, loadPrefs } from "./input";
import { Ocean, Terrain } from "./Land";
import { Balloons, BannerPlane, Birds, Boats, Clouds, Precip } from "./Life";
import { CALM, fetchNews, fetchWeather, festivalInfo, wxKind, type FestivalInfo, type News, type Weather } from "./live";
import { api, forgetRoom, lastRoom, saveRoom, savedRooms, type Saved } from "./net";
import { Airport, Harbour, Lighthouse, Town } from "./Places";
import { celestial, guessLoc, localHour, palette } from "./sky";
import { SkySystem } from "./Sky";
import { S } from "./state";
import { Forest } from "./Trees";
import { GroundCover } from "./Flora";
import { TOWN, groundAt, grid, type Grid } from "./world";
import "./fly.css";

const MOBILE = typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || innerWidth < 760);

export function FlyPage() {
  const [phase, setPhase] = useState<"boot" | "join" | "play">("boot");
  const [room, setRoom] = useState<Saved | null>(null);
  const [code, setCode] = useState("");
  useEffect(() => {
    const c = normCode(new URLSearchParams(location.search).get("c") || "");
    const saved = c ? savedRooms()[c] : lastRoom();
    if (saved) {
      setRoom(saved);
      setPhase("play");
      history.replaceState(null, "", `/fly/?c=${saved.code}${location.search.includes("debug") ? location.search.replace(/^\?/, "&").replace(/&c=[^&]*/, "") : ""}`);
    } else if (validCode(c)) {
      setCode(c);
      setPhase("join");
    } else location.replace("/");
  }, []);
  if (phase === "boot") return <div className="sk-page sk-center"><div className="sk-spinner" /></div>;
  if (phase === "join")
    return (
      <JoinCard
        code={code}
        onJoined={(r) => {
          setRoom(r);
          setPhase("play");
        }}
      />
    );
  return <SkyForTwo room={room!} />;
}

function JoinCard({ code, onJoined }: { code: string; onJoined: (r: Saved) => void }) {
  const [info, setInfo] = useState<{ names: [string, string]; place: string; online: { a: boolean; b: boolean }; taken: { b: boolean } } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void api<{ names: [string, string]; place: string; online: { a: boolean; b: boolean }; taken: { b: boolean } }>({ act: "peek", code }).then((r) => (r.ok ? setInfo(r) : setErr(r.err === "no-room" ? "That sky doesn't exist (or expired). Check the code." : "Couldn't reach the sky. Check your connection.")));
  }, [code]);
  const join = async (seat?: Seat) => {
    setBusy(true);
    const r = await api<{ code: string; seat: Seat; token: string; meta: RoomMeta }>({ act: "join", code, seat });
    setBusy(false);
    if (!r.ok) return setErr(r.err === "full" ? "Both of you are already flying in this sky on other devices." : "Couldn't join. Try again.");
    const saved: Saved = { code: r.code, token: r.token, seat: r.seat, names: r.meta.names };
    saveRoom(saved);
    history.replaceState(null, "", `/fly/?c=${r.code}`);
    onJoined(saved);
  };
  return (
    <div className="sk-page sk-center sk-dawn">
      <div className="sk-card sk-join">
        <SkyMark />
        {info ? (
          <>
            <h2 className="sk-serif">
              {info.names[0]} <HeartMark size={20} /> {info.names[1]}
            </h2>
            <p className="sk-muted">Sky for Two · code {code}</p>
            <button className="sk-btn big" disabled={busy} onClick={() => join(info.taken.b ? undefined : "b")}>
              {busy ? "Joining…" : `Join as ${info.taken.b && info.online.b ? info.names[0] : info.names[1]}`}
            </button>
            {info.taken.b && (
              <div className="sk-row">
                <button className="sk-btn ghost" disabled={busy} onClick={() => join("a")}>
                  I&apos;m {info.names[0]}
                </button>
                <button className="sk-btn ghost" disabled={busy} onClick={() => join("b")}>
                  I&apos;m {info.names[1]}
                </button>
              </div>
            )}
          </>
        ) : !err ? (
          <div className="sk-spinner" />
        ) : null}
        {err && <p className="sk-err">{err}</p>}
        <a className="sk-link" href="/">
          Make our own sky instead
        </a>
      </div>
    </div>
  );
}

function loadProfile(code: string, seat: Seat, name: string): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(`sky2:me:${code}`) || "null") as Partial<Profile> | null;
    if (p?.plane && p.plane in PLANES) return { name, plane: p.plane, livery: p.livery && /^#[0-9a-f]{6}$/i.test(p.livery) ? p.livery : LIVERIES[0] };
  } catch {}
  return seat === "a" ? { name, plane: "piper", livery: "#3a86ff" } : { name, plane: "cessna", livery: "#ff5fa2" };
}

function SkyForTwo({ room }: { room: Saved }) {
  const [g, setG] = useState<Grid | null>(null);
  const [gfx, setGfxState] = useState<Gfx>(() => loadGfx(MOBILE));
  useEffect(() => {
    S.mobile = MOBILE;
    loadPrefs();
    // let the loading screen paint, then build the island
    const t = setTimeout(() => setG(grid(gfx === "fast" ? 224 : MOBILE ? 256 : gfx === "ultra" ? 384 : 320)), 60);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setGfx = (x: Gfx) => {
    saveGfx(x);
    setGfxState(x);
  };
  if (!g) return <Loading text="Building Sky Island…" />;
  return <Flight room={room} g={g} gfx={gfx} setGfx={setGfx} />;
}

/** The brand mark: two planes' contrails crossing into a heart. */
function SkyMark() {
  return (
    <svg className="sk-mark" viewBox="0 0 64 64" width="56" height="56" aria-hidden>
      <defs>
        <linearGradient id="skm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffd3e2" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" />
      <path d="M32 47c-9-6.5-15-12-15-18.5A7.5 7.5 0 0 1 32 24a7.5 7.5 0 0 1 15 4.5C47 35 41 40.5 32 47Z" fill="none" stroke="url(#skm)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 40c6-2 11-6 15-12M52 40c-6-2-11-6-15-12" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" strokeDasharray="2 3" strokeLinecap="round" />
    </svg>
  );
}

function Loading({ text, progress }: { text: string; progress?: number }) {
  return (
    <div className="sk-loading sk-dawn">
      <SkyMark />
      <h2 className="sk-serif">Sky for Two</h2>
      <p>{text}</p>
      <div className="sk-bar">
        <em style={{ width: `${Math.round(progress ?? 8)}%` }} />
      </div>
    </div>
  );
}

function Flight({ room, g, gfx, setGfx }: { room: Saved; g: Grid; gfx: Gfx; setGfx: (g: Gfx) => void }) {
  const seatIdx = room.seat === "a" ? 0 : 1;
  const ctl = useMemo(() => new Ctl(room.token, room.seat, loadProfile(room.code, room.seat, room.names[seatIdx]), g), [room, g, seatIdx]);
  const [profileKey, setProfileKey] = useState(ctl.profile.plane + ctl.profile.livery);
  const [envKey, setEnvKey] = useState("");
  const [night, setNight] = useState(false);
  const [cover, setCover] = useState(0.3);
  const [news, setNews] = useState<News[]>([]);
  const [fest, setFest] = useState<FestivalInfo>({ now: [], next: [] });
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const { progress, active } = useProgress();

  useEffect(() => {
    ctl.link.start();
    const unbind = bindKeys(() => {});
    return () => {
      ctl.link.stop();
      ctl.sound.stop();
      unbind();
    };
  }, [ctl]);
  // names come from the sky once it answers
  useEffect(() => {
    const id = setInterval(() => {
      const m = ctl.link.meta;
      if (m && ctl.profile.name !== m.names[seatIdx]) ctl.profile = { ...ctl.profile, name: m.names[seatIdx] };
    }, 1000);
    return () => clearInterval(id);
  }, [ctl, seatIdx]);

  // the live sky: real sun and moon every second, real weather every 10 minutes
  useEffect(() => {
    let wx: Weather | null = null;
    let wxLoc = "";
    const apply = () => {
      const meta = ctl.link.meta;
      const loc = meta?.loc ?? guessLoc();
      const key = `${loc.lat.toFixed(1)},${loc.lon.toFixed(1)}`;
      if (key !== wxLoc) {
        wxLoc = key;
        void fetchWeather(loc).then((w) => {
          wx = w;
          apply();
        });
      }
      const w = wx ?? CALM;
      const mode = meta?.wx ?? "live";
      const kind = wxKind(w.code);
      let cloud = w.cloud;
      let rain = 0;
      let snow = 0;
      let storm = 0;
      let murk = 0;
      let kmh = w.wind;
      let dir = w.windDir;
      if (mode === "live") {
        rain = kind === "rain" ? Math.min(1, 0.45 + w.rain * 0.25) : kind === "drizzle" ? 0.25 : kind === "storm" ? 1 : 0;
        snow = kind === "snow" ? 0.85 : 0;
        storm = kind === "storm" ? 1 : 0;
        murk = kind === "fog" ? 0.85 : 0;
      } else {
        cloud = { clear: 0.06, cloudy: 0.9, rain: 0.92, snow: 0.9, storm: 1 }[mode];
        rain = mode === "rain" ? 0.8 : mode === "storm" ? 1 : 0;
        snow = mode === "snow" ? 0.9 : 0;
        storm = mode === "storm" ? 1 : 0;
        kmh = mode === "storm" ? 48 : mode === "clear" ? 9 : 17;
        dir = 250;
      }
      S.cloud = cloud;
      S.rain = rain;
      S.snow = snow;
      S.storm = storm;
      S.murk = murk;
      S.windKmh = kmh;
      const ms = (kmh / 3.6) * 0.6;
      const r = (dir * Math.PI) / 180;
      S.wind.set(-Math.sin(r) * ms, 0, Math.cos(r) * ms);
      S.wx = w;
      S.cel = celestial(Date.now(), loc, meta?.time ?? "live");
      S.pal = palette(S.cel.sunAlt, cloud, Math.max(rain, storm * 0.8), murk);
      S.night = S.pal.night;
      setEnvKey(`${Math.round(S.cel.sunAlt / 2)}|${Math.round(cloud * 5)}|${Math.round(rain * 3)}|${meta?.time}`);
      setNight(S.pal.night > 0.5);
      setCover(Math.round(cloud * 10) / 10);
      setFest(festivalInfo(loc.country));
    };
    apply();
    const id = setInterval(apply, 1000);
    const wid = setInterval(() => (wxLoc = ""), 10 * 60_000);
    return () => (clearInterval(id), clearInterval(wid));
  }, [ctl]);

  useEffect(() => {
    const load = () => void fetchNews().then(setNews);
    load();
    const id = setInterval(load, 10 * 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!active && progress >= 100) {
      const t = setTimeout(() => setReady(true), 400);
      return () => clearTimeout(t);
    }
  }, [active, progress]);
  // never get stuck behind the loading screen (a slow model can finish in the background)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 25_000);
    return () => clearTimeout(t);
  }, []);

  const onPlane = useCallback(
    (k: PlaneKind, livery: string) => {
      ctl.setPlane(k, livery);
      try {
        localStorage.setItem(`sky2:me:${room.code}`, JSON.stringify({ plane: k, livery }));
      } catch {}
      setProfileKey(k + livery);
    },
    [ctl, room.code]
  );
  const takeOff = (where: "runway" | "air" | "car" | "train") => {
    ctl.sound.start();
    ctl.started = true;
    if (where === "air") ctl.respawn("air");
    if (where === "car" || where === "train") ctl.setMode(where);
    setStarted(true);
    if (where === "runway" || where === "air") ctl.toast("💗", "Fly through the glowing heart rings. Together they count triple");
    if (MOBILE) {
      try {
        void document.documentElement.requestFullscreen?.().then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {}));
      } catch {}
    }
  };
  const home = () => {
    ctl.link.stop();
    location.href = "/";
  };
  const forget = () => {
    if (!confirm("Leave this sky on this device? You can join again with the code.")) return;
    forgetRoom(room.code);
    home();
  };

  const dpr: [number, number] = gfx === "fast" ? [1, 1] : gfx === "high" ? [1, MOBILE ? 1.35 : 1.5] : [1, MOBILE ? 1.75 : 2];
  const shadows = gfx !== "fast";
  const head = news[0]?.title ?? "Sky for Two · fly together";

  return (
    <div className="sk-page">
      <div className="sk-canvas">
        <Canvas
          dpr={dpr}
          shadows={shadows ? { type: THREE.PCFSoftShadowMap } : false}
          gl={{ antialias: false, logarithmicDepthBuffer: true, powerPreference: "high-performance", stencil: false }}
          camera={{ fov: 60, near: 0.5, far: 60000 }}
          onCreated={(st) => {
            st.gl.toneMapping = THREE.ACESFilmicToneMapping;
            st.gl.toneMappingExposure = 1;
            if (location.search.includes("debug")) (window as unknown as { __sky2: unknown }).__sky2 = { st, S, ctl };
          }}
        >
          <SkySystem shadows={shadows} envKey={envKey} />
          <Terrain g={g} hq={!(MOBILE || gfx === "fast")} />
          <Ocean g={g} />
          <Forest g={g} mobile={MOBILE || gfx === "fast"} />
          <Suspense fallback={null}>
            <GroundCover g={g} mobile={MOBILE || gfx === "fast"} lawn={zooLawn} />
          </Suspense>
          <Suspense fallback={null}>
            <Town g={g} />
          </Suspense>
          <Airport />
          <Lighthouse g={g} />
          <Harbour />
          <Clouds cover={cover} mobile={MOBILE || gfx === "fast"} />
          <Precip mobile={MOBILE} />
          <Boats />
          <Birds />
          <Balloons />
          <BannerPlane headline={head} />
          <Particles />
          <Railway lite={MOBILE || gfx === "fast"} />
          <Zoo mobile={MOBILE || gfx === "fast"} />
          <Game ctl={ctl} key={profileKey} />
          <Festivities fest={fest} g={g} ctl={ctl} />
          <Lens gfx={gfx} night={night} />
        </Canvas>
      </div>
      {ready && <Hud ctl={ctl} news={news} fest={fest} gfx={gfx} setGfx={setGfx} onPlane={onPlane} onLeave={home} onForget={forget} />}
      {ready && !started && <Preflight ctl={ctl} room={room} onPlane={onPlane} onGo={takeOff} />}
      {!ready && <Loading text={progress < 100 ? "Fuelling the planes and planting the forests…" : "Clearing for take-off…"} progress={Math.max(10, progress)} />}
    </div>
  );
}

/**
 * The camera's lens: ambient occlusion (desktop), glow on lights, filmic colour and a soft vignette (or plain and fast).
 * Edges are smoothed with real multisampling on desktop Ultra; a screen-space AA pass (FXAA/SMAA) is
 * deliberately not used: it reads the HDR image before tone mapping and draws contour lines across the sky.
 */
function Lens({ gfx, night }: { gfx: Gfx; night: boolean }) {
  if (gfx === "fast") return <PlainRender />;
  return (
    <EffectComposer multisampling={gfx === "ultra" && !MOBILE ? 4 : 0} key={gfx}>
      {/* contact shadows where things meet: under cars and trees, in doorways, between buildings */}
      {!MOBILE ? <N8AO aoRadius={4} distanceFalloff={1.2} intensity={2.2} quality={gfx === "ultra" ? "medium" : "performance"} halfRes={gfx !== "ultra"} /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={night ? 0.8 : 1.5} luminanceSmoothing={0.3} intensity={night ? 0.95 : 0.42} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.38} />
    </EffectComposer>
  );
}
function PlainRender() {
  useFrame(({ gl, scene, camera }) => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.render(scene, camera);
  }, 1);
  return null;
}

/** Festival nights: fireworks over the town, lanterns rising, and a midnight show on New Year's Eve. */
function Festivities({ fest, g, ctl }: { fest: FestivalInfo; g: Grid; ctl: Ctl }) {
  const deco = useMemo(() => new Set(fest.now.flatMap((f) => f.deco)), [fest]);
  const next = useRef({ fw: 0, lantern: 0 });
  useFrame(() => {
    if ((S.pal?.night ?? 0) < 0.55) return;
    const t = S.time;
    const tz = ctl.link.meta?.loc.tz ?? "Asia/Kolkata";
    const h = localHour(Date.now(), tz);
    const nye = deco.has("fireworks") && fest.now.some((f) => f.id.startsWith("ny")) && (h > 23.5 || h < 0.75);
    if ((deco.has("fireworks") || nye) && t > next.current.fw) {
      next.current.fw = t + (nye ? 0.6 : 2.4) + Math.random() * 2;
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * TOWN.r * 0.6;
      const x = TOWN.x + Math.cos(a) * d;
      const z = TOWN.z + Math.sin(a) * d + 500;
      rocket(new THREE.Vector3(x, Math.max(groundAt(g, x, z), 0), z), 180 + Math.random() * 160, Math.random() < 0.2);
      if (ctl.me.p.distanceTo(_v.set(x, 200, z)) < 3000) setTimeout(() => ctl.sound.boom(0.35), 1100);
    }
    if ((deco.has("lanterns") || deco.has("diyas")) && t > next.current.lantern) {
      next.current.lantern = t + 4 + Math.random() * 5;
      const a = Math.random() * Math.PI * 2;
      const x = TOWN.x + Math.cos(a) * Math.random() * TOWN.r;
      const z = TOWN.z + Math.sin(a) * Math.random() * TOWN.r;
      releaseLantern(_v.set(x, Math.max(groundAt(g, x, z), 0) + 6, z), false);
    }
  });
  return null;
}
const _v = new THREE.Vector3();

function Preflight({ ctl, room, onPlane, onGo }: { ctl: Ctl; room: Saved; onPlane: (k: PlaneKind, l: string) => void; onGo: (w: "runway" | "air" | "car" | "train") => void }) {
  const [, bump] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const id = setInterval(() => bump((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const m = ctl.link.meta;
  const names = m?.names ?? room.names;
  const partner = ctl.partnerName;
  const here = S.partnerOn || (!!ctl.link.partner && Date.now() - ctl.link.partnerSeen < 15000);
  const p = ctl.profile;
  return (
    <div className="sk-pre">
      <div className="sk-card">
        <p className="sk-kicker">
          {names[0]} <HeartMark size={11} /> {names[1]} <span className="sk-amp">·</span> Sky for Two
        </p>
        <h2 className="sk-serif">Ready for take-off, {p.name}?</h2>
        <p className={`sk-status ${here ? "on" : ""}`}>
          <i className={`sk-dot ${here ? "direct" : "waiting"}`} /> {S.partnerOn ? `${partner} is already flying. Start in the sky to join them` : here ? `${partner} is here` : `${partner} isn't here yet`}
        </p>
        {!here && (
          <div className="sk-share">
            <span>Send {partner} our code</span>
            <b className="sk-code">{room.code}</b>
            <button
              className="sk-btn ghost"
              onClick={async () => {
                const r = await shareSky(room.code, names);
                setMsg(r === "copied" ? "Link copied!" : r === "shared" ? "Sent!" : "");
              }}
            >
              <Ico i={Share2} size={16} /> Share link
            </button>
            {msg && <small>{msg}</small>}
          </div>
        )}
        <div className="sk-planes">
          {(Object.keys(PLANES) as PlaneKind[]).map((k) => (
            <button key={k} className={p.plane === k ? "on" : ""} onClick={() => (onPlane(k, p.livery), bump((x) => x + 1))}>
              <b>{PLANES[k].name}</b>
              <small>{PLANES[k].blurb}</small>
            </button>
          ))}
        </div>
        <div className="sk-swatches">
          {LIVERIES.map((c) => (
            <button key={c} style={{ background: c }} className={p.livery === c ? "on" : ""} onClick={() => (onPlane(p.plane, c), bump((x) => x + 1))} aria-label={`Colour ${c}`} />
          ))}
        </div>
        <div className="sk-row">
          <button className="sk-btn big" onClick={() => onGo(S.partnerOn ? "air" : "runway")}>
            {S.partnerOn ? (
              <>
                <Ico i={Cloud} /> Fly to {partner} <Ico i={ArrowRight} size={16} />
              </>
            ) : (
              <>
                <Ico i={PlaneTakeoff} /> Take off
              </>
            )}
          </button>
          <button className="sk-btn ghost" onClick={() => onGo(S.partnerOn ? "runway" : "air")}>
            {S.partnerOn ? (
              <>
                <Ico i={PlaneTakeoff} /> From the runway
              </>
            ) : (
              <>
                <Ico i={Cloud} /> Start in the sky
              </>
            )}
          </button>
        </div>
        <div className="sk-row">
          <button className="sk-btn ghost" onClick={() => onGo("car")}>
            <Ico i={CarFront} /> Drive a car
          </button>
          <button className="sk-btn ghost" onClick={() => onGo("train")}>
            <Ico i={TrainFront} /> Ride the train
          </button>
        </div>
        <p className="sk-muted sk-keys">
          <Ico i={MOBILE ? Smartphone : Keyboard} size={15} />
          <span>{MOBILE ? "Left thumb: steer (up to climb). Right thumb: power. Push power to full, roll down the runway, then pull up gently. Switch to a car or the train any time from the bar at the bottom." : "Shift for power, then W / ↑ to lift off. A / D to bank and turn. 1 fly · 2 drive · 3 train. C changes camera, Esc for settings."}</span>
        </p>
      </div>
    </div>
  );
}
