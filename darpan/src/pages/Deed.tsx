import type { ComponentChildren } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Texture } from "three";
import { Code, CODE_MOST } from "../app/Code";
import { film, flat, stage } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, mouse, say, shiver } from "../app/state";
import { buzz } from "../lib/haptic";
import { inkLength, PAD, type Ink, type Sig, type Signs, type Who } from "../lib/ink";
import { writable } from "../lib/pen";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { copyText, shareLink } from "../lib/share";
import { fit, Look } from "../story/look";
import { smooth } from "../story/track";
import { sheet as skin } from "../world/frame";
import { both, came, dayOf, holder, signLink, signs as kept, type Came } from "./deed/keep";
import { byPen, draw, framed, light, name, sheet, SHEET, typed as letters } from "./deed/paper";
import { Halves, Room, Window, type Free } from "./parts";
import { names, NOWHERE, other } from "./two";

type View = "who" | "write" | "send" | "done"; type Much = Record<Who, number>;
const WIDE = 1120, full = (s: Signs): Much => ({ a: s.a ? 1 : 0, b: s.b ? 1 : 0 }), tick = (ms: number) => { if (shiver.value) buzz(ms); };

/** the signed paper hangs between two mirrors now: behind the first one there is a second one, and a third one, and so on */
function Again({ pic, children }: { pic: () => HTMLCanvasElement; children: ComponentChildren }) {
  const look = useMemo(() => new Look(), []), L = useRef({ free: [0, 0, 0, 0] as Free, tex: null as Texture | null, n: 0 }).current;
  return <Window name="Our paper" class="ag" make={() => {
    const E = film.endless, H = film.hall.hall, was = [...H.lamps.on]; L.tex = skin(framed(pic())); E.only(L.tex); H.come(99); H.mirror.u.uTurn.value.z = 9;
    return { lay: (f) => { L.free = f; }, tick: (t, _dt, q) => {
      const l = look.clean(), A = stage.aspect, [top, low, left, right] = L.free, W = stage.cssW, h = stage.cssH, on = smooth(0, 1.4, q); l.act = E; l.shot.fov = 60; const d = fit(l, A, .665, .905, [left / W + .02, top / h + .015, 1 - right / W - .02, 1 - low / h - .015], true); E.fit = d;
      // she stands in front of it for a while, then she goes through, and there it is again
      const u = calm.value ? 0 : Math.max(0, q - 2.6) / 8.4, i = Math.floor(u), f = Math.max(0, u - i - .42) / .58, go = f * f * f * (f * (f * 6 - 15) + 10); if (i + (f > .30 ? 1 : 0) !== L.n) { L.n = i + (f > .30 ? 1 : 0); if (q > 3) { play("pass", L.n % 7); tick(6); } } E.gone = 1.5 + i + go - (i || go ? 0 : .36 * (1 - smooth(0, 2.5, q))); const z = E.place(), y = 1.36; l.eye(.05 * Math.sin(t * .27), y + .02 * Math.sin(t * .5), z).on(.02 * Math.sin(t * .2), y, z - 3); l.focus = d; l.soft = .34; l.near(.05); l.deep = d * .46; l.light = .55 * on; H.lamps.on.fill(on); l.restX = A < .9 ? .74 : .16; l.restY = A < .9 ? -.40 : -.44; l.sway = .16; l.ev = 1.4; l.hall = 1; return l;
    }, end: () => { E.only(null); was.forEach((v, i) => { H.lamps.on[i] = v; }); L.tex?.dispose(); L.tex = null; } };
  }}>{children}</Window>;
}
/** One name is written here, the paper travels as a link, and comes back with the second one on it. Every name brings light into
    its mirror, and as soon as there are two, there is one flame in both of them. */
export function DeedPage() {
  const n = names(), from = useRef<Came>(came.value ?? { signs: kept.value, fresh: [], me: holder.value, owe: false }).current, [signs, setSigns] = useState<Signs>(from.signs), me = from.me, missing: Who | null = both(signs) ? null : signs.a ? "b" : signs.b ? "a" : null, none = !signs.a && !signs.b;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b"), [view, setView] = useState<View>(both(signs) ? "done" : none || me === missing ? "who" : "send"), [owe, setOwe] = useState(from.owe), [code, setCode] = useState(false), [has, setHas] = useState<"nothing" | "some" | "enough">("nothing"), [deep, setDeep] = useState(false);
  const paper = useRef<HTMLCanvasElement>(null), blank = useRef<HTMLCanvasElement | null>(null), whole = useRef<HTMLCanvasElement | null>(null), pad = useRef<HTMLCanvasElement>(null), ink = useRef<Ink>([]), typed = useRef(false), pen = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 }).current, run = useRef(0);
  const paint = (s: Signs, k: Much, d: Much, one: number, g = paper.current?.getContext("2d", { willReadFrequently: true })) => { if (!g || !blank.current) return; const u = WIDE / SHEET.w; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(blank.current, 0, 0); g.setTransform(u, 0, 0, u, 0, 0); light(g, { a: s.a ? d.a : 0, b: s.b ? d.b : 0 }, dayOf(s), one); for (const w of ["a", "b"] as const) if (s[w] && k[w] > 0) name(g, w, s[w] as Sig, n, k[w]); }, still = (s: Signs, g?: CanvasRenderingContext2D) => paint(s, full(s), full(s), both(s) ? 1 : 0, g);
  /** the finished paper, once more, for the arches and for the pictures */
  const finished = () => { const c = document.createElement("canvas"); c.width = WIDE; c.height = blank.current?.height ?? 0; still(signs, c.getContext("2d", { willReadFrequently: true })!); return c; }, enter = () => { if (flat.value || !blank.current || !both(signs)) return; whole.current = finished(); setCode(false); play("tunnel", .8); setDeep(true); };
  const go = useRef(enter); go.current = enter;
  /** these names write themselves, one after another; each brings some light, and in the end there is one flame */
  const perform = (s: Signs, fresh: Who[], first = .4) => {
    const me = ++run.current, each = 1.8, end = first + fresh.length * each, meet = both(s) ? end + .1 : -1, then = () => { if (both(s)) setTimeout(() => { if (me === run.current) go.current(); }, 1900); }; if (calm.value || !fresh.length) { still(s); if (fresh.length) then(); return; } const t0 = performance.now(); let last = -1; const heard = new Set<string>(), once = (id: string, f: () => void) => { if (!heard.has(id)) { heard.add(id); f(); } }; const step = () => {
      if (me !== run.current || !paper.current) return; const t = (performance.now() - t0) / 1000, k = full(s), d = full(s); fresh.forEach((w, i) => { const a = first + i * each, q = Math.min(1, Math.max(0, (t - a) / 1.3)); k[w] = q; d[w] = Math.min(1, Math.max(0, (t - a - 1.2) / .5)); if (q > 0 && q < 1 && Math.floor(t * 7) !== last) { last = Math.floor(t * 7); play("pen", 1); } if (d[w] > .3) once(w, () => { play("glow", .7); tick(12); }); }); const z = meet < 0 ? 0 : Math.min(1, Math.max(0, (t - meet) / 1.6));
      if (z > .02) once("lit", () => { play("first", .9); if (shiver.value) buzz([8, 60, 20]); }); if (z > .62) once("two", () => play("chime", 4, .0)); paint(s, k, d, z); if (t < Math.max(end, meet + 1.65)) requestAnimationFrame(step); else then(); }; step();
  };
  const down = () => paper.current?.scrollIntoView({ block: "end", behavior: calm.value ? "auto" : "smooth" });
  useEffect(() => { let here = true; void sheet(WIDE, n).then((c) => { if (!here) return; blank.current = c; const f = from.fresh.filter((w) => from.signs[w]); came.value = null; perform(from.signs, f, 1.2); paper.current?.classList.add("on"); if (f.length) setTimeout(down, 500); else if (both(from.signs)) setTimeout(() => { if (here) go.current(); }, 900); }); return () => { here = false; run.current++; }; }, []);
  // back from the arches: the sheet has to be drawn again, it is a new one
  useEffect(() => { if (deep) { run.current++; return; } if (blank.current) { still(signs); paper.current?.classList.add("on"); } }, [deep]);
  // the field under the finger
  const redo = () => { const c = pad.current, g = c?.getContext("2d"); if (!c || !g) return; g.clearRect(0, 0, c.width, c.height); if (typed.current && !writable(n[turn])) letters(g, n[turn], 0, 0, c.width); else draw(g, typed.current ? byPen(n[turn]) : ink.current, 0, 0, c.width); };
  useEffect(() => { if (view === "write") redo(); }, [view]);
  const spot = (e: PointerEvent) => { const r = pad.current!.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1 / PAD, Math.max(0, (e.clientY - r.top) / r.width))] as const; };
  const start = (e: PointerEvent) => { if (e.button > 0 || pen.on) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } if (typed.current) { typed.current = false; ink.current = []; } const [x, y] = spot(e); Object.assign(pen, { on: true, x, y, t: e.timeStamp, w: .0105 }); ink.current.push([x, y, .0105]); redo(); play("pen", 1.2); if (has !== "some") setHas("some"); };
  const move = (e: PointerEvent) => {
    if (!pen.on) return; const s = ink.current[ink.current.length - 1], had = s.length, all = e.getCoalescedEvents?.() ?? [];
    // a quick hand makes a thin line, a slow one a thick line, like a real pen
    for (const q of all.length ? all : [e]) { const [x, y] = spot(q), d = Math.hypot(x - pen.x, y - pen.y); if (d < .005 || s.length > 9000) continue; const v = d / Math.max(4, q.timeStamp - pen.t); pen.w += (Math.min(.0135, Math.max(.0050, .0145 - v * 4.2)) - pen.w) * .35; s.push(+x.toFixed(4), +y.toFixed(4), +pen.w.toFixed(5)); pen.x = x; pen.y = y; pen.t = q.timeStamp; }
    if (s.length > had) { const c = pad.current!; draw(c.getContext("2d")!, [s.slice(Math.max(0, had - 3))], 0, 0, c.width); if (Math.random() < .16) { play("pen", .8); tick(4); } }
  };
  const up = () => { if (!pen.on) return; pen.on = false; setHas(inkLength(ink.current) > .3 ? "enough" : "some"); }, empty = () => { ink.current = []; typed.current = false; setHas("nothing"); redo(); };
  const begin = () => { play("tap"); ink.current = []; typed.current = false; setHas("nothing"); setView("write"); }, forMe = () => { play("pen", 1); ink.current = []; typed.current = true; setHas("enough"); redo(); };
  const finish = () => {
    if (has !== "enough") return; const now: Signs = { ...signs, [turn]: { ink: ink.current, typed: typed.current || undefined, at: Date.now() } }; kept.value = now; if (!holder.value) holder.value = turn; ink.current = []; typed.current = false; setSigns(now); play("page"); perform(now, [turn], .7); setTimeout(down, 60);
    if (both(now)) { setOwe(me === turn); setView("done"); } else setView("send");
  };
  const mine: Who = missing ? other(missing) : (me ?? turn), to = n[missing ?? other(mine)];
  // one that went wrong is written again; the old one is kept until there is a new one
  const again = () => { const left: Signs = { ...signs, [mine]: undefined }; setSigns(left); setTurn(mine); setOwe(false); run.current++; still(left); begin(); }, here = () => { if (!missing) return; setTurn(missing); begin(); };
  const url = signLink(signs), codes = !!url && url.length < CODE_MOST, shown = code && codes;
  const send = async () => { if (!url) return say(NOWHERE); play("tap"); const r = await shareLink(both(signs) ? "Two mirrors, one light. Both names are on it:" : `${n[mine]} signed a paper about two mirrors. It needs your name too:`, url); if (r !== "none") say(r === "shared" ? "It is on its way." : `Copied. Paste it in your chat with ${to}.`); }, copy = async () => { if (!url) return; play("tap"); say((await copyText(url)) ? "The link is copied." : "Could not copy it here. Use the code instead."); };
  const keep = async (how: "save" | "send") => { if (!blank.current) return; play("shutter"); const b = await new Promise<Blob | null>((r) => finished().toBlob(r, "image/jpeg", .94)); if (!b) return say("That did not work, sorry."); if (how === "save") { download(b, "two-mirrors.jpg"); say("Saved to your pictures."); } else if ((await sendPicture(b, "two-mirrors.jpg")) === "saved") say("Saved to your pictures."); };
  const Qr = () => <><Code text={url!} label={`A code that opens the paper on the phone of ${to}`} /><button type="button" class="ln" onClick={() => setCode(false)}>Hide the code</button></>;
  const Save = () => <><button type="button" class="bt" onClick={() => void keep("save")}><I n="save" s={20} />Save it</button>{canSendPictures() && <button type="button" class="bt" onClick={() => void keep("send")}><I n="share" s={20} />Send it</button>}</>;
  if (deep) return <Again pic={() => whole.current!}><p class="lead" role="status">{owe ? `It has to go back now, so that ${to} has both names, too.` : `Valid since ${dayOf(signs)}. And then again, and again.`}</p><div class="ph-b"><button type="button" class="bt" onClick={() => { play("tap"); setDeep(false); }}><I n="letter" s={20} />The paper</button>{owe ? <button type="button" class="bt go" onClick={() => void send()}><I n="share" s={20} />Send it back</button> : <button type="button" class="bt go" onClick={() => void keep("save")}><I n="save" s={20} />Save it</button>}</div></Again>;
  return <Room name="Our paper" class="dd" foot={<>
    {view === "who" && (missing ? <><h2>{n[other(missing)]} has signed. Now you, {n[missing]}.</h2><button type="button" class="bt w go" onClick={begin}><I n="pen" s={20} />Sign it</button></> : <><h2>{mouse ? "Who is sitting here?" : "Who is holding this phone?"}</h2><Halves label="Who is signing" of={(["b", "a"] as const).map((w): [Who, string] => [w, n[w]])} now={turn} pick={setTurn} /><button type="button" class="bt w go" onClick={begin}><I n="pen" s={20} />Sign it</button></>)}
    {view === "write" && <><p class="nn" role="status">{has === "nothing" ? (mouse ? `Sign with the mouse, ${n[turn]}` : `Sign with your finger, ${n[turn]}`) : has === "some" ? "Go on" : "That looks like you"}</p><div class="dd-p"><canvas ref={pad} width={1200} height={500} onPointerDown={start} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place for the signature of ${n[turn]}`} /></div>
      <div class="duo">{has === "nothing" ? <button type="button" class="bt" onClick={forMe}><I n="pen" s={19} />Write it for me</button> : <button type="button" class="bt" onClick={() => { play("tap"); empty(); }}><I n="again" s={19} />Start over</button>}<button type="button" class="bt go" disabled={has !== "enough"} onClick={finish}><I n="check" s={20} />Done</button></div></>}
    {view === "send" && missing && <><h2>One mirror shines already. The other one needs {to}.</h2>{!url && <p>Put the website online first, then the paper can travel as a link. Until then you can both sign on this {device}.</p>}
      {shown ? <Qr /> : <>{url && <><button type="button" class="bt w go" onClick={() => void send()}><I n="share" s={20} />Send it to {to}</button><div class="duo"><button type="button" class="bt" onClick={() => void copy()}><I n="link" s={19} />Copy link</button>{codes && <button type="button" class="bt" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button>}</div></>}<div class="lns"><button type="button" class="ln" onClick={here}>{to} is right here</button><button type="button" class="ln" onClick={again}>Sign mine again</button></div></>}</>}
    {view === "done" && <><h2>Two mirrors, one light.</h2>{owe && <p>Send it back, so that {to} has both names on it, too.</p>}
      {owe && shown ? <Qr /> : <>{owe && url && <button type="button" class="bt w go" onClick={() => void send()}><I n="share" s={20} />Send it back to {to}</button>}{!owe && !flat.value && <button type="button" class="bt w go" onClick={enter}><I n="mirror" s={20} />Hold it between two mirrors</button>}<div class="duo"><Save />{owe && codes && <button type="button" class="bt" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button>}</div><div class="lns">{url && !owe && <button type="button" class="ln" onClick={() => void send()}>Send the link</button>}<button type="button" class="ln" onClick={again}>Sign mine again</button></div></>}</>}
  </>}><figure class="dd-f"><canvas ref={paper} width={WIDE} height={Math.round((WIDE * SHEET.h) / SHEET.w)} role="img" aria-label={`A paper about two mirrors, for ${n.b} and ${n.a}${both(signs) ? `, signed by both on ${dayOf(signs)}` : ""}`} /></figure></Room>;
}
