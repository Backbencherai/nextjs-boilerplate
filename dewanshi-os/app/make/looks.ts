import type { Look } from "./made";

/* The free templates, and the colours each of them can wear */

export type LookInfo = { id: Look; name: string; line: string; night: boolean; open: string; /** the colours it wears until somebody picks others */ color: number };
export const INFO: Record<Look, LookInfo> = {
  hearts: { id: "hearts", name: "Written in hearts", line: "I love you in 117 languages, until it’s a heart", night: true, open: "tap the heart", color: 0 },
  letter: { id: "letter", name: "Love letter", line: "an envelope, a wax seal, your handwriting", night: false, open: "break the seal", color: 1 },
  stars: { id: "stars", name: "Our sky", line: "your two names, as a constellation", night: true, open: "tap to look up", color: 3 },
  ask: { id: "ask", name: "The question", line: "for asking something important, sweetly", night: false, open: "open me", color: 0 },
  movie: { id: "movie", name: "Now showing", line: "a ticket for two and a film about you", night: true, open: "tear the ticket", color: 0 },
  tape: { id: "tape", name: "Mixtape", line: "side A: every reason, in order", night: false, open: "press play", color: 2 },
};

export type Colors = { name: string; main: string; light: string; deep: string; pop: string; night: [string, string, string]; day: [string, string, string]; ink: string; turn: number; paper: [string, string] };
export const COLOR: Colors[] = [
  { name: "Rose", main: "#d92b54", light: "#ff9db4", deep: "#8f1438", pop: "#ffb84d", night: ["#4a1229", "#1f0813", "#0b0307"], day: ["#fff7f4", "#ffe6e9", "#fbc9d2"], ink: "#2b1620", turn: 0, paper: ["#fffdf8", "#fdf0ea"] },
  { name: "Sunset", main: "#c93f14", light: "#ffb68c", deep: "#7f220a", pop: "#ffcf5a", night: ["#5a2010", "#260c08", "#0d0403"], day: ["#fff8ee", "#ffe8d2", "#ffcba3"], ink: "#2e1710", turn: 32, paper: ["#fffdf6", "#fff1e2"] },
  { name: "Lavender", main: "#7c43d1", light: "#cfb2ff", deep: "#431a85", pop: "#ff9fcf", night: ["#35185f", "#160929", "#08030f"], day: ["#faf7ff", "#ece2ff", "#d4c0fb"], ink: "#20142e", turn: -66, paper: ["#fefdff", "#f3ecfe"] },
  { name: "Ocean", main: "#1766b3", light: "#9ad4ff", deep: "#0c3a6d", pop: "#ffbf80", night: ["#113a63", "#07182b", "#02070e"], day: ["#f4faff", "#dbeefe", "#b2dafa"], ink: "#0f2233", turn: -140, paper: ["#fcfeff", "#e9f4fc"] },
  { name: "Garden", main: "#16744f", light: "#9fe3c0", deep: "#0a4530", pop: "#ffc46b", night: ["#12402f", "#071b14", "#020a07"], day: ["#f5fcf7", "#def4e6", "#b7e3c8"], ink: "#10281f", turn: 156, paper: ["#fdfffb", "#ebf7ee"] },
];

/** the page wears its colours as variables, so one stylesheet does all of it */
export const dress = (c: Colors) =>
  ({
    "--main": c.main,
    "--light": c.light,
    "--deep": c.deep,
    "--pop": c.pop,
    "--n0": c.night[0],
    "--n1": c.night[1],
    "--n2": c.night[2],
    "--d0": c.day[0],
    "--d1": c.day[1],
    "--d2": c.day[2],
    "--inky": c.ink,
    "--turn": `${c.turn}deg`,
    "--pp": c.main,
  }) as React.CSSProperties;
