import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, mouse, say } from "../app/state";
import { buzz } from "../lib/haptic";
import { inkLength, PAD, type Ink, type Sig, type Signs, type Who } from "../lib/ink";
import { writable } from "../lib/pen";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { copyText, shareLink } from "../lib/share";
import { both, came, dayOf, holder, signLink, signs as kept, type Came } from "./deed/keep";
import { byPen, draw, name, seal, sheet, SHEET } from "./deed/paper";
import { Room } from "./parts";
import { names, other } from "./two";

type View = "who" | "write" | "send" | "done";
const WIDE = 1120, still = (): Record<Who, number> => ({ a: 1, b: 1 });
/** The papers of this house. One name is written here, the paper travels as a link, and comes back with the second one on it. */
export function DeedPage() {
  const n = names(), from = useRef<Came>(came.value ?? { signs: kept.value, fresh: [], me: holder.value, owe: false }).current, [signs, setSigns] = useState<Signs>(from.signs), me = from.me, missing: Who | null = both(signs) ? null : signs.a ? "b" : signs.b ? "a" : null, none = !signs.a && !signs.b;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b"), [view, setView] = useState<View>(both(signs) ? "done" : none || me === missing ? "who" : "send"), [owe, setOwe] = useState(from.owe), [code, setCode] = useState(false), [has, setHas] = useState<"nothing" | "some" | "enough">("nothing");
  const paper = useRef<HTMLCanvasElement>(null), blank = useRef<HTMLCanvasElement | null>(null), pad = useRef<HTMLCanvasElement>(null), ink = useRef<Ink>([]), typed = useRef(false), pen = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 }).current, run = useRef(0);
  const paint = (s: Signs, k: Record<Who, number>, stamp: number, g = paper.current?.getContext("2d")) => { if (!g || !blank.current) return; const u = WIDE / SHEET.w; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(blank.current, 0, 0); g.setTransform(u, 0, 0, u, 0, 0); for (const w of ["a", "b"] as const) if (s[w] && k[w] > 0) name(g, w, s[w] as Sig, n, k[w]); if (stamp > 0 && both(s)) seal(g, dayOf(s), stamp); };
  /** these names write themselves, one after another, and then the stamp comes down */
  const perform = (s: Signs, fresh: Who[], first = .4) => {
    const me = ++run.current, stampAt = both(s) ? first + fresh.length * 1.5 + .25 : -1; if (calm.value || !fresh.length) { paint(s, still(), 1); return; } const t0 = performance.now(); let hit = false, last = -1; const go = () => {
      if (me !== run.current || !paper.current) return; const t = (performance.now() - t0) / 1000, k = still(); fresh.forEach((w, i) => { const q = Math.min(1, Math.max(0, (t - first - i * 1.5) / 1.35)); k[w] = q; if (q > 0 && q < 1 && Math.floor(t * 7) !== last) { last = Math.floor(t * 7); play("pen", 1); } }); const z = stampAt < 0 ? 0 : Math.min(1, Math.max(0, (t - stampAt) / .13)); if (z >= 1 && !hit) { hit = true; play("stamp"); play("chime", 4, .35); buzz([50, 40, 20]); }
      paint(s, k, z ** 2); if (t < Math.max(stampAt + .2, first + fresh.length * 1.5)) requestAnimationFrame(go); }; go();
  };
  const down = () => paper.current?.scrollIntoView({ block: "end", behavior: calm.value ? "auto" : "smooth" });
  useEffect(() => { let here = true; void sheet(WIDE, n).then((c) => { if (!here) return; blank.current = c; const f = from.fresh.filter((w) => from.signs[w]); came.value = null; perform(from.signs, f, 1.2); paper.current?.classList.add("on"); if (f.length) setTimeout(down, 500); }); return () => { here = false; run.current++; }; }, []);
  // the field under the finger
  const redo = () => { const c = pad.current, g = c?.getContext("2d"); if (!c || !g) return; g.clearRect(0, 0, c.width, c.height); if (typed.current && !writable(n[turn])) { g.fillStyle = "#1b2f9c"; g.textAlign = "center"; g.font = `400 ${c.height * .42}px Kalam, cursive`; g.fillText(n[turn], c.width / 2, c.height * .70, c.width * .9); } else draw(g, typed.current ? byPen(n[turn]) : ink.current, 0, 0, c.width); };
  useEffect(() => { if (view === "write") redo(); }, [view]);
  const spot = (e: PointerEvent) => { const r = pad.current!.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1 / PAD, Math.max(0, (e.clientY - r.top) / r.width))] as const; };
  const start = (e: PointerEvent) => { if (e.button > 0 || pen.on) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } if (typed.current) { typed.current = false; ink.current = []; } const [x, y] = spot(e); Object.assign(pen, { on: true, x, y, t: e.timeStamp, w: .0105 }); ink.current.push([x, y, .0105]); redo(); play("pen", 1.2); if (has !== "some") setHas("some"); };
  const move = (e: PointerEvent) => {
    if (!pen.on) return; const s = ink.current[ink.current.length - 1], had = s.length, all = e.getCoalescedEvents?.() ?? [];
    // a quick hand makes a thin line, a slow one a thick line, like a real pen
    for (const q of all.length ? all : [e]) { const [x, y] = spot(q), d = Math.hypot(x - pen.x, y - pen.y); if (d < .005 || s.length > 9000) continue; const v = d / Math.max(4, q.timeStamp - pen.t); pen.w += (Math.min(.0135, Math.max(.0050, .0145 - v * 4.2)) - pen.w) * .35; s.push(+x.toFixed(4), +y.toFixed(4), +pen.w.toFixed(5)); pen.x = x; pen.y = y; pen.t = q.timeStamp; }
    if (s.length > had) { const c = pad.current!; draw(c.getContext("2d")!, [s.slice(Math.max(0, had - 3))], 0, 0, c.width); if (Math.random() < .16) { play("pen", .8); buzz(4); } }
  };
  const up = () => { if (!pen.on) return; pen.on = false; setHas(inkLength(ink.current) > .3 ? "enough" : "some"); }, empty = () => { ink.current = []; typed.current = false; setHas("nothing"); redo(); };
  const begin = () => { play("tap"); ink.current = []; typed.current = false; setHas("nothing"); setView("write"); }, forMe = () => { play("pen", 1); ink.current = []; typed.current = true; setHas("enough"); redo(); };
  const finish = () => {
    if (has !== "enough") return; const now: Signs = { ...signs, [turn]: { ink: ink.current, typed: typed.current || undefined, at: Date.now() } }; kept.value = now; if (!holder.value) holder.value = turn; ink.current = []; typed.current = false; setSigns(now); play("page"); perform(now, [turn], .7); setTimeout(down, 60);
    if (both(now)) { setOwe(me === turn); setView("done"); } else setView("send");
  };
  const mine: Who = missing ? other(missing) : (me ?? turn), to = n[missing ?? other(mine)];
  // one that went wrong is written again; the old one is kept until there is a new one
  const again = () => { const left: Signs = { ...signs, [mine]: undefined }; setSigns(left); setTurn(mine); setOwe(false); run.current++; paint(left, still(), 0); begin(); }, here = () => { if (!missing) return; setTurn(missing); begin(); };
  const url = signLink(signs), codes = !!url && url.length < CODE_MOST, shown = code && codes;
  const send = async () => { if (!url) return; play("tap"); const r = await shareLink(both(signs) ? "The palace is ours now. Both names are on the paper:" : `${n[mine]} has signed the papers of our castle in the air. It needs your name too:`, url); if (r !== "none") say(r === "shared" ? "It is on its way." : `Copied. Paste it in your chat with ${to}.`); }, copy = async () => { if (!url) return; play("tap"); say((await copyText(url)) ? "The link is copied." : "Could not copy it here. Use the code instead."); };
  const keep = async (how: "save" | "send") => { play("shutter"); const c = document.createElement("canvas"); c.width = WIDE; c.height = blank.current?.height ?? 0; if (!c.height) return; paint(signs, still(), 1, c.getContext("2d")!); const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); if (!b) return say("That did not work, sorry."); if (how === "save") { download(b, "hawai-mahal-papers.jpg"); say("Saved to your pictures."); } else if ((await sendPicture(b, "hawai-mahal-papers.jpg")) === "saved") say("Saved to your pictures."); };
  const Qr = () => <><Code text={url!} label={`A code that opens the paper on the phone of ${to}`} /><button type="button" class="ln" onClick={() => setCode(false)}>Hide the code</button></>;
  return <Room name="Our papers" hue="blue" class="dd" foot={<div class="wn-i">
    {view === "who" && (missing ? <><h2>{n[other(missing)]} has signed. Now you, {n[missing]}.</h2><button type="button" class="go wide" onClick={begin}><I n="pen" s={20} />Sign it</button></> : <><h2>{mouse ? "Who is sitting here?" : "Who is holding this phone?"}</h2><div class="seg" role="radiogroup" aria-label="Who is signing">{(["b", "a"] as const).map((w) => <button key={w} type="button" role="radio" aria-checked={turn === w} class={turn === w ? "on" : ""} onClick={() => { play("tap"); setTurn(w); }}>{n[w]}</button>)}</div><button type="button" class="go wide" onClick={begin}><I n="pen" s={20} />Sign it</button></>)}
    {view === "write" && <><p class="wd-n" role="status">{has === "nothing" ? (mouse ? `Sign with the mouse, ${n[turn]}` : `Sign with your finger, ${n[turn]}`) : has === "some" ? "Go on" : "That looks like you"}</p><div class="dd-p"><canvas ref={pad} width={1200} height={500} onPointerDown={start} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place for the signature of ${n[turn]}`} /></div>
      <div class="duo">{has === "nothing" ? <button type="button" class="go two" onClick={forMe}>Write it for me</button> : <button type="button" class="go two" onClick={() => { play("tap"); empty(); }}><I n="again" s={19} />Start over</button>}<button type="button" class="go" disabled={has !== "enough"} onClick={finish}><I n="check" s={20} />Done</button></div></>}
    {view === "send" && missing && <><h2>Now it needs {to}</h2>{!url && <p>Put the website online first, then the paper can travel as a link. Until then you can both sign on this {device}.</p>}
      {shown ? <Qr /> : <>{url && <><button type="button" class="go wide" onClick={() => void send()}><I n="share" s={20} />Send it to {to}</button><div class="duo"><button type="button" class="go two" onClick={() => void copy()}><I n="link" s={19} />Copy link</button>{codes && <button type="button" class="go two" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button>}</div></>}<div class="lns"><button type="button" class="ln" onClick={here}>{to} is right here</button><button type="button" class="ln" onClick={again}>Sign mine again</button></div></>}</>}
    {view === "done" && <><h2>It's ours. Officially.</h2>{owe && <p>Send it back, so {to} has both names on it too.</p>}
      {owe && shown ? <Qr /> : <>{owe && url && <button type="button" class="go wide" onClick={() => void send()}><I n="share" s={20} />Send it back to {to}</button>}<div class="duo"><button type="button" class="go two" onClick={() => void keep("save")}><I n="save" s={19} />Save it</button>{owe && codes ? <button type="button" class="go two" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button> : canSendPictures() && <button type="button" class="go two" onClick={() => void keep("send")}><I n="share" s={19} />Send it</button>}</div><div class="lns">{url && !owe && <button type="button" class="ln" onClick={() => void send()}>Send the link</button>}<button type="button" class="ln" onClick={again}>Sign mine again</button></div></>}</>}
  </div>}><figure class="dd-f"><canvas ref={paper} width={WIDE} height={Math.round((WIDE * SHEET.h) / SHEET.w)} role="img" aria-label={`The papers of Hawai Mahal, for ${n.b} and ${n.a}${both(signs) ? `, signed by both on ${dayOf(signs)}` : ""}`} /></figure></Room>;
}
