// Capture daytime screenshots (meadow, warning pose, finished hatchery, gameplay, phone layout)
// and a two-client browser run. Requires `npm run build` first and Playwright + Chromium installed.
// Usage: node scripts/screenshots.mjs [outDir]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch { ({ chromium, devices } = require("@playwright/test")); }

const out = path.resolve(process.argv[2] || "docs/screenshots");
mkdirSync(out, { recursive: true });
const PORT = 3177;
const server = spawn(process.execPath, ["dist/server/index.js"], { env: { ...process.env, PORT: String(PORT), NEST_DEBUG: "1", NODE_ENV: "production" }, stdio: "inherit" });
await new Promise((r) => setTimeout(r, 1200));
const base = `http://localhost:${PORT}`;
const gl = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args: gl });
const report = {};

async function open(page, url) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(url);
  return errors;
}
const wait = (p, ms) => p.waitForTimeout(ms);
const cam = (p, pos, target) => p.evaluate(([a, b]) => { const g = window.__nest.game; g.debugCam = { pos: new g.camera.position.constructor(...a), target: new g.camera.position.constructor(...b) }; }, [pos, target]);
const freeCam = (p) => p.evaluate(() => { window.__nest.game.debugCam = null; });
const dbg = (p, msg) => p.evaluate((m) => window.__nest.net.debug(m), msg);
const hideUi = (p, on) => p.evaluate((v) => { document.getElementById("hud").style.visibility = v ? "hidden" : ""; }, on);

try {
  // ---------------- host (desktop)
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const host = await ctx.newPage();
  const errs = await open(host, `${base}/?debug=1`);
  await host.screenshot({ path: `${out}/00-lobby.jpg`, quality: 85 });
  await host.fill("#name", "Adarsh");
  await host.click("#btn-create");
  await host.waitForFunction(() => window.__nest && window.__nest.game.latest, null, { timeout: 30000 });
  await wait(host, 1500);
  await host.screenshot({ path: `${out}/01-room-created-invite.jpg`, quality: 85 });
  const invite = await host.inputValue("#invite-url");
  report.invite = invite;
  await host.click("#dlg-invite [data-close]");
  await wait(host, 3500);
  await host.screenshot({ path: `${out}/02-first-light-spawn.jpg`, quality: 85 });

  // meadow and pond, daytime
  await hideUi(host, true);
  await cam(host, [-14, 4.4, 25.5], [0, 0.4, 9]);
  await wait(host, 1500);
  await host.screenshot({ path: `${out}/03-meadow-pond.jpg`, quality: 85 });
  await cam(host, [-48, 9, 6], [-32, 0, -16]);
  await wait(host, 1200);
  await host.screenshot({ path: `${out}/04-turkey-orchard.jpg`, quality: 85 });
  await cam(host, [10, 6, -24], [24, 0, -46]);
  await wait(host, 1200);
  await host.screenshot({ path: `${out}/05-ostrich-paddock.jpg`, quality: 85 });

  // warning poses
  await dbg(host, { cmd: "teleport", x: 2, z: 24 });
  await dbg(host, { cmd: "guardian", id: "goose-a", x: -1.2, z: 19.5, yaw: 0.6 });
  await dbg(host, { cmd: "guardian", id: "goose-b", x: 30, z: 20, yaw: 0 });
  await dbg(host, { cmd: "warn" });
  await wait(host, 1500);
  await cam(host, [0.9, 1.0, 17.4], [-1.2, 0.45, 19.5]); // side-on: neck low and forward, wings half open
  await wait(host, 900);
  await host.screenshot({ path: `${out}/06-goose-warning-pose.jpg`, quality: 85 });
  await dbg(host, { cmd: "guardian", id: "turkey-a", x: -30, z: 0, yaw: 0.3 });
  await cam(host, [-28.2, 1.2, 2.6], [-30, 0.55, 0]);
  await wait(host, 900);
  await host.screenshot({ path: `${out}/07-turkey-warning-fan.jpg`, quality: 85 });
  await dbg(host, { cmd: "guardian", id: "ostrich-a", x: 6, z: -36, yaw: 0.4 });
  await cam(host, [8.5, 2.2, -31.5], [6, 1.4, -36]);
  await wait(host, 900);
  await host.screenshot({ path: `${out}/08-ostrich-warning-stamp.jpg`, quality: 85 });

  // finished hatchery: full pen with hatchlings, lamps, a runner training on the belt
  await dbg(host, { cmd: "fill" });
  await dbg(host, { cmd: "teleport", x: 2.75, z: 33.6 });
  await wait(host, 400);
  await host.evaluate(() => window.__nest.net.action({ type: "train" }));
  await wait(host, 800);
  await cam(host, [-4.5, 2.6, 29.2], [0.5, 0.6, 35]);
  await wait(host, 900);
  await host.screenshot({ path: `${out}/09-hatchery-pen-finished.jpg`, quality: 85 });
  await cam(host, [-26, 4.2, 40], [10, 1.5, 36]);
  await wait(host, 900);
  await host.screenshot({ path: `${out}/10-barn-interior.jpg`, quality: 85 });
  await cam(host, [0, 12, 6], [0, 2, 40]);
  await wait(host, 900);
  await host.screenshot({ path: `${out}/11-barn-exterior.jpg`, quality: 85 });
  await hideUi(host, false);
  await freeCam(host);

  // ---------------- second client joins through the invite URL (phone emulation, landscape)
  const phoneDesc = devices["Pixel 7 landscape"] ?? devices["Pixel 5 landscape"];
  const pctx = await browser.newContext({ ...phoneDesc });
  const phone = await pctx.newPage();
  const perrs = await open(phone, invite.replace(/^https?:\/\/[^/]+/, base) + "?debug=1");
  await phone.fill("#name", "Phone");
  await phone.click("#btn-join-invite");
  await phone.waitForFunction(() => window.__nest && window.__nest.game.latest, null, { timeout: 30000 });
  await wait(phone, 4000);
  await phone.screenshot({ path: `${out}/12-phone-landscape-touch.jpg`, quality: 85 });
  const seen = await host.evaluate(() => window.__nest.game.latest.p.map((p) => p.n));
  report.hostSeesPlayers = seen;

  // ---------------- measured run: phone walks to a pond egg, claims, returns, deposits (server-validated)
  // park the geese far away so this scripted check measures the network path, not the AI
  await dbg(phone, { cmd: "guardian", id: "goose-a", x: -40, z: 22 });
  await dbg(phone, { cmd: "guardian", id: "goose-b", x: 40, z: 22 });
  await dbg(phone, { cmd: "teleport", x: -6.2, z: 16.6 });
  await wait(phone, 600);
  const target = await phone.evaluate(() => { const g = window.__nest.game; const me = g.me(); const e = g.latest.e.filter((x) => x.s === "nest" && x.sp === "goose").sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; return e; });
  await dbg(phone, { cmd: "teleport", x: target.x + 0.5, z: target.z + 0.3 });
  await wait(phone, 600);
  const claim = await phone.evaluate((id) => window.__nest.net.action({ type: "claim", egg: id }), target.id);
  report.phoneClaim = claim;
  const penIdx = await phone.evaluate(() => window.__nest.game.me().pen);
  const pen = await phone.evaluate((i) => window.__nest.game.latest.pens[i], penIdx);
  void pen;
  await dbg(phone, { cmd: "teleport", x: [0, -12, 12, -24, 24][[0, 1, 2, 3, 4].indexOf(penIdx % 5)] ?? 0, z: penIdx < 5 ? 30.6 : 42.6 });
  await wait(phone, 600);
  const egg = await phone.evaluate(() => window.__nest.game.me().ce);
  report.phoneDeposit = await phone.evaluate((id) => window.__nest.net.action({ type: "deposit", egg: id }), egg);
  await wait(phone, 600);
  report.hostSeesPhonePen = await host.evaluate((i) => window.__nest.game.latest.pens[i].sl.filter(Boolean).length, penIdx);

  // ---------------- frame time sample (software renderer in CI; see README for device numbers)
  await host.keyboard.down("KeyW");
  await wait(host, 6000);
  await host.keyboard.up("KeyW");
  report.desktopMedianFrameMs = await host.evaluate(() => window.__nest.game.medianFrameMs());
  report.phoneEmuMedianFrameMs = await phone.evaluate(() => window.__nest.game.medianFrameMs());
  report.renderer = await host.evaluate(() => { const g = window.__nest.game.renderer.getContext(); const ext = g.getExtension("WEBGL_debug_renderer_info"); return ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown"; });
  report.errors = { host: errs, phone: perrs };
  await host.screenshot({ path: `${out}/13-gameplay-after-run.jpg`, quality: 85 });
} finally {
  writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  server.kill();
}
