import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Texture } from "three";
import { film, flat, stage } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, say, shiver, swap } from "../app/state";
import { moonAge, moonSays } from "../home/when";
import { buzz } from "../lib/haptic";
import { shareLink } from "../lib/share";
import { Look } from "../story/look";
import { clamp, ease, smooth } from "../story/track";
import { sheet } from "../world/frame";
import { MOST, open, seal, tidy } from "./mail";
import { Window, type Free } from "./parts";
import { lines } from "./sheet";
import { holder, link, names, NOWHERE, other } from "./two";

/* A few words go up to the moon, and come down at the other window. On this side they stand in the sky for a while, and the lake
   shows them the wrong way round. */
const SHOW = "Rosarivo", W = 1024, H = 512;
/** red: the letters, green: when each of them is written, blue: the light around them */
function lit(text: string) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; let s = 176, l: string[] = []; for (; s > 30; s *= .95) { g.font = `italic ${s}px ${SHOW}`; l = lines(g, text, W * .86); if (l.length * s * 1.16 <= H * .84 && l.every((q) => g.measureText(q).width <= W * .87)) break; }
  const n = l.join(" ").length, step = s * 1.16, high = l.length * step; let at = 0; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
  const rows = l.map((q, i) => { const w = g.measureText(q).width, x = (W - w) / 2, y = (H - high) / 2 + step * i, a = at / n, b = (at + q.length) / n, f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, `rgb(0,${Math.round(a * 250)},0)`); f.addColorStop(1, `rgb(0,${Math.round(b * 250)},0)`); at += q.length + 1; g.fillStyle = f; g.fillRect(0, y, W, step + 1); return { q, x, y: y + s * .88, f }; });
  // what hangs down from one line belongs to that line, even where the next one begins
  for (const wide of [44, 30, 18, 9, 3]) for (const r of rows) { g.strokeStyle = r.f; g.lineWidth = wide; g.strokeText(r.q, r.x, r.y); }
  g.globalCompositeOperation = "lighter"; g.shadowOffsetX = W * 2; for (const [blur, k] of [[12, .55], [44, 1], [44, .7]]) { g.shadowBlur = blur; g.shadowColor = `rgba(0,0,255,${k})`; g.fillStyle = "#000"; for (const r of rows) g.fillText(r.q, r.x - W * 2, r.y); }
  g.shadowColor = "transparent"; g.shadowBlur = g.shadowOffsetX = 0; g.fillStyle = "#f00"; for (const r of rows) g.fillText(r.q, r.x, r.y); return c;
}
type Part = "write" | "up" | "there" | "down";
export function MoonPage({ code }: { code?: string }) {
  const got = useMemo(() => open(code), [code]), [text, setText] = useState(""), [part, setPart] = useState<Part>(got ? "down" : "write"), [sent, setSent] = useState(""), look = useMemo(() => new Look(), []);
  const L = useRef({ free: [0, 0, 0, 0] as Free, t: -1, now: 0, part: (got ? "down" : "write") as Part, tex: null as Texture | null, told: 0, bell: 0 }).current; const to = (p: Part) => { L.part = p; L.t = -1; L.told = L.bell = 0; setPart(p); };
  const lay = (s: string) => { L.tex?.dispose(); L.tex = null; if (s) void document.fonts.load(`italic 80px ${SHOW}`).catch(() => []).then(() => { L.tex?.dispose(); L.tex = sheet(lit(s)); }); };
  useEffect(() => { if (got) lay(got.text); return () => { L.tex?.dispose(); L.tex = null; }; }, []);
  const make = () => {
    const M = film.moon; M.reset(); M.auto = 0;
    return { lay: (f: Free) => { L.free = f; }, tick: (t: number, dt: number, q: number) => {
      if (L.t < 0) L.t = t; const s = t - L.t, l = look.clean(), A = stage.aspect, tall = A < 1.2, [top, low, left, right] = L.free, CH = stage.cssH, CW = stage.cssW, still = calm.value; l.act = M; l.shot.fov = tall ? 46 : 36; l.soft = 0; l.focus = 1; l.deep = 1; l.sway = .22; l.shot.near = .05; l.ev = 1.7; l.sat = 1; l.con = 1.05; l.glow = .12; l.corners = .34; l.night = 1; l.water = .5; l.hall = 0; l.burn = 0; l.light = 0; l.follow = 0;
      // the free part of the screen: the moon in the upper third of it, the water in the last quarter
      const T = Math.tan((l.shot.fov * Math.PI) / 360), h = CH - top - low, X = (left + (CW - left - right) / 2) / CW * 2 - 1, px = (2 * T) / CH, shore = top + h * .76, up = 0; l.eye(0, 1.75, 0).on(0, 1.75 + Math.sin(up), -Math.cos(up)); l.shot.shiftX = X; l.shot.shiftY = 1 - (shore / CH) * 2; const half = ((CW - left - right) / 2) * px, sky = (shore - top) * px, r = Math.min(half * .32, sky * .155), my = sky * .955 - r;
      M.at.set(0, Math.atan(my), r, 1.15); M.u.uHomes.value.set(-Math.atan(half * .74), .010, Math.atan(half * .72), .012); M.glow = still ? 1 : smooth(0, 1.6, q); const y1 = my - r * 1.12, y0 = Math.min(.09, sky * .24), hw = Math.min(half * 1.04, (y1 - y0) / 2 * (W / H)); M.u.uSay.value.set(0, (y0 + y1) / 2, hw, hw * (H / W)); const tell = M.u.uTell.value; if (L.tex) M.u.uWords.value = L.tex;
      let a = 0, k = 0, w = 0; const p = L.part; if (p === "write") a = 0;
      else if (p === "up") { a = ease.both(clamp(s / 1.5)); if (s > 1.45 && !L.bell) { L.bell = 1; play("moon", .9); } if (s > 1.7) { k = smooth(1.7, 2.1, s); w = clamp((s - 1.8) / 2.4); } if (s > 2.1 && !L.told) { L.told = 1; to("there"); L.t = t - 2.1; } }
      else if (p === "there") { a = 1; k = 1; w = clamp((s - 1.8) / 2.4); }
      else { a = 1 + ease.both(clamp((s - 1.2) / 1.5)); if (s < 1.2) a = s > .8 ? 1 : 0; if (s > .8 && !L.bell) { L.bell = 1; play("answer", 1); if (shiver.value) buzz([10, 700, 10, 60, 12]); } if (s > 3) { k = smooth(3, 3.4, s); w = clamp((s - 3.1) / 3); } }
      if (still && p !== "write") { k = 1; w = 1; } if (w > 0 && w < 1) { const n = Math.floor(w * 9); if (n !== L.now) { L.now = n; play("chime", n, .0); } } M.trail = p === "up" || p === "there" ? 1 - smooth(1.45, 2.0, s) : 1 - smooth(2.75, 3.3, s); M.auto = p === "up" || p === "there" ? Math.min(a, .999) : a >= 2 ? 1.999 : a; tell.set(k * (L.tex ? 1 : 0), w, 0, 0); void dt; return l;
    }, end: () => { M.reset(); M.auto = 0; } };
  };
  const words = tidy(text), send = async (s: string) => { const url = link("moon", seal({ text: s, who: holder.value })); if (!url) return say(NOWHERE); const r = await shareLink("Look out of the window for a second:", url); if (r === "copied") say("Copied. Paste it in your chat."); };
  const fly = () => { if (!words) return; play("puff", .5); play("glow", .7, .05); if (shiver.value) buzz(12); (document.activeElement as HTMLElement | null)?.blur(); lay(words); setSent(words); to("up"); };
  const from = got?.who ? names()[got.who] : null, answer = () => { play("tap"); if (got?.who && !holder.value) holder.value = other(got.who); swap({ id: "moon" }); };
  return <Window name="Moon mail" class="mo" make={make}>
    {part === "down" && got ? <><p class="lead" role="status">{flat.value ? <b class="mo-w">{got.text}</b> : from ? `${from} sent this over the moon.` : "Somebody sent this over the moon."}<span class="unseen">{got.text}</span></p><div class="ph-b"><button type="button" class="bt" onClick={() => { play("tap"); to("down"); }}><I n="again" s={20} />Once more</button><button type="button" class="bt go" onClick={answer}><I n="pen" s={20} />Answer</button></div></>
      : part === "write" ? <form class="mo-f" onSubmit={(e) => { e.preventDefault(); fly(); }}><label class="lead" for="mo-t">{moonSays(moonAge())} Write something on it.</label><textarea id="mo-t" class="in" rows={2} maxLength={MOST} placeholder="Goodnight, my favourite face." value={text} enterkeyhint="send" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); fly(); } }} /><button type="submit" class="bt go" disabled={!words}><I n="flame" s={20} />Send it up</button></form>
      : <><p class="lead" role="status">{part === "up" ? "Up it goes." : "Now it only has to come down at the other window."}</p><div class="ph-b"><button type="button" class="bt" disabled={part === "up"} onClick={() => { play("tap"); setText(sent); to("write"); }}><I n="pen" s={20} />Change it</button><button type="button" class="bt go" disabled={part === "up"} onClick={() => { play("tap"); void send(sent); }}><I n="share" s={20} />Send the link</button></div></>}
  </Window>;
}
