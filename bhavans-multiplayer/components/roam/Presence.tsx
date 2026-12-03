"use client";
/* Live multiplayer in Roam: everyone in the same city sees each other walk, drive, chat and emote. */
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { api } from "@/lib/store";
import type { CharId } from "@/lib/game/rules";
import { Hero, type Anim } from "../three/Hero";
import { Prop } from "./props";
import { RealModel, SF } from "./Real";
import { beep } from "./Life";

export type Remote = {
  id: string;
  name: string;
  president: string;
  character: string;
  color: string;
  flag: string;
  x: number;
  z: number;
  face: number;
  anim: string;
  mode: string;
  inside: boolean;
  say?: string;
  sayId?: string;
  emote?: string;
  emoteId?: string;
  t: number;
};
export type Roamer = { id: string; place: string; placeName: string; name: string; country: string; flag: string; t: number };
type Live = { rec: Remote; x: number; z: number; face: number; sayText: string; sayUntil: number; lastSay?: string; emoteUntil: number; lastEmote?: string };

/** Interpolated state of everyone else, read every frame by the renderers. */
export const remotes = new Map<string, Live>();
export const EMOTES: { id: string; icon: string; label: string; anim: Anim }[] = [
  { id: "wave", icon: "👋", label: "Wave", anim: "interact" },
  { id: "cheer", icon: "🎉", label: "Cheer", anim: "cheer" },
  { id: "sit", icon: "🪑", label: "Sit", anim: "sit" },
  { id: "spar", icon: "⚔️", label: "Spar", anim: "attack" },
];
export const emoteAnim = (id?: string) => EMOTES.find((e) => e.id === id)?.anim;

type Me = { x: number; z: number; face?: number; anim?: string };
/** Posts your position and pulls everyone else's: about once a second with company, every 4 s when alone. */
export function usePresence({ place, placeName, tel, mode, inside, enabled }: { place: string; placeName: string; tel: React.RefObject<Me>; mode: string; inside: boolean; enabled: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const [roamers, setRoamers] = useState<Roamer[]>([]);
  const [version, setVersion] = useState(0);
  const out = useRef<{ say?: string; sayId?: string; emote?: string; emoteId?: string; sayUntil: number; emoteUntil: number }>({ sayUntil: 0, emoteUntil: 0 });
  const st = useRef({ place, left: "", lastWhere: 0, lastRoamers: 0 });
  const live = useRef({ mode, inside, placeName });
  live.current = { mode, inside, placeName };

  useEffect(() => {
    if (st.current.place !== place) {
      st.current.left = st.current.place;
      st.current.place = place;
      st.current.lastWhere = 0;
      remotes.clear();
      setIds([]);
    }
  }, [place]);

  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const now = Date.now();
      const t = tel.current!;
      const o = out.current;
      const s = st.current;
      const where = now - s.lastWhere > 30_000;
      const wantRoamers = now - s.lastRoamers > 10_000;
      const r = await api<{ others: Remote[]; roamers?: Roamer[] }>("/api/presence/", {
        place: s.place,
        placeName: live.current.placeName,
        x: t.x,
        z: t.z,
        face: t.face ?? 0,
        anim: t.anim ?? "idle",
        mode: live.current.mode,
        inside: live.current.inside,
        say: now < o.sayUntil ? o.say : undefined,
        sayId: now < o.sayUntil ? o.sayId : undefined,
        emote: now < o.emoteUntil ? o.emote : undefined,
        emoteId: now < o.emoteUntil ? o.emoteId : undefined,
        left: s.left || undefined,
        where,
        roamers: wantRoamers,
      });
      if (stop) return;
      if (r.ok) {
        s.left = "";
        if (where) s.lastWhere = now;
        if (r.roamers) {
          s.lastRoamers = now;
          setRoamers(r.roamers);
        }
        const seen = new Set<string>();
        for (const rec of r.others) {
          seen.add(rec.id);
          let l = remotes.get(rec.id);
          if (!l) {
            l = { rec, x: rec.x, z: rec.z, face: rec.face, sayText: "", sayUntil: 0, emoteUntil: 0 };
            remotes.set(rec.id, l);
            beep(660, 0.12, "sine", 0.04);
            beep(880, 0.14, "sine", 0.04, 0.12);
          }
          l.rec = rec;
          if (rec.sayId && rec.sayId !== l.lastSay) {
            l.lastSay = rec.sayId;
            l.sayText = rec.say ?? "";
            l.sayUntil = performance.now() + 6000;
            beep(1200, 0.06, "sine", 0.03);
          }
          if (rec.emoteId && rec.emoteId !== l.lastEmote) {
            l.lastEmote = rec.emoteId;
            l.emoteUntil = performance.now() + 3200;
          }
        }
        for (const k of [...remotes.keys()]) if (!seen.has(k)) remotes.delete(k);
        setIds([...remotes.keys()].sort());
        setVersion((v) => v + 1);
      }
      timer = setTimeout(tick, remotes.size ? 1000 : 4000);
    };
    timer = setTimeout(tick, 300);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [enabled, tel]);

  const say = useCallback((text: string) => {
    const t = text.trim().slice(0, 90);
    if (!t) return;
    out.current.say = t;
    out.current.sayId = Math.random().toString(36).slice(2, 10);
    out.current.sayUntil = Date.now() + 6000;
  }, []);
  const emote = useCallback((id: string) => {
    out.current.emote = id;
    out.current.emoteId = Math.random().toString(36).slice(2, 10);
    out.current.emoteUntil = Date.now() + 3200;
  }, []);
  return { ids, roamers, version, say, emote, mySay: out };
}

function Other({ id, version }: { id: string; version: number }) {
  const g = useRef<THREE.Group>(null);
  const l = remotes.get(id);
  useFrame((_, dt) => {
    const r = remotes.get(id);
    if (!r || !g.current) return;
    const k = Math.min(1, dt * 6);
    r.x += (r.rec.x - r.x) * k;
    r.z += (r.rec.z - r.z) * k;
    const d = Math.atan2(Math.sin(r.rec.face - r.face), Math.cos(r.rec.face - r.face));
    r.face += d * k;
    g.current.position.set(r.x, 0, r.z);
    g.current.rotation.y = r.face;
    g.current.visible = !r.rec.inside;
  });
  if (!l) return null;
  const rec = l.rec;
  const now = performance.now();
  const anim = (now < l.emoteUntil ? emoteAnim(rec.emote) : undefined) ?? ((["idle", "walk", "run", "cheer", "attack", "sit", "interact"].includes(rec.anim) ? rec.anim : "idle") as Anim);
  const bubble = now < l.sayUntil ? l.sayText : "";
  const emoji = now < l.emoteUntil ? EMOTES.find((e) => e.id === rec.emote)?.icon : "";
  void version;
  return (
    <group ref={g} position={[l.x, 0, l.z]}>
      {rec.mode === "cab" ? (
        <Suspense fallback={null}>
          <RealModel url={SF("taxi")} length={4.7} yaw={Math.PI} />
        </Suspense>
      ) : rec.mode === "bus" ? (
        <Prop root="Bus" paint="#d6352b" />
      ) : rec.mode === "boat" ? (
        <Prop root="Boat" />
      ) : rec.mode === "jetski" ? (
        <Prop root="JetSki" paint={rec.color} />
      ) : (
        <Hero character={rec.character as CharId} anim={anim} height={1.7} />
      )}
      <Html position={[0, rec.mode === "bus" ? 4 : 2.35, 0]} center distanceFactor={9} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <div className="ptag">
          {bubble && <div className="pbubble">{bubble}</div>}
          {emoji && <div className="pemoji">{emoji}</div>}
          <div className="pname" style={{ borderColor: rec.color }}>
            <img src={`/flags/${rec.flag}.svg`} alt="" />
            <b>{rec.president}</b>
            <small>{rec.name}</small>
          </div>
        </div>
      </Html>
    </group>
  );
}

/** Renders every other player in this place. */
export function Others({ ids, version, hidden }: { ids: string[]; version: number; hidden?: boolean }) {
  if (hidden) return null;
  return (
    <>
      {ids.map((id) => (
        <Other key={id} id={id} version={version} />
      ))}
    </>
  );
}
