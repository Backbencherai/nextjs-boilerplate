import type { ClipName, Hold } from "./moves";
import { smooth } from "./moves";
import type { Kit } from "./sports";
import type { ToolKind } from "./tools";

/**
 * One passage of play for every sport, in metres and seconds: where the ball is met, by whom and how.
 * x runs along the court, z towards the viewer; heights are the middle value of a point.
 */
export type V3 = [number, number, number];
/** How the ball travels to the next touch. */
type Way = "fly" | "roll" | "carry" | "hold" | "dribble" | "float" | "rest";
export type Touch = { t: number; at: V3; by?: number; clip?: ClipName; mirror?: boolean; how?: Way; face?: number };
export type Member = {
  team: 0 | 1 | 2; home: [number, number]; sex?: "m" | "f"; tool?: ToolKind; hold?: Hold; crouch?: number;
  /** How far they drift with the play. */
  roam?: number;
  way?: [number, number, number][];
  acts?: { t: number; clip: ClipName; mirror?: boolean; face?: number }[];
  special?: "skate" | "hurdle";
  /** What they do once the point is won. */
  after?: Hold;
};
export type View = { span: number; az: number; el: number; y: number; follow: number; at?: [number, number] };
export type Play = {
  len: number; touches: Touch[]; cast: Member[]; view: View;
  score?: { t: number; team: 0 | 1; word: string };
  colours?: [[string, string, string], [string, string, string]];
  sock?: number;
};

const E = Math.PI / 2, WEST = -E, EAST = E;
const man = (team: 0 | 1 | 2, x: number, z: number, o: Partial<Member> = {}): Member => ({ team, home: [x, z], ...o });
const every = (list: Member[], o: Partial<Member>) => list.map((m) => ({ ...o, ...m }));

const fielders = (list: [number, number][], o: Partial<Member> = {}) => list.map(([x, z]) => man(1, x, z, { crouch: 0.25, hold: "ready", roam: 0.12, ...o }));

const elevens = (sx: number, sz: number, tool?: ToolKind): Member[] => {
  const at = (x: number, z: number): [number, number] => [x * sx, z * sz], hold: Hold = tool ? "stick" : "relaxed", o = { tool, hold, crouch: tool ? 0.35 : 0 };
  return every([
    { team: 0, home: at(-46, 0), roam: 0.02, hold: "keeper", crouch: 0.3 },
    { team: 0, home: at(2, -20), roam: 0.2 }, { team: 0, home: at(-12, -8), roam: 0.2 }, { team: 0, home: at(-10, 9), roam: 0.2 }, { team: 0, home: at(6, 25), roam: 0.18 },
    { team: 0, home: at(2, 2), roam: 0.3 }, { team: 0, home: at(-6, -8), roam: 0.24 }, { team: 0, home: at(17, 13), roam: 0.1 }, { team: 0, home: at(24, -15), roam: 0.24 },
    { team: 0, home: at(35, -1), roam: 0.08 }, { team: 0, home: at(28, 6), roam: 0.28 },
    { team: 1, home: at(51.1, 0.2), roam: 0.035, hold: "keeper", crouch: 0.45, acts: [{ t: tool ? 6.42 : 6.98, clip: "dive", mirror: true, face: WEST }] },
    { team: 1, home: at(33, 15), way: [[0, 27, 14], [2.6, 27, 14.5], [4, 31, 18], [5.2, 35, 18.6], [6.5, 39.5, 12], [8, 42, 9], [10, 41, 8], [14, 40, 8]].map(([t, x, z]) => [t, x * sx, z * sz] as [number, number, number]) },
    { team: 1, home: at(41, -5.2), roam: 0.1 }, { team: 1, home: at(41, 3.4), roam: 0.14 }, { team: 1, home: at(36, -16), roam: 0.18 },
    { team: 1, home: at(24, 9), roam: 0.3 }, { team: 1, home: at(23, -1), roam: 0.3 }, { team: 1, home: at(26, -10), roam: 0.28 },
    { team: 1, home: at(9, 9), roam: 0.28 }, { team: 1, home: at(6, -5), roam: 0.28 }, { team: 1, home: at(11, -17), roam: 0.24 },
  ] as Member[], o);
};

const doubles = (x: number, z: number, net: number, tool: ToolKind): Member[] => every([
  man(0, -x, -z, { sex: "m" }), man(0, -net, z, { sex: "f" }), man(1, x, z, { sex: "m" }), man(1, net, -z, { sex: "f" }),
], { tool, hold: "racket", crouch: 0.4, roam: 0.06 });

export const plays: Record<Kit, Play> = {
  football: {
    len: 14, sock: 0.42, view: { span: 35, az: 0.3, el: 0.23, y: 2, follow: 0.92, at: [30, 0] }, cast: elevens(1, 1),
    score: { t: 7, team: 0, word: "GOAL" },
    touches: [
      { t: 0, at: [-6, 0.11, -8], by: 6, how: "carry" }, { t: 1.5, at: [2, 0.11, -5], by: 6, clip: "pass", how: "roll" },
      { t: 2.6, at: [20, 0.11, 14.5], by: 7, how: "carry" }, { t: 5.2, at: [33.5, 0.11, 20], by: 7, clip: "kick", how: "fly" },
      { t: 6.5, at: [43.2, 0.42, -3], by: 9, clip: "kick", how: "fly", face: 1.45 }, { t: 6.95, at: [52.9, 1.75, -2.5], how: "fly" },
      { t: 7.08, at: [54.2, 1.5, -2.6], how: "fly" }, { t: 7.62, at: [53.8, 0.11, -2.4], how: "roll" }, { t: 8.4, at: [53.4, 0.11, -2.1], how: "rest" },
    ],
  },
  hockey: {
    len: 13.5, sock: 0.42, view: { span: 33, az: 0.3, el: 0.24, y: 1.8, follow: 0.92, at: [26, 0] }, cast: every(elevens(0.87, 0.8, "stick"), { sex: "f" }),
    score: { t: 6.5, team: 0, word: "GOAL" }, colours: [["#1d63c9", "#12305f", "#ffffff"], ["#e8e9ea", "#c23b22", "#c23b22"]],
    touches: [
      { t: 0, at: [-5, 0.04, -6], by: 6, how: "carry" }, { t: 1.5, at: [2, 0.04, -4], by: 6, clip: "hit", how: "roll" },
      { t: 2.5, at: [17.5, 0.04, 11.5], by: 7, how: "carry" }, { t: 4.9, at: [29, 0.04, 15.6], by: 7, clip: "hit", how: "roll" },
      { t: 6, at: [39.4, 0.04, -1.8], by: 9, clip: "hit", how: "fly", face: 1.5 }, { t: 6.38, at: [46, 0.5, -1.1], how: "fly" }, { t: 6.55, at: [46.7, 0.3, -1.1], how: "roll" }, { t: 7.4, at: [46.4, 0.04, -0.8], how: "rest" },
    ],
  },
  futsal: {
    len: 10, sock: 0.4, view: { span: 26, az: 0.32, el: 0.25, y: 1.2, follow: 0.85, at: [10, 0] }, score: { t: 4.25, team: 0, word: "GOAL" },
    colours: [["#f0a417", "#1c2b52", "#ffffff"], ["#c22f3c", "#ffffff", "#ffffff"]],
    cast: [
      man(0, -17, 0, { hold: "keeper", crouch: 0.3, roam: 0.02 }), man(0, -4, -4, { roam: 0.2 }), man(0, 3, 5, { roam: 0.1 }), man(0, 11, -4.6, { roam: 0.12 }), man(0, 13, 1, { roam: 0.12 }),
      man(1, 19, 0.2, { hold: "keeper", crouch: 0.45, roam: 0.06, acts: [{ t: 4.2, clip: "dive", face: WEST }] }), man(1, 7.6, 3.6, { hold: "ready", crouch: 0.3, roam: 0.3 }), man(1, 13.6, -4.4, { hold: "ready", crouch: 0.3, roam: 0.18 }), man(1, 15.4, 1.6, { hold: "ready", crouch: 0.25, roam: 0.1 }), man(1, 4, -1.6, { hold: "ready", crouch: 0.2, roam: 0.34 }),
    ],
    touches: [
      { t: 0, at: [-6, 0.1, -4], by: 1, how: "carry" }, { t: 0.7, at: [-3.4, 0.1, -3.2], by: 1, clip: "pass", how: "roll" }, { t: 1.35, at: [3.4, 0.1, 5], by: 2, how: "carry" },
      { t: 2.35, at: [7, 0.1, 6.2], by: 2, clip: "pass", how: "roll" }, { t: 3.05, at: [12.4, 0.1, -3], by: 3, clip: "pass", how: "roll" },
      { t: 3.9, at: [14.8, 0.1, 1.2], by: 4, clip: "kick", how: "fly", face: 1.7 }, { t: 4.15, at: [20.2, 1.35, 0.9], how: "fly" }, { t: 4.26, at: [20.8, 1.1, 0.9], how: "fly" }, { t: 4.75, at: [20.5, 0.1, 0.9], how: "rest" },
    ],
  },
  handball: {
    len: 10, sock: 0.3, view: { span: 25, az: 0.32, el: 0.25, y: 1.4, follow: 0.8, at: [12, 0] }, score: { t: 4.35, team: 0, word: "GOAL" },
    colours: [["#1f9e8f", "#10363a", "#ffffff"], ["#c22f3c", "#ffffff", "#ffffff"]],
    cast: every([
      man(0, 6.4, -7.4), man(0, 7.4, -2.4), man(0, 7, 4.4), man(0, 14.4, -0.4, { roam: 0.04 }), man(0, 13, 8, { roam: 0.04 }), man(0, 13, -8.4, { roam: 0.04 }),
      man(1, 19.3, 0, { hold: "keeper", crouch: 0.35, roam: 0.09 }), ...[-6.4, -4, -1.6, 1, 3.6, 6.2].map((z, i) => man(1, 13.4 - (i === 3 || i === 4 ? 1 : 0) + Math.abs(z) * 0.1, z, { hold: "wide" as Hold, crouch: 0.35 })),
    ], { sex: "f", hold: "ready", crouch: 0.2, roam: 0.07 }),
    touches: [
      { t: 0, at: [6.6, 1.3, -7], by: 0, how: "hold" }, { t: 0.6, at: [7, 1.95, -6.8], by: 0, clip: "throwball", how: "fly" }, { t: 1.05, at: [7.8, 1.35, -2.2], by: 1, clip: "receive", how: "hold" },
      { t: 1.75, at: [8.3, 1.95, -2], by: 1, clip: "throwball", how: "fly" }, { t: 2.25, at: [7.6, 1.35, 4], by: 2, clip: "receive", how: "hold" },
      { t: 3.85, at: [11, 2.62, 2.6], by: 2, clip: "jumpthrow", how: "fly", face: 1.75 }, { t: 4.2, at: [20.2, 0.55, -1.05], how: "fly" }, { t: 4.35, at: [20.8, 0.4, -1.05], how: "fly" }, { t: 4.7, at: [20.5, 0.1, -0.9], how: "rest" },
    ],
  },
  tennis: {
    len: 12.5, sock: 0.17, view: { span: 29, az: 0.42, el: 0.26, y: 1.2, follow: 0.45 }, score: { t: 8.55, team: 1, word: "POINT" },
    colours: [["#ffffff", "#1d3f7a", "#1d3f7a"], ["#ff6b4a", "#ffffff", "#ffffff"]],
    cast: [man(0, -12.6, 0, { sex: "f", tool: "tennis", hold: "racket", crouch: 0.35, roam: 0.04 }), man(1, 12.6, 0, { sex: "f", tool: "tennis", hold: "racket", crouch: 0.35, roam: 0.04 })],
    touches: [
      { t: 0, at: [11.6, 1.1, -0.7], by: 1, how: "hold" }, { t: 1.4, at: [11.7, 2.68, -0.9], by: 1, clip: "serve", how: "fly" }, { t: 1.86, at: [-4.9, 0.035, -2.3], how: "fly" },
      { t: 2.2, at: [-11.9, 0.95, -3], by: 0, clip: "backhand", how: "fly" }, { t: 3.1, at: [8.4, 0.035, 2.5], how: "fly" }, { t: 3.5, at: [12.2, 0.95, 3.1], by: 1, clip: "backhand", how: "fly" },
      { t: 4.36, at: [-8.8, 0.035, 2.9], how: "fly" }, { t: 4.74, at: [-12.3, 0.95, 3.4], by: 0, clip: "forehand", how: "fly" }, { t: 5.6, at: [7.6, 0.035, -3.1], how: "fly" }, { t: 6, at: [11.6, 0.9, -3.8], by: 1, clip: "forehand", how: "fly" },
      { t: 6.8, at: [-8.6, 0.035, -3.5], how: "fly" }, { t: 7.14, at: [-11.6, 0.8, -4], by: 0, clip: "backhand", how: "fly" }, { t: 8.12, at: [3.4, 0.035, -0.6], how: "fly" }, { t: 8.5, at: [5.6, 0.95, -1], by: 1, clip: "forehand", how: "fly" },
      { t: 8.94, at: [-7.4, 0.035, 3.7], how: "fly" }, { t: 9.6, at: [-16.6, 0.035, 5.6], how: "roll" }, { t: 10.4, at: [-18, 0.035, 6], how: "rest" },
    ],
  },
  pickleball: {
    len: 11.5, sock: 0.17, view: { span: 17, az: 0.42, el: 0.25, y: 1, follow: 0.35 }, score: { t: 8.1, team: 0, word: "POINT" },
    cast: every([
      { team: 0, home: [-6.8, -1.4], sex: "m", way: [[0, -7.1, -1.2], [1.9, -7.1, -1.2], [4.2, -2.9, -1.4], [11.5, -3, -1.4]] }, { team: 0, home: [-2.7, 1.4], sex: "f" },
      { team: 1, home: [6.9, 1.3], sex: "m", way: [[0, 7.2, 1.3], [3.2, 7, 1.4], [5.2, 2.8, 1.4], [11.5, 3, 1.4]] }, { team: 1, home: [2.7, -1.4], sex: "f" },
    ] as Member[], { tool: "pickleball", hold: "racket", crouch: 0.42, roam: 0.05 }),
    touches: [
      { t: 0, at: [6.8, 1, 1.4], by: 2, how: "hold" }, { t: 0.7, at: [6.7, 0.7, 1.6], by: 2, clip: "dink", how: "fly" }, { t: 1.6, at: [-4.9, 0.037, -1.5], how: "fly" }, { t: 1.95, at: [-6.8, 0.68, -1.9], by: 0, clip: "backhand", how: "fly" },
      { t: 2.85, at: [4.8, 0.037, 1.1], how: "fly" }, { t: 3.16, at: [6.5, 0.66, 1.4], by: 2, clip: "backhand", how: "fly" }, { t: 4.05, at: [-1.5, 0.037, 1], how: "fly" }, { t: 4.36, at: [-2.4, 0.48, 1.1], by: 1, clip: "dink", how: "fly" },
      { t: 5.05, at: [1.4, 0.037, -1], how: "fly" }, { t: 5.34, at: [2.3, 0.46, -1.1], by: 3, clip: "dink", how: "fly" }, { t: 6.02, at: [-1.4, 0.037, 1.4], how: "fly" }, { t: 6.3, at: [-2.4, 0.46, 1.5], by: 1, clip: "dink", how: "fly" },
      { t: 6.98, at: [1.4, 0.037, -1.3], how: "fly" }, { t: 7.26, at: [2.3, 0.5, -1.4], by: 3, clip: "dink", how: "fly" }, { t: 8.0, at: [-2.5, 1.95, -0.9], by: 0, clip: "smash", how: "fly", face: 1.35 },
      { t: 8.32, at: [4.6, 0.037, 0.5], how: "fly" }, { t: 8.95, at: [9.6, 0.037, 1.4], how: "roll" }, { t: 9.6, at: [10.6, 0.037, 1.6], how: "rest" },
    ],
  },
  padel: {
    len: 11.5, sock: 0.17, view: { span: 22, az: 0.4, el: 0.27, y: 1.3, follow: 0.35 }, score: { t: 7.0, team: 1, word: "POINT" },
    colours: [["#c8f03c", "#14202b", "#14202b"], ["#ff6b4a", "#ffffff", "#ffffff"]],
    cast: doubles(8.6, 2.2, 3.2, "padel"),
    touches: [
      { t: 0, at: [8.6, 1, 1.4], by: 2, how: "hold" }, { t: 0.7, at: [8.5, 0.9, 1.3], by: 2, clip: "forehand", how: "fly" }, { t: 1.6, at: [-6.2, 0.035, -2.2], how: "fly" }, { t: 1.9, at: [-9.9, 1.05, -2.7], how: "fly" },
      { t: 2.25, at: [-8.2, 0.72, -3], by: 0, clip: "backhand", how: "fly" }, { t: 3.75, at: [7, 0.035, 1.5], how: "fly" }, { t: 4.08, at: [9.9, 1.3, 1.9], how: "fly" }, { t: 4.46, at: [8.1, 0.9, 2.1], by: 2, clip: "backhand", how: "fly" },
      { t: 5.3, at: [-4.4, 0.035, 1.4], how: "fly" }, { t: 5.66, at: [-6.2, 0.9, 2], by: 1, clip: "forehand", how: "fly" }, { t: 6.92, at: [2.6, 2.4, -0.6], by: 3, clip: "smash", how: "fly", face: -1.7 },
      { t: 7.26, at: [-5.4, 0.035, -0.2], how: "fly" }, { t: 7.5, at: [-9.9, 1.9, -0.6], how: "fly" }, { t: 8.15, at: [-6.4, 0.035, -1.1], how: "fly" }, { t: 8.7, at: [-4, 0.035, -1.6], how: "roll" }, { t: 9.4, at: [-3.2, 0.035, -1.7], how: "rest" },
    ],
  },
  badminton: {
    len: 10, sock: 0.17, view: { span: 16.5, az: 0.42, el: 0.23, y: 1.3, follow: 0.35 }, score: { t: 7.05, team: 1, word: "POINT" },
    colours: [["#f0a417", "#1c2b52", "#ffffff"], ["#c22f3c", "#ffffff", "#ffffff"]],
    cast: [man(0, -3.9, 0, { sex: "f", tool: "badminton", hold: "racket", crouch: 0.4, roam: 0.05 }), man(1, 3.9, 0, { sex: "f", tool: "badminton", hold: "racket", crouch: 0.4, roam: 0.05 })],
    touches: [
      { t: 0, at: [-2.4, 1.1, 0.7], by: 0, how: "hold" }, { t: 0.6, at: [-2.3, 0.85, 0.7], by: 0, clip: "dink", how: "float" }, { t: 1.95, at: [5.2, 2.42, -1.2], by: 1, clip: "smash", how: "float" }, { t: 3.2, at: [-5.3, 2.42, 1.2], by: 0, clip: "smash", how: "float" },
      { t: 4.45, at: [5.3, 2.4, 1.1], by: 1, clip: "smash", how: "float" }, { t: 5.4, at: [-2.1, 0.7, 1.6], by: 0, clip: "forehand", how: "float" }, { t: 6.7, at: [4.4, 2.6, -0.6], by: 1, clip: "smash", how: "float" }, { t: 7.0, at: [-4.8, 0.035, -1.5], how: "rest" },
    ],
  },
  squash: {
    len: 9, sock: 0.17, view: { span: 13, az: 0.5, el: 0.2, y: 1.5, follow: 0.12 }, score: { t: 7.05, team: 0, word: "POINT" },
    colours: [["#1d63c9", "#14202b", "#ffffff"], ["#f0a417", "#ffffff", "#14202b"]],
    cast: [man(0, 1.9, 1.1, { tool: "squash", hold: "racket", crouch: 0.45, roam: 0.06 }), man(1, 2.4, -1.2, { tool: "squash", hold: "racket", crouch: 0.45, roam: 0.06 })],
    touches: [
      { t: 0, at: [2.4, 1, 1.6], by: 0, how: "hold" }, { t: 0.6, at: [2.2, 0.75, 1.9], by: 0, clip: "backhand", how: "fly" }, { t: 0.95, at: [-4.8, 1.9, 0.3], how: "fly" }, { t: 1.42, at: [0.4, 0.03, -1.2], how: "fly" },
      { t: 1.75, at: [2.4, 0.72, -2.1], by: 1, clip: "forehand", how: "fly" }, { t: 2.1, at: [-4.8, 2.2, -0.5], how: "fly" }, { t: 2.62, at: [0.3, 0.03, 0.8], how: "fly" }, { t: 2.98, at: [2.1, 0.8, 1.8], by: 0, clip: "backhand", how: "fly" },
      { t: 3.3, at: [-4.8, 1.7, 0.6], how: "fly" }, { t: 3.78, at: [0.2, 0.03, -1], how: "fly" }, { t: 4.12, at: [2, 0.7, -1.9], by: 1, clip: "forehand", how: "fly" }, { t: 4.5, at: [-4.8, 2.4, 0.4], how: "fly" }, { t: 5.05, at: [0.6, 0.03, 1.4], how: "fly" },
      { t: 5.4, at: [2.3, 0.75, 2], by: 0, clip: "backhand", how: "fly" }, { t: 5.72, at: [-4.8, 0.62, -1.4], how: "fly" }, { t: 6.02, at: [-3.2, 0.03, -2], how: "fly" }, { t: 6.4, at: [-1.8, 0.03, -2.4], how: "fly" }, { t: 6.8, at: [-1, 0.03, -2.5], how: "roll" }, { t: 7.4, at: [-0.5, 0.03, -2.5], how: "rest" },
    ],
  },
  volleyball: {
    len: 11, sock: 0.2, view: { span: 21, az: 0.36, el: 0.24, y: 1.8, follow: 0.4 }, score: { t: 7.75, team: 1, word: "POINT" },
    colours: [["#1d63c9", "#ffffff", "#ffffff"], ["#f0a417", "#1c2b52", "#1c2b52"]],
    cast: every([
      man(0, -6.4, -2), man(0, -6.8, 1.6), man(0, -1.6, 0.4), man(0, -3.2, -3.4), man(0, -1.5, 2.8), man(0, -5, 0),
      man(1, 9.6, 2.4, { way: [[0, 9.9, 2.4], [0.8, 9.7, 2.4], [2.6, 6.2, 2], [11, 6.2, 2]] }), man(1, 5.4, -1.4), man(1, 1.7, 0.8), man(1, 3.4, 3.4), man(1, 1.6, -2.8), man(1, 6.6, 0.6),
    ], { sex: "f", hold: "ready", crouch: 0.4, roam: 0.09 }),
    touches: [
      { t: 0, at: [9.6, 1.2, 2.3], by: 6, how: "hold" }, { t: 0.7, at: [9.5, 2.45, 2.3], by: 6, clip: "smash", how: "fly" }, { t: 1.95, at: [-6, 0.75, -1.7], by: 0, clip: "dig", how: "fly" }, { t: 3.2, at: [-0.9, 2.15, 0.4], by: 2, clip: "setball", how: "fly" },
      { t: 4.3, at: [-0.85, 2.95, -3], by: 3, clip: "spike", how: "fly", face: 1.35 }, { t: 4.68, at: [5.2, 0.75, -1], by: 7, clip: "dig", how: "fly" }, { t: 6.05, at: [1.1, 2.15, 0.9], by: 8, clip: "setball", how: "fly" },
      { t: 7.25, at: [0.95, 2.95, 3.1], by: 9, clip: "spike", how: "fly", face: -1.75 }, { t: 7.62, at: [-4.6, 0.105, 2], how: "fly" }, { t: 8.5, at: [-10.8, 0.105, 3.4], how: "roll" }, { t: 9.4, at: [-12.4, 0.105, 3.8], how: "rest" },
    ],
  },
  basketball: {
    len: 10.5, sock: 0.22, view: { span: 21, az: 0.34, el: 0.23, y: 1.7, follow: 0.6, at: [6, 0] }, score: { t: 5.35, team: 0, word: "THREE" },
    colours: [["#f0a417", "#f0a417", "#1c2b52"], ["#5a2ea6", "#5a2ea6", "#ffffff"]],
    cast: [
      man(0, 5, 3, { crouch: 0.3 }), man(0, 9.2, -4.8, { roam: 0.02 }), man(0, 10.6, 3.6, { roam: 0.1 }), man(0, 4, -4.4, { roam: 0.12 }), man(0, 11.4, 6, { roam: 0.06 }),
      man(1, 3, 2.4, { hold: "wide", crouch: 0.5, way: [[0, 0.4, 0.8], [1.2, 3.6, 1.8], [2.4, 7.1, 2.3], [3.4, 7.6, 1], [5, 9, 0.6], [10.5, 8, 1]] }), man(1, 9.9, -3.2, { hold: "wide", crouch: 0.4, way: [[0, 9.9, -3], [3, 10, -3.1], [4.1, 10.5, -3.5], [5, 10.8, -2.6], [10.5, 10, -2.6]], acts: [{ t: 4.28, clip: "block" }] }),
      man(1, 11.2, 2.4, { hold: "wide", crouch: 0.3 }), man(1, 6, -3, { hold: "wide", crouch: 0.3 }), man(1, 12, 4.6, { hold: "wide", crouch: 0.3 }),
    ],
    touches: [
      { t: 0, at: [-2.4, 0.95, 1.2], by: 0, how: "dribble" }, { t: 2.45, at: [5.6, 1.35, 3], by: 0, clip: "chestpass", how: "fly" }, { t: 2.95, at: [9.3, 1.35, -4.7], by: 1, clip: "receive", how: "hold" },
      { t: 4.15, at: [9.35, 2.72, -4.6], by: 1, clip: "jumpshot", how: "fly", face: 0.59 }, { t: 5.2, at: [12.425, 3.1, 0], how: "fly" }, { t: 5.34, at: [12.425, 2.5, 0], how: "fly" }, { t: 5.86, at: [12.44, 0.12, 0.05], how: "fly" }, { t: 6.5, at: [12.7, 0.12, 0.7], how: "fly" }, { t: 6.94, at: [12.9, 0.12, 1.2], how: "roll" }, { t: 8, at: [13.3, 0.12, 2], how: "rest" },
    ],
  },
  cricket: {
    len: 11.5, sock: 0, view: { span: 23, az: 1.18, el: 0.2, y: 1.6, follow: 0.42, at: [-1, 0] }, score: { t: 6.7, team: 0, word: "SIX" },
    colours: [["#1d63c9", "#1d63c9", "#f0a417"], ["#f0a417", "#f0a417", "#1c2b52"]],
    cast: [
      man(0, -8.7, -0.3, { tool: "bat", hold: "bat", crouch: 0.2, roam: 0 }), man(0, 8, -1.9, { tool: "bat", hold: "relaxed", roam: 0, way: [[0, 8.6, -1.9], [2.6, 8.4, -1.9], [3.4, 6.6, -1.9], [5, 3, -1.9], [7.2, -2.4, -1.9], [8.7, -6.3, -1.5], [11.5, -6.7, -1.5]] }),
      man(1, 24, 0.9, { way: [[0, 23, 1], [0.4, 22.6, 1], [2.2, 11.7, 0.95], [2.7, 9.14, 0.9], [3.4, 7.5, 1.7], [4.4, 6.6, 2.6], [11.5, 6.4, 2.8]] }), man(1, -18, -0.2, { hold: "keeper", crouch: 0.75, roam: 0 }), man(2, 13.2, -0.9, { roam: 0, after: "cheer" }),
      ...fielders([[-19, -4.6], [-4, 24], [14, 22], [-6, -23], [16, -20], [38, -28], [-34, 24], [44, 10], [-30, -30]]),
    ],
    touches: [
      { t: 0, at: [22.6, 1.2, 1], by: 2, how: "hold" }, { t: 2.7, at: [8.9, 2.25, 0.8], by: 2, clip: "bowl", how: "fly", face: WEST }, { t: 3.1, at: [-4.7, 0.036, 0.15], how: "fly" }, { t: 3.2, at: [-8.14, 0.3, 0.1], by: 0, clip: "drive", how: "fly", face: 0 },
      { t: 7.3, at: [50, 5, -54], how: "rest" },
    ],
  },
  box: {
    len: 10, sock: 0, view: { span: 23, az: 0.5, el: 0.24, y: 1.5, follow: 0.5 }, score: { t: 4.6, team: 0, word: "SIX" },
    colours: [["#e23d57", "#1d2230", "#ffffff"], ["#1f9e8f", "#10363a", "#ffffff"]],
    cast: [
      man(0, -9.2, -0.3, { tool: "bat", hold: "bat", crouch: 0.2, roam: 0 }), man(0, 6.8, -1.9, { tool: "bat", hold: "relaxed", roam: 0 }),
      man(1, 13, 0.7, { way: [[0, 13.9, 0.9], [0.4, 13.6, 0.9], [1.7, 9.3, 0.85], [2.2, 7.44, 0.8], [2.9, 6, 1.4], [3.9, 5.4, 2.1], [10, 5.3, 2.2]] }), man(1, -13.4, -0.1, { hold: "keeper", crouch: 0.7, roam: 0 }), man(2, 11, -1.4, { roam: 0, after: "cheer" }),
      ...fielders([[-3, 5.6], [5, 5], [-4, -5.6], [4, -5], [11.6, 4.4]], { roam: 0.16 }),
    ],
    touches: [
      { t: 0, at: [13.6, 1.2, 0.8], by: 2, how: "hold" }, { t: 2.2, at: [7.2, 2.25, 0.7], by: 2, clip: "bowl", how: "fly", face: WEST }, { t: 2.68, at: [-5.6, 0.036, 0.12], how: "fly" }, { t: 2.8, at: [-8.64, 0.3, 0.1], by: 0, clip: "drive", how: "fly", face: 0 },
      { t: 4.3, at: [14.6, 4.6, -5], how: "fly" }, { t: 5.15, at: [12.6, 0.036, -4.2], how: "fly" }, { t: 5.8, at: [11.2, 0.036, -3.6], how: "roll" }, { t: 6.6, at: [10.2, 0.036, -3.2], how: "rest" },
    ],
  },
  kabaddi: {
    len: 10, sock: 0.17, view: { span: 15.5, az: 0.36, el: 0.27, y: 0.9, follow: 0 }, score: { t: 6.2, team: 0, word: "RAID POINT" }, touches: [],
    colours: [["#f0a417", "#1c2b52", "#ffffff"], ["#5a2ea6", "#5a2ea6", "#c8f03c"]],
    cast: [
      man(0, 0, 0, { hold: "wide", crouch: 0.75, way: [[0, -1.6, 0], [0.8, 0.6, 0.4], [1.7, 2, 1.7], [2.5, 2.9, 2], [3.2, 2.7, 0.4], [3.9, 3, -1.2], [4.5, 3.9, -1.9], [4.9, 4.1, -2], [5.5, 2.4, -1.2], [6.1, -0.6, -0.4], [7, -2.6, 0.2], [10, -2.4, 0.3]], acts: [{ t: 4.85, clip: "tag", face: EAST }, { t: 7.6, clip: "pump" }] }),
      ...[-3.4, -2.3, -1.1, 0, 1.1, 2.3, 3.4].map((z, i): Member => ({ team: 1, home: [5.5 - Math.abs(z) * 0.16, z], hold: i === 3 ? "wide" : "chain", crouch: 0.6, special: undefined, way: Array.from({ length: 21 }, (_, k): [number, number, number] => {
        // The chain swings round to face the raider, then gives chase.
        const t = k / 2, c = [[0, 0.4], [1.7, 1.7], [2.5, 2], [3.2, 0.4], [3.9, -1.2], [4.9, -2], [6, -0.8], [10, 0]].reduce((a, [q, v], n, l) => (t >= q && n < l.length - 1 ? v + ((l[n + 1][1] - v) * Math.min(1, (t - q) / (l[n + 1][0] - q))) : a), 0.4);
        const bow = 5.7 - 0.09 * (z - c * 0.5) ** 2 + 0.3 * Math.cos((z - c) * 0.7), chase = smooth((t - 4.9) / 1) * (1 - smooth((t - 7) / 2)) * (3 - Math.abs(z + 2) * 0.32);
        return [t, bow - Math.max(0, chase), z + c * 0.22];
      }) })),
      ...[-2.8, -1, 1, 2.8].map((z) => man(0, -4.9, z, { hold: "relaxed" as Hold, roam: 0 })),
    ],
  },
  skating: {
    len: 24, sock: 0.2, view: { span: 38, az: 0.34, el: 0.3, y: 0.6, follow: 0 }, touches: [],
    cast: Array.from({ length: 7 }, (_, i): Member => ({ team: (i % 2) as 0 | 1, home: [0, 0], sex: i % 3 === 0 ? "f" : "m", special: "skate" })),
  },
  track: {
    len: 14.5, sock: 0.12, view: { span: 23, az: 0.42, el: 0.17, y: 1.4, follow: 0.96, at: [0, 41] }, score: { t: 9.55, team: 0, word: "FINISH" }, touches: [],
    cast: Array.from({ length: 8 }, (_, i): Member => ({ team: (i % 2) as 0 | 1, home: [-26, 37.11 + i * 1.22], sex: "f", special: "hurdle" })),
  },
};

/** Where the ball sits when an action meets it, measured from the player: to their left, then ahead. */
export const meet: Record<ClipName, [number, number]> = {
  kick: [-0.09, 0.64], pass: [-0.08, 0.6], forehand: [-0.82, 0.46], backhand: [0.52, 0.5], dink: [-0.34, 0.78], smash: [-0.18, 0.42], serve: [-0.15, 0.45],
  dig: [0, 0.6], setball: [0, 0.22], spike: [-0.14, 0.34], block: [0, 0.3], jumpshot: [-0.08, 0.34], chestpass: [0, 0.58], receive: [0, 0.46], throwball: [-0.2, 0.42], jumpthrow: [-0.2, 0.4],
  drive: [0.62, 0.42], bowl: [-0.1, 0.24], hit: [-0.1, 0.72], dive: [0, 0], tag: [0, 0.7], pump: [0, 0],
};

/** Position of the last item that passes. (Array.findLastIndex is missing from iPhones that stopped at iOS 15.0 to 15.3.) */
export function lastIndex<T>(list: readonly T[], test: (item: T) => boolean) {
  let i = list.length;
  while (i-- > 0 && !test(list[i]));
  return i;
}
export const lastOf = <T,>(list: readonly T[], test: (item: T) => boolean): T | undefined => list[lastIndex(list, test)];

const G = 9.81;
/** The ball at a moment. Airborne stretches follow gravity exactly; a shuttle loses speed as feathers do. */
export function ballAt(play: Play, time: number, out: V3): V3 {
  const T = play.touches, n = T.length;
  if (!n) { out[0] = out[1] = out[2] = 0; return out; }
  let i = 0;
  while (i < n - 1 && time >= T[i + 1].t) i++;
  const a = T[i], b = T[Math.min(n - 1, i + 1)], s = b.t - a.t;
  if (i === n - 1 || s <= 0 || time <= a.t) { out[0] = a.at[0]; out[1] = a.at[1]; out[2] = a.at[2]; return out; }
  const f = (time - a.t) / s;
  let k = f, y = a.at[1] + (b.at[1] - a.at[1]) * f;
  if (a.how === "fly") y += (G * s * s * f * (1 - f)) / 2;
  else if (a.how === "float") {
    k = 1 - (1 - f) ** 1.55;
    const far = Math.abs(a.at[0] - b.at[0]);
    y = a.at[1] + (b.at[1] - a.at[1]) * f ** 1.3 + (s > 0.5 ? (3.1 * s * s + 0.12 * far) * 0.75 * Math.sin(Math.PI * f ** 1.12) : 0.1 * Math.sin(Math.PI * f));
  } else if (a.how === "roll") k = 1 - (1 - f) ** 1.25;
  else if (a.how === "carry") k = f + Math.sin(f * Math.PI * 2 * Math.round(s * 1.6)) * (0.16 / Math.max(1, s * 2));
  else if (a.how === "hold") { const c = smooth((time - (b.t - 0.42)) / 0.42); y = a.at[1] - 0.08 * Math.sin(Math.PI * f) + (b.at[1] - a.at[1]) * c; k = smooth(f); }
  else if (a.how === "dribble") { const m = Math.max(1, Math.round(s / 0.52)); y = 0.13 + (0.86 + (b.at[1] - 0.98) * smooth((f - 1 + 0.5 / m) * m * 2)) * Math.abs(Math.cos(Math.PI * m * f)) ** 1.25; }
  out[0] = a.at[0] + (b.at[0] - a.at[0]) * k; out[1] = y; out[2] = a.at[2] + (b.at[2] - a.at[2]) * k;
  return out;
}
export { EAST, WEST };
