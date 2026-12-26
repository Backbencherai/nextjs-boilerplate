// The jeweller's drawing on the first page, made from the same shapes as the heart itself, so that it lies exactly where
// the real one will hang: node studio/plan.mjs   It is written into index.html, between <!--plan--> and <!--/plan-->.
import { rolldown } from "rolldown";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), entry = "\0all", from = (f) => JSON.stringify(join(root, "src", f));
const bundle = await rolldown({ input: entry, platform: "neutral", plugins: [{ name: "all", resolveId: (id) => (id === entry ? id : null), load: (id) => (id === entry ? `export * from ${from("shape/heart.ts")}; export { clock, outline, pitch, HOLE } from ${from("shape/clock.ts")}; export { LID, DOOR } from ${from("shape/locket.ts")}; export { Box } from ${from("shape/parts.ts")}; export { strokes, wideOf } from ${from("lib/pen.ts")};` : null) }] });
const { output } = await bundle.generate({ format: "esm" }), S = await import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString("base64")}`);

/** where a point of the heart lies on the drawing: the camera of the first page stands 8.6 away */
const D = 8.6, at = ([x, y, z = 0]) => { const k = D / (D - z); return [x * k * 1000, -(y - .02) * k * 1000]; };
const line = (p, close) => { let [x, y] = p[0].map(Math.round), s = `M${x} ${y}l`, any = false; for (const q of p.slice(1)) { const X = Math.round(q[0]), Y = Math.round(q[1]), a = X - x, b = Y - y; if (!a && !b) continue; s += `${any && a >= 0 ? " " : ""}${a}${b < 0 ? "" : " "}${b}`; any = true; x = X; y = Y; } return s + (close ? "z" : ""); };
const out = [], r = Math.round, add = (a, b, s) => out.push(s.replace(/^<(\w+)/, `<$1 t="${r(a)},${r(b)}"`)), path = (a, b, p, c = "", close = false) => add(a, b, `<path${c ? ` class="${c}"` : ""} pathLength="1" d="${line(p, close)}"/>`), ring = (a, b, x, y, R, c = "") => add(a, b, `<circle${c ? ` class="${c}"` : ""} pathLength="1" cx="${r(x)}" cy="${r(y)}" r="${r(R)}"/>`);
const many = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

// help lines: the middle, how wide, how high, and the circles in which the two halves lie
path(0, 14, [[0, 1330], [0, -2150]], "h"); path(4, 16, [[-1130, 0], [1130, 0]], "h");
for (const s of [-1, 1]) ring(6, 30, s * 496, -430, 500, "h"); ring(8, 34, 0, 0, 1085, "h");
path(22, 34, [[-985, 1435], [985, 1435]], "h"); for (const s of [-1, 1]) { path(32, 35, [[s * 985, 1400], [s * 985, 1470]], "h"); path(32, 36, [[s * 950, 1423], [s * 985, 1435], [s * 950, 1447]], "h"); }

// the outline, from the tip up on both sides until they meet in the middle
const far = new Float64Array(721); for (let i = 0; i <= 720; i++) for (let j = 0; j <= 720; j++) { const [x, y] = at(S.skin(mix(-Math.PI, Math.PI, i / 720), mix(-1.5708, 1.5708, j / 720))), a = Math.atan2(x, -y), k = r((a / Math.PI + 1) * 360); far[k] = Math.max(far[k], Math.hypot(x, y)); }
for (const s of [-1, 1]) path(12, 52, many(84, (t) => { const a = Math.PI * (1 - t), k = 360 + s * a / Math.PI * 360, i = Math.min(719, Math.max(0, Math.floor(k))), R = i + 1 > 720 ? far[720] : mix(far[i], far[i + 1], k - i); return [s * Math.sin(a) * R, -Math.cos(a) * R]; }), "o");

// the seams between the petals: in front, and what one cannot see behind
for (const [i, k] of [-.5, .5, -1.5, 1.5].entries()) path(34 + i * 4, 58 + i * 4, many(34, (t) => at(S.skin(k * 2 * S.HALF, mix(-1.5, 1.45, t)))), "s");
for (const [i, k] of [-3.5, 3.5, -4.5, 4.5].entries()) path(40 + i * 3, 62 + i * 3, many(26, (t) => at(S.skin(k * 2 * S.HALF, mix(-1.5, 1.45, t)))), "b");
// the plate that carries the clockwork
path(42, 62, S.outline(.86).filter((_, i) => i % 2 === 0).map(at), "b", true);

// the wheels with their teeth: they turn while she waits
const b = new S.Box(); S.clock(b); const wheels = b.parts.filter((p) => p.tag === "wheel" && p.rest[11] > 0), T = .00825, M2 = .0066, R2 = .0076, kinds = [[66, T, 0, .05], [36, T, 0, 0], [40, T, 5, .06], [58, M2, 5, .05], [14, M2, 0, .016], [46, M2, 5, .04], [12, M2, 0, .014], [44, M2, 4, .04], [48, R2, 0, .045], [34, R2, 0, .04]];
let w = 0; const gear = (a, x, y, z, n, m, arms, hub, spin) => { const [X, Y] = at([x, y, z]), k = (D / (D - z)) * 1000, R = S.pitch(n, m) * k, rim = R - m * k * 1.1 - 20; add(a, a + 11, `<g><g transform="translate(${r(X)} ${r(Y)})"><g v="${spin.toFixed(2)}"><circle class="z" pathLength="${n * 2}" r="${r(R)}"/><circle class="w" r="${r(R - m * k)}"/>${arms ? `<circle class="w" r="${r(rim)}"/><path class="w" d="${many(arms - 1, (t) => { const q = t * (arms - 1) / arms * TAU, c = Math.cos(q), s = Math.sin(q); return `M${r(c * hub * k)} ${r(s * hub * k)}L${r(c * rim)} ${r(s * rim)}`; }).join("")}"/>` : ""}${hub ? `<circle class="w" r="${r(hub * k)}"/>` : ""}</g></g></g>`); };
gear(48, S.HOLE[0], S.HOLE[1], .03, 80, T, 0, 0, 1);
wheels.slice(0, kinds.length).forEach((p, i) => { const [n, m, arms, hub] = kinds[i]; if (n < 20 || i === 1) return; gear(52 + 3 * w++, p.rest[9], p.rest[10], p.rest[11], n, m, arms, hub, p.spin); });
{ const [x, y] = at([.43, .47, .17]); add(74, 84, `<g><g transform="translate(${r(x)} ${r(y)})"><g v="tick"><circle class="w" r="230"/><circle class="w" r="198"/><path class="w" d="M34 0L198 0M-17 29L-99 171M-17 -29L-99 -171"/><path class="w" d="${line(many(90, (t) => { const a = t * 5 * TAU, R = mix(24, 138, t); return [R * Math.cos(a), R * Math.sin(a)]; }))}"/></g></g></g>`); }

// the picture in the middle
{ const [x, y] = at([0, S.HOLE[1], S.LID.z]), k = 1000 * D / (D - S.LID.z), oval = (q) => many(48, (t) => [x + Math.cos(t * TAU - Math.PI / 2) * (S.LID.a + q) * k, y + Math.sin(t * TAU - Math.PI / 2) * (S.LID.b + q) * k]); path(60, 74, oval(.02), "l", true); path(64, 78, oval(-.035), "s", true); }

// crown, ring and chain, and the pearl at the bottom
const c = S.CLEFT[1], side = (p) => { path(62, 74, p.map(([x, y]) => at([x, y + c])), "s"); path(62, 74, p.map(([x, y]) => at([-x, y + c])), "s"); };
side([[.075, -.05], [.12, 0], [.155, .062], [.16, .078], [.118, .092], [.1, .1], [.105, .165], [.105, .245], [.075, .262], [.028, .29], [0, .31]]); path(66, 72, [[-.155, .066], [.155, .066]].map(([x, y]) => at([x, y + c])), "s"); for (const x of [-.064, -.024, .024, .064]) path(68, 74, [[x, .165], [x, .245]].map(([x, y]) => at([x, y + c])), "s");
{ const [x, y] = at(S.BAIL); add(70, 78, `<ellipse class="s" pathLength="1" cx="${r(x)}" cy="${r(y)}" rx="62" ry="68"/>`); }
for (let i = 0; i < 10; i++) { const y = at([0, S.BAIL[1] + .098 + i * S.LINK, 0])[1]; add(72 + i * 1.7, 78 + i * 1.7, `<rect class="s" pathLength="1" x="${i % 2 ? -36 : -11}" y="${r(y - 64)}" width="${i % 2 ? 72 : 22}" height="128" rx="${i % 2 ? 36 : 11}"/>`); }
{ const y = at([0, S.TIP[1] - .118, 0])[1]; for (const s of [-1, 1]) path(56, 64, [[.07, .058], [.094, .05], [.062, -.004], [.014, -.04], [.022, -.055], [0, -.075]].map(([a, h]) => at([s * a, S.TIP[1] + h])), "s"); ring(60, 68, 0, y, 48, "s"); }

// two notes, written by hand, with a line to what they mean
const note = (text, x, y, size, a, b, align) => { const all = S.strokes([{ text, x, y, size, align }]), len = all.map((p) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : .02), 0)), sum = len.reduce((s, v) => s + v, 0); let done = 0; all.forEach((p, i) => { const t = done / sum; done += len[i]; path(mix(a, b, t), mix(a, b, done / sum) + 1, p.filter((_, j) => j % 3 === 0 || j === p.length - 1).map(([x, y]) => [x * 1000, -y * 1000]), "n"); }); };
note("ten petals", -1.15, -1.2, .205, 76, 90, "left"); path(88, 94, [[-800, 1060], [-690, 800], [-430, 560]], "h"); ring(93, 96, -430, 560, 12, "h");
note("you and me", 1.15, -1.2, .205, 82, 97, "right"); path(94, 100, [[760, 1060], [640, 700], [270, 110]], "h"); ring(98, 100, 270, 110, 12, "h");

const svg = `<svg id="plan" viewBox="-1500 -2280 3000 3950" aria-hidden="true">${out.join("")}</svg>`, file = join(root, "index.html"), html = readFileSync(file, "utf8"), next = html.replace(/<!--plan-->[\s\S]*?<!--\/plan-->/, () => `<!--plan-->${svg}<!--/plan-->`); if (next === html && !html.includes(svg)) throw new Error("index.html has no place for the drawing");
writeFileSync(file, next); console.log(out.length, "lines,", svg.length, "bytes");
