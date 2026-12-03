"use client";
/* Daily missions, levels and the level-up celebration. */
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/lib/store";
import { levelProgress, titleOf, todaysMissions, utcDay, type Mission } from "@/lib/game/missions";
import { onProgress, progress } from "@/lib/progress";

export type MissionView = Mission & { have: number; done: boolean; claimed: boolean };

const asked = new Set<string>(); // shared by every component that shows missions, so each is claimed once

export function useMissions(autoClaim = false) {
  const n = useGame((s) => s.nation);
  const claim = useGame((s) => s.claimMission);
  const [, bump] = useState(0);
  useEffect(() => {
    const off = onProgress(() => bump((x) => x + 1));
    const t = setInterval(() => bump((x) => x + 1), 5000);
    return () => {
      off();
      clearInterval(t);
    };
  }, []);
  const now = Date.now();
  const day = utcDay(now);
  const list: MissionView[] = useMemo(() => {
    if (!n) return [];
    const claimed = n.missions?.key === day ? n.missions.done : [];
    return todaysMissions(n.id, now).map((m) => {
      const have = m.kind === "life" ? (n.day.key ? m.stat!(n.day) : 0) : progress(m.counter!);
      return { ...m, have, done: have >= m.target, claimed: claimed.includes(m.id) };
    });
  }, [n, day, now]); // eslint-disable-line react-hooks/exhaustive-deps
  // finished missions are claimed automatically (the server re-checks them)
  useEffect(() => {
    if (!autoClaim) return;
    for (const m of list)
      if (m.done && !m.claimed && !asked.has(day + m.id)) {
        asked.add(day + m.id);
        claim(m.id, m.have);
      }
  }, [list, claim, day, autoClaim]);
  return { list, xp: n?.xp ?? 0, ...levelProgress(n?.xp ?? 0) };
}

const fmtHave = (m: MissionView) => (m.target >= 1000 ? `${Math.floor(m.have).toLocaleString()} / ${m.target.toLocaleString()}` : m.counter === "rideKm" || m.counter === "walkKm" ? `${m.have.toFixed(1)} / ${m.target} km` : `${Math.min(Math.floor(m.have), m.target)} / ${m.target}`);

export function LevelBadge({ small }: { small?: boolean }) {
  const { level, pct } = useMissions();
  return (
    <span className={`lvl-badge ${small ? "sm" : ""}`} title={`${titleOf(level)} · level ${level}`}>
      <svg viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="15.5" className="track" />
        <circle cx="18" cy="18" r="15.5" className="fill" strokeDasharray={`${pct * 97.4} 97.4`} />
      </svg>
      <b>{level}</b>
    </span>
  );
}

/** Compact tracker for Roam. */
export function MissionTracker() {
  const { list, level } = useMissions(true);
  const [open, setOpen] = useState(false);
  const left = list.filter((m) => !m.claimed).length;
  return (
    <div className={`mtrack ${open ? "open" : ""}`}>
      <button className="mtrack-h" onClick={() => setOpen((v) => !v)}>
        <LevelBadge small />
        <span>
          🎯 {left ? `${4 - left}/4 missions` : "All missions done!"} <small>· {titleOf(level)}</small>
        </span>
      </button>
      {open && (
        <div className="mtrack-list">
          {list.map((m) => (
            <div key={m.id} className={`mrow ${m.claimed ? "ok" : ""}`}>
              <span className="mi">{m.claimed ? "✅" : m.icon}</span>
              <div className="grow">
                <b>{m.title}</b>
                <div className="mbar">
                  <i style={{ width: `${Math.min(100, (m.have / m.target) * 100)}%` }} />
                </div>
                <small>
                  {fmtHave(m)} · +{m.xp} XP {m.kind === "life" && "· real life"}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Card for the Home page. */
export function MissionsCard() {
  const { list, level, into, need, pct, xp } = useMissions(true);
  return (
    <section className="card mcard">
      <div className="card-h">
        <h3>🎯 Today&apos;s missions</h3>
        <Link className="btn sm" href="/roam/">
          🧭 Roam
        </Link>
      </div>
      <div className="mlevel">
        <LevelBadge />
        <div className="grow">
          <b>
            Level {level} · {titleOf(level)}
          </b>
          <div className="mbar big">
            <i style={{ width: `${pct * 100}%` }} />
          </div>
          <small className="muted">
            {into} / {need} XP to level {level + 1} · {xp} XP total
          </small>
        </div>
      </div>
      {list.map((m) => (
        <div key={m.id} className={`mrow ${m.claimed ? "ok" : ""}`}>
          <span className="mi">{m.claimed ? "✅" : m.icon}</span>
          <div className="grow">
            <b>{m.title}</b>
            <div className="mbar">
              <i style={{ width: `${Math.min(100, (m.have / m.target) * 100)}%` }} />
            </div>
            <small className="muted">
              {fmtHave(m)} · +{m.xp} XP · +{m.coins} coins · {m.kind === "life" ? "log it in real life" : "do it in Roam"}
            </small>
          </div>
        </div>
      ))}
      <p className="tiny muted" style={{ margin: 0 }}>
        New missions every day. Finish all four for +80 bonus XP. Missing a day never costs you anything.
      </p>
    </section>
  );
}

function fanfare() {
  try {
    const ac = new AudioContext();
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = ac.currentTime + i * 0.13;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 3 ? 0.9 : 0.25));
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 1);
    });
  } catch {}
}

/** Full-screen celebration when you reach a new level. */
export function LevelUp() {
  const lv = useGame((s) => s.levelUp);
  const clear = useGame((s) => s.clearLevelUp);
  useEffect(() => {
    if (!lv) return;
    fanfare();
    navigator.vibrate?.([80, 60, 160]);
    const t = setTimeout(clear, 4200);
    return () => clearTimeout(t);
  }, [lv, clear]);
  return (
    <AnimatePresence>
      {lv && (
        <motion.div className="lvlup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={clear}>
          <div className="lvlup-burst">
            {Array.from({ length: 36 }).map((_, i) => (
              <i key={i} style={{ ["--a" as string]: `${i * 10}deg`, ["--d" as string]: `${(i % 6) * 40}ms`, background: ["#f6d27a", "#ffffff", "#7b8cff", "#ff8fb1"][i % 4] }} />
            ))}
          </div>
          <motion.div className="lvlup-card" initial={{ scale: 0.6, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
            <small>LEVEL UP</small>
            <b>{lv}</b>
            <span>{titleOf(lv)}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
