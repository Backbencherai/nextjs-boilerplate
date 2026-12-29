import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { calm, go, shiver } from "../app/state";
import { letters, us, type Letter } from "../content";
import { url } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { ratio } from "../photos";
import { Head, Room, useDialog, useWide } from "./parts";
import { paper, pens } from "./sheet";

/* Six letters, closed with wax and a small mirror. They were written in front of a mirror, so every word stands the wrong way
   round. The old silver mirror lies next to them: whatever it is held over can be read. */
/** pictures; they come out of the file like everything else */
export function useArt(names: string[]) { const [all, set] = useState<Record<string, string>>({}); useEffect(() => { let here = true; void Promise.all(names.map(async (n) => [n, await url(`/art/${n}.webp`)] as const)).then((l) => { if (here) set((o) => ({ ...o, ...Object.fromEntries(l) })); }).catch(() => {}); return () => { here = false; }; }, [names.join()]); return all; }
/** where the glass is in the picture of the mirror: its middle and its radius, all as parts of the width */
const GLASS = { x: .5, y: .5701, r: .3333 }, TILT = -17;
const ENV = [0, 1, 2, 3, 4, 5].map((i) => `letter-${i}`);
const titleOf = (l: Letter) => (l.own ? `From ${us.from}` : `When ${l.when}`);
const Text = ({ l }: { l: Letter }) => <><p>{l.own ? us.her : us.pet || us.her},</p>{l.text.map((q, k) => <p key={k}>{q.replaceAll("{pet}", us.pet || us.her)}</p>)}<p class="by">{us.from}</p></>;
/** a sheet of old paper as large as whatever is written on it */
function Sheet({ seed }: { seed: number }) { const el = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const c = el.current!, lay = () => { const r = c.parentElement!, w = r.offsetWidth, h = r.offsetHeight, k = Math.min(2, devicePixelRatio || 1); if (!w || (c.width === Math.round(w * k) && c.height === Math.round(h * k))) return; c.width = Math.round(w * k); c.height = Math.round(h * k); paper(c.getContext("2d")!, 0, 0, c.width, c.height, seed); }, o = new ResizeObserver(lay); lay(); o.observe(c.parentElement!); return () => o.disconnect(); }, [seed]); return <canvas ref={el} aria-hidden="true" />; }

/** the letter on the table, and the mirror above it */
function Desk({ l, seed, hand, moved }: { l: Letter; seed: number; hand: string; moved: () => void }) {
  const stage = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), tool = useRef<HTMLDivElement>(null), copy = useRef<HTMLDivElement>(null), rim = useRef<HTMLImageElement>(null);
  // x, y: the middle of the glass on the sheet; X, Y: where it is on its way to
  const L = useRef({ x: 0, y: 0, X: 0, Y: 0, u: 0, r: 100, W: 0, S: 0, H: 0, left: 0, y0: 0, y1: 0, a0: 0, off: 0, id: -1, px: 0, py: 0, far: 0, t: 0, run: 0, came: 0, way: 0, told: false, heard: 0 }).current;
  const lay = () => { const a = stage.current, s = sheet.current; if (!a || !s) return; const W = s.offsetWidth, S = s.offsetHeight, H = a.clientHeight, t = (L.Y - L.y0) / (L.y1 - L.y0 || 1), r = Math.min(W * .395, H * .32, 236); const y0 = Math.min(S / 2, r * .80), y1 = Math.max(S / 2, S - r * .66), mid = (H - S) / 2, a0 = Math.max(Math.min(mid, 60), r * 1.56 + 6 - y0), a1 = Math.min(mid, H - y1 - r * 1.24 - 4); Object.assign(L, { W, S, H, r, left: (a.clientWidth - W) / 2, y0, y1, a0, off: a0 - a1 }); if (!L.X) { L.X = W / 2; L.Y = L.y0; L.x = calm.value ? W / 2 : W * .92; L.y = calm.value ? L.y0 : L.y0 + H * .95; } else L.Y = L.y0 + t * (L.y1 - L.y0); const w = r / GLASS.r; tool.current!.style.setProperty("--r", `${r}px`); rim.current!.style.cssText = `width:${w}px;left:${r - GLASS.x * w}px;top:${r - GLASS.y * w}px`; copy.current!.style.width = `${W}px`; wake(); };
  const paint = () => {
    const { x, y, r, W, left } = L, t = Math.min(1, Math.max(0, (y - L.y0) / (L.y1 - L.y0 || 1))), top = L.a0 - L.off * t, mx = left + x, my = top + y; sheet.current!.style.transform = `translate3d(${left}px,${top}px,0)`; tool.current!.style.transform = `translate3d(${mx - r}px,${my - r}px,0)`;
    // the table moves a little below her, so that the whole mirror stays in the picture
    // a mirror shows what lies as far on the other side of its middle: words that run backwards run forwards again
    copy.current!.style.transform = `translate3d(${x - W + r}px,${r - y}px,0)`; rim.current!.style.transform = `rotate(${TILT + Math.max(-9, Math.min(9, L.u * .010))}deg)`;
  };
  const wake = () => { if (L.run) return; L.t = 0; const go = (now: number) => { const dt = Math.min(.05, L.t ? (now - L.t) / 1000 : .016), k = 1 - Math.exp(-dt * (L.id >= 0 ? 22 : 7)), was = L.x; L.t = now; L.x += (L.X - L.x) * k; L.y += (L.Y - L.y) * k; L.u += ((L.x - was) / dt - L.u) * (1 - Math.exp(-dt * 9)); paint(); L.run = Math.abs(L.X - L.x) + Math.abs(L.Y - L.y) + Math.abs(L.u) * .02 > .12 || L.id >= 0 ? requestAnimationFrame(go) : 0; }; L.run = requestAnimationFrame(go); };
  const to = (X: number, Y: number) => { const w = Math.min(L.W * .30, 130); L.way += Math.hypot(X - L.X, Y - L.Y); L.X = Math.min(L.W / 2 + w, Math.max(L.W / 2 - w, X)); L.Y = Math.min(L.y1, Math.max(L.y0, Y)); if (L.way > 90 && !L.told) { L.told = true; moved(); } wake(); };
  useLayoutEffect(() => { lay(); const o = new ResizeObserver(lay); o.observe(stage.current!); o.observe(sheet.current!); void pens().then(lay); return () => { o.disconnect(); cancelAnimationFrame(L.run); L.run = 0; }; }, []);
  useEffect(() => { play("swing", .6); const key = (e: KeyboardEvent) => { const d = ({ ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); to(L.X + d[0] * 34, L.Y + d[1] * 46); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.px = e.clientX; L.py = e.clientY; L.far = 0; if (shiver.value) buzz(6); };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const dx = e.clientX - L.px, dy = e.clientY - L.py, span = L.y1 - L.y0 || 1; L.px = e.clientX; L.py = e.clientY; L.far += Math.abs(dx) + Math.abs(dy); if (L.far > 5) to(L.X + dx, L.Y + dy / Math.max(.25, 1 - L.off / span)); if (e.timeStamp - L.heard > 420 && L.far > 30) { L.heard = e.timeStamp; play("wipe", .35); } };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (L.far <= 5 && e.type === "pointerup") { const r = sheet.current!.getBoundingClientRect(); L.way += 99; to(L.W / 2, e.clientY - r.top); play("ting", .12); } wake(); };
  return <div class="lt-s" ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => { to(L.X + e.deltaX * .4, L.Y + e.deltaY * .5); }}>
    <div class="lt-p" ref={sheet}><Sheet seed={seed} /><div class="ink back" aria-hidden="true"><Text l={l} /></div></div>
    <div class="lt-h" ref={tool} aria-hidden="true"><div class="lt-l"><div class="lt-r" ref={copy}><div class="ink"><Text l={l} /></div></div><i /></div><img ref={rim} src={hand} alt="" draggable={false} /></div>
  </div>;
}
/** the light jumps in the small mirror, the seal lets go, the flap goes up, and there is the letter */
function Reading({ n, i, art }: { n: number; i: number; art: Record<string, string> }) {
  const l = letters[n], el = useDialog<HTMLElement>(), [step, setStep] = useState(calm.value ? 5 : 0), [plain, setPlain] = useState(() => load("darpan-plain", false)), [turned, setTurned] = useState(0), [photo, setPhoto] = useState(false), [used, setUsed] = useState(false), wide = useWide(), own = useArt(useMemo(() => ["back", "pocket", "flap", "inside"].map((p) => `letter-${p}-${i}`).concat("hand"), [i]));
  useEffect(() => { if (calm.value) return; const at: [number, number, string?, number?][] = [[560, 1, "glow", .7], [1060, 2, "paper", .8], [1620, 3, "paper", 1], [2240, 4, "page", .8], [2800, 5]], t = at.map(([ms, s, sound, k]) => setTimeout(() => { setStep((v) => Math.max(v, s)); if (sound) play(sound, k); if (s === 1 && shiver.value) buzz([6, 40, 10]); }, ms)); return () => t.forEach(clearTimeout); }, []);
  const hurry = () => { if (step < 4) { setStep(4); setTimeout(() => setStep(5), 480); } }, flip = () => { play("swing", .7); if (shiver.value) buzz(8); setPlain(!plain); save("darpan-plain", !plain); setTurned(turned + 1); }, pic = l.photo, title = titleOf(l);
  const print = pic && <figure class={`lt-f${ratio(pic) > 1 ? " w" : ""}`}><span><Pic id={pic} h={1000} now /></span></figure>;
  return <section class={`lt s${step}${photo ? " ph" : ""}`} style={{ "--fs": `${Math.min(30, 250 / (title.length * .47)).toFixed(1)}px` }} role="dialog" aria-modal="true" aria-label={l.own ? title : `Open when ${l.when}`} tabIndex={-1} ref={el} onClick={hurry}>
    {step < 5 && <div class="lt-b" aria-hidden="true"><div class="lt-e">{own.hand && <><img src={own[`letter-back-${i}`]} alt="" /><i class="e-i"><img src={own[`letter-inside-${i}`]} alt="" /></i><i class="e-p" /><img src={own[`letter-pocket-${i}`]} alt="" /><i class="e-l"><img src={own[`letter-flap-${i}`]} alt="" /></i></>}{art[ENV[0]] && <img class="e-c" src={art[`letter-${i}`]} alt="" />}<i class="e-g" /></div></div>}
    {step >= 4 && <div class="lt-g"><Head name={title} />
      <div class={`lt-d${pic && wide ? " two" : ""}`}>
        {wide || !photo ? <div class="lt-a" key={`${plain}`} data-turn={turned ? "" : undefined}>{plain || !own.hand ? (plain ? <div class="lt-o"><div class="lt-p"><Sheet seed={n + 3} /><div class="ink"><Text l={l} /></div></div></div> : null) : <><div class="unseen"><Text l={l} /></div><Desk l={l} seed={n + 3} hand={own.hand} moved={() => setUsed(true)} /></>}</div> : null}
        {print && (wide || photo) && print}
      </div>
      <footer class="lt-z">{!plain && !used && !photo && <p class="lead" role="status">Hold the mirror over it.</p>}<div class="ph-b">{(wide || !photo) && <button type="button" class="bt" onClick={flip}><I n={plain ? "mirror" : "flip"} s={20} />{plain ? "Use the mirror" : "Without the mirror"}</button>}{pic && !wide && <button type="button" class="bt go" onClick={() => { play("paper", .8); setPhoto(!photo); }}><I n={photo ? "letter" : "image"} s={20} />{photo ? "Back to the letter" : "The photo"}</button>}</div></footer>
    </div>}
  </section>;
}
const Caption = ({ l, was }: { l: Letter; was?: boolean }) => <span class="ev-t"><small>{l.own ? `From ${us.from}` : was ? "Still true when" : "Open when"}</small><b>{l.own ? "right now" : l.when}</b></span>;
/** six letters for six moments, and maybe one that somebody wrote by hand */
export function LettersPage({ n }: { n?: number }) {
  const own = letters.findIndex((l) => l.own), no = (i: number) => (own < 0 ? i : i === own ? 5 : i > own ? i - 1 : i) % 6, [read, set] = useState<number[]>(() => load("darpan-read", [])), art = useArt(ENV), open = n !== undefined && !!letters[n];
  const take = (i: number) => { play("in", .6); if (shiver.value) buzz(8); const r = [...new Set([...read, i])]; set(r); save("darpan-read", r); go({ id: "letters", n: i }); };
  return <><div class={open ? "under" : ""} inert={open}><Room name="Letters" class="ls"><p class="lead">I wrote them in front of a mirror. So you'll need one to read them. It's in there.</p>
    <ul class="evs">{letters.map((l, i) => <li key={l.when} style={{ "--i": i }}><button type="button" class={`ev${read.includes(i) ? " was" : ""}`} onClick={() => take(i)}><span class="ev-e">{art[ENV[0]] && <img src={art[`letter-${no(i)}`]} alt="" />}</span><Caption l={l} was={read.includes(i)} /></button></li>)}</ul>
  </Room></div>{open && <Reading key={n} n={n!} i={no(n!)} art={art} />}</>;
}
