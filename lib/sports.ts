// Every court is described once, in metres, with the origin at its centre and x along its length.
// The 3D scene, the plan drawings and the plot planner all read from this file.

export type Mark =
  | { t: "l"; p: [number, number, number, number]; dash?: boolean }
  | { t: "a"; c: [number, number]; r: number; a: [number, number]; dash?: boolean }
  | { t: "r"; p: [number, number, number, number]; fill?: string; line?: boolean; round?: number }
  | { t: "dot"; c: [number, number] };

export type SurfaceKey = "acrylic" | "turf" | "wood" | "vinyl" | "track";
export type Kit =
  | "tennis" | "badminton" | "volleyball" | "pickleball" | "padel" | "football" | "futsal"
  | "handball" | "hockey" | "basketball" | "cricket" | "box" | "track" | "kabaddi" | "squash" | "skating";
/** Ball position: x, y (across), height. `peak` is the arc's extra height on the way there. */
export type Hop = { at: [number, number, number]; peak: number; s: number };

export type Sport = {
  slug: string;
  name: string;
  size: [number, number];
  /** Space including run-off, used for drawing and planning. */
  total: [number, number];
  colors: { court: string; apron: string };
  finish: SurfaceKey;
  surfaces: SurfaceKey[];
  setting: "Outdoor" | "Indoor" | "Indoor or outdoor";
  marks: Mark[];
  lineW: number;
  kit: Kit;
  ball: { r: number; color: string; hops: Hop[] };
  facts: [string, string][];
  note: string;
};

const PI = Math.PI;
const box = (x: number, y: number, w: number, h: number): Mark => ({ t: "r", p: [x, y, w, h], line: true });
const line = (a: number, b: number, c: number, d: number, dash = false): Mark => ({ t: "l", p: [a, b, c, d], dash });
const arc = (x: number, y: number, r: number, a0: number, a1: number, dash = false): Mark => ({ t: "a", c: [x, y], r, a: [a0, a1], dash });
const circle = (x: number, y: number, r: number) => arc(x, y, r, 0, PI * 2);
const fill = (x: number, y: number, w: number, h: number, c: string): Mark => ({ t: "r", p: [x, y, w, h], fill: c });

/** Repeats the marks of the left end (negative x) at the right end. */
const bothEnds = (m: Mark[]): Mark[] => [
  ...m,
  ...m.map((k): Mark => {
    if (k.t === "l") return { ...k, p: [-k.p[0], k.p[1], -k.p[2], k.p[3]] };
    if (k.t === "a") return { ...k, c: [-k.c[0], k.c[1]], a: [PI - k.a[1], PI - k.a[0]] };
    if (k.t === "r") return { ...k, p: [-k.p[0] - k.p[2], k.p[1], k.p[2], k.p[3]] };
    return { ...k, c: [-k.c[0], k.c[1]] };
  }),
];
const perimeter = (l: number, w: number) => box(-l / 2, -w / 2, l, w);

const goalD = (half: number, post: number, r: number, dash = false): Mark[] => [
  arc(-half, -post, r, -PI / 2, 0, dash),
  line(-half + r, -post, -half + r, post, dash),
  arc(-half, post, r, 0, PI / 2, dash),
];

const rally = (x: number, y: number, h: number, peak: number, s = 0.75): Hop[] => [
  { at: [-x, -y, h], peak, s },
  { at: [x * 0.62, y * 0.7, 0], peak, s },
  { at: [x, y, h], peak: 0.25, s: s * 0.45 },
  { at: [-x * 0.62, y * 0.3, 0], peak, s },
  { at: [-x, -y * 0.2, h], peak: 0.25, s: s * 0.45 },
  { at: [x * 0.6, -y * 0.8, 0], peak, s },
  { at: [x, -y, h], peak: 0.25, s: s * 0.45 },
  { at: [-x * 0.6, -y * 0.8, 0], peak, s },
];
const volley = (x: number, y: number, h: number, peak: number, s: number): Hop[] => [
  { at: [-x, -y, h], peak, s },
  { at: [x, y, h], peak, s },
  { at: [-x * 0.6, y, h], peak: peak * 0.6, s: s * 0.85 },
  { at: [x * 0.7, -y, h], peak, s },
];
const passes = (l: number, w: number): Hop[] => [
  { at: [-l * 0.2, -w * 0.25, 0], peak: 0, s: 1 },
  { at: [0, w * 0.2, 0], peak: 0, s: 1 },
  { at: [l * 0.28, -w * 0.18, 0], peak: l * 0.06, s: 1.3 },
  { at: [l * 0.49, 0.8, 0.9], peak: l * 0.015, s: 0.7 },
  { at: [l * 0.49, 0.8, 0], peak: 0, s: 0.5 },
  { at: [0, 0, 0], peak: l * 0.07, s: 1.6 },
];

export const sports: Sport[] = [
  {
    slug: "football", name: "Football", size: [105, 68], total: [111, 74],
    colors: { court: "#3f7d35", apron: "#38702f" }, finish: "turf", surfaces: ["turf"],
    setting: "Outdoor", lineW: 0.12, kit: "football",
    marks: [perimeter(105, 68), line(0, -34, 0, 34), circle(0, 0, 9.15), { t: "dot", c: [0, 0] },
      ...bothEnds([box(-52.5, -20.16, 16.5, 40.32), box(-52.5, -9.16, 5.5, 18.32), { t: "dot", c: [-41.5, 0] },
        arc(-41.5, 0, 9.15, -0.9259, 0.9259), arc(-52.5, -34, 1, 0, PI / 2), arc(-52.5, 34, 1, -PI / 2, 0)])],
    ball: { r: 0.11, color: "#ffffff", hops: passes(105, 68) },
    facts: [["Full-size pitch", "105 × 68 m"], ["Goal", "7.32 × 2.44 m"], ["Penalty area", "40.32 × 16.5 m"], ["Centre circle", "9.15 m radius"], ["5-a-side turf", "Typically 40 × 20 m"]],
    note: "Drainage decides how many days a year a pitch is playable. Falls and drains are set before any turf arrives.",
  },
  {
    slug: "tennis", name: "Tennis", size: [23.77, 10.97], total: [36.57, 18.29],
    colors: { court: "#2a5f9e", apron: "#2f6b52" }, finish: "acrylic", surfaces: ["acrylic", "turf"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "tennis",
    marks: [perimeter(23.77, 10.97), line(-11.885, -4.115, 11.885, -4.115), line(-11.885, 4.115, 11.885, 4.115),
      ...bothEnds([line(-6.4, -4.115, -6.4, 4.115), line(-11.885, 0, -11.585, 0)]), line(-6.4, 0, 6.4, 0)],
    ball: { r: 0.034, color: "#d9f24a", hops: rally(11, 3, 0.9, 1.6) },
    facts: [["Doubles court", "23.77 × 10.97 m"], ["Singles width", "8.23 m"], ["Net height, centre", "0.914 m"], ["Net height, posts", "1.07 m"]],
    note: "Run north to south where the plot allows, so neither player serves into a low sun.",
  },
  {
    slug: "cricket", name: "Cricket", size: [137, 130], total: [143, 136],
    colors: { court: "#4a8439", apron: "#3d7331" }, finish: "turf", surfaces: ["turf"],
    setting: "Outdoor", lineW: 0.12, kit: "cricket",
    marks: [{ t: "r", p: [-68.5, -65, 137, 130], line: true, round: 65 },
      { t: "r", p: [-37.49, -27.43, 74.98, 54.86], line: true, round: 27.43 },
      fill(-11.6, -1.9, 23.2, 3.8, "#c2a878"),
      ...bothEnds([line(-10.06, -1.32, -10.06, 1.32), line(-8.84, -1.83, -8.84, 1.83)])],
    ball: { r: 0.036, color: "#b3202a", hops: [{ at: [-10, 0.4, 2.1], peak: 0, s: 1.2 }, { at: [6, 0.1, 0], peak: 0.4, s: 0.5 }, { at: [9, 0, 0.8], peak: 0.1, s: 0.2 }, { at: [-50, 48, 0], peak: 22, s: 2.8 }, { at: [-60, 56, 0], peak: 1.5, s: 0.8 }] },
    facts: [["Pitch, stump to stump", "20.12 m"], ["Pitch width", "3.05 m"], ["Inner circle", "27.43 m radius"], ["Boundary", "59 to 82 m from centre"]],
    note: "Synthetic wickets suit schools and academies that need daily play without a full-time curator.",
  },
  {
    slug: "box-cricket", name: "Box cricket", size: [30, 16], total: [31, 17],
    colors: { court: "#3f8a3c", apron: "#36783a" }, finish: "turf", surfaces: ["turf"],
    setting: "Outdoor", lineW: 0.08, kit: "box",
    marks: [perimeter(30, 16), fill(-11.4, -1.3, 20.4, 2.6, "#b99a68"),
      line(-10.4, -1.3, -10.4, 1.3), line(7.9, -1.3, 7.9, 1.3), line(-9.2, -1.6, -9.2, 1.6), line(6.7, -1.6, 6.7, 1.6)],
    ball: { r: 0.036, color: "#e8eb52", hops: [{ at: [-10, 0.3, 2], peak: 0, s: 1 }, { at: [4, 0, 0], peak: 0.4, s: 0.55 }, { at: [7.6, 0, 0.7], peak: 0.1, s: 0.2 }, { at: [-14.8, 6, 3.4], peak: 2, s: 1.1 }, { at: [-11, 4, 0], peak: 0.3, s: 0.7 }] },
    facts: [["Example box", "30 × 16 m"], ["Governing standard", "None, sized to the plot"], ["Enclosure", "Netted sides and roof"], ["Also plays as", "Five-a-side football"]],
    note: "There is no official size. The box is drawn around your plot, then the wicket is placed inside it.",
  },
  {
    slug: "basketball", name: "Basketball", size: [28, 15], total: [32, 19],
    colors: { court: "#d3a468", apron: "#1f3f66" }, finish: "wood", surfaces: ["wood", "acrylic", "vinyl"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "basketball",
    marks: [...bothEnds([fill(-14, -2.45, 5.8, 4.9, "#1f3f66")]), perimeter(28, 15), line(0, -7.5, 0, 7.5), circle(0, 0, 1.8),
      ...bothEnds([box(-14, -2.45, 5.8, 4.9), arc(-8.2, 0, 1.8, -PI / 2, PI / 2),
        line(-14, -6.6, -11.01, -6.6), line(-14, 6.6, -11.01, 6.6), arc(-12.425, 0, 6.75, -1.3589, 1.3589),
        arc(-12.425, 0, 1.25, -PI / 2, PI / 2)])],
    ball: { r: 0.12, color: "#d2691e", hops: [{ at: [2, 3, 0.12], peak: 0, s: 0.5 }, { at: [4, 3, 1.1], peak: 0, s: 0.35 }, { at: [5.2, 2.6, 0.12], peak: 0, s: 0.35 }, { at: [6, 2.4, 2.2], peak: 0, s: 0.45 }, { at: [12.425, 0, 3.05], peak: 1.9, s: 1.1 }, { at: [12.425, 0, 0.12], peak: 0, s: 0.55 }, { at: [11, 0.6, 0.12], peak: 0.9, s: 0.6 }] },
    facts: [["Court", "28 × 15 m"], ["Rim height", "3.05 m"], ["Three-point arc", "6.75 m"], ["Free-throw line", "5.8 m from baseline"]],
    note: "Maple for indoor halls, acrylic for open courts. The markings are identical; the bounce and the upkeep are not.",
  },
  {
    slug: "badminton", name: "Badminton", size: [13.4, 6.1], total: [17.4, 10.1],
    colors: { court: "#1f7a5a", apron: "#c99a5e" }, finish: "vinyl", surfaces: ["vinyl", "wood"],
    setting: "Indoor", lineW: 0.04, kit: "badminton",
    marks: [perimeter(13.4, 6.1), line(-6.7, -2.59, 6.7, -2.59), line(-6.7, 2.59, 6.7, 2.59),
      ...bothEnds([line(-1.98, -3.05, -1.98, 3.05), line(-5.94, -3.05, -5.94, 3.05), line(-6.7, 0, -1.98, 0)])],
    ball: { r: 0.035, color: "#ffffff", hops: volley(5, 1.8, 1.7, 2.6, 1.05) },
    facts: [["Doubles court", "13.40 × 6.10 m"], ["Singles width", "5.18 m"], ["Net height, centre", "1.524 m"], ["Net height, posts", "1.55 m"], ["Clear height", "9 m for serious play"]],
    note: "Ceiling height and side lighting matter as much as the floor. Lights never sit directly above the court.",
  },
  {
    slug: "pickleball", name: "Pickleball", size: [13.41, 6.1], total: [18.29, 9.14],
    colors: { court: "#3b6fb5", apron: "#5a4a8a" }, finish: "acrylic", surfaces: ["acrylic", "vinyl"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "pickleball",
    marks: [fill(-2.13, -3.05, 4.26, 6.1, "#7fa6d6"), perimeter(13.41, 6.1), ...bothEnds([line(-2.13, -3.05, -2.13, 3.05), line(-6.705, 0, -2.13, 0)])],
    ball: { r: 0.037, color: "#e9f050", hops: rally(6.2, 1.8, 0.7, 0.9, 0.62) },
    facts: [["Court", "13.41 × 6.10 m"], ["Non-volley zone", "2.13 m each side"], ["Net height, centre", "0.864 m"], ["Net height, posts", "0.914 m"]],
    note: "A full tennis area of 120 × 60 ft can usually take up to four pickleball courts, if the base is sound.",
  },
  {
    slug: "padel", name: "Padel", size: [20, 10], total: [21, 11],
    colors: { court: "#2563a8", apron: "#28323a" }, finish: "turf", surfaces: ["turf"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "padel",
    marks: [...bothEnds([line(-6.95, -5, -6.95, 5)]), line(-7.15, 0, 7.15, 0)],
    ball: { r: 0.033, color: "#d9f24a", hops: rally(9, 3, 1, 1.4, 0.8) },
    facts: [["Court", "20 × 10 m"], ["Glass height", "3 m"], ["Height with mesh", "4 m at the ends"], ["Net height, centre", "0.88 m"], ["Clear height", "6 m minimum"]],
    note: "Glass and steel carry wind load, so the ring beam below the walls is engineered first.",
  },
  {
    slug: "volleyball", name: "Volleyball", size: [18, 9], total: [24, 15],
    colors: { court: "#d9793a", apron: "#2c7a68" }, finish: "vinyl", surfaces: ["vinyl", "wood", "acrylic"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "volleyball",
    marks: [perimeter(18, 9), line(0, -4.5, 0, 4.5), ...bothEnds([line(-3, -4.5, -3, 4.5)])],
    ball: { r: 0.105, color: "#f5d64a", hops: volley(6, 2.5, 1, 3.4, 1.25) },
    facts: [["Court", "18 × 9 m"], ["Attack line", "3 m from centre"], ["Net height, men", "2.43 m"], ["Net height, women", "2.24 m"], ["Clear height", "7 m"]],
    note: "Allow at least three metres of clear floor on every side, and more for tournament play.",
  },
  {
    slug: "hockey", name: "Hockey", size: [91.4, 55], total: [101.4, 63],
    colors: { court: "#2367a8", apron: "#2f7a4a" }, finish: "turf", surfaces: ["turf"],
    setting: "Outdoor", lineW: 0.075, kit: "hockey",
    marks: [perimeter(91.4, 55), line(0, -27.5, 0, 27.5),
      ...bothEnds([line(-22.8, -27.5, -22.8, 27.5), ...goalD(45.7, 1.83, 14.63), ...goalD(45.7, 1.83, 19.63, true), { t: "dot", c: [-39.3, 0] }])],
    ball: { r: 0.037, color: "#ffffff", hops: passes(91.4, 55).map((h) => ({ ...h, peak: h.peak * 0.1 })) },
    facts: [["Pitch", "91.40 × 55 m"], ["Goal", "3.66 × 2.14 m"], ["Shooting circle", "14.63 m radius"], ["With run-off", "101.4 × 63 m"]],
    note: "Short-pile turf on a shock pad. Water-based pitches also need irrigation designed in from the start.",
  },
  {
    slug: "athletics-track", name: "Athletics track", size: [176.91, 92.52], total: [180, 96],
    colors: { court: "#a8432f", apron: "#3c7536" }, finish: "track", surfaces: ["track"],
    setting: "Outdoor", lineW: 0.05, kit: "track",
    marks: [{ t: "r", p: [-88.455, -46.26, 176.91, 92.52], fill: "#a8432f", round: 46.26 },
      { t: "r", p: [-78.695, -36.5, 157.39, 73], fill: "#437d38", round: 36.5 },
      ...Array.from({ length: 9 }, (_, i): Mark => ({ t: "r", line: true, round: 36.5 + i * 1.22, p: [-78.695 - i * 1.22, -36.5 - i * 1.22, 157.39 + i * 2.44, 73 + i * 2.44] })),
      line(42.2, 36.5, 42.2, 46.26)],
    ball: { r: 0, color: "#ffffff", hops: [] },
    facts: [["Lap, lane one", "400 m"], ["Lane width", "1.22 m"], ["Straights", "84.39 m"], ["Eight-lane footprint", "176.91 × 92.52 m"]],
    note: "The infield is the right size for a football pitch, so most tracks are planned as one combined ground.",
  },
  {
    slug: "futsal", name: "Futsal", size: [40, 20], total: [44, 24],
    colors: { court: "#2f7fa6", apron: "#e0a63a" }, finish: "vinyl", surfaces: ["vinyl", "wood", "turf", "acrylic"],
    setting: "Indoor or outdoor", lineW: 0.08, kit: "futsal",
    marks: [perimeter(40, 20), line(0, -10, 0, 10), circle(0, 0, 3), { t: "dot", c: [0, 0] },
      ...bothEnds([...goalD(20, 1.58, 6), { t: "dot", c: [-14, 0] }, { t: "dot", c: [-10, 0] }])],
    ball: { r: 0.1, color: "#ffffff", hops: passes(40, 20) },
    facts: [["Court", "40 × 20 m"], ["Goal", "3 × 2 m"], ["Penalty mark", "6 m"], ["Centre circle", "3 m radius"]],
    note: "The same 40 × 20 m rectangle takes handball lines, which makes it a strong base for a multi-sport hall.",
  },
  {
    slug: "handball", name: "Handball", size: [40, 20], total: [44, 24],
    colors: { court: "#d98a3d", apron: "#2a5f9e" }, finish: "vinyl", surfaces: ["vinyl", "wood"],
    setting: "Indoor", lineW: 0.05, kit: "handball",
    marks: [...bothEnds([{ t: "r", p: [-20, -7.5, 5.5, 15], fill: "#c4712c", round: 5 }]), perimeter(40, 20), line(0, -10, 0, 10),
      ...bothEnds([...goalD(20, 1.5, 6), arc(-20, -1.5, 9, -1.2360, 0, true), line(-11, -1.5, -11, 1.5, true), arc(-20, 1.5, 9, 0, 1.2360, true), line(-13, -0.5, -13, 0.5)])],
    ball: { r: 0.09, color: "#f2f2f2", hops: passes(40, 20).map((h) => ({ ...h, at: [h.at[0], h.at[1], 1.2] as [number, number, number], peak: 0.8 })) },
    facts: [["Court", "40 × 20 m"], ["Goal", "3 × 2 m"], ["Goal area", "6 m"], ["Free-throw line", "9 m, dashed"]],
    note: "A cushioned floor protects knees and ankles through repeated jumping and landing.",
  },
  {
    slug: "kabaddi", name: "Kabaddi", size: [13, 10], total: [17, 14],
    colors: { court: "#e0b13c", apron: "#2a4f8f" }, finish: "vinyl", surfaces: ["vinyl"],
    setting: "Indoor or outdoor", lineW: 0.05, kit: "kabaddi",
    marks: [fill(-6.5, -5, 13, 1, "#c7463a"), fill(-6.5, 4, 13, 1, "#c7463a"), perimeter(13, 10), line(-6.5, -4, 6.5, -4), line(-6.5, 4, 6.5, 4), line(0, -5, 0, 5),
      ...bothEnds([line(-3.75, -4, -3.75, 4), line(-4.75, -4, -4.75, 4)])],
    ball: { r: 0, color: "#fff", hops: [] },
    facts: [["Men's court", "13 × 10 m"], ["Women's court", "12 × 8 m"], ["Baulk line", "3.75 m from mid-line"], ["Lobbies", "1 m each side"]],
    note: "Interlocking mats lay over a level slab, so one hall can host kabaddi and other sports in the same week.",
  },
  {
    slug: "squash", name: "Squash", size: [9.75, 6.4], total: [9.75, 6.4],
    colors: { court: "#d8ad72", apron: "#d8ad72" }, finish: "wood", surfaces: ["wood"],
    setting: "Indoor", lineW: 0.05, kit: "squash",
    marks: [line(0.565, -3.2, 0.565, 3.2), line(0.565, 0, 4.875, 0), box(0.565, -3.2, 1.6, 1.6), box(0.565, 1.6, 1.6, 1.6)],
    ball: { r: 0.02, color: "#111111", hops: [{ at: [2.5, 1.8, 0.7], peak: 0, s: 0.5 }, { at: [-4.8, 0.4, 2], peak: 0.4, s: 0.6 }, { at: [0.8, -1.4, 0], peak: 0.5, s: 0.6 }, { at: [2.6, -2.2, 0.7], peak: 0.2, s: 0.35 }, { at: [-4.8, -0.4, 2.2], peak: 0.4, s: 0.6 }, { at: [0.9, 1.3, 0], peak: 0.5, s: 0.6 }] },
    facts: [["Court", "9.75 × 6.40 m"], ["Front wall out line", "4.57 m"], ["Service line", "1.78 m high"], ["Tin", "0.48 m high"], ["Clear height", "5.64 m"]],
    note: "Walls do as much work as the floor. Plaster hardness and glass tolerances set the quality of play.",
  },
  {
    slug: "skating-rink", name: "Skating rink", size: [40, 20], total: [44, 24],
    colors: { court: "#3a78b8", apron: "#27435f" }, finish: "acrylic", surfaces: ["acrylic", "vinyl"],
    setting: "Outdoor", lineW: 0.08, kit: "skating",
    marks: [{ t: "r", p: [-20, -10, 40, 20], line: true, round: 10 }, { t: "r", p: [-15, -5, 30, 10], line: true, round: 5, fill: "#c8d84a" }, line(0, 5, 0, 10)],
    ball: { r: 0, color: "#fff", hops: [] },
    facts: [["Example rink", "40 × 20 m"], ["Shape", "Oval or rectangle, sized to your plot"], ["Edge", "Barrier and spectator space"], ["Surface", "Smooth acrylic, PU or PP tiles"]],
    note: "The surface has to be smooth enough to roll and still grip in a turn. The barrier goes in with the slab, not after it.",
  },
];

export const getSport = (slug: string) => sports.find((s) => s.slug === slug);

export type LayerTex = "soil" | "stone" | "fine" | "asphalt" | "concrete" | "rubber" | "film" | "coat" | "turf" | "plank" | "timber" | "granule";
export type Layer = { name: string; depth: string; why: string; tex: LayerTex; color: string; h: number };

const soil: Layer = { name: "Compacted subgrade", depth: "Site soil", why: "Graded to falls and rolled, so nothing above it moves.", tex: "soil", color: "#6e4f38", h: 0.6 };
const gsb: Layer = { name: "Aggregate base", depth: "100 to 200 mm", why: "Spreads load and lets water escape sideways.", tex: "stone", color: "#8b8780", h: 0.55 };
const slab: Layer = { name: "Concrete slab", depth: "100 to 150 mm", why: "A flat, stiff base laid to a tight level tolerance.", tex: "concrete", color: "#a9aaa6", h: 0.42 };

export const surfaces: Record<SurfaceKey, { name: string; line: string; layers: Layer[] }> = {
  acrylic: { name: "Acrylic", line: "Weatherproof hard court with a consistent bounce.", layers: [
    soil, gsb,
    { name: "Asphalt or concrete", depth: "50 to 100 mm", why: "The playing plane. Ponding is found and fixed here.", tex: "asphalt", color: "#33363a", h: 0.34 },
    { name: "Resurfacer", depth: "1 to 2 coats", why: "Fills the pores so the colour lies evenly.", tex: "coat", color: "#4a4d50", h: 0.07 },
    { name: "Cushion coats", depth: "Optional, 1 to 3 mm", why: "Rubber-filled acrylic that softens each step.", tex: "rubber", color: "#23423a", h: 0.1 },
    { name: "Colour coats and lines", depth: "2 coats", why: "Sand in the mix sets grip and ball speed.", tex: "coat", color: "#2a5f9e", h: 0.07 }] },
  turf: { name: "Artificial turf", line: "All-season play for football, cricket, hockey and padel.", layers: [
    soil, gsb,
    { name: "Fine stone bed", depth: "25 to 50 mm", why: "Trims the base to its final level.", tex: "fine", color: "#a39d92", h: 0.2 },
    { name: "Shock pad", depth: "Optional, 8 to 25 mm", why: "Keeps falls softer through years of play.", tex: "rubber", color: "#222426", h: 0.16 },
    { name: "Backing and infill", depth: "Sand and rubber", why: "Weighs the carpet down and holds fibres upright.", tex: "granule", color: "#4a4334", h: 0.12 },
    { name: "Turf fibre", depth: "12 to 60 mm pile", why: "Short pile for hockey and padel, long for football.", tex: "turf", color: "#3f7d35", h: 0.08 }] },
  wood: { name: "Hardwood", line: "The indoor standard for basketball and squash.", layers: [
    gsb, slab,
    { name: "Moisture barrier", depth: "Membrane", why: "Stops ground damp from cupping the boards.", tex: "film", color: "#2b2f36", h: 0.04 },
    { name: "Resilient pads", depth: "About 10 mm", why: "Give the floor its spring.", tex: "rubber", color: "#1d1f21", h: 0.13 },
    { name: "Plywood subfloor", depth: "12 to 24 mm", why: "Shares every landing across many pads.", tex: "timber", color: "#b98d59", h: 0.2 },
    { name: "Maple strip", depth: "20 to 22 mm", why: "Sanded, sealed and lined on site.", tex: "plank", color: "#d8ac72", h: 0.18 }] },
  vinyl: { name: "PU and vinyl", line: "Cushioned indoor floors for badminton, volleyball and halls.", layers: [
    gsb, slab,
    { name: "Primer", depth: "1 coat", why: "Seals the slab and locks the next layer to it.", tex: "film", color: "#8f9a9e", h: 0.04 },
    { name: "Levelling compound", depth: "2 to 5 mm", why: "Takes out the last few millimetres of unevenness.", tex: "coat", color: "#c4c1b6", h: 0.1 },
    { name: "Foam underlay", depth: "3 to 6 mm", why: "Absorbs impact under the heel.", tex: "rubber", color: "#3a3d42", h: 0.16 },
    { name: "Wear layer", depth: "1 to 2 mm", why: "The grip, the colour and the lines.", tex: "coat", color: "#1f7a5a", h: 0.07 }] },
  track: { name: "Synthetic track", line: "All-weather running surface for tracks and runways.", layers: [
    soil, gsb,
    { name: "Asphalt, two courses", depth: "60 to 80 mm", why: "Finished to falls, because lanes must drain.", tex: "asphalt", color: "#33363a", h: 0.34 },
    { name: "PU primer", depth: "1 coat", why: "Bonds the rubber to the asphalt.", tex: "film", color: "#4c4238", h: 0.04 },
    { name: "Rubber base mat", depth: "About 10 mm", why: "Returns energy to the runner.", tex: "granule", color: "#26282a", h: 0.18 },
    { name: "EPDM top layer", depth: "About 3 mm", why: "Spike-resistant colour. Lanes are measured last.", tex: "granule", color: "#a8432f", h: 0.09 }] },
};

const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

/** The same court in colours of someone's choosing. Zones that are set apart by colour follow along. */
export function painted(s: Sport, colors: Sport["colors"]): Sport {
  const zone = ({ pickleball: mix(colors.court, "#ffffff", 0.36), handball: mix(colors.court, "#000000", 0.14), basketball: colors.apron, kabaddi: colors.apron, skating: colors.apron } as Record<string, string>)[s.kit];
  return { ...s, colors, marks: zone ? s.marks.map((m) => (m.t === "r" && m.fill ? { ...m, fill: zone } : m)) : s.marks };
}

/** Sports whose picture was taken under lights. */
export const nightShots = new Set(["football", "cricket", "box-cricket", "basketball", "volleyball", "badminton", "squash", "futsal", "handball", "kabaddi", "padel"]);
