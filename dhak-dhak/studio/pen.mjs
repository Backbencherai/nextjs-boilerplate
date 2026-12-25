// EMS Allure (single strokes, after Allura; SIL Open Font License) -> a small file the pen can read
import { readFileSync, writeFileSync } from "node:fs";
const s = readFileSync(process.argv[2], "utf8"), em = +(/units-per-em="(\d+)"/.exec(s)?.[1] ?? 1000), glyphs = {}; let pts = 0;
for (const m of s.matchAll(/<glyph\s+([^>]*?)\/>/gs)) {
  const u = /unicode="([^"]*)"/.exec(m[1])?.[1], d = /\bd="([^"]*)"/.exec(m[1])?.[1] ?? "", w = +(/horiz-adv-x="([\d.]+)"/.exec(m[1])?.[1] ?? 0); if (!u) continue;
  const c = u.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, h) => String.fromCodePoint(+h)); if ([...c].length !== 1 || c.codePointAt(0) > 0x17f && !"\u2018\u2019\u201c\u201d\u2013\u2026".includes(c)) continue;
  const lines = []; let cur = null; const t = d.match(/[MLCQZz]|-?[\d.]+(?:e-?\d+)?/g) ?? []; let i = 0, cmd = ""; const n = () => +t[i++]; let x = 0, y = 0;
  while (i < t.length) { if (/[A-Za-z]/.test(t[i])) cmd = t[i++]; if (cmd === "M") { x = n(); y = n(); cur = [[x, y]]; lines.push(cur); cmd = "L"; } else if (cmd === "L") { x = n(); y = n(); cur.push([x, y]); } else if (cmd === "C") { const p = [n(), n(), n(), n(), n(), n()]; for (let k = 1; k <= 8; k++) { const q = k / 8, r = 1 - q; cur.push([r ** 3 * x + 3 * r * r * q * p[0] + 3 * r * q * q * p[2] + q ** 3 * p[4], r ** 3 * y + 3 * r * r * q * p[1] + 3 * r * q * q * p[3] + q ** 3 * p[5]]); } x = p[4]; y = p[5]; } else { console.log("?", cmd, u); break; } }
  const k = 500 / em; glyphs[c] = [Math.round(w * k), lines.filter((l) => l.length > 1 || 1).map((l) => { const o = []; let a = 0, b = 0; for (const [x, y] of l) { const X = Math.round(x * k), Y = Math.round(y * k); if (o.length && X === a && Y === b) continue; o.push(X - a, Y - b); a = X; b = Y; } pts += o.length / 2; return o; })];
}
writeFileSync(process.argv[3], JSON.stringify(glyphs)); console.log(Object.keys(glyphs).length, "letters", pts, "points", JSON.stringify(glyphs).length, "bytes", "em", em); console.log(Object.keys(glyphs).join(""));
