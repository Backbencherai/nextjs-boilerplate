"use client";
/**
 * Roam: an endless, chunky cartoon open world. Huge streets and towers, traffic, people, parks and a
 * monument in every city centre. You are a tiny president: walk, run, take a cab, bus or metro, ski,
 * ride a jet ski or a boat, in first-person, third-person or drone view.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sky as SkyDome, Stars } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import Link from "next/link";
import { useGame } from "@/lib/store";
import { Hero, type Anim } from "../three/Hero";
import { Monument, MONUMENT_RADIUS } from "./Monuments";
import { CELL, CHUNK, CHUNK_M, LOT, OCEAN_Z, ROAD, collide, genChunk, monumentFor, styleFor, type Box, type Chunk, type CityStyle } from "@/lib/roam/gen";
import { MODES, PLACES, searchPlaces, type Mode, type Place } from "@/lib/game/places";
import { LANDMARKS } from "@/lib/game/landmarks";
import * as E from "@/lib/game/engine";
import type { CharId } from "@/lib/game/rules";
import { rng, calamitiesBetween, hits } from "@/lib/game/world";
import { Animals } from "./Animals";
import { EMOTES, Others, usePresence } from "./Presence";
import { MissionTracker } from "../Missions";
import { DinoValley, FantasyKingdom, RIDE_NAME, parkUI, ride as parkRide, startRide } from "./ThemeParks";
import { bumpProgress } from "@/lib/progress";
import { Incidents, Soundscape, emergencyNumber, life, setMuted, sound, speak } from "./Life";
import { Prop, useParts } from "./props";
import { PH, RealModel, SF, SkyHDR, groundTex, useRealParts, type SkyKind } from "./Real";
import { Apartment, FURNITURE, ROOM } from "./Apartment";
import { GFX_META, PostFX, loadGfx, saveGfx, type Gfx } from "./PostFX";
import { buildingMat, groundMat } from "./Facade";
import { Flowers, Grass } from "./Grass";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Soft image-based lighting so paint, glass, water and leaves pick up real-looking reflections. */
function EnvLight({ intensity = 0.45 }: { intensity?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}
import { countries } from "@/lib/geo";
import { geoCentroid } from "d3-geo";
import codes from "@/lib/countryCodes.json";

/** Every country in the world as a place you can roam (its city sits at the country's centre). */
let allCountries: Place[] | null = null;
function countryPlaces(): Place[] {
  if (allCountries) return allCountries;
  const cc = codes as Record<string, { a2: string; name: string }>;
  const { byId } = countries();
  allCountries = Object.entries(cc).flatMap(([id, c]) => {
    const f = byId.get(id);
    if (!f) return [];
    const [lon, lat] = geoCentroid(f);
    return [{ id: "cc:" + id, name: c.name, country: c.name, lat, lon, kind: "city" as const, icon: "🗺️" }];
  });
  return allCountries;
}
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Festive, LightShow, Ocean, Throwables, npcPos, score, throwBall } from "./Festive";
import { FESTIVALS, decoOf, festivalsNow, type Festival } from "@/lib/game/festivals";
import { Weather, addWind, seasonAt, skyLook, snowy, SEASON_META, SKY_META, type Season, type Sky as WSky } from "./Weather";

/** Phones and small tablets get a lighter world: fewer blocks, people and cars, smaller shadows. */
const MOBILE = typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 760);
const input = { x: 0, y: 0, look: { dx: 0, dy: 0 }, keys: new Set<string>(), lift: false, zoom: 1, emote: { anim: "" as Anim | "", until: 0 } };

/* Camera gestures: drag (mouse or finger) to orbit, pinch or wheel to zoom. Works on iPhone, where movementX is 0. */
const ptrs = new Map<number, { x: number; y: number }>();
let pinch = 0;
function gestureHandlers() {
  return {
    onPointerDown: (e: React.PointerEvent) => {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const last = ptrs.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) input.zoom = Math.max(0.45, Math.min(3, input.zoom * (pinch / d)));
        pinch = d;
        return;
      }
      input.look.dx += dx;
      input.look.dy += dy;
    },
    onPointerUp: (e: React.PointerEvent) => {
      ptrs.delete(e.pointerId);
      pinch = 0;
    },
    onPointerCancel: (e: React.PointerEvent) => {
      ptrs.delete(e.pointerId);
      pinch = 0;
    },
    onWheel: (e: React.WheelEvent) => {
      input.zoom = Math.max(0.45, Math.min(3, input.zoom * (e.deltaY > 0 ? 1.1 : 0.9)));
    },
  };
}
type View = "third" | "first" | "drone";
const RIDES = ["cab", "bus", "ski", "jetski", "boat"] as const;
const isRide = (m: Mode): m is (typeof RIDES)[number] => (RIDES as readonly string[]).includes(m);
const MAIN: Mode[] = ["walk", "run", "cab", "bus", "metro"];
const FUN: Mode[] = ["ski", "jetski", "boat", "cruise"];
type Tel = { x: number; z: number; speed: number; heading: number; km: number; yaw?: number; pitch?: number; lift?: number; roof?: number; door?: boolean; face?: number; anim?: string };

const localHour = (lon: number) => {
  const d = new Date();
  return (((d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15) % 24) + 24) % 24;
};

export function Roam() {
  const nation = useGame((s) => s.nation);
  const cfg = useGame((s) => s.cfg);
  const payFare = useGame((s) => s.payFare);
  const buyGear = useGame((s) => s.buyGear);
  const visitLandmark = useGame((s) => s.visitLandmark);
  const toast = useGame((s) => s.toast);
  const start = useMemo<Place>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("lm");
      const p = q && (PLACES.find((x) => x.id === "lm:" + q || x.id === q) ?? countryPlaces().find((x) => x.id === q));
      if (p) return p;
    } catch {}
    return PLACES.find((p) => p.id === "lm:taj")!;
  }, []);
  const [place, setPlace] = useState<Place>(start);
  const [mode, setMode] = useState<Mode>("walk");
  const [view, setView] = useState<View>("third");
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState<"" | "fun" | "metro" | "cruise" | "search" | "world" | "move">("");
  const [tunnel, setTunnel] = useState<{ p: Place; kind: "metro" | "cruise" } | null>(null);
  const tel = useRef<Tel>({ x: 0, z: 70, speed: 0, heading: 0, km: 0 });
  const [, bump] = useState(0);
  const gameSeason = useGame((s) => s.season);
  const [seasonPick, setSeasonPick] = useState<Season | "live">("live");
  const [skyPick, setSkyPick] = useState<WSky | "live">("live");
  const realSeason = seasonAt(place.lat);
  const season = seasonPick === "live" ? realSeason : seasonPick;
  const liveCal = useMemo(() => {
    if (!gameSeason) return null;
    const now = Date.now();
    return calamitiesBetween(gameSeason, now, now + 1).find((c) => hits(c, place)) ?? null;
  }, [gameSeason, place, Math.floor(Date.now() / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const calSky: Record<string, WSky> = { thunderstorm: "storm", rain: "rain", typhoon: "typhoon", whirlwind: "tornado", tsunami: "tsunami", elnino: "heat" };
  const base = useMemo(() => styleFor(place.name, place.tags), [place]);
  const isSnow = snowy(season, place.lat, base.env);
  const liveSky: WSky = liveCal ? calSky[liveCal.type] : season === "monsoon" ? "rain" : isSnow && base.env !== "beach" ? "snow" : "clear";
  const sky = skyPick === "live" ? liveSky : skyPick;
  const style = useMemo(() => ({ ...base, season, snow: isSnow || sky === "snow" }), [base, season, isSnow, sky]);
  const [festPick, setFestPick] = useState<string>("live");
  const [liftAnim, setLiftAnim] = useState(0);
  const [inside, setInside] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("home") === "1";
    } catch {
      return false;
    }
  });
  const [lightsOn, setLightsOn] = useState(true);
  const [muted, setMute] = useState(!sound.on);
  const [gfx, setGfx] = useState<Gfx>(() => loadGfx(MOBILE));
  const [call, setCall] = useState<"" | "dial" | "talk" | "sent">("");
  const report = useGame((s) => s.report);
  const sos = emergencyNumber(place.country);
  const dial = () => {
    setCall("dial");
    setTimeout(() => {
      setCall("talk");
      speak(`${sos}, what's your emergency?`);
    }, 1800);
  };
  const answer = (kind: "accident" | "theft" | "medical" | "fire") => {
    const inc = life.incident;
    const real = inc && !inc.reported && inc.kind === kind;
    if (real) {
      inc!.reported = true;
      report(kind);
      bumpProgress("reports", 1, String(inc!.id));
      speak(kind === "theft" ? "Police are on the way. Don't put yourself in danger. Can you describe the suspect?" : "An ambulance and police are on the way to your location. Stay on the line and keep safe.");
    } else speak(inc ? "Thank you. Units are already responding nearby." : "We have no reports in your area. Please only call for real emergencies.");
    setCall("sent");
    setTimeout(() => setCall(""), 3500);
  };
  const outside = useRef<[number, number] | null>(null);
  const enter = () => {
    outside.current = [tel.current.x, tel.current.z];
    bumpProgress("home");
    setLiftAnim(2);
    setTimeout(() => setLiftAnim(0), 900);
    setInside(true);
  };
  const leave = () => {
    setLiftAnim(3);
    setTimeout(() => setLiftAnim(0), 900);
    setInside(false);
  };
  const liveFests = useMemo(() => festivalsNow(place.country), [place]);
  const fests: Festival[] = festPick === "live" ? liveFests : festPick === "none" ? [] : FESTIVALS.filter((f) => f.id === festPick);
  const deco = useMemo(() => {
    const d = decoOf(fests);
    if (place.id === "p:fantasy") d.add("fireworks");
    return d;
  }, [fests.map((f) => f.id).join(), place.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const fight: "snow" | "color" | "water" | null = deco.has("colors") ? "color" : deco.has("water") ? "water" : style.snow ? "snow" : null;
  useEffect(() => {
    for (const f of liveFests) toast({ icon: f.icon, title: `${f.name} is on in ${place.country}!`, body: f.blurb, kind: "good" });
  }, [place]); // eslint-disable-line react-hooks/exhaustive-deps
  const doThrow = () => {
    if (!fight) return;
    const t = tel.current;
    throwBall(fight, new THREE.Vector3(t.x, 0, t.z), t.yaw ?? 0, t.pitch ?? 0);
    bumpProgress("throws");
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key.toLowerCase() === "f" && (e.target as HTMLElement)?.tagName !== "INPUT" && doThrow();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  const monument = useMemo(() => monumentFor(place.id, place.name), [place]);
  // deep link straight onto a ride: /roam/?lm=p:fantasy&ride=coaster
  useEffect(() => {
    try {
      const r = new URLSearchParams(window.location.search).get("ride");
      if (r === "coaster" || r === "wheel" || r === "jeep") setTimeout(() => startRide(r), 2500);
      // and straight home: /roam/?home=1
      if (new URLSearchParams(window.location.search).get("home") === "1") setTimeout(() => setInside(true), 1500);
    } catch {}
  }, []);
  const lastKm = useRef(0);
  useEffect(() => {
    bumpProgress("cities", 1, place.id);
    lastKm.current = 0;
  }, [place.id]);
  useEffect(() => {
    const iv = setInterval(() => {
      const tt = tel.current;
      if (isRide(mode)) {
        const d = tt.km - lastKm.current;
        if (d > 0 && d < 2 && (mode === "cab" || mode === "bus")) bumpProgress("rideKm", d);
        lastKm.current = tt.km;
      } else {
        lastKm.current = 0;
        if (!inside && tt.speed > 0.3 && tt.speed < 9) bumpProgress("walkKm", tt.speed / 1000);
      }
      if (place.kind === "landmark" && Math.hypot(tt.x, tt.z) < (MONUMENT_RADIUS[monument ?? "generic"] ?? 20) + 60) bumpProgress("monuments", 1, place.id);
      const inc = life.incident;
      if (inc?.caught) bumpProgress("thieves", 1, String(inc.id));
    }, 1000);
    return () => clearInterval(iv);
  }, [mode, inside, place, monument]);
  const hour = localHour(place.lon);

  useEffect(() => {
    const t = setInterval(() => bump((x) => x + 1), 400);
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      input.keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === "v") setView((v) => (v === "third" ? "first" : v === "first" ? "drone" : "third"));
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const settle = () => {
    if (isRide(mode) && tel.current.km > 0.05) payFare(mode, tel.current.km);
    tel.current.km = 0;
  };
  const switchMode = (m: Mode) => {
    setSheet("");
    if (m === "metro") return setSheet("metro");
    if (m === "cruise") return setSheet("cruise");
    const need = E.RIDE_NEEDS[m as E.Ride];
    if (need && !nation?.gear?.includes(need)) return toast({ icon: E.GEAR[need].icon, title: `You need ${E.GEAR[need].name}. Buy it in Activities → Shop.`, kind: "info" });
    if ((m === "jetski" || m === "boat") && style.env !== "beach") return toast({ icon: "🌊", title: "Go to a beach or a port first (Activities → Go somewhere).", kind: "info" });
    settle();
    setMode(m);
  };
  const live = usePresence({ place: place.id, placeName: place.name, tel, mode, inside, enabled: !!nation });
  const [chat, setChat] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [players, setPlayers] = useState(false);
  const doEmote = (id: string) => {
    const e = EMOTES.find((x) => x.id === id)!;
    input.emote = { anim: e.anim, until: performance.now() + 3200 };
    live.emote(id);
    bumpProgress("social");
  };
  const sendChat = () => {
    if (!chat.trim()) return;
    live.say(chat);
    bumpProgress("social");
    toast({ icon: "💬", title: `You: ${chat.trim().slice(0, 90)}`, kind: "info" });
    setChat("");
    setChatOpen(false);
  };
  const joinPlace = (pid: string) => {
    const p = PLACES.find((x) => x.id === pid) ?? countryPlaces().find((x) => x.id === pid);
    if (p) go(p);
    setPlayers(false);
  };
  const go = (p: Place) => {
    settle();
    tel.current = { x: 0, z: 70, speed: 0, heading: 0, km: 0 };
    setFestPick("live");
    setMode("walk");
    setPlace(p);
    setQ("");
    setSheet("");
  };
  const travel = (p: Place, kind: "metro" | "cruise") => {
    setSheet("");
    const km = kind === "metro" ? 2 + Math.round(Math.random() * 8) : 400;
    if (!payFare(kind, km)) return;
    setTunnel({ p, kind });
    bumpProgress("metro");
    setTimeout(() => {
      go(p);
      setTunnel(null);
    }, 3800);
  };

  const t = tel.current;
  const near = place.kind === "landmark" && Math.hypot(t.x, t.z) < (MONUMENT_RADIUS[monument ?? "generic"] ?? 20) + 60 ? LANDMARKS.find((l) => "lm:" + l.id === place.id) : undefined;
  const stamped = near && nation?.stamps.some((s) => s.id === "lm:" + near.id);
  const results = q
    ? [...searchPlaces(q, 8), ...countryPlaces().filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))].filter((p, i, a) => a.findIndex((x) => x.name === p.name) === i).slice(0, 12)
    : [];
  const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round((((t.heading % 360) + 360) % 360) / 45) % 8];
  const sameCountry = PLACES.filter((p) => p.country === place.country && p.id !== place.id).slice(0, 10);
  const ports = PLACES.filter((p) => p.tags?.some((x) => x === "cruise" || x === "beach") && p.id !== place.id);

  return (
    <div className="xp roam">
      <Canvas
        className="xp-canvas"
        shadows
        dpr={MOBILE ? [1, 1.3] : [1, 1.6]}
        gl={{ antialias: gfx === "fast", powerPreference: "high-performance" }}
        camera={{ fov: 60, near: 0.2, far: 2400, position: [0, 6, 80] }}
        onCreated={(st) => void ((window as unknown as { __roamGL: THREE.WebGLRenderer }).__roamGL = st.gl)}
        {...gestureHandlers()}
      >
        <Soundscape tel={tel as unknown as React.RefObject<{ x: number; z: number; speed: number; ride: string | null }>} env={inside ? "indoor" : style.env} night={hour < 6 || hour >= 19} ride={isRide(mode) ? mode : null} indoors={inside} />
        {!inside && <Incidents tel={tel} env={style.env} onChange={() => bump((x) => x + 1)} />}
        <PostFX gfx={gfx} night={hour < 6 || hour >= 19} dusk={hour >= 6 && hour < 19 && (hour < 7.5 || hour > 17.5)} indoor={inside} />
        {inside ? (
          <>
            <EnvLight intensity={0.35} />
            <AdTicker />
            <Apartment night={hour < 6 || hour >= 19} tv={screen(0)} lightsOn={lightsOn} />
            <Player mode="walk" view={view} character={(nation?.character ?? "scholar") as CharId} tel={tel} boxes={FURNITURE as unknown as Box[]} monumentR={0} style={style} onChunk={() => {}} room={ROOM} spawn={[0, 3.2]} />
          </>
        ) : (
          <>
        <Others ids={live.ids} version={live.version} hidden={inside} />
        <World key={place.id} spawn={outside.current} india={place.country === "India"} style={style} sky={sky} deco={deco} fight={fight} monument={monument} label={place.name} hour={hour} mode={mode} view={view} character={(nation?.character ?? "scholar") as CharId} tel={tel} post={gfx !== "fast"} />
          </>
        )}
      </Canvas>

      {/* ── top bar: where you are, search, sound and emergency ── */}
      <div className="hud-top">
        <Link href="/nation/" className="hb" aria-label="Back">
          ←
        </Link>
        <button className="hud-place" onClick={() => setSheet("search")}>
          <b>
            {place.icon} {place.name}
          </b>
          <small>
            {hour >= 6 && hour < 19 ? "☀️" : "🌙"} {String(Math.floor(hour)).padStart(2, "0")}:{String(Math.floor((hour % 1) * 60)).padStart(2, "0")} · {SEASON_META[season].icon} {SKY_META[sky].icon} · {Math.round(t.speed * 3.6)} km/h
            {isRide(mode) && ` · 🪙${Math.max(2, Math.round(t.km * MODES[mode].perKm))}`}
          </small>
        </button>
        <button className="hb" onClick={() => setSheet("search")} aria-label="Search places">
          🔍
        </button>
        <button className="hb" onClick={() => (setMuted(!muted), setMute(!muted))} aria-label="Sound">
          {muted ? "🔇" : "🔊"}
        </button>
        <button className="hb sos" onClick={dial} aria-label={`Call ${sos}`}>
          🚨<small>{sos}</small>
        </button>
      </div>
      <MissionTracker />
      <div className="hud-right">
        <MiniMap tel={tel} style={style} />
        <button className="hb" onClick={() => setSheet("world")} aria-label="Graphics, season, weather and festivals">
          🌦️
        </button>
        <button className="hb" onClick={() => setSheet("fun")} aria-label="Activities and shop">
          🎒
        </button>
        {cfg?.mapsKey && (
          <a className="hb" href={`/explore/?lm=${place.id.replace(/^lm:/, "")}`} aria-label="Real 3D (Google)">
            🌐
          </a>
        )}
      </div>
      {skyPick === "live" && liveCal && (
        <div className="xp-alert">
          ⚠️ {SKY_META[sky].name} hitting {place.name} right now. Take shelter indoors!
        </div>
      )}

      {near && !inside && (
        <div className="xp-near">
          <span>
            {near.icon} <b>{near.name}</b>
          </span>
          <small>{near.fact}</small>
          {nation && !stamped && (
            <button className="btn sm saffron" onClick={() => visitLandmark(near.id) && toast({ icon: "📸", title: `${near.name} stamp collected`, kind: "good" })}>
              📸 Collect stamp
            </button>
          )}
        </div>
      )}

      {!inside && parkRide.active ? (
        <div className="xp-door">
          <button onClick={() => (parkRide.active = "")}>⏏️ Exit the ride</button>
        </div>
      ) : !inside && parkUI.near && performance.now() - parkUI.nearAt < 600 ? (
        <div className="xp-door">
          <button className="ride-btn" onClick={() => startRide(parkUI.near as "coaster")}>{RIDE_NAME[parkUI.near]}</button>
        </div>
      ) : null}
      {/* ── action cluster: run, transport, camera ── */}
      <div className="hud-actions">
        <button className={`act ${mode === "run" ? "on" : ""}`} onClick={() => switchMode(mode === "run" ? "walk" : "run")} aria-label="Run">
          🏃<small>{mode === "run" ? "Running" : "Run"}</small>
        </button>
        {!inside && (
          <button className={`act ${isRide(mode) ? "on" : ""}`} onClick={() => setSheet("move")} aria-label="Transport">
            {isRide(mode) ? MODES[mode].icon : "🚕"}
            <small>{isRide(mode) ? MODES[mode].name : "Travel"}</small>
          </button>
        )}
        <button className="act" onClick={() => setView((v) => (v === "third" ? "first" : v === "first" ? "drone" : "third"))} aria-label="Camera">
          {view === "third" ? "🧍" : view === "first" ? "👁️" : "🚁"}
          <small>{view === "third" ? "3rd" : view === "first" ? "1st" : "Drone"}</small>
        </button>
      </div>
      {sheet === "search" && (
        <div className="back mid" onClick={() => setSheet("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <h3 className="h3">🔍 Go anywhere</h3>
            <input className="input" autoFocus placeholder="City, country, monument, beach, mountain, theme park…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && results[0] && go(results[0])} style={{ width: "100%" }} />
            <div className="xp-results inline">
              {(results.length ? results : PLACES.filter((p) => p.kind === "park" || p.id === "lm:taj" || p.id === "lm:eiffel" || p.id === "c:new-york" || p.id === "a:baga-beach-goa" || p.id === "a:gulmarg-ski-slopes")).map((p) => (
                <button key={p.id} onClick={() => go(p)}>
                  {p.icon} <b>{p.name}</b> <small>{p.country}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {sheet === "move" && (
        <div className="back mid" onClick={() => setSheet("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <h3 className="h3">🚦 How do you want to travel?</h3>
            <div className="move-grid">
              {(["walk", "run", "cab", "bus", "metro", "ski", "jetski", "boat", "cruise"] as Mode[]).map((m) => (
                <button key={m} className={mode === m ? "on" : ""} onClick={() => switchMode(m)}>
                  <span>{MODES[m].icon}</span>
                  <b>{MODES[m].name}</b>
                  <small>{MODES[m].perKm ? `🪙${MODES[m].perKm}/km` : "free"}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {sheet === "world" && (
        <div className="back mid" onClick={() => setSheet("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <h3 className="h3">🎬 Graphics</h3>
            <div className="row wrap" style={{ gap: 6 }}>
              {(["ultra", "high", "fast"] as Gfx[]).map((k) => (
                <button key={k} className={`chip ${gfx === k ? "on" : ""}`} title={GFX_META[k].note} onClick={() => (setGfx(k), saveGfx(k))}>
                  {GFX_META[k].icon} {GFX_META[k].name}
                </button>
              ))}
            </div>
            <p className="small muted" style={{ margin: "6px 0 0" }}>{GFX_META[gfx].note}</p>
            <h3 className="h3" style={{ marginTop: 14 }}>🌦️ Season</h3>
            <div className="row wrap" style={{ gap: 6 }}>
              {(["live", "spring", "summer", "monsoon", "autumn", "winter"] as (Season | "live")[]).map((k) => (
                <button key={k} className={`chip ${seasonPick === k ? "on" : ""}`} onClick={() => setSeasonPick(k)}>
                  {k === "live" ? `📅 Today (${SEASON_META[realSeason].name})` : `${SEASON_META[k].icon} ${SEASON_META[k].name}`}
                </button>
              ))}
            </div>
            <h3 className="h3" style={{ marginTop: 14 }}>⛅ Weather & disasters</h3>
            <div className="row wrap" style={{ gap: 6 }}>
              {(["live", "clear", "rain", "storm", "typhoon", "tornado", "tsunami", "heat", "snow"] as (WSky | "live")[]).map((k) => (
                <button key={k} className={`chip ${skyPick === k ? "on" : ""}`} onClick={() => setSkyPick(k)}>
                  {k === "live" ? `📡 Live (${SKY_META[liveSky].name})` : `${SKY_META[k].icon} ${SKY_META[k].name}`}
                </button>
              ))}
            </div>
            <h3 className="h3" style={{ marginTop: 14 }}>🎉 Festival</h3>
            <div className="row wrap" style={{ gap: 6 }}>
              <button className={`chip ${festPick === "live" ? "on" : ""}`} onClick={() => setFestPick("live")}>
                📅 Today{liveFests[0] ? ` (${liveFests[0].name})` : ""}
              </button>
              <button className={`chip ${festPick === "none" ? "on" : ""}`} onClick={() => setFestPick("none")}>
                None
              </button>
              {FESTIVALS.filter((f, i, a) => a.findIndex((x) => x.name === f.name) === i).map((f) => (
                <button key={f.id} className={`chip ${festPick === f.id ? "on" : ""}`} onClick={() => setFestPick(f.id)}>
                  {f.icon} {f.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <Stick />
      {/* live players: count, chat and emotes */}
      <div className="xp-social">
        <button className="xp-people" onClick={() => setPlayers(true)}>
          👥 {live.ids.length} here{live.roamers.length ? ` · ${live.roamers.length} online` : ""}
        </button>
        <button onClick={() => setChatOpen((v) => !v)} aria-label="Chat">
          💬
        </button>
        {EMOTES.map((e) => (
          <button key={e.id} onClick={() => doEmote(e.id)} aria-label={e.label} title={e.label}>
            {e.icon}
          </button>
        ))}
      </div>
      {chatOpen && (
        <div className="xp-chat">
          <input className="input" autoFocus maxLength={90} placeholder="Say something to everyone here…" value={chat} onChange={(e) => setChat(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} />
          <button className="btn primary" onClick={sendChat}>
            Send
          </button>
        </div>
      )}
      {players && (
        <div className="back mid" onClick={() => setPlayers(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <h3 className="h3">👥 Players in Roam</h3>
            <p className="small muted" style={{ margin: "0 0 8px" }}>
              Everyone in {place.name} sees you live. Tap Join to go where a friend is.
            </p>
            {live.roamers.length === 0 && <p className="small muted">Nobody else is roaming right now. Invite a friend!</p>}
            {live.roamers.map((r) => {
              const partner = nation?.partners.some((p) => p.id === r.id);
              const same = r.place === place.id;
              return (
                <div key={r.id} className="ph-row">
                  <img src={`/flags/${r.flag}.svg`} alt="" style={{ width: 28, borderRadius: 4 }} />
                  <div className="grow">
                    <b>
                      {r.name} {partner && "🤝"}
                    </b>
                    <small>
                      {r.country} · in {r.placeName}
                    </small>
                  </div>
                  {same ? <span className="chip">here</span> : <button className="btn sm primary" onClick={() => joinPlace(r.place)}>Join</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {life.incident && !inside && (
        <div className={`xp-incident ${life.incident.done ? "done" : ""}`}>
          {life.incident.done === "caught"
            ? "🦹 You caught the thief! The bag is back with its owner."
            : life.incident.done === "escaped"
              ? "🦹 The thief got away… report it so police can search."
              : life.incident.done === "helped"
                ? "✅ Help has arrived. Thank you for calling!"
                : life.incident.kind === "accident"
                  ? `💥 Car crash at the crossing ${Math.round(Math.hypot(life.incident.x - t.x, life.incident.z - t.z))} m away!`
                  : life.incident.kind === "theft"
                    ? "🦹 Thief! Someone snatched a bag. Chase them (Run) or call the police!"
                    : `🚑 Someone has collapsed ${Math.round(Math.hypot(life.incident.x - t.x, life.incident.z - t.z))} m away!`}
          {!life.incident.reported && life.incident.done !== "caught" && life.incident.done !== "helped" && <button onClick={dial}>📞 Call {sos}</button>}
        </div>
      )}
      {call && (
        <div className="xp-call">
          <div className="xp-call-card">
            <b className="display" style={{ fontSize: 36 }}>{sos}</b>
            <span>{call === "dial" ? "Calling emergency services…" : call === "talk" ? "Operator: “What's your emergency?”" : "Help is on the way."}</span>
            {call === "talk" && (
              <div className="grid2" style={{ width: "100%" }}>
                <button className="btn" onClick={() => answer("accident")}>💥 Car accident</button>
                <button className="btn" onClick={() => answer("theft")}>🦹 Theft / robbery</button>
                <button className="btn" onClick={() => answer("medical")}>🚑 Medical</button>
                <button className="btn" onClick={() => answer("fire")}>🔥 Fire</button>
              </div>
            )}
            <button className="btn red" onClick={() => setCall("")}>End call</button>
          </div>
        </div>
      )}
      {inside ? (
        <div className="xp-door">
          <button onClick={leave}>🚪 Leave the apartment</button>
          <button onClick={() => setLightsOn((v) => !v)}>💡 Lights {lightsOn ? "off" : "on"}</button>
        </div>
      ) : !isRide(mode) && !t.roof && t.door ? (
        <div className="xp-door">
          <button onClick={enter}>🚪 Enter apartment</button>
        </div>
      ) : null}
      {!inside && !isRide(mode) && (t.roof || (t.lift ?? 0) > 0) ? (
        <button
          className="xp-lift"
          onClick={() => {
            input.lift = true;
            if (!t.roof) bumpProgress("lift");
            setLiftAnim(t.roof ? -1 : 1);
            setTimeout(() => setLiftAnim(0), 1400);
          }}
        >
          🛗 {t.roof ? `Lift down · ${Math.round(t.roof)} m` : `Lift to the roof · ${Math.round(t.lift ?? 0)} m`}
        </button>
      ) : null}
      {liftAnim !== 0 && (
        <div className="xp-liftfx">
          <b>{liftAnim === 2 ? "🚪 Coming home…" : liftAnim === 3 ? "🚪 Heading out…" : liftAnim > 0 ? "🛗 Going up…" : "🛗 Going down…"}</b>
          <div className="xp-floors" />
        </div>
      )}
      {fight && (
        <button className="xp-throw act-throw" onClick={doThrow}>
          <span>{fight === "snow" ? "❄️" : fight === "water" ? "💦" : "🎨"}</span>
          <small>{fight === "snow" ? "Snowball" : fight === "water" ? "Splash" : "Throw colour"}</small>
          <b>
            🎯 {score.hits} · 😵 {score.gotHit}
          </b>
        </button>
      )}

      {sheet === "fun" && (
        <div className="back mid" onClick={() => setSheet("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <h3 className="h3">🎒 Activities</h3>
            <div className="grid2">
              {FUN.map((m) => (
                <button key={m} className="btn" style={{ flexDirection: "column", minHeight: 70 }} onClick={() => switchMode(m)}>
                  <span style={{ fontSize: 24 }}>{MODES[m].icon}</span>
                  {MODES[m].name}
                </button>
              ))}
            </div>
            <h3 className="h3" style={{ marginTop: 14 }}>🛍️ Shop: supplies &amp; outfits</h3>
            {Object.entries(E.GEAR).map(([id, g]) => {
              const own = nation?.gear?.includes(id);
              return (
                <div key={id} className="ph-row">
                  <span style={{ fontSize: 22 }}>{g.icon}</span>
                  <div className="grow">
                    <b>{g.name}</b>
                    <small>{g.desc}</small>
                  </div>
                  <button className="btn sm" disabled={own || !nation} onClick={() => buyGear(id)}>
                    {own ? "✓ owned" : `🪙 ${g.cost}`}
                  </button>
                </div>
              );
            })}
            <h3 className="h3" style={{ marginTop: 14 }}>🏔️ Go somewhere</h3>
            <div className="row wrap" style={{ gap: 6 }}>
              {PLACES.filter((p) => p.kind === "adventure").map((p) => (
                <button key={p.id} className="chip" onClick={() => go(p)}>
                  {p.icon} {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {(sheet === "metro" || sheet === "cruise") && (
        <div className="back mid" onClick={() => setSheet("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h3 className="h3">{sheet === "metro" ? "🚇 Metro / train: where to?" : "🚢 Cruise: choose a port"}</h3>
            {(sheet === "metro" ? sameCountry : ports).map((p) => (
              <button key={p.id} className="ph-row btn block" style={{ justifyContent: "space-between" }} onClick={() => travel(p, sheet)}>
                <span>
                  {p.icon} {p.name}
                </span>
                <small>{p.country}</small>
              </button>
            ))}
            {sheet === "metro" && !sameCountry.length && <p className="small muted">No other stations in {place.country}. Search a city instead.</p>}
          </div>
        </div>
      )}
      {tunnel && (
        <div className={`xp-tunnel ${tunnel.kind}`}>
          <div className="xp-tunnel-lights" />
          <b>{tunnel.kind === "metro" ? `🚇 Next station: ${tunnel.p.name}` : `🚢 Cruising to ${tunnel.p.name}`}</b>
          <small>{tunnel.kind === "metro" ? "Please mind the gap" : "Enjoy the ocean from the deck"}</small>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── the world ───────────────────────── */
function World({ spawn, india, style, sky, deco, fight, monument, label, hour, mode, view, character, tel, post }: { spawn: [number, number] | null; india: boolean; style: CityStyle; sky: WSky; deco: Set<import("@/lib/game/festivals").Deco>; fight: "snow" | "color" | "water" | null; monument: string | null; label: string; hour: number; mode: Mode; view: View; character: CharId; tel: React.RefObject<Tel>; post: boolean }) {
  const night = hour < 6 || hour >= 19;
  const dusk = !night && (hour < 7.5 || hour > 17.5);
  const [center, setCenter] = useState<[number, number]>([0, 0]);
  const chunks = useMemo(() => {
    const out: Chunk[] = [];
    const R = MOBILE ? 1 : 2;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) out.push(cached(style, center[0] + i, center[1] + j));
    return out;
  }, [style, center]);
  const boxes = useMemo(() => chunks.flatMap((c) => c.boxes), [chunks]);
  const sun = useMemo<[number, number, number]>(() => {
    const a = ((hour - 6) / 12) * Math.PI;
    return [Math.cos(a) * 120, Math.max(12, Math.sin(a) * 160), 70];
  }, [hour]);
  const look = skyLook(sky, night ? "#0c1430" : dusk ? "#f4b98a" : "#bfe3ff");
  const skyCol = night ? (sky === "clear" ? "#0c1430" : "#151a24") : look.col;
  const L = look.light;
  // a real sky photograph for the time of day and weather (Poly Haven HDRIs)
  const fair = sky === "clear" || sky === "heat";
  const hdrKind: SkyKind = night ? (fair ? "night" : "cloudy") : fair ? (dusk ? "sunset" : "day") : "cloudy";
  const hdrI = night ? (fair ? 1 : 0.07) : fair ? (sky === "heat" ? 1.15 : 1) : ({ rain: 0.7, storm: 0.42, typhoon: 0.36, tornado: 0.6, tsunami: 0.85, snow: 0.95 } as Record<string, number>)[sky] ?? 0.8;
  const [hdrFog, setHdrFog] = useState<THREE.Color | null>(null);
  const onSky = (c: THREE.Color | null) => setHdrFog((p) => (p && c && p.equals(c) ? p : c));

  return (
    <>
      <SkyHDR kind={hdrKind} intensity={dusk && !fair ? hdrI * 0.6 : hdrI} sunAt={sun} fallback={skyCol} post={post} onReady={onSky} />
      <fog attach="fog" args={[hdrFog ?? skyCol, look.fog[0], look.fog[1] * (hdrFog ? 1.15 : 1)]} />
      {!hdrFog && !night && fair && <SkyDome sunPosition={sun} turbidity={sky === "heat" ? 12 : 4} rayleigh={dusk ? 2.5 : 0.9} mieCoefficient={0.004} distance={4000} />}
      {!hdrFog && night && sky === "clear" && <Stars radius={900} depth={60} count={2500} factor={8} fade />}
      <hemisphereLight args={[night ? "#7f8fd0" : style.snow ? "#f4f8ff" : "#ffffff", night ? "#202436" : style.snow ? "#dfe6f0" : "#b9c2a6", (night ? 0.55 : 1.05) * Math.max(0.6, L)]} />
      <SunLight pos={sun} tel={tel} intensity={(night ? 0.25 : dusk ? 1.6 : 2.6) * L} color={sky === "heat" ? "#ffd08a" : dusk ? "#ffc28a" : night ? "#9fb0ff" : "#fff4e0"} />
      <Weather sky={sky} tel={tel} beach={style.env === "beach"} />
      <Festive deco={deco} night={night || dusk} monumentR={monument ? MONUMENT_RADIUS[monument] ?? 12 : 12} />
      {monument && (night || deco.size > 0) && monument !== "fountain" && monument !== "dino" && monument !== "castle" && <LightShow radius={MONUMENT_RADIUS[monument] ?? 12} />}
      <Throwables me={tel} fight={fight} />
      <Animals me={tel} env={style.env} india={india} season={style.season ?? "summer"} night={night} />
      {style.env === "beach" && <Ocean z={OCEAN_Z + 700} night={night} sun={sun} storm={sky === "typhoon" ? 1.2 : sky === "storm" ? 0.6 : sky === "tsunami" ? 0.4 : 0} shore={OCEAN_Z} />}
      <Ground dirt={monument === "dino"} style={style} tel={tel} wet={sky === "rain" || sky === "storm" || sky === "typhoon"} />
      {chunks.map((c) => (
        <ChunkMesh key={c.key} c={c} style={style} night={night} wet={sky === "rain" || sky === "storm" || sky === "typhoon"} delay={Math.max(Math.abs(c.cx - center[0]), Math.abs(c.cz - center[1])) * 260 + (Math.abs(c.cx - center[0]) + Math.abs(c.cz - center[1])) * 60} />
      ))}
      <AdTicker />
      <Suspense fallback={null}>
        <Trees chunks={chunks} season={(style.season ?? "summer") as Season} snow={!!style.snow} />
      </Suspense>
      <Lamps chunks={chunks} night={night} />
      {monument === "castle" ? <FantasyKingdom me={tel} night={night} /> : monument === "dino" ? <DinoValley me={tel} /> : monument && <Monument id={monument} label={label} />}
      {monument !== "dino" && <Plaza style={style} monument={monument} night={night} />}
      {style.snow && <Snowcaps monument={monument} />}
      <Suspense fallback={null}>
        <Traffic style={style} tel={tel} night={night} />
      </Suspense>
      {style.env !== "forest" && <Signals tel={tel} style={style} />}
      <Police tel={tel} style={style} />
      <People tel={tel} style={style} />
      {!hdrFog && <Clouds />}
      <Player spawn={spawn ?? undefined} mode={mode} view={view} character={character} tel={tel} boxes={boxes} monumentR={monument ? MONUMENT_RADIUS[monument] ?? 12 : 0} style={style} onChunk={(c) => (c[0] !== center[0] || c[1] !== center[1]) && setCenter(c)} />
    </>
  );
}

const chunkCache = new Map<string, Chunk>();
function cached(style: CityStyle, cx: number, cz: number) {
  const k = `${style.key}|${style.env}|${style.season}|${style.snow}|${cx},${cz}`;
  let c = chunkCache.get(k);
  if (!c) {
    c = genChunk(style, cx, cz);
    chunkCache.set(k, c);
    if (chunkCache.size > 200) chunkCache.delete(chunkCache.keys().next().value!);
  }
  return c;
}

function SunLight({ pos, tel, intensity, color }: { pos: [number, number, number]; tel: React.RefObject<Tel>; intensity: number; color: string }) {
  const l = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const t = tel.current!;
    if (!l.current) return;
    l.current.position.set(t.x + pos[0] * 0.5, pos[1] * 0.5, t.z + pos[2] * 0.5);
    l.current.target.position.set(t.x, 0, t.z);
    l.current.target.updateMatrixWorld();
  });
  return <directionalLight ref={l} intensity={intensity} color={color} castShadow shadow-mapSize={MOBILE ? [1024, 1024] : [2048, 2048]} shadow-camera-left={-90} shadow-camera-right={90} shadow-camera-top={90} shadow-camera-bottom={-90} shadow-camera-far={400} shadow-bias={-0.0005} shadow-normalBias={0.05} />;
}

/* ───── one chunk = a handful of merged meshes ───── */
function buildChunk(c: Chunk, style: CityStyle) {
  type Arr = { P: number[]; Nn: number[]; U: number[]; C: number[] };
  const main: Arr = { P: [], Nn: [], U: [], C: [] };
  const glass: Arr = { P: [], Nn: [], U: [], C: [] };
  const { P, Nn, U, C } = main;
  const col = new THREE.Color();
  const quad = (a: number[], b: number[], cc: number[], d: number[], n: number[], uv: number[], color: THREE.Color, to: Arr = main) => {
    for (const [v, t] of [
      [a, [uv[0], uv[1]]],
      [b, [uv[2], uv[1]]],
      [cc, [uv[2], uv[3]]],
      [a, [uv[0], uv[1]]],
      [cc, [uv[2], uv[3]]],
      [d, [uv[0], uv[3]]],
    ] as [number[], number[]][]) {
      to.P.push(v[0], v[1], v[2]);
      to.Nn.push(n[0], n[1], n[2]);
      to.U.push(t[0], t[1]);
      to.C.push(color.r, color.g, color.b);
    }
  };
  const solid = [0.003, 0.003, 0.004, 0.004];
  // windows: true = apartment windows, "glass" = a curtain-wall tower (4 panels of 1.6 m per tile, 4 storeys)
  const box = (x: number, y0: number, z: number, w: number, h: number, d: number, color: THREE.Color, windows: boolean | "glass") => {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const y1 = y0 + h;
    const to = windows === "glass" ? glass : main;
    const uv = (len: number) => (windows === "glass" ? [0, y0 / 12.8, len / 6.4, y1 / 12.8] : windows ? [0, y0 / 25.6, len / 32, y1 / 25.6] : solid);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uv(w), color, to);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uv(w), color, to);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uv(d), color, to);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uv(d), color, to);
    const roof = col.clone().multiplyScalar(0.82);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], solid, roof);
  };
  const pitched = (x: number, y: number, z: number, w: number, d: number, color: THREE.Color) => {
    const h = Math.min(w, d) * 0.35;
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    quad([x0, y, z1], [x1, y, z1], [x1, y + h, z], [x0, y + h, z], [0, 0.7, 0.7], solid, color);
    quad([x1, y, z0], [x0, y, z0], [x0, y + h, z], [x1, y + h, z], [0, 0.7, -0.7], solid, color);
    for (const [xx, n] of [
      [x0, -1],
      [x1, 1],
    ] as [number, number][]) {
      P.push(xx, y, z0, xx, y, z1, xx, y + h, z);
      for (let k = 0; k < 3; k++) {
        Nn.push(n, 0, 0);
        U.push(0.003, 0.003);
        C.push(color.r, color.g, color.b);
      }
    }
  };
  const r = rng("roof:" + c.key);
  const AWN = ["#d23a3a", "#2a8bd8", "#138808", "#f2a516", "#7a4fd8", "#e0407a"];
  const dark = new THREE.Color("#3a3f4b");
  // tinted glass for towers: blue, teal, silver, bronze, steel, green
  const GLASS = ["#b3c8de", "#b8d4d0", "#d8dce2", "#d9c2a6", "#a9b9ca", "#c4d4c0"];
  for (const b of c.boxes) {
    col.set(b.color);
    // tall downtown blocks are glass towers (a setback tower shares its base's spot, so it matches)
    const hash = rng(`tower:${b.x.toFixed(1)}:${b.z.toFixed(1)}`)();
    const isGlass = !b.house && !style.uniform && style.env === "city" && b.h >= 38 && hash < 0.62;
    if (isGlass) {
      const tint = new THREE.Color(GLASS[Math.floor(hash * 97) % GLASS.length]);
      box(b.x, 0, b.z, b.w, b.h, b.d, tint, "glass");
      const cap = col.clone().multiplyScalar(0.7);
      quad([b.x - b.w / 2, b.h, b.z + b.d / 2], [b.x + b.w / 2, b.h, b.z + b.d / 2], [b.x + b.w / 2, b.h, b.z - b.d / 2], [b.x - b.w / 2, b.h, b.z - b.d / 2], [0, 1, 0], solid, cap);
      // a metal crown and a stone podium
      for (const [px, pz, pw, pd] of [
        [b.x, b.z + b.d / 2 - 0.15, b.w, 0.3],
        [b.x, b.z - b.d / 2 + 0.15, b.w, 0.3],
        [b.x + b.w / 2 - 0.15, b.z, 0.3, b.d],
        [b.x - b.w / 2 + 0.15, b.z, 0.3, b.d],
      ])
        box(px, b.h, pz, pw, 1.6, pd, new THREE.Color("#b9c0c8"), false);
      box(b.x, 0, b.z, b.w + 0.4, 4.2, b.d + 0.4, new THREE.Color("#8d8a84"), false);
      if (b.roof === 1) box(b.x + b.w * 0.18, b.h, b.z - b.d * 0.12, Math.min(6, b.w * 0.3), 3, Math.min(6, b.d * 0.3), new THREE.Color("#9aa3ad"), false);
      continue;
    }
    box(b.x, 0, b.z, b.w, b.h, b.d, col, true);
    if (b.house) {
      // front door, steps, chimney and window shutters
      const fz = b.face === 1 ? b.z - b.d / 2 - 0.08 : b.z + b.d / 2 + 0.08;
      const dirz = b.face === 1 ? -1 : 1;
      box(b.x, 0, fz, 1.3, 2.3, 0.16, new THREE.Color(["#7a4b2a", "#1f3a93", "#b5523b", "#2e6b4a"][Math.floor(r() * 4)]), false);
      box(b.x, 0, fz + dirz * 0.6, 2.4, 0.25, 1.2, new THREE.Color("#cfc8bb"), false);
      box(b.x + b.w * 0.28, b.h - 0.5, b.z, 0.9, Math.min(b.w, b.d) * 0.35 + 2.2, 0.9, new THREE.Color("#8d5a44"), false);
      pitched(b.x, b.h, b.z, b.w + 0.8, b.d + 0.8, new THREE.Color(style.snow ? "#f4f6fa" : ["#b5523b", "#6d4c41", "#5b6b7a", "#a0522d", "#3f6e8c"][Math.floor(r() * 5)]));
      continue;
    }
    // ground-floor shop band with awnings
    col.set(b.color).multiplyScalar(0.78);
    box(b.x, 0, b.z, b.w + 0.3, 3.4, b.d + 0.3, col, false);
    const awn = new THREE.Color(AWN[Math.floor(r() * AWN.length)]);
    box(b.x, 3.0, b.z + b.d / 2 + 0.75, b.w * 0.86, 0.18, 1.5, awn, false);
    box(b.x, 3.0, b.z - b.d / 2 - 0.75, b.w * 0.86, 0.18, 1.5, awn, false);
    // balconies on mid-rise apartments
    if (b.h < 70 && r() < 0.55) {
      const floors = Math.floor(b.h / 3.2);
      for (let f = 2; f < floors; f++) {
        const y = f * 3.2;
        for (const sz of [1, -1]) {
          box(b.x, y, b.z + sz * (b.d / 2 + 0.55), b.w * 0.7, 0.16, 1.1, col.clone().multiplyScalar(1.05), false);
          box(b.x, y + 0.16, b.z + sz * (b.d / 2 + 1.08), b.w * 0.7, 0.85, 0.06, dark, false);
        }
      }
    }
    if (b.roof === 2) pitched(b.x, b.h, b.z, b.w + 0.6, b.d + 0.6, new THREE.Color(style.snow ? "#f4f6fa" : ["#b5523b", "#6d4c41", "#5b6b7a", "#a0522d"][Math.floor(r() * 4)]));
    else {
      if (style.snow) box(b.x, b.h, b.z, b.w - 0.2, 0.35, b.d - 0.2, new THREE.Color("#ffffff"), false);
      // a parapet wall round every flat roof
      const pc = col.set(b.color).clone().multiplyScalar(0.92);
      box(b.x, b.h, b.z + b.d / 2 - 0.12, b.w, 0.95, 0.24, pc, false);
      box(b.x, b.h, b.z - b.d / 2 + 0.12, b.w, 0.95, 0.24, pc, false);
      box(b.x + b.w / 2 - 0.12, b.h, b.z, 0.24, 0.95, b.d - 0.48, pc, false);
      box(b.x - b.w / 2 + 0.12, b.h, b.z, 0.24, 0.95, b.d - 0.48, pc, false);
    }
    if (b.roof === 1) {
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) box(b.x + (r() - 0.5) * b.w * 0.6, b.h, b.z + (r() - 0.5) * b.d * 0.6, 2 + r() * 3, 1.4 + r() * 2.5, 2 + r() * 3, new THREE.Color(r() < 0.5 ? "#9aa3ad" : "#c7ccd3"), false);
    }
  }
  const geo = (a: Arr) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(a.P, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(a.Nn, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(a.U, 2));
    out.setAttribute("color", new THREE.Float32BufferAttribute(a.C, 3));
    out.computeBoundingSphere();
    return out;
  };
  const g = geo(main);
  const tg = glass.P.length ? geo(glass) : null;

  // sidewalks (scanned paving), lawns and hedges (scanned grass) and road paint, laid out in world space
  type Slabs = { S: number[]; SC: number[] };
  const walkS: Slabs = { S: [], SC: [] };
  const lawnS: Slabs = { S: [], SC: [] };
  const paintS: Slabs = { S: [], SC: [] };
  const slab = (x: number, z: number, w: number, d: number, h: number, color: string, to: Slabs = paintS) => {
    const t = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    t.translate(x, h / 2, z);
    const p = t.getAttribute("position").array;
    const k = new THREE.Color(color);
    for (let i = 0; i < p.length; i++) to.S.push(p[i]);
    for (let i = 0; i < p.length / 3; i++) to.SC.push(k.r, k.g, k.b);
  };
  const walk = style.snow ? "#f2f5fa" : style.env === "forest" ? "#a9b98f" : "#f1ece2";
  const grassBase = style.snow ? "#ffffff" : style.season === "autumn" ? "#b4b55a" : style.season === "spring" ? "#7fd36a" : style.season === "summer" ? "#79bf55" : style.season === "monsoon" ? "#5fb24a" : "#9fb86a";
  const grass = style.snow ? grassBase : "#" + new THREE.Color(grassBase).lerp(new THREE.Color("#ffffff"), 0.55).getHexString();
  const hedge = style.snow ? "#e9f0f6" : "#" + new THREE.Color("#4f8a3c").lerp(new THREE.Color("#ffffff"), 0.25).getHexString();
  for (const l of c.lots) {
    slab(l.x, l.z, LOT, LOT, 0.22, walk, walkS);
    if (l.park || l.garden) slab(l.x, l.z, LOT - (l.garden ? 2.4 : 4), LOT - (l.garden ? 2.4 : 4), 0.3, grass, lawnS);
    if (l.garden) {
      // driveway paths and a low hedge around each family plot
      slab(l.x, l.z, 2.4, LOT - 2.4, 0.33, walk, walkS);
      for (const sd of [1, -1]) {
        slab(l.x + sd * (LOT / 2 - 1.5), l.z, 0.7, LOT - 3, 0.9, hedge, lawnS);
      }
    }
  }
  const x0 = c.cx * CHUNK_M;
  const z0 = c.cz * CHUNK_M;
  if (style.env !== "forest")
    for (let i = 0; i < CHUNK; i++)
      for (let s = 0; s < CHUNK_M; s += 9) {
        const rx = x0 + i * CELL;
        const rz = z0 + i * CELL;
        const inPlazaX = Math.abs(rx) < 100;
        const inPlazaZ = Math.abs(rz) < 100;
        const zz = z0 + s;
        const xx = x0 + s;
        if (!(inPlazaX && Math.abs(zz) < 100) && !(style.env === "beach" && zz > OCEAN_Z - 40)) slab(rx, zz + 2, 0.25, 4, 0.03, "#f6f1e3");
        if (!(inPlazaZ && Math.abs(xx) < 100) && !(style.env === "beach" && rz > OCEAN_Z - 40)) slab(xx + 2, rz, 4, 0.25, 0.03, "#f6f1e3");
      }
  // zebra crossings on every approach to every crossing
  if (style.env !== "forest")
    for (let i = 0; i < CHUNK; i++)
      for (let j = 0; j < CHUNK; j++) {
        const ix = x0 + i * CELL;
        const iz = z0 + j * CELL;
        if ((Math.abs(ix) <= 100 && Math.abs(iz) <= 100) || (style.env === "beach" && iz > OCEAN_Z - 50)) continue;
        for (const sd of [1, -1]) {
          for (let k = -3; k <= 3; k++) {
            slab(ix + k * 1.6, iz + sd * (ROAD / 2 + 1.6), 0.8, 2.6, 0.035, "#f6f1e3");
            slab(ix + sd * (ROAD / 2 + 1.6), iz + k * 1.6, 2.6, 0.8, 0.035, "#f6f1e3");
          }
          // stop lines
          slab(ix + sd * (ROAD / 2 + 3.2), iz - sd * 3.4, 0.35, ROAD / 2, 0.035, "#ffffff");
          slab(ix + sd * 3.4, iz - sd * (ROAD / 2 + 3.2), ROAD / 2, 0.35, 0.035, "#ffffff");
        }
      }
  const slabGeo = (a: Slabs) => {
    if (!a.S.length) return null;
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(a.S, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(a.SC, 3));
    out.computeVertexNormals();
    return out;
  };
  return { g, tg, walk: slabGeo(walkS), lawn: slabGeo(lawnS), paint: slabGeo(paintS) };
}

/* ───── animated advert screens (Times Square style) ───── */
const ADS = [
  { bg: ["#ff3d7f", "#7b2ff7"], t: "BHAVAN'S BANK", s: "5% on savings · open an account today", i: "🏦" },
  { bg: ["#00b4d8", "#0077b6"], t: "DRINK WATER", s: "8 glasses a day = a stronger currency 💧", i: "💧" },
  { bg: ["#ff9e00", "#ff4800"], t: "FLY TO AGRA", s: "See the Taj Mahal · tickets from 30 coins", i: "✈️" },
  { bg: ["#06d6a0", "#118ab2"], t: "STUDY 60 MIN", s: "+60 knowledge · beat Centerpoint School", i: "📚" },
  { bg: ["#ffd60a", "#ff8500"], t: "DIWALI SALE", s: "Lights · sweets · fireworks · 50% off", i: "🪔" },
  { bg: ["#e63946", "#1d3557"], t: "GYM OPEN 24/7", s: "Work out 30 min · build your army", i: "🏋️" },
  { bg: ["#8338ec", "#3a0ca3"], t: "CITY METRO", s: "Ride anywhere in the country · 1.5 coins/km", i: "🚇" },
  { bg: ["#2ec4b6", "#011627"], t: "BEACH HOLIDAYS", s: "Jet skis · boats · cruises · Goa & Maldives", i: "🏖️" },
];
const screens: { c: HTMLCanvasElement; t: THREE.CanvasTexture; ad: number }[] = [];
function screen(k: number) {
  while (screens.length <= k) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    screens.push({ c, t, ad: screens.length * 3 });
  }
  return screens[k].t;
}
function drawScreens(time: number) {
  for (const [k, sc] of screens.entries()) {
    const ad = ADS[(Math.floor(time / 6) + sc.ad) % ADS.length];
    const u = (time % 6) / 6;
    const g = sc.c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 512, 256);
    const sh = Math.sin(time * 1.3 + k) * 0.5 + 0.5;
    gr.addColorStop(0, ad.bg[0]);
    gr.addColorStop(0.5 + sh * 0.4, ad.bg[1]);
    gr.addColorStop(1, ad.bg[0]);
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    // moving light sweep
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.beginPath();
    const sx = ((time * 220 + k * 140) % 900) - 200;
    g.moveTo(sx, 0);
    g.lineTo(sx + 90, 0);
    g.lineTo(sx - 30, 256);
    g.lineTo(sx - 120, 256);
    g.fill();
    const slide = Math.min(1, u * 5);
    g.font = "120px sans-serif";
    g.textAlign = "center";
    g.fillText(ad.i, 90, 160 + Math.sin(time * 4) * 6);
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = "bold 58px sans-serif";
    g.fillText(ad.t, 170 - (1 - slide) * 300, 120);
    g.font = "26px sans-serif";
    g.globalAlpha = slide;
    g.fillText(ad.s, 170, 170);
    g.globalAlpha = 1;
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, 236, 512 * u, 20);
    sc.t.needsUpdate = true;
  }
}
function AdTicker() {
  const last = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime - last.current < 0.1) return; // 10 fps is plenty for a billboard
    last.current = clock.elapsedTime;
    drawScreens(clock.elapsedTime);
  });
  return null;
}
function Billboards({ c }: { c: Chunk }) {
  const boards = useMemo(() => {
    const r = rng("ads:" + c.key);
    return c.boxes
      .filter((b) => !b.house && b.h > 24 && r() < 0.3)
      .slice(0, 3)
      .map((b, i) => {
        const w = Math.min(b.w * 0.75, 18);
        const h = w / 2;
        const side = r() < 0.5 ? 1 : -1;
        return { x: b.x, y: 6 + h / 2 + r() * Math.min(12, b.h - h - 8), z: b.z + side * (b.d / 2 + 0.25), w, h, rot: side > 0 ? 0 : Math.PI, k: (Math.abs(c.cx * 7 + c.cz * 3) + i) % 6 };
      });
  }, [c]);
  return (
    <>
      {boards.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]} rotation={[0, b.rot, 0]}>
          <mesh position={[0, 0, -0.12]}>
            <boxGeometry args={[b.w + 0.8, b.h + 0.8, 0.25]} />
            <meshStandardMaterial color="#1b1d22" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh>
            <planeGeometry args={[b.w, b.h]} />
            <meshBasicMaterial map={screen(b.k)} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function ChunkMesh({ c, style, night, wet, delay = 0 }: { c: Chunk; style: CityStyle; night: boolean; wet: boolean; delay?: number }) {
  const [ready, setReady] = useState(delay === 0);
  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(t);
  }, [ready, delay]);
  const built = useMemo(() => (ready ? buildChunk(c, style) : null), [ready, c, style]);
  useEffect(
    () => () => {
      if (built) for (const k of ["g", "tg", "walk", "lawn", "paint"] as const) built[k]?.dispose();
    },
    [built]
  );
  if (!built) return null;
  const snow = !!style.snow;
  return (
    <group>
      <mesh geometry={built.g} material={buildingMat("facade", night)} castShadow receiveShadow />
      {built.tg && <mesh geometry={built.tg} material={buildingMat("tower", night)} castShadow receiveShadow />}
      {built.walk && <mesh geometry={built.walk} material={groundMat("walk", wet, snow)} receiveShadow />}
      {built.lawn && <mesh geometry={built.lawn} material={groundMat("lawn", wet, snow)} receiveShadow castShadow={!MOBILE} />}
      {built.paint && <mesh geometry={built.paint} material={groundMat("paint", wet, snow)} receiveShadow />}
      {style.env === "city" && <Billboards c={c} />}
    </group>
  );
}

function Ground({ style, tel, wet, dirt }: { style: CityStyle; tel: React.RefObject<Tel>; wet: boolean; dirt?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = tel.current!;
    if (g.current) g.current.position.set(Math.round(t.x / 50) * 50, 0, Math.round(t.z / 50) * 50);
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).color.setHSL(0.55, 0.65, 0.52 + Math.sin(clock.elapsedTime * 0.8) * 0.02);
  });
  // real scanned surfaces (Poly Haven, CC0): asphalt roads, grass in the woods, paving or jungle dirt round the monument
  const snowy = !!style.snow && style.env !== "beach";
  const kind = style.env === "forest" ? "grass" : "asphalt";
  const tint = useMemo(() => "#" + new THREE.Color(style.ground).lerp(new THREE.Color("#ffffff"), kind === "grass" ? 0.45 : 0.62).getHexString(), [style.ground, kind]);
  const plaza = dirt ? "dirt" : "paving";
  return (
    <>
      <group ref={g}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[2600, 2600]} />
          {snowy ? (
            <meshStandardMaterial key="snow" color="#d3d9e2" normalMap={groundTex("sand", "nor", 700)} normalScale={new THREE.Vector2(0.55, 0.55)} roughness={wet ? 0.25 : 0.82} metalness={wet ? 0.35 : 0} />
          ) : (
            <meshStandardMaterial key={kind} map={groundTex(kind, "diff", 520)} normalMap={groundTex(kind, "nor", 520)} color={wet ? "#7d828c" : tint} roughness={wet ? 0.22 : 0.95} metalness={wet ? 0.3 : 0} />
          )}
        </mesh>
      </group>
      {/* the plaza around the monument */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[186, 186]} />
        {style.snow ? (
          <meshStandardMaterial key="snow" color="#f3f6fa" roughness={0.9} />
        ) : (
          <meshStandardMaterial key={plaza} map={groundTex(plaza, "diff", dirt ? 40 : 62)} normalMap={groundTex(plaza, "nor", dirt ? 40 : 62)} color={dirt ? "#e6e0cf" : "#f7f2ea"} roughness={wet ? 0.3 : 0.9} metalness={wet ? 0.25 : 0} />
        )}
      </mesh>
      {style.env === "beach" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, OCEAN_Z - 20]} receiveShadow>
            <planeGeometry args={[2600, 40]} />
            <meshStandardMaterial map={groundTex("sand", "diff", 433, 7)} normalMap={groundTex("sand", "nor", 433, 7)} color="#fff4dc" roughness={1} />
          </mesh>
          {/* the ocean surface itself is the reflective <Ocean> */}
          <Waves />
          {/* lifebuoys on posts along the beach (Poly Haven) */}
          <Suspense fallback={null}>
            {[-90, -30, 30, 90].map((x) => (
              <group key={x} position={[x, 0, OCEAN_Z - 34]}>
                <mesh position={[0, 1.1, 0]} castShadow>
                  <boxGeometry args={[0.16, 2.2, 0.16]} />
                  <meshStandardMaterial color="#f4f1ea" roughness={0.8} />
                </mesh>
                <RealModel url={PH("lifebuoy")} fit={false} position={[0, 1.55, 0.12]} scale={1.1} />
              </group>
            ))}
          </Suspense>
        </>
      )}
    </>
  );
}

function Waves() {
  // rolling surf: foam lines that build offshore, run up the sand and fade, plus wet sand at the waterline
  const lines = useRef<THREE.Mesh[]>([]);
  const foam = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 64;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512;
      const y = 32 + (Math.random() - 0.5) * 40 * Math.random();
      g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`;
      g.beginPath();
      g.arc(x, y, 1 + Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(30, 1);
    return t;
  }, []);
  useFrame(({ clock }) => {
    lines.current.forEach((m, i) => {
      if (!m) return;
      const u = (clock.elapsedTime * 0.12 + i / 5) % 1;
      m.position.z = OCEAN_Z + 70 - u * 68;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(u * Math.PI) * 0.85;
      m.scale.y = 0.6 + u * 1.6;
      foam.offset.x = clock.elapsedTime * 0.01;
    });
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, OCEAN_Z - 4]}>
        <planeGeometry args={[2600, 9]} />
        <meshPhysicalMaterial color="#c9b48a" roughness={0.25} clearcoat={0.6} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={(m) => void (m && (lines.current[i] = m))} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.16, OCEAN_Z + 20]}>
          <planeGeometry args={[2600, 3]} />
          <meshBasicMaterial map={foam} transparent depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

function ringColor(style: CityStyle, i: number) {
  if (style.snow) return i % 3 ? "#f2f6fb" : "#2f6b45";
  if (style.season === "autumn") return ["#e8742c", "#f2a516", "#c0392b", "#d9822b", "#8a9a3a"][i % 5];
  if (style.season === "spring") return i % 3 === 0 ? "#f6a6c1" : "#5fbf4a";
  if (style.season === "winter") return "#8d9a5a";
  return i % 5 === 0 ? "#f6a6c1" : "#4f9d4a";
}
function Plaza({ style, monument, night }: { style: CityStyle; monument: string | null; night: boolean }) {
  const lawn = style.snow ? "#f7f9fc" : style.season === "autumn" ? "#b4b55a" : style.season === "winter" ? "#9fb86a" : "#7cc35e";
  const beds = ["#ff6b8b", "#ffd166", "#f78c3b", "#c77dff"];
  const ring = useMemo(() => {
    const out: [number, number][] = [];
    for (let k = -84; k <= 84; k += 14) out.push([k, -86], [k, 86], [-86, k], [86, k]);
    return out;
  }, []);
  const quads: [number, number][] = [
    [-52, -52],
    [52, -52],
    [-52, 52],
    [52, 52],
  ];
  const grass = useMemo(
    () => ({
      areas: quads.map(([x, z]) => [x, z, 52] as [number, number, number]),
      beds: quads.flatMap(([x, z]) => [0, 1, 2, 3].map((i) => [x + (i % 2 ? 14 : -14), z + (i < 2 ? 14 : -14), 3.7] as [number, number, number])),
      flowers: quads.flatMap(([x, z]) => [0, 1, 2, 3].map((i) => [x + (i % 2 ? 14 : -14), z + (i < 2 ? 14 : -14), 3.2, beds[(i + (x > 0 ? 1 : 0)) % 4]] as [number, number, number, string])),
      tint: "#" + new THREE.Color(lawn).lerp(new THREE.Color("#ffffff"), 0.5).getHexString(),
    }),
    [lawn] // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <group>
      {!style.snow && <Grass areas={grass.areas} avoid={grass.beds} tint={grass.tint} density={MOBILE ? 0.6 : 2.4} />}
      {!style.snow && <Flowers beds={grass.flowers} colors={beds} density={MOBILE ? 4 : 9} />}
      {quads.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, 0.12, z]} receiveShadow>
            <boxGeometry args={[52, 0.24, 52]} />
            {style.snow ? <meshStandardMaterial key="snow" color={lawn} roughness={1} /> : <meshStandardMaterial key="grass" map={groundTex("grass", "diff", 13)} normalMap={groundTex("grass", "nor", 13)} color={new THREE.Color(lawn).lerp(new THREE.Color("#ffffff"), 0.55)} roughness={1} />}
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[x + (i % 2 ? 14 : -14), 0.35, z + (i < 2 ? 14 : -14)]} castShadow>
              <cylinderGeometry args={[3.2, 3.4, 0.5, 18]} />
              {style.snow ? <meshStandardMaterial color={beds[(i + (x > 0 ? 1 : 0)) % 4]} roughness={0.9} /> : <meshStandardMaterial map={groundTex("dirt", "diff", 2)} normalMap={groundTex("dirt", "nor", 2)} color="#8a6a52" roughness={1} />}
            </mesh>
          ))}
          {/* real benches (Poly Haven) facing the monument, with a pair of bins between them */}
          <Suspense fallback={null}>
            {[-1, 1].map((sd) => (
              <group key={sd} position={[x + sd * 8, 0, z - Math.sign(z) * 27.5]} rotation={[0, z > 0 ? Math.PI : 0, 0]}>
                {[-0.78, 0.78].map((o) => (
                  <RealModel key={o} url={PH("painted_wooden_bench")} fit={false} position={[o, 0, 0]} scale={1.3} />
                ))}
              </group>
            ))}
            <RealModel url={PH("metal_trash_can")} fit={false} position={[x, 0, z - Math.sign(z) * 27.9]} rotation={[0, z > 0 ? Math.PI : 0, 0]} />
          </Suspense>
        </group>
      ))}
      {ring.map(([x, z], i) => (
        <Prop key={i} root={style.snow ? "TreePine" : "TreeBroad"} leaf={ringColor(style, i)} position={[x, 0.2, z]} rotation={[0, i * 1.7, 0]} scale={0.85 + (i % 3) * 0.1} />
      ))}
      {/* floodlights so the monument glows at night */}
      {night && monument && (
        <>
          {[-1, 1].map((sd) => (
            <pointLight key={sd} position={[sd * 40, 10, 45]} intensity={800} distance={180} decay={1.6} color="#ffdcae" />
          ))}
          <pointLight position={[0, 90, 60]} intensity={1200} distance={260} decay={1.5} color="#ffe6cc" />
        </>
      )}
    </group>
  );
}

/** A dusting of snow over the plaza and the monument's base in winter. */
function Snowcaps({ monument }: { monument: string | null }) {
  const piles = useMemo(() => Array.from({ length: 40 }, (_, i) => [((i * 37) % 170) - 85, ((i * 71) % 170) - 85, 0.6 + (i % 4) * 0.4] as [number, number, number]), []);
  if (!monument) return null;
  return (
    <group>
      {piles.map(([x, z, s], i) =>
        Math.hypot(x, z) > 45 ? (
          <mesh key={i} position={[x, 0.1, z]} scale={[s * 2, s * 0.5, s * 1.6]}>
            <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#ffffff" roughness={1} />
          </mesh>
        ) : null
      )}
    </group>
  );
}

/* ───── trees & lamps (instanced) ───── */
/** Tree crown colour by season: spring blossom, summer green, autumn gold and red, winter snow. */
function crownColor(col: THREE.Color, season: Season, snow: boolean, r: () => number, blossom: boolean) {
  if (snow) return r() < 0.6 ? col.setHSL(0.6, 0.15, 0.93) : col.setHSL(0.3, 0.25, 0.42);
  if (season === "autumn") {
    const k = r();
    return k < 0.35 ? col.setHSL(0.08, 0.85, 0.55) : k < 0.6 ? col.setHSL(0.12, 0.85, 0.58) : k < 0.8 ? col.setHSL(0.01, 0.7, 0.5) : col.setHSL(0.25, 0.45, 0.42);
  }
  if (blossom || (season === "spring" && r() < 0.35)) return col.setHSL(0.94, 0.65, 0.8 + r() * 0.06);
  if (season === "winter") return col.setHSL(0.2 + r() * 0.06, 0.25, 0.42);
  return col.setHSL(0.27 + r() * 0.08, season === "monsoon" ? 0.65 : 0.5, 0.36 + r() * 0.1);
}

function Trees({ chunks, season, snow }: { chunks: Chunk[]; season: Season; snow: boolean }) {
  const trees = useMemo(() => chunks.flatMap((c) => c.trees), [chunks]);
  // Blender-made broadleaf, fir and palm, each split into trunk + leaves
  // real scanned pines and palms from Sketchfab, plus the Blender broadleaf whose crown turns with the seasons
  const kinds = { broad: useParts("TreeBroad"), pine: useRealParts(SF("pine"), { height: 9 }), palm: useRealParts(SF("palm"), { height: 8 }) };
  const refs = useRef<Record<string, (THREE.InstancedMesh | null)[]>>({ broad: [], pine: [], palm: [] });
  const MAX = 3000;
  useMemo(() => {
    for (const [k, list] of Object.entries(kinds)) for (const p of list) if ((p.leaves || k !== "broad") && !p.mat.userData.wind) {
      addWind(p.mat, k === "broad" ? 1 : 0.7); // the real trees bend from the root, trunk and all
      p.mat.userData.wind = true;
    }
  }, [kinds.broad, kinds.pine, kinds.palm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    const n: Record<string, number> = { broad: 0, pine: 0, palm: 0 };
    for (const t of trees.slice(0, MAX)) {
      const kind = t.kind === 1 ? "pine" : t.kind === 3 ? "palm" : "broad";
      const r = rng(`${t.x},${t.z}`);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      const sc = t.s * (kind === "pine" ? 1.15 : kind === "palm" ? 1 : 0.9 + r() * 0.25);
      m.compose(new THREE.Vector3(t.x, 0.2, t.z), q, new THREE.Vector3(sc, sc * (0.9 + r() * 0.25), sc));
      const i = n[kind]++;
      // photo-textured leaves only get a gentle per-tree variation (a frosty pale cast in snow)
      const leaf = kind === "pine" ? (snow && r() < 0.6 ? col.set("#e4ecf4") : col.setHSL(0.22 + r() * 0.1, 0.3, 0.8 + r() * 0.16)) : kind === "palm" ? col.setHSL(0.14 + r() * 0.06, 0.35, season === "winter" ? 0.72 : 0.84 + r() * 0.1) : crownColor(col, season, snow, r, t.kind === 2);
      refs.current[kind].forEach((im, k) => {
        if (!im) return;
        im.setMatrixAt(i, m);
        if (kinds[kind as keyof typeof kinds][k]?.leaves) im.setColorAt(i, leaf);
      });
    }
    for (const kind of Object.keys(refs.current))
      refs.current[kind].forEach((im) => {
        if (!im) return;
        im.count = n[kind];
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
      });
  }, [trees, season, snow, kinds.broad, kinds.pine, kinds.palm]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {(Object.keys(kinds) as (keyof typeof kinds)[]).map((kind) =>
        kinds[kind].map((p, k) => <instancedMesh key={kind + p.name} ref={(el) => void (refs.current[kind][k] = el)} args={[p.geo, p.mat, MAX]} castShadow={!MOBILE} receiveShadow={p.leaves} />)
      )}
    </>
  );
}

function Lamps({ chunks, night }: { chunks: Chunk[]; night: boolean }) {
  const lamps = useMemo(() => chunks.flatMap((c) => c.lamps), [chunks]);
  const pole = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const MAX = 1200;
  useEffect(() => {
    const m = new THREE.Matrix4();
    lamps.slice(0, MAX).forEach((l, i) => {
      pole.current!.setMatrixAt(i, m.makeTranslation(l.x, 2.6, l.z));
      head.current!.setMatrixAt(i, m.makeTranslation(l.x, 5.3, l.z));
    });
    for (const r of [pole, head]) {
      r.current!.count = Math.min(MAX, lamps.length);
      r.current!.instanceMatrix.needsUpdate = true;
      r.current!.computeBoundingSphere();
    }
  }, [lamps]);
  return (
    <>
      <instancedMesh ref={pole} args={[undefined, undefined, MAX]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 5.2, 6]} />
        <meshStandardMaterial color="#3b4150" />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, MAX]}>
        <sphereGeometry args={[0.38, 10, 8]} />
        <meshStandardMaterial color="#fff3c9" emissive="#ffcf6a" emissiveIntensity={night ? 2.2 : 0.1} />
      </instancedMesh>
    </>
  );
}

function Clouds() {
  const items = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: ((i * 173) % 1400) - 700, z: ((i * 311) % 1400) - 700, y: 140 + (i % 4) * 25, s: 10 + (i % 5) * 4 })), []);
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.position.x = (g.current.position.x + dt * 3) % 400;
  });
  return (
    <group ref={g}>
      {items.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {[
            [0, 0, 0, 1.2],
            [1.2, -0.2, 0.2, 0.9],
            [-1.1, -0.25, -0.1, 0.85],
            [0.4, 0.5, -0.3, 0.8],
          ].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}>
              <sphereGeometry args={[r, 12, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={1} transparent opacity={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ───── traffic: cartoon cars on every street around you ───── */
const CAR_COLS = ["#e74c3c", "#3498db", "#f1c40f", "#2ecc71", "#ffffff", "#9b59b6", "#e67e22", "#34495e", "#1abc9c", "#f78fb3"];
/* ───── traffic lights: a shared 24 s cycle; cars along x and along z take turns ───── */
const CYCLE = 24;
export function signalFor(alongX: boolean, time = performance.now() / 1000): "green" | "yellow" | "red" {
  const u = time % CYCLE;
  if (alongX) return u < 10 ? "green" : u < 12 ? "yellow" : "red";
  return u < 12 ? "red" : u < 22 ? "green" : "yellow";
}
const inPlaza = (x: number, z: number) => Math.abs(x) <= 100 && Math.abs(z) <= 100;

function Signals({ tel, style }: { tel: React.RefObject<Tel>; style: CityStyle }) {
  const R = 3; // intersections around you in each direction
  const n = (2 * R + 1) ** 2 * 4;
  const pole = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const lamp = useRef<THREE.InstancedMesh>(null);
  const last = useRef({ key: "", phase: "" });
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  useFrame(() => {
    const t = tel.current!;
    const cx = Math.round(t.x / CELL);
    const cz = Math.round(t.z / CELL);
    const now = performance.now() / 1000;
    const phase = signalFor(true, now) + signalFor(false, now);
    const key = `${cx},${cz}`;
    if (key === last.current.key && phase === last.current.phase) return;
    last.current = { key, phase };
    let k = 0;
    const off = ROAD / 2 + 0.9;
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const ix = (cx + i) * CELL;
        const iz = (cz + j) * CELL;
        const skip = inPlaza(ix, iz) || (style.env === "beach" && iz > OCEAN_Z - 50) || style.env === "forest";
        // four corner poles; two face traffic along x, two face traffic along z
        for (const [sx, sz, alongX] of [
          [1, 1, true],
          [-1, -1, true],
          [-1, 1, false],
          [1, -1, false],
        ] as [number, number, boolean][]) {
          const px = skip ? 0 : ix + sx * off;
          const pz = skip ? 0 : iz + sz * off;
          const y = skip ? -100 : 0;
          const rot = alongX ? (sx > 0 ? -Math.PI / 2 : Math.PI / 2) : sz > 0 ? 0 : Math.PI;
          q.setFromAxisAngle(up, rot);
          m.compose(new THREE.Vector3(px, y + 2.4, pz), q, new THREE.Vector3(1, 1, 1));
          pole.current!.setMatrixAt(k, m);
          m.compose(new THREE.Vector3(px, y + 4.3, pz), q, new THREE.Vector3(1, 1, 1));
          head.current!.setMatrixAt(k, m);
          const state = signalFor(alongX, now);
          const fwd = new THREE.Vector3(0, 0, 0.2).applyQuaternion(q);
          ["red", "yellow", "green"].forEach((c, li) => {
            m.makeTranslation(px + fwd.x, y + 4.75 - li * 0.45, pz + fwd.z);
            lamp.current!.setMatrixAt(k * 3 + li, m);
            const on = c === state;
            lamp.current!.setColorAt(k * 3 + li, col.set(on ? (c === "red" ? "#ff2a2a" : c === "yellow" ? "#ffc21a" : "#27e05a") : "#2a2a2e").multiplyScalar(on ? 2.2 : 1));
          });
          k++;
        }
      }
    for (const im of [pole, head, lamp]) {
      im.current!.instanceMatrix.needsUpdate = true;
      im.current!.computeBoundingSphere();
    }
    if (lamp.current!.instanceColor) lamp.current!.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={pole} args={[undefined, undefined, n]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.09, 0.11, 4.8, 8]} />
        <meshStandardMaterial color="#3b4150" metalness={0.6} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry args={[0.42, 1.45, 0.34]} />
        <meshStandardMaterial color="#1b1d22" roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={lamp} args={[undefined, undefined, n * 3]} frustumCulled={false}>
        <sphereGeometry args={[0.14, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** A traffic police officer on a podium at the nearest crossing, waving cars through. */
function Police({ tel, style }: { tel: React.RefObject<Tel>; style: CityStyle }) {
  const g = useRef<THREE.Group>(null);
  const [anim, setAnim] = useState<Anim>("cheer");
  useFrame(() => {
    const t = tel.current!;
    let cx = Math.round(t.x / CELL) * CELL;
    let cz = Math.round(t.z / CELL) * CELL;
    if (inPlaza(cx, cz)) cz = (cz >= 0 ? 3 : -3) * CELL;
    if (style.env === "beach" && cz > OCEAN_Z - 50) cz = Math.floor((OCEAN_Z - 60) / CELL) * CELL;
    if (g.current) g.current.position.set(cx, 0, cz);
    const want: Anim = signalFor(true) === "green" ? "cheer" : "interact";
    if (want !== anim) setAnim(want);
    if (g.current) g.current.rotation.y = signalFor(true) === "green" ? Math.PI / 2 : 0;
  });
  if (style.env === "forest") return null;
  return (
    <group ref={g}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1, 0.7, 20]} />
        <meshStandardMaterial color="#f4f1ea" />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.92, 1.02, 0.18, 20]} />
        <meshStandardMaterial color="#d23a3a" />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 0.06, 20]} />
        <meshStandardMaterial color="#f4f1ea" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.5, 6]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      <group position={[0, 0.7, 0]}>
        <Hero character="knight" anim={anim} height={1.75} />
        {/* hi-vis vest */}
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.3, 0.28, 0.45, 12, 1, true]} />
          <meshStandardMaterial color="#d6ff2a" emissive="#9acd00" emissiveIntensity={0.25} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 2, 0.35, Math.sin((i * Math.PI) / 2) * 2]}>
          <coneGeometry args={[0.22, 0.7, 12]} />
          <meshStandardMaterial color="#ff6a00" />
        </mesh>
      ))}
    </group>
  );
}

function Traffic({ style, tel }: { style: CityStyle; tel: React.RefObject<Tel>; night?: boolean }) {
  const N = style.env === "forest" ? 6 : MOBILE ? 22 : 40;
  // real cars from Sketchfab: private sedans in every colour, yellow taxis and the odd police cruiser
  const sedan = useRealParts(SF("sedan"), { length: 4.5 }, Math.PI, 0.8);
  const taxi = useRealParts(SF("taxi"), { length: 4.7 }, Math.PI);
  const cop = useRealParts(SF("police"), { length: 4.8 }, Math.PI);
  const parts = useMemo(() => {
    const out: { name: string; geo: THREE.BufferGeometry; mat: THREE.Material; paint: boolean; fleet: number }[] = [];
    [sedan, taxi, cop].forEach((list, fleet) =>
      list.forEach((p) => {
        const paint = fleet === 0 && /Chassis_Chassis/.test(p.name);
        let mat = p.mat;
        if (paint) {
          // metallic base coat under a glossy clear coat, like real car paint: the sky slides over it as cars turn
          const src = p.mat as THREE.MeshStandardMaterial;
          mat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, normalMap: src.normalMap, side: src.side });
        }
        out.push({ name: fleet + p.name, geo: p.geo, mat, paint, fleet });
      })
    );
    return out;
  }, [sedan, taxi, cop]);
  // each car belongs to one fleet and has its own slot in that fleet's instanced meshes (nothing hidden gets drawn)
  const fleetOf = (i: number) => (i % 10 === 7 ? 2 : i % 5 === 1 || i % 5 === 3 ? 1 : 0);
  const slots = useMemo(() => {
    const n = [0, 0, 0];
    return Array.from({ length: N }, (_, i) => n[fleetOf(i)]++);
  }, [N]);
  const fleetSize = useMemo(() => [0, 1, 2].map((f) => Array.from({ length: N }, (_, i) => fleetOf(i)).filter((x) => x === f).length), [N]);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const heads = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => Array.from({ length: N }, (_, i) => ({ axis: i % 2, line: 0, dir: 1, t: 0, v: 0, cruise: 9 + (i % 5) * 2.2, init: false, color: CAR_COLS[i % CAR_COLS.length] })), [N]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const m2 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const seat = useMemo(() => [new THREE.Matrix4().makeTranslation(-0.4, 1.2, 0.1), new THREE.Matrix4().makeTranslation(-0.4, 0.88, 0.15)], []);
  useEffect(() => {
    const c = new THREE.Color();
    parts.forEach((p, k) => {
      const im = refs.current[k];
      if (!im || !p.paint) return;
      cars.forEach((car, i) => fleetOf(i) === p.fleet && im.setColorAt(slots[i], c.set(car.color)));
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    });
    cars.forEach((_, i) => {
      heads.current?.setColorAt(i, c.setHSL(0.07, 0.45, 0.35 + (i % 4) * 0.1));
      bodies.current?.setColorAt(i, c.setHSL((i * 0.17) % 1, 0.5, 0.45));
    });
    if (heads.current?.instanceColor) heads.current.instanceColor.needsUpdate = true;
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  }, [cars, parts, slots]); // eslint-disable-line react-hooks/exhaustive-deps
  const respawn = (car: (typeof cars)[number], px: number, pz: number, r: () => number) => {
    const base = car.axis ? pz : px;
    let k = Math.round(base / CELL) + Math.floor(r() * 9) - 4;
    if (Math.abs(k * CELL) <= 100) k = k >= 0 ? 3 : -3;
    car.line = k * CELL;
    car.dir = r() < 0.5 ? 1 : -1;
    const along = car.axis ? px : pz;
    car.t = along + (r() - 0.5) * 500;
    car.v = car.cruise;
    car.init = true;
  };
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const t = tel.current!;
    const r = Math.random;
    const now = performance.now() / 1000;
    cars.forEach((car, i) => {
      if (!car.init) respawn(car, t.x, t.z, r);
      const along = car.axis ? t.x : t.z;
      if (Math.abs(car.t - along) > 330) respawn(car, t.x, t.z, r);
      const lane = car.dir * 3.4;
      let x = car.axis ? car.t : car.line + lane;
      let z = car.axis ? car.line - lane : car.t;
      let target = car.cruise;
      // 1) traffic lights: brake to the stop line on yellow/red
      const next = car.dir > 0 ? Math.ceil((car.t + 0.5) / CELL) * CELL : Math.floor((car.t - 0.5) / CELL) * CELL;
      const stop = next - car.dir * (ROAD / 2 + 3);
      const dStop = (stop - car.t) * car.dir;
      const cross = car.axis ? inPlaza(next, car.line) : inPlaza(car.line, next);
      const light = signalFor(car.axis === 1, now);
      if (!cross && light !== "green" && dStop > -0.5 && dStop < 28 && !(light === "yellow" && dStop < 4)) target = Math.min(target, Math.max(0, dStop) * 0.55);
      // 2) keep a safe gap to the car in front
      for (const o of cars) {
        if (o === car || o.axis !== car.axis || o.line !== car.line || o.dir !== car.dir) continue;
        const gap = (o.t - car.t) * car.dir;
        if (gap > 0 && gap < 22) target = Math.min(target, Math.max(0, (gap - 6.5) * 0.7));
      }
      // 3) stop for you
      const ahead = car.axis ? (t.x - x) * car.dir : (t.z - z) * car.dir;
      const side = car.axis ? Math.abs(t.z - z) : Math.abs(t.x - x);
      if (ahead > 0 && ahead < 10 && side < 2.3) target = 0;
      car.v += (target - car.v) * Math.min(1, dt * (target < car.v ? 3.5 : 1.2));
      car.t += car.dir * car.v * dt;
      // keep out of the monument plaza and the sea
      if (Math.abs(car.line) < 100 && Math.abs(car.t) < 100) car.t += car.dir * 200;
      if (style.env === "beach" && (car.axis ? car.line : car.t) > OCEAN_Z - 40) respawn(car, t.x, Math.min(t.z, OCEAN_Z - 200), r);
      x = car.axis ? car.t : car.line + lane;
      z = car.axis ? car.line - lane : car.t;
      q.setFromAxisAngle(up, car.axis ? (car.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : car.dir > 0 ? Math.PI : 0);
      m.compose(v.set(x, 0, z), q, one);
      const fl = fleetOf(i);
      refs.current.forEach((im, k) => parts[k]?.fleet === fl && im?.setMatrixAt(slots[i], m));
      heads.current?.setMatrixAt(i, m2.multiplyMatrices(m, seat[0]));
      bodies.current?.setMatrixAt(i, m2.multiplyMatrices(m, seat[1]));
    });
    for (const im of [...refs.current, heads.current, bodies.current]) {
      if (!im) continue;
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
  });
  return (
    <>
      {parts.map((p, k) => (
        <instancedMesh key={p.name} ref={(el) => void (refs.current[k] = el)} args={[p.geo, p.mat, Math.max(1, fleetSize[p.fleet])]} castShadow={!(p.mat as THREE.Material).transparent} frustumCulled={false} />
      ))}
      {/* the people driving */}
      <instancedMesh ref={heads} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[undefined, undefined, N]} frustumCulled={false}>
        <boxGeometry args={[0.38, 0.42, 0.26]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </>
  );
}

/* ───── citizens: the same characters as you, walking the sidewalks ───── */
const CAST: CharId[] = ["knight", "barbarian", "mage", "rogue", "hooded", "scholar", "explorer"];
function People({ tel, style }: { tel: React.RefObject<Tel>; style: CityStyle }) {
  const N = MOBILE ? 12 : 22;
  const refs = useRef<(THREE.Group | null)[]>([]);
  const ps = useMemo(() => Array.from({ length: N }, (_, i) => ({ axis: i % 2, line: 0, side: 1, dir: 1, t: 0, init: false, sp: 1.2 + (i % 4) * 0.2, who: CAST[i % CAST.length], h: 1.6 + (i % 5) * 0.06 })), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const t = tel.current!;
    ps.forEach((p, i) => {
      const g = refs.current[i];
      if (!g) return;
      const along = p.axis ? t.x : t.z;
      if (!p.init || Math.abs(p.t - along) > 140) {
        const base = p.axis ? t.z : t.x;
        p.line = (Math.round(base / CELL) + Math.floor(Math.random() * 5) - 2) * CELL;
        p.side = Math.random() < 0.5 ? 1 : -1;
        p.dir = Math.random() < 0.5 ? 1 : -1;
        p.t = along + (Math.random() - 0.5) * 220;
        p.init = true;
      }
      // wait at the kerb for the walk signal, then cross on the zebra
      const nextRoad = p.dir > 0 ? Math.ceil(p.t / CELL) * CELL : Math.floor(p.t / CELL) * CELL;
      const kerb = nextRoad - p.dir * (ROAD / 2 + 0.6);
      const dk = (kerb - p.t) * p.dir;
      const waiting = dk > 0 && dk < 0.9 && signalFor(p.axis === 1) !== "green" && !inPlaza(p.axis ? nextRoad : p.line, p.axis ? p.line : nextRoad);
      if (!waiting) p.t += p.dir * p.sp * dt;
      const off = p.side * (ROAD / 2 + 1.4);
      const x = p.axis ? p.t : p.line + off;
      const z = p.axis ? p.line + off : p.t;
      const hidden = (style.env === "beach" && z > OCEAN_Z - 10) || (Math.abs(x) < 93 && Math.abs(z) < 93 && Math.hypot(x, z) < 40);
      g.visible = !hidden;
      g.position.set(x, 0.22, z);
      (npcPos[i] ??= new THREE.Vector3()).set(x, 0, hidden ? 9999 : z);
      g.rotation.y = p.axis ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : p.dir > 0 ? 0 : Math.PI;
    });
  });
  return (
    <>
      {ps.map((p, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <Hero character={p.who} anim="walk" height={p.h} pace={p.sp / 1.9} />
        </group>
      ))}
    </>
  );
}

/* ───── you ───── */
function Player({ mode, view, character, tel, boxes, monumentR, style, onChunk, room, spawn }: { room?: typeof ROOM; spawn?: [number, number]; mode: Mode; view: View; character: CharId; tel: React.RefObject<Tel>; boxes: Box[]; monumentR: number; style: CityStyle; onChunk: (c: [number, number]) => void }) {
  const { camera } = useThree();
  const body = useRef<THREE.Group>(null);
  const spawnZ = monumentR >= 36 ? monumentR + 110 : monumentR + 48;
  const s = useRef({ x: spawn ? spawn[0] : 0, z: spawn ? spawn[1] : spawnZ, y: 0, yaw: style.env === "beach" ? Math.PI : 0, pitch: -0.04, speed: 0, face: 0, roof: null as Box | null });
  const [anim, setAnim] = useState<Anim>("idle");
  const [pace, setPace] = useState(1);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lastChunk = useRef("0,0");

  useFrame((_, dtRaw) => {
    const st = s.current;
    const dt = Math.min(0.05, dtRaw);
    const k = input.keys;
    if (parkRide.active && !room) {
      camera.position.lerp(parkRide.pos, Math.min(1, dt * 12));
      camera.lookAt(parkRide.look);
      if (body.current) body.current.visible = false;
      const tr = tel.current!;
      tr.x = parkRide.pos.x;
      tr.z = parkRide.pos.z;
      tr.speed = 8;
      tr.anim = "sit";
      input.look.dx = input.look.dy = 0;
      return;
    }
    if (k.has("q")) st.yaw += dt * 1.8;
    if (k.has("e")) st.yaw -= dt * 1.8;
    st.yaw -= input.look.dx * 0.0045;
    st.pitch = Math.max(-1.25, Math.min(0.75, st.pitch - input.look.dy * 0.0035));
    input.look.dx = input.look.dy = 0;
    const ride = isRide(mode);
    const fwd = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0) - input.y;
    const side = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0) + input.x;
    const running = mode === "run" || k.has("shift");
    const top = ride ? MODES[mode].speed : running ? MODES.run.speed : MODES.walk.speed;
    let mx = 0;
    let mz = 0;
    if (ride) {
      st.speed += (Math.max(-0.35, Math.min(1, fwd)) * top - st.speed) * Math.min(1, dt * (fwd ? 0.9 : 1.4));
      st.yaw -= side * dt * 1.7 * Math.min(1, Math.abs(st.speed) / 5) * Math.sign(st.speed || 1);
      st.face = st.yaw;
      mx = -Math.sin(st.yaw) * st.speed * dt;
      mz = -Math.cos(st.yaw) * st.speed * dt;
    } else {
      const len = Math.hypot(fwd, side);
      st.speed += ((len > 0.05 ? top * Math.min(1, len) : 0) - st.speed) * Math.min(1, dt * 8);
      if (len > 0.05) {
        const a = st.yaw + Math.atan2(-side, fwd);
        mx = -Math.sin(a) * st.speed * dt;
        mz = -Math.cos(a) * st.speed * dt;
        const d = Math.atan2(Math.sin(a - st.face), Math.cos(a - st.face));
        st.face += d * Math.min(1, dt * 10);
      }
    }
    let nx = st.x + mx;
    let nz = st.z + mz;
    const rad = ride ? (mode === "bus" ? 2 : 1.3) : 0.4;
    // lifts: ride up to any tall building's roof, and back down to the street
    if (input.lift) {
      input.lift = false;
      if (st.roof) {
        nx = st.roof.x;
        nz = st.roof.z + st.roof.d / 2 + 2.5;
        st.roof = null;
      } else {
        const b = boxes.find((b) => !b.house && b.h >= 18 && Math.abs(st.x - b.x) < b.w / 2 + 9 && Math.abs(st.z - b.z) < b.d / 2 + 9);
        if (b) {
          st.roof = b;
          nx = b.x;
          nz = b.z;
        }
      }
      st.x = nx;
      st.z = nz;
    }
    tel.current!.door = !room && !st.roof && boxes.some((b) => Math.abs(st.x - b.x) < b.w / 2 + 9 && Math.abs(st.z - b.z) < b.d / 2 + 9);
    const nearLift = st.roof || room ? 0 : boxes.find((b) => !b.house && b.h >= 18 && Math.abs(st.x - b.x) < b.w / 2 + 9 && Math.abs(st.z - b.z) < b.d / 2 + 9);
    tel.current!.lift = nearLift ? nearLift.h : 0;
    tel.current!.roof = st.roof ? st.roof.h : 0;
    if (st.roof) {
      // walk around the rooftop: stay inside the parapet, bump into taller towers
      const rf = st.roof;
      nx = Math.max(rf.x - rf.w / 2 + 0.8, Math.min(rf.x + rf.w / 2 - 0.8, nx));
      nz = Math.max(rf.z - rf.d / 2 + 0.8, Math.min(rf.z + rf.d / 2 - 0.8, nz));
      const towers = boxes.filter((b) => b !== rf && b.h > rf.h + 1 && Math.abs(b.x - rf.x) < rf.w && Math.abs(b.z - rf.z) < rf.d);
      [nx, nz] = collide(towers, nx, nz, rad);
    }
    // buildings
    const near = st.roof ? [] : room ? boxes : boxes.filter((b) => Math.abs(b.x - nx) < 60 && Math.abs(b.z - nz) < 60);
    const [cx, cz, hit] = collide(near, nx, nz, rad);
    nx = cx;
    nz = cz;
    if (room) {
      nx = Math.max(room.x0 + 0.4, Math.min(room.x1 - 0.4, nx));
      nz = Math.max(room.z0 + 0.4, Math.min(room.z1 - 0.5, nz));
    }
    // monument footprint
    const dm = Math.hypot(nx, nz);
    if (monumentR && dm < monumentR + rad) {
      nx = (nx / (dm || 1)) * (monumentR + rad);
      nz = (nz / (dm || 1)) * (monumentR + rad);
    }
    // water rules
    if (style.env === "beach") {
      const boat = mode === "jetski" || mode === "boat";
      if (boat && nz < OCEAN_Z + 3) nz = OCEAN_Z + 3;
      if (!boat && nz > OCEAN_Z + 4) nz = OCEAN_Z + 4;
    }
    if (hit && ride) st.speed *= 0.5;
    const moved = Math.hypot(nx - st.x, nz - st.z);
    if (ride) tel.current!.km += moved / 1000;
    st.x = nx;
    st.z = nz;
    const water = style.env === "beach" && st.z > OCEAN_Z;
    st.y = st.roof ? st.roof.h + (st.roof.roof === 2 ? 0 : 0) : water ? 0.2 + Math.sin(performance.now() / 400) * 0.08 : 0;

    if (body.current) {
      body.current.position.set(st.x, st.y, st.z);
      body.current.rotation.y = ride ? st.face : st.face + Math.PI; // the character model looks down +z
      body.current.visible = view !== "first";
    }
    const emoting = !ride && st.speed < 0.3 && input.emote.anim && performance.now() < input.emote.until;
    const a2: Anim = emoting ? (input.emote.anim as Anim) : ride ? (mode === "jetski" ? "sit" : "idle") : st.speed < 0.25 ? "idle" : st.speed > 3.6 ? "run" : "walk";
    if (a2 !== anim) setAnim(a2);
    const p2 = a2 === "walk" ? Math.max(0.6, st.speed / 1.9) : a2 === "run" ? Math.max(0.8, st.speed / 5.5) : 1;
    if (Math.abs(p2 - pace) > 0.12) setPace(Math.round(p2 * 10) / 10);

    // cameras
    if (view === "first") {
      const eye = mode === "bus" ? 2.6 : ride ? 1.3 : 1.6;
      camera.position.set(st.x, st.y + eye, st.z);
      camera.rotation.set(st.pitch, st.yaw, 0, "YXZ");
    } else {
      const dist = room ? Math.min(3.4, 3 * input.zoom) : (view === "drone" ? 34 : ride ? (mode === "bus" ? 15 : 10) : 5.2) * input.zoom;
      const pitch = view === "drone" ? Math.min(-0.45, st.pitch - 0.4) : st.pitch;
      const cx2 = st.x + Math.sin(st.yaw) * Math.cos(pitch) * dist;
      const cz2 = st.z + Math.cos(st.yaw) * Math.cos(pitch) * dist;
      const cy2 = st.y + (view === "drone" ? 4 : ride ? 3.2 : 2.2) - Math.sin(pitch) * dist;
      if (room) tmp.set(Math.max(room.x0 + 0.25, Math.min(room.x1 - 0.25, cx2)), Math.min(room.h - 0.25, Math.max(cy2, 1.2)), Math.max(room.z0 + 0.25, Math.min(room.z1 - 0.3, cz2)));
      else tmp.set(cx2, Math.max(cy2, 0.8), cz2);
      camera.position.lerp(tmp, Math.min(1, dt * 9));
      // aim a little above your head so towers and monuments fill the screen
      camera.lookAt(st.x - Math.sin(st.yaw) * 4, st.y + (view === "drone" ? 1 : ride ? 2.4 : 2.1), st.z - Math.cos(st.yaw) * 4);
    }
    const t = tel.current!;
    t.x = st.x;
    t.z = st.z;
    t.speed = Math.abs(st.speed);
    t.yaw = st.yaw;
    t.face = ride ? st.face : st.face + Math.PI;
    t.anim = a2;
    t.pitch = view === "first" ? st.pitch : 0;
    t.heading = ((Math.atan2(-Math.sin(st.yaw), -Math.cos(st.yaw)) * 180) / Math.PI + 360) % 360;
    const ck = room ? lastChunk.current : `${Math.floor(st.x / CHUNK_M)},${Math.floor(st.z / CHUNK_M)}`;
    if (ck !== lastChunk.current) {
      lastChunk.current = ck;
      onChunk([Math.floor(st.x / CHUNK_M), Math.floor(st.z / CHUNK_M)]);
    }
  });

  return (
    <group ref={body}>
      <Suspense fallback={null}>
        {mode === "cab" ? (
          <RealModel url={SF("taxi")} length={4.7} yaw={Math.PI} />
        ) : mode === "bus" ? (
          <Prop root="Bus" paint="#d6352b" />
        ) : mode === "jetski" ? (
          <Prop root="JetSki" paint="#f2c31a">
            <group position={[0, 0.62, 0.3]} scale={0.85} rotation={[0, Math.PI, 0]}>
              <Hero character={character} anim="sit" height={1.7} />
            </group>
          </Prop>
        ) : mode === "boat" ? (
          <Prop root="Boat">
            <group position={[0, 0.95, 1.6]} rotation={[0, Math.PI, 0]}>
              <Hero character={character} anim="idle" height={1.7} />
            </group>
          </Prop>
        ) : (
          <group>
            <Hero character={character} anim={anim} height={1.7} pace={pace} />
            {mode === "ski" &&
              [-0.13, 0.13].map((x) => (
                <mesh key={x} position={[x, 0.03, 0]}>
                  <boxGeometry args={[0.09, 0.03, 1.7]} />
                  <meshStandardMaterial color="#d23a3a" />
                </mesh>
              ))}
          </group>
        )}
      </Suspense>
    </group>
  );
}

function Car({ color, taxi }: { color: string; taxi?: boolean }) {
  return (
    <group rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[1.85, 0.8, 4.3]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.55, -0.1]} castShadow>
        <boxGeometry args={[1.6, 0.75, 2.2]} />
        <meshStandardMaterial color="#2b3a4f" roughness={0.1} metalness={0.5} />
      </mesh>
      {taxi && (
        <mesh position={[0, 2.05, -0.1]}>
          <boxGeometry args={[0.8, 0.25, 0.4]} />
          <meshStandardMaterial color="#ffffff" emissive="#fff3b0" emissiveIntensity={0.6} />
        </mesh>
      )}
      {[-1.35, 1.35].map((z) =>
        [-0.9, 0.9].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 0.38, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.38, 0.38, 0.3, 14]} />
            <meshStandardMaterial color="#1c1c22" />
          </mesh>
        ))
      )}
    </group>
  );
}
function BusModel() {
  return (
    <group>
      <mesh position={[0, 1.7, 0]} castShadow>
        <boxGeometry args={[2.5, 2.8, 11]} />
        <meshStandardMaterial color="#d6352b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[2.54, 0.9, 10.2]} />
        <meshStandardMaterial color="#26384d" roughness={0.1} metalness={0.5} />
      </mesh>
      {[-3.8, 3.6].map((z) =>
        [-1.2, 1.2].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 0.5, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.35, 16]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        ))
      )}
    </group>
  );
}
function JetSki({ character }: { character: CharId }) {
  return (
    <group>
      <mesh position={[0, 0.35, 0]} scale={[0.62, 0.3, 1.5]} castShadow>
        <sphereGeometry args={[1, 32, 16]} />
        <meshPhysicalMaterial color="#f2c31a" roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
      <mesh position={[0, 0.2, 0]} scale={[0.64, 0.12, 1.52]}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshStandardMaterial color="#1b1f2a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, -0.55]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.9, 8]} />
        <meshStandardMaterial color="#222" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* life jacket */}
      <mesh position={[0, 1.05, 0.3]}>
        <boxGeometry args={[0.55, 0.5, 0.36]} />
        <meshStandardMaterial color="#ff6a00" roughness={0.6} />
      </mesh>
      <group position={[0, 0.45, 0.3]} scale={0.85} rotation={[0, Math.PI, 0]}>
        <Hero character={character} anim="sit" height={1.7} />
      </group>
    </group>
  );
}
function BoatModel({ character }: { character: CharId }) {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} scale={[1.4, 0.6, 3.8]} castShadow>
        <sphereGeometry args={[1, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshPhysicalMaterial color="#ffffff" side={THREE.DoubleSide} roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.35, 3.7, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshStandardMaterial color="#c8935e" />
      </mesh>
      <mesh position={[0, 1.25, -0.8]} castShadow>
        <boxGeometry args={[1.5, 1, 1.3]} />
        <meshStandardMaterial color="#1f3a93" roughness={0.2} metalness={0.4} />
      </mesh>
      <group position={[0, 0.55, 1.1]} rotation={[0, Math.PI, 0]}>
        <Hero character={character} anim="idle" height={1.7} />
      </group>
    </group>
  );
}

/* ───── HUD helpers ───── */
function MiniMap({ tel, style }: { tel: React.RefObject<Tel>; style: CityStyle }) {
  const t = tel.current!;
  const S = 110;
  const scale = S / 400; // 400 m across
  const lines: number[] = [];
  for (let k = -5; k <= 5; k++) lines.push(Math.round(t.x / CELL + k) * CELL);
  const lz: number[] = [];
  for (let k = -5; k <= 5; k++) lz.push(Math.round(t.z / CELL + k) * CELL);
  const toX = (x: number) => S / 2 + (x - t.x) * scale;
  const toY = (z: number) => S / 2 + (z - t.z) * scale;
  return (
    <svg className="mini" width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <rect width={S} height={S} fill={style.env === "snow" ? "#eef2f7" : "#e8e2d4"} />
      {style.env === "beach" && <rect x={0} y={toY(OCEAN_Z)} width={S} height={S} fill="#7cc8ea" />}
      {lines.map((x) => (
        <rect key={"x" + x} x={toX(x) - 2} y={0} width={4} height={S} fill="#5b6170" />
      ))}
      {lz.map((z) => (
        <rect key={"z" + z} x={0} y={toY(z) - 2} width={S} height={4} fill="#5b6170" />
      ))}
      <circle cx={toX(0)} cy={toY(0)} r={6} fill="#ff9933" stroke="#16161d" strokeWidth={1.5} />
      <g transform={`translate(${S / 2},${S / 2}) rotate(${t.heading})`}>
        <path d="M0,-7 L5,6 L0,3 L-5,6 Z" fill="#1f3a93" stroke="#fff" strokeWidth={1} />
      </g>
    </svg>
  );
}

function Stick() {
  const [k, setK] = useState({ x: 0, y: 0 });
  const base = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    input.x = x;
    input.y = y;
    setK({ x, y });
  };
  const end = () => {
    input.x = input.y = 0;
    setK({ x: 0, y: 0 });
  };
  return (
    <div
      ref={base}
      className="xp-stick"
      onPointerDown={(e) => {
        (e.target as Element).setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.buttons && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <i style={{ transform: `translate(${k.x * 34}px, ${k.y * 34}px)` }} />
    </div>
  );
}
