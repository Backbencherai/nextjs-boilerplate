// "I love you" in 117 languages, three next to each other, 39 rows: node studio/words.mjs FONTS_DIR OUT.png
// FONTS_DIR: a folder with node_modules/@fontsource (marcellus and the Noto Serif family), see words.py for the next step
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), here = dirname(fileURLToPath(import.meta.url)), dir = resolve(process.argv[2], "node_modules/@fontsource"), out = resolve(process.argv[3]);
const list = [...readFileSync(join(here, "../src/lib/languages.ts"), "utf8").matchAll(/lang: "([^"]*)", text: "([^"]*)"/g)].map((m) => ({ lang: m[1], text: m[2] }));
// every font with all its letters; the browser takes the ones it needs
const fonts = readdirSync(dir).filter((f) => f !== "rozha-one" && f !== "marcellus"), pick = (f) => (readdirSync(join(dir, f)).includes("500.css") ? "500" : "400");
const css = ["marcellus", ...fonts].map((f) => readFileSync(join(dir, f, f === "marcellus" ? "400.css" : `${pick(f)}.css`), "utf8").replace(/font-weight:\s*\d+/g, "font-weight: 400").replace(/font-display:\s*\w+;?/g, "").replaceAll("url(./files/", `url(file://${dir}/${f}/files/`)).join("\n");
const family = ["Marcellus", ...fonts.map((f) => f.split("-").map((w) => (w === "jp" || w === "sc" || w === "kr" ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ").replace("Sans Oriya", "Sans Oriya"))].map((f) => `"${f}"`).join(",");
const W = 3072, H = 6240, C = W / 3, R = H / 39, html = `<!doctype html><meta charset="utf-8"><style>${css}
body{margin:0;background:#000;color:#fff;width:${W}px;height:${H}px;font:400 104px/1 ${family};font-synthesis:none}p{position:absolute;margin:0;width:${C}px;height:${R}px;display:flex;align-items:center;justify-content:center;white-space:nowrap}</style>${list.map((l, i) => `<p lang="${l.lang}" style="left:${(i % 3) * C}px;top:${Math.floor(i / 3) * R}px"><span>${l.text}</span></p>`).join("")}`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }); await p.goto("file://" + join(here, "words.mjs").replace("words.mjs", "")).catch(() => {}); await p.setContent(html, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
const info = await p.evaluate(([C, R]) => { const o = []; document.querySelectorAll("p").forEach((e) => { const s = e.firstChild; let f = 104; for (let k = 0; k < 40; k++) { const r = s.getBoundingClientRect(); if (r.width < C * .86) break; f *= .965; s.style.fontSize = f + "px"; } o.push([e.lang, s.textContent, Math.round(f)]); }); return o; }, [C, R]);
console.log(info.filter((i) => i[2] < 80).map((i) => i.join(" ")).join("\n")); await p.screenshot({ path: out }); await b.close(); console.log(list.length, "phrases");
