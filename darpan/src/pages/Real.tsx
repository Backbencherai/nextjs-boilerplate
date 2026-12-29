import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { Scene as World, type Texture } from "three";
import type { FrameAct } from "../acts/frame";
import { Code } from "../app/Code";
import { flat, frames } from "../app/director";
import { I } from "../app/icons";
import { awake } from "../app/phone";
import { play } from "../app/sound";
import { calm, device, mouse, say, shiver, swap } from "../app/state";
import { real, us } from "../content";
import { buzz } from "../lib/haptic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { Look, type Act } from "../story/look";
import { ease } from "../story/track";
import { sheet } from "../world/frame";
import { cut, SHAPE } from "./booth/card";
import { keepShot, newId } from "./booth/keep";
import { ready, toBlob } from "./draw";
import { MOST, open, seal, tidy } from "./mail";
import { Flip, useWide, Window } from "./parts";
import { asSeen, sized } from "./real/view";
import { holder, link, names, NOWHERE, other } from "./two";

/* The one mirror this page can't build hangs in her own room. Here everything stands the wrong way round, large and bright, above a
   flame. She holds the phone up next to her face, and in the glass over there it is the right way round. The front camera looks into the
   same mirror, so in the photo one can read it, too. */
type View = "door" | "write" | "show" | "end"; type Line = { text: string; s: number; /** meant for the eye that looks at the phone itself */ here?: boolean; sound?: string; k?: number; /** now */ snap?: boolean };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), night: Act = { scene: new World(), room: [3, 3, 3, .05] };
/** one sentence after the other: that is easier to read in a mirror */
const parts = (s: string) => s.split("\n").flatMap((l) => (l.length < 30 ? [l] : (l.match(/[^.!?]+[.!?]*\s*/g) ?? [l]))).map((l) => l.trim()).filter(Boolean).slice(0, 8), long = (s: string) => Math.max(2.7, 1.5 + s.length * .075);
/** as large as the screen allows, and every word lights up on its own */
function Big({ text }: { text: string }) {
  const [at, set] = useState([innerWidth, innerHeight]); useEffect(() => { const f = () => set([innerWidth, innerHeight]); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const { s, l } = useMemo(() => sized(document.createElement("canvas").getContext("2d")!, text, at[0] * .88, at[1] * .53, Math.min(at[0] * .56, at[1] * .44)), [text, at]); let i = 0;
  return <p class="rl-b" style={{ fontSize: `${s}px` }}>{l.map((r, k) => <span key={k}>{r.split(" ").map((w, m) => <i key={m} style={{ "--i": i++ }}>{w}</i>)}</span>)}</p>;
}
export function RealPage({ code }: { code?: string }) {
  const got = useMemo(() => open(code), [code]), wide = useWide(), my = got?.who ? other(got.who) : holder.value ?? "b", you = names()[other(my)], me = my === "b" ? us.pet : names()[my], named = (s: string) => s.replaceAll("{me}", me).replaceAll("{you}", you);
  const [view, setView] = useState<View>("door"), [own, setOwn] = useState(""), [snap, setSnap] = useState(() => load("darpan-snap", true)), [line, setLine] = useState<Line | null>(null), [busy, setBusy] = useState(false), look = useMemo(() => new Look(), []), video = useRef<HTMLVideoElement>(null), words = tidy(own);
  const L = useRef({ act: null as FrameAct | null, tex: null as Texture | null, wide, dark: 0, show: false, n: 0, stream: null as MediaStream | null, here: true, shown: "" }).current;
  const far = mouse, dark = (on: boolean) => { L.show = on; if (calm.value) L.dark = on ? 1 : 0; }, shut = () => { L.stream?.getTracks().forEach((t) => t.stop()); L.stream = null; };
  useEffect(() => save("darpan-snap", snap), [snap]);
  useEffect(() => { L.here = true; void ready(); return () => { L.here = false; L.n++; shut(); awake(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); L.tex?.dispose(); L.tex = null; }; }, []);
  // the phone in the glass says what this one is going to say
  const says = view === "write" ? words || "Write something" : view === "end" ? "See?" : got ? "For you" : named(real.lines[0]);
  useEffect(() => { if (flat.value || view === "show") return; let on = true; const t = setTimeout(() => void asSeen(says, wide).then((c) => { if (!on || !L.here) return; const was = L.tex; L.wide = wide; L.tex = sheet(c); was?.dispose(); if (L.act && !L.shown) L.act.clear = 0; L.shown = says; }), L.shown ? 260 : 0); return () => { on = false; clearTimeout(t); }; }, [says, wide, view]);
  const make = () => {
    const f = (L.act = frames); f.ratio = () => (L.wide ? SHAPE.wide : SHAPE.tall); f.last = 0; f.a = f.goal = f.v = 0; f.held = false; f.close = 0; f.lift = 0; f.clear = 0; f.photo = () => L.tex; f.back = () => null;
    return { lay: (free: number[]) => { f.box = L.wide ? [free[0] + 4, free[1] + 20, free[2] + 10, free[3] + 6] : [free[0], free[1] + 10, free[2], free[3]]; }, tick: (t: number, dt: number) => {
      L.dark = Math.min(1, Math.max(0, L.dark + (L.show ? dt : -dt) / 1.1)); if (L.tex) f.clear += (1 - f.clear) * (calm.value ? 1 : Math.min(1, dt * 2.6)); const k = L.dark, l = look.clean(); if (k < .5) { f.look(l, t, dt); return k > 0 ? l.veil(0, 0, 0, ease.both(k * 2)) : l; }
      // nothing but a flame: it is held up to a mirror now, and gives a little light, too
      l.act = night; l.eye(0, 0, 3).on(0, 0, 0); l.shot.fov = 40; l.focus = 3; l.soft = 0; l.ev = 1.5; l.glow = .16; l.corners = 0; l.light = 0; l.sway = 0; l.follow = 0; l.restX = 0; l.restY = -.80; l.size = innerHeight > innerWidth ? 1.35 : .95; return l.veil(0, 0, 0, ease.both(2 - k * 2));
    }, end: () => { f.end(); L.act = null; } };
  };
  const stop = () => { L.n++; shut(); awake(false); dark(false); setLine(null); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
  /** the way through the glass, and back */
  const start = async (mine: string | null) => {
    if (busy) return; const n = ++L.n, on = () => L.here && L.n === n; play("tap"); (document.activeElement as HTMLElement | null)?.blur(); let eye = false;
    if (snap && navigator.mediaDevices?.getUserMedia) { setBusy(true); try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!on() || !video.current) { s.getTracks().forEach((t) => t.stop()); return; } L.stream = s; video.current.srcObject = s; await video.current.play().catch(() => {}); eye = true; } catch { say("Without the camera, then."); } finally { if (L.here) setBusy(false); } if (!on()) return; }
    void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}); awake(true); dark(true); setView("show"); const text = got && mine === null ? [...(got.who ? [`${you} says:`] : []), ...parts(got.text)] : mine ? parts(mine) : real.lines.map(named), count = (s: number): Line[] => ["3", "2", "1"].map((q) => ({ text: q, s, sound: "tick", k: .8 }));
    const all: Line[] = [{ text: "Now turn me to the mirror.", s: 3, here: true, sound: "in", k: .6 }, ...count(1), ...text.map((q): Line => ({ text: q, s: long(q), sound: "glow", k: .7 })), ...(eye ? [{ text: real.smile, s: 2.1, sound: "chime", k: 1 }, ...count(.9), { text: named(real.photo), s: 1.5, sound: "glow", k: .8, snap: true }] : []), { text: real.turn, s: 3.2, sound: "swing", k: .8 }]; let kept: string | null = null;
    for (const q of all) {
      if (!on()) return; setLine(q); play(q.sound!, q.k); if (shiver.value) buzz(q.snap ? 20 : 6);
      // it is written on the phone in the photo, so it has to be bright by then
      if (q.snap) { await wait(1050); const v = video.current; if (!on()) return; if (v?.videoWidth) { play("shutter"); if (shiver.value) buzz(30); const c = cut(v, false, v.videoWidth > v.videoHeight * 1.1), at = Date.now(), b = await toBlob(c); if (b) { const s = { id: (c.width > c.height ? "w" : "t") + newId(), at, text: named(real.photo), look: 0, pics: [b], raw: [b] }; if (await keepShot(s).then(() => true, () => false)) kept = s.id; } } }
      await wait(q.s * 1000 - (q.snap ? 1050 : 0));
    }
    if (!on()) return; stop(); if (kept) { play("paper", .8); swap({ id: "booth", shot: kept }); } else setView("end");
  };
  const send = async () => { play("tap"); const url = link("real", seal({ text: words, who: holder.value })); if (!url) return say(NOWHERE); const r = await shareLink("Go to a mirror, then open this:", url); if (r === "copied") say("Copied. Paste it in your chat."); };
  const write = () => { play("tap"); if (got?.who && !holder.value) holder.value = my; setView("write"); }, url = link("real", code ?? "me"), Snap = () => <div class="rl-c"><Flip on={snap} set={setSnap} sub={`Through the front camera. It stays on this ${device}.`}>Take a photo at the end</Flip></div>;
  return <Window name="Real mirror" class={`rl on-${view}`} make={make} over={<><video ref={video} class="rl-v" playsInline muted aria-hidden="true" />{view === "show" && line && <><button type="button" class={`rl-s${line.here ? " here" : ""}`} aria-label="Stop" onClick={() => { play("tap"); stop(); setView("door"); }}><Big key={line.text + line.s} text={line.text} /></button><p class="rl-x">Tap to stop</p><p class="unseen" role="status">{line.text}</p></>}</>}>
    {view === "door" && <><h2>{got ? (got.who ? `${you} left you words` : "Somebody left you words") : "This one needs your mirror"}</h2><p class="bo-w">{got ? "You can only read them in a real mirror." : "The kind that hangs on a wall."} Hold {far ? "your phone" : "me"} next to your face, with the screen to the glass. In there it's the right way round.</p>
      {far && url ? <><Code text={url} label="A code that opens this on your phone" under="Scan it with your phone" /><button type="button" class="ln" onClick={() => void start(null)}>Show it here anyway</button></> : <><Snap /><button type="button" class="bt go bo-g" disabled={busy} onClick={() => void start(null)}><I n="mirror" s={21} />I'm at the mirror</button></>}
      {!got && <button type="button" class="ln" onClick={write}><I n="pen" s={18} />Write your own</button>}</>}
    {view === "write" && <form class="mo-f" onSubmit={(e) => { e.preventDefault(); if (words) void start(words); }}><label class="lead" for="rl-t">What should the mirror say?</label><textarea id="rl-t" class="in" rows={2} maxLength={MOST} placeholder="Look who's cute." value={own} onInput={(e) => setOwn(e.currentTarget.value)} /><div class="ph-b"><button type="submit" class="bt" disabled={!words || busy}><I n="mirror" s={19} />Try it</button><button type="button" class="bt go" disabled={!words} onClick={() => void send()}><I n="share" s={19} />Send it</button></div></form>}
    {view === "end" && <><h2>Did you see?</h2><p class="bo-w">Every mirror in your home can do that now.</p><div class="ph-b"><button type="button" class="bt" onClick={() => void start(words || null)}><I n="again" s={19} />Once more</button><button type="button" class="bt go" onClick={write}><I n="pen" s={19} />{got ? "Answer" : "Write your own"}</button></div></>}
  </Window>;
}
