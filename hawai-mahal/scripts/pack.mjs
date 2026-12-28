// Builds the whole heart into ONE file: npm run build:single
//
// The page can be used while it is still arriving. First comes the closed heart with its two fonts, then the other
// colours of it (only a heart that was made for somebody else needs one of them), then the styles and the program, and
// after that every picture, one after another, in the order in which the film needs them (scripts/order.json). Each one
// is a piece of text inside a <script type="text/pack">; as soon as the browser has read one, whoever waits for it gets it.
//
//   node scripts/pack.mjs [--debug] [--out file.html]      --debug leaves window.__dd in, for tests
import { build } from "vite";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), pub = join(root, "public"), debug = process.argv.includes("--debug");
const at = process.argv.indexOf("--out"), out = at > 0 ? process.argv[at + 1] : join(root, "dhak-dhak.html");
const MIME = { ".webp": "image/webp", ".woff2": "font/woff2", ".shade": "application/octet-stream", ".mp3": "audio/mpeg" };
const b64 = (path) => readFileSync(join(pub, path)).toString("base64"), uri = (path) => `data:${MIME[extname(path)]};base64,${b64(path)}`;
const kb = (n) => `${Math.round(n / 1024)} KB`;

if (!existsSync(join(pub, "photos")) || !readdirSync(join(pub, "photos")).length) { console.error("public/photos is empty. The photos are private and not in the repository; put them there first (see README)."); process.exit(1); }

// the program as one classic script: a module would wait until the last byte of the page has arrived
const res = await build({
  root, logLevel: "error", configFile: join(root, "vite.config.ts"), publicDir: false,
  define: debug ? { "import.meta.env.DEV": "true" } : {},
  build: { write: false, assetsInlineLimit: 0, rollupOptions: { input: join(root, "src/main.tsx"), output: { format: "iife", entryFileNames: "app.js", codeSplitting: false } } },
});
const files = (Array.isArray(res) ? res : [res]).flatMap((r) => r.output), app = files.find((f) => f.type === "chunk" && f.isEntry), more = files.filter((f) => f.type === "chunk" && !f.isEntry), css = files.filter((f) => f.fileName.endsWith(".css")).map((f) => String(f.source)).join("\n");
if (more.length) throw new Error(`the program fell apart into pieces: ${more.map((f) => f.fileName).join(", ")}`);
const js = app.code.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");

let html = readFileSync(join(root, "index.html"), "utf8");
// the first page brings its two fonts along; the styles only have to bring the others
const known = [...html.matchAll(/@font-face\{font-family:([^;]+);src:url\(([^)]+)\)/g)].map((m) => m[2]);
const styles = css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => (known.some((f) => rule.includes(f)) ? "" : rule)).replace(/url\((["']?)(\/fonts\/[^)"']+)\1\)/g, (_, q, path) => `url(${uri(path)})`);

const colours = [1, 2, 3, 4].map((i) => `/still-${i}.webp`), order = JSON.parse(readFileSync(join(root, "scripts/order.json"), "utf8")); if (existsSync(join(pub, "music.mp3"))) order.splice(order.indexOf("/art/ruby.webp"), 0, "/music.mp3");
const all = [...colours, ...order], missing = all.filter((p) => !existsSync(join(pub, p))); if (missing.length) throw new Error(`not there: ${missing.join(", ")}`);
if (new Set(all).size !== all.length) throw new Error("something is in the order twice");
const left = ["art", "photos"].flatMap((d) => readdirSync(join(pub, d)).map((f) => `/${d}/${f}`)).filter((p) => !order.includes(p));
if (left.length) console.log(`left out, nobody asks for them: ${left.join(" ")}`);

const keeper = `(function(){
var text=new Map(),had=new Map(),wait=new Map(),over=false,names=new Set(${JSON.stringify(all)}),MIME=${JSON.stringify(Object.fromEntries(Object.entries(MIME).map(([k, v]) => [k.slice(1), v])))};
function blob(p,s){var n=atob(s),b=new Uint8Array(n.length);for(var i=0;i<n.length;i++)b[i]=n.charCodeAt(i);return new Blob([b],{type:MIME[p.split(".").pop()]})}
var P=window.__pack={get:function(p){if(!names.has(p))return Promise.resolve(null);var q=had.get(p);if(!q){q=text.has(p)?Promise.resolve(blob(p,text.get(p))):over?Promise.resolve(null):new Promise(function(r){wait.set(p,r)});text.delete(p);had.set(p,q)}return q},
put:function(p,s){var w=wait.get(p),f=window.__first_pic;if(f&&f[0]===p)f[1].src="data:image/webp;base64,"+s;if(w){wait.delete(p);w(blob(p,s))}else text.set(p,s)},
next:function(){var me=document.currentScript,el=me.previousElementSibling;P.put(el.getAttribute("data-path"),el.textContent);el.remove();me.remove()},
end:function(){over=true;wait.forEach(function(r){r(null)});wait.clear();document.currentScript.remove()}};
})();`;

const cut = (from, to) => { if (!html.includes(from)) throw new Error(`index.html has changed: ${from.slice(0, 60)}`); html = html.replace(from, () => to); }, piece = (p) => `<script type="text/pack" data-path="${p}">${b64(p)}</script><script>__pack.next()</script>`;
html = html.replace(/url\((\/fonts\/[^)]+)\)/g, (_, p) => `url(${uri(p)})`); cut('src="/still.webp"', `src="${uri("/still.webp")}"`);
cut('/*pic*/pic.src = "/still-" + v[2] + ".webp";', 'W.__first_pic = ["/still-" + v[2] + ".webp", pic];');
cut('<script type="module" src="/src/main.tsx"></script>', `<script>${keeper}</script>\n${colours.map(piece).join("\n")}\n<style>${styles}</style>\n<script>${js}</script>\n${order.map(piece).join("\n")}\n<script>__pack.end()</script>`);
const rest = html.replace(/data:[^)"']+|<script type="text\/pack"[\s\S]*?<\/script>/g, "").match(/(?:src|href)="\/[^"]+"|url\(["']?\/[^)]+\)/g); if (rest) throw new Error(`still points outside: ${rest.join(" ")}`);
writeFileSync(out, html);
const first = html.indexOf("(function(){\nvar text"), program = html.indexOf('data-path="/art/heart.shade"'), alive = html.indexOf(`data-path="${order[6]}"`);
console.log(`${out}: ${kb(html.length)} (first page after ${kb(first)}, program after ${kb(program)}, the heart can start after ${kb(alive)}, ${all.length} files)`);
