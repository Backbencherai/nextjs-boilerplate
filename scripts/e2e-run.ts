// End-to-end over the network: a desktop browser (keyboard) and a phone-emulated browser (touch stick + action
// button) join the same room via the invite link and each complete a pond run with live guardians.
// Requires `npm run build`. Usage: npx tsx scripts/e2e-run.ts
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { MAP } from "../shared/map";
import { findPath } from "../tests/helpers";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const PORT = 3188;
const base = `http://localhost:${PORT}`;
const server = spawn(process.execPath, ["dist/server/index.js"], { env: { ...process.env, PORT: String(PORT), NODE_ENV: "production" }, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1000));
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

type Page = any;
async function play(page: Page, label: string, touch: boolean) {
  const t0 = Date.now();
  let path: [number, number][] = [], pathKey = "", wp = 0, holding = false, claims = 0, catches = 0;
  const log: string[] = [];
  const press = async () => { if (touch) await page.dispatchEvent("#t-action", "pointerdown", { pointerId: 9, isPrimary: true }); else await page.keyboard.press("KeyE"); };
  const hold = async (on: boolean) => {
    if (on === holding) return;
    holding = on;
    if (touch) {
      const box = await page.locator("#stick-base").boundingBox();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      if (on) { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx, cy - 60, { steps: 3 }); }
      else await page.mouse.up();
    } else on ? await page.keyboard.down("KeyW") : await page.keyboard.up("KeyW");
  };
  if (!touch) await page.keyboard.down("ShiftLeft");
  else await page.dispatchEvent("#t-sprint", "pointerdown", { pointerId: 8, isPrimary: true });
  while (Date.now() - t0 < 240_000) {
    const s = await page.evaluate(() => {
      const g = (window as any).__nest.game; const me = g.me(); const now = g.serverNow;
      return { me, eggs: g.latest.e.filter((e: any) => e.s !== "held" && e.av <= now), pens: g.latest.pens, pos: g.avatars.get(g.myId) ? { x: g.avatars.get(g.myId).x, z: g.avatars.get(g.myId).z } : { x: me.x, z: me.z }, ctx: g.ctx };
    });
    const me = s.me, pos = s.pos;
    if (s.pens[me.pen].sl.some(Boolean)) { await hold(false); log.push(`deposited after ${((Date.now() - t0) / 1000).toFixed(1)} s`); break; }
    let tx: number, tz: number, key: string;
    if (me.ce) { const pd = MAP.pens[me.pen]; tx = pd.gateX; tz = pd.gateZ + 0.6; key = "home"; }
    else {
      const goose = s.eggs.filter((e: any) => e.sp === "goose" || e.s === "ground").sort((a: any, b: any) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
      if (!goose.length) { await hold(false); await page.waitForTimeout(300); continue; }
      tx = goose[0].x; tz = goose[0].z; key = goose[0].id;
    }
    if (key !== pathKey) { path = findPath(pos.x, pos.z, tx, tz) ?? [[tx, tz]]; wp = 0; pathKey = key; }
    while (wp < path.length - 1 && Math.hypot(path[wp][0] - pos.x, path[wp][1] - pos.z) < 0.9) wp++;
    const [wx, wz] = path[Math.min(wp + 1, path.length - 1)];
    const dist = Math.hypot(tx - pos.x, tz - pos.z);
    if (s.ctx && ((s.ctx.kind === "claim" && !me.ce) || (s.ctx.kind === "deposit" && s.ctx.own))) {
      await hold(false); await press(); if (s.ctx.kind === "claim") claims++; await page.waitForTimeout(250); continue;
    }
    if (dist < 0.5) { await hold(false); await page.waitForTimeout(100); continue; }
    // camera behind the runner, facing the next waypoint (equivalent to mouse / right-drag look)
    await page.evaluate(([x, z]: number[]) => { const g = (window as any).__nest.game; const p = g.avatars.get(g.myId); g.cam.yaw = Math.atan2(p.x - x, p.z - z); }, [wx, wz]);
    await hold(true);
    if (me.f & 4) catches++;
    await page.waitForTimeout(80);
  }
  return { label, seconds: (Date.now() - t0) / 1000, claimsPressed: claims, stumbleFramesSeen: catches, log };
}

try {
  const dctx = await browser.newContext({ viewport: { width: 800, height: 450 } });
  const desk = await dctx.newPage();
  await desk.addInitScript(() => localStorage.setItem("nestrun:settings", JSON.stringify({ quality: "low" })));
  await desk.goto(`${base}/?debug=1`);
  await desk.fill("#name", "Desktop");
  await desk.click("#btn-create");
  await desk.waitForFunction(() => (window as any).__nest?.game.latest);
  const invite = await desk.inputValue("#invite-url");
  await desk.click("#dlg-invite [data-close]");
  const pctx = await browser.newContext({ ...devices["Pixel 7 landscape"] });
  const phone = await pctx.newPage();
  await phone.addInitScript(() => localStorage.setItem("nestrun:settings", JSON.stringify({ quality: "low" })));
  await phone.goto(invite + "?debug=1");
  await phone.fill("#name", "Phone");
  await phone.click("#btn-join-invite");
  await phone.waitForFunction(() => (window as any).__nest?.game.latest);
  await desk.waitForTimeout(2500);
  const results = await Promise.all([play(desk, "desktop keyboard", false), play(phone, "phone touch (emulated Pixel 7)", true)]);
  const views = await Promise.all([desk, phone].map((p: Page) => p.evaluate(() => { const g = (window as any).__nest.game; return g.latest.pens.filter((pp: any) => pp.o).map((pp: any) => ({ owner: pp.on, eggs: pp.sl.filter(Boolean).length })); })));
  const fps = await Promise.all([desk, phone].map((p: Page) => p.evaluate(() => (window as any).__nest.game.medianFrameMs())));
  console.log(JSON.stringify({ invite, results, desktopView: views[0], phoneView: views[1], medianFrameMs: { desktop: fps[0], phone: fps[1] } }, null, 2));
  await desk.screenshot({ path: "docs/screenshots/14-e2e-desktop.jpg", quality: 85 });
  await phone.screenshot({ path: "docs/screenshots/15-e2e-phone.jpg", quality: 85 });
} finally {
  await browser.close();
  server.kill();
}
