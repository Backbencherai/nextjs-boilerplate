/* Daily missions, XP and levels. Real-life missions are checked by the server against your logged day;
   Roam missions are tracked as you play. Four new missions every day, and missing a day never costs you anything. */
import type { DayLog } from "./rules";

export type Counter = "rideKm" | "walkKm" | "metro" | "cities" | "monuments" | "reports" | "thieves" | "social" | "lift" | "home" | "throws";
export interface Mission {
  id: string;
  icon: string;
  title: string;
  target: number;
  xp: number;
  coins: number;
  kind: "life" | "roam";
  stat?: (d: DayLog) => number;
  counter?: Counter;
}

export const MISSIONS: Mission[] = [
  // real life → your country (verified on the server)
  { id: "l-water", icon: "💧", title: "Drink 6 glasses of water", target: 6, xp: 40, coins: 30, kind: "life", stat: (d) => d.water },
  { id: "l-study", icon: "📚", title: "Study 30 minutes", target: 30, xp: 60, coins: 40, kind: "life", stat: (d) => d.study },
  { id: "l-work", icon: "🏋️", title: "Work out 20 minutes", target: 20, xp: 60, coins: 40, kind: "life", stat: (d) => d.workout },
  { id: "l-meal", icon: "🥗", title: "Eat 2 healthy meals", target: 2, xp: 40, coins: 30, kind: "life", stat: (d) => d.healthy },
  { id: "l-steps", icon: "👟", title: "Walk 5,000 steps", target: 5000, xp: 50, coins: 35, kind: "life", stat: (d) => d.steps },
  { id: "l-calm", icon: "🧘", title: "Meditate 10 minutes", target: 10, xp: 40, coins: 30, kind: "life", stat: (d) => d.meditation },
  { id: "l-sleep", icon: "😴", title: "Log 7 hours of sleep", target: 7, xp: 40, coins: 30, kind: "life", stat: (d) => d.sleep },
  // Roam adventures
  { id: "r-monument", icon: "🕌", title: "Visit a monument in Roam", target: 1, xp: 50, coins: 25, kind: "roam", counter: "monuments" },
  { id: "r-cab", icon: "🚕", title: "Ride a cab or bus for 2 km", target: 2, xp: 40, coins: 20, kind: "roam", counter: "rideKm" },
  { id: "r-walk", icon: "🚶", title: "Explore 1 km on foot", target: 1, xp: 40, coins: 20, kind: "roam", counter: "walkKm" },
  { id: "r-metro", icon: "🚇", title: "Take the metro or a cruise", target: 1, xp: 35, coins: 20, kind: "roam", counter: "metro" },
  { id: "r-cities", icon: "🗺️", title: "Visit 2 different places", target: 2, xp: 40, coins: 20, kind: "roam", counter: "cities" },
  { id: "r-hero", icon: "🚨", title: "Report an emergency", target: 1, xp: 60, coins: 30, kind: "roam", counter: "reports" },
  { id: "r-thief", icon: "🦹", title: "Catch a thief", target: 1, xp: 80, coins: 40, kind: "roam", counter: "thieves" },
  { id: "r-social", icon: "👋", title: "Chat or emote in Roam 3 times", target: 3, xp: 30, coins: 15, kind: "roam", counter: "social" },
  { id: "r-lift", icon: "🛗", title: "Ride a lift to a rooftop", target: 1, xp: 30, coins: 15, kind: "roam", counter: "lift" },
  { id: "r-home", icon: "🏠", title: "Visit an apartment", target: 1, xp: 25, coins: 15, kind: "roam", counter: "home" },
  { id: "r-throw", icon: "❄️", title: "Throw 10 snowballs or colours", target: 10, xp: 30, coins: 15, kind: "roam", counter: "throws" },
];
export const ALL_DONE_XP = 80;

export const utcDay = (t: number) => new Date(t).toISOString().slice(0, 10);
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** Today's four missions for a player: two from real life, two in Roam. */
export function todaysMissions(playerId: string, t: number): Mission[] {
  const day = utcDay(t);
  const pick = (kind: "life" | "roam", n: number) => {
    const pool = MISSIONS.filter((m) => m.kind === kind && m.counter !== "thieves" && m.counter !== "reports");
    const extra = kind === "roam" ? MISSIONS.filter((m) => m.counter === "thieves" || m.counter === "reports") : [];
    const all = [...pool, ...extra];
    const out: Mission[] = [];
    let k = hash(playerId + day + kind);
    while (out.length < n) {
      const m = all[k % all.length];
      if (!out.includes(m)) out.push(m);
      k = hash(String(k));
    }
    return out;
  };
  return [...pick("life", 2), ...pick("roam", 2)];
}

/** Level from XP: level 2 at 100 XP, 3 at 400, 4 at 900… */
export const levelOf = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
export const xpFor = (level: number) => 100 * (level - 1) ** 2;
export function levelProgress(xp: number) {
  const l = levelOf(xp);
  const a = xpFor(l);
  const b = xpFor(l + 1);
  return { level: l, into: xp - a, need: b - a, pct: (xp - a) / (b - a) };
}
export const TITLES = ["Citizen", "Councillor", "Mayor", "Governor", "Minister", "Chief Minister", "Deputy PM", "President", "World Leader", "Legend"];
export const titleOf = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 2))];
