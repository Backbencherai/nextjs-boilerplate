import { useEffect, useRef, useState } from "preact/hooks";
import { flat, heart } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, mouse, say, shiver } from "../app/state";
import { Vector3 } from "three";
import { still } from "../flat/Flat";
import { into, Seat } from "../home/place";
import { swell, trace } from "../home/pulse";
import { buzz } from "../lib/haptic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { eye, type Eye } from "./beat/camera";
import { Finger, tapped } from "./beat/finger";
import { beatLink, when, type Sent } from "./beat/send";
import { Lines, Trace } from "./beat/Trace";
import { Live, useShow } from "./parts";
import { holder, home, names, other } from "./two";

type View = "mine" | "how" | "look" | "tap" | "got" | "one";
const MOODS = [{ name: "Asleep", bpm: 56, text: "Me at 3 in the morning. You're in the dream." }, { name: "Right now", bpm: 72, text: "Me on a normal day. Hold it." }, { name: "You text", bpm: 104, text: "Me when your name lights up my phone." }, { name: "You walk in", bpm: 128, text: "Me every time. Still." }];
const about = (b: number) => (b > 104 ? "That's fast. What are you thinking about?" : b > 86 ? "A little quick. I hope that's because of me." : b > 63 ? "Calm and steady. My favourite sound there is." : "So calm. You could fall asleep on my shoulder.");
/** The heart, beating. She can hold it in her hand, find her own pulse, and send it to the other phone. */
export function BeatPage({ got }: { got?: Sent }) {
  const me = holder.value ?? (got ? other(got.who) : "b"), n = names(), kept = useRef<Sent | null>(got ?? load<Sent | null>("dd-pulse", null)), [view, setView] = useState<View>(got ? "got" : "mine"), [mood, setMood] = useState(1), [sent, setSent] = useState<Sent | null>(got ?? null), [part, setPart] = useState(0), [on, setOn] = useState(false), [note, setNote] = useState(""), [taps, setTaps] = useState<number[]>([]), [both, setBoth] = useState([72, 72]), [met, setMet] = useState(false);
  const room = useRef({ x: 0, y: 0, w: innerWidth, h: innerHeight * .5 }).current, seat = useRef(new Seat()).current, lines = useRef(new Lines(["#efc27a"])).current, pair = useRef(new Lines(["#efc27a", "#ff8a78"])).current, L = useRef({ bpm: got?.bpm ?? 72, phase: .92, two: .4, hold: 0, press: false, side: 0, v: 0, x: 0, tick: 0, s: 0, view: view as View, met: false, rate: got?.bpm ?? 72 }).current, finger = useRef<Finger | null>(null), cam = useRef<Eye | null>(null), turn = useRef(0), pic = useRef<HTMLDivElement>(null);
  L.view = view;
  const knock = (bpm: number, k: number, feel: boolean) => { play("beat", k); if (feel && shiver.value) { const gap = Math.max(60, Math.min(230, (60000 / bpm) * .36)); buzz([30, gap - 30, 18]); } };
  useShow(() => ({ show: (t, dt) => {
    // the clock of the hearts: the one she sees, and in "one" the second one that comes closer and closer
    const one = L.view === "one", a = L.phase, want = one ? both0.current[0] + (mid() - both0.current[0]) * near() : L.bpm; if (one) L.s += dt; const now = one ? want : (L.rate += (want - L.rate) * (1 - Math.exp(-dt * 2.6))); L.phase += (dt * now) / 60; const steps = Math.max(1, Math.round(dt / .0042));
    if (one) { const other = both0.current[1] + (mid() - both0.current[1]) * near(), b = L.two; L.two += (dt * other) / 60; const gap = ((L.phase - L.two + .5) % 1 + 1) % 1 - .5; L.two += gap * (1 - Math.exp(-dt * 6 * Math.max(0, near() - .72) * 3.5)); for (let i = 1; i <= steps; i++) { pair.add(0, trace((a + ((L.phase - a) * i) / steps) % 1)); pair.add(1, trace((b + ((L.two - b) * i) / steps) % 1)); } if (Math.floor(L.phase * 3) !== Math.floor(a * 3)) setBoth([Math.round(now), Math.round(other)]); if (!L.met && near() >= 1 && Math.abs(gap) < .02) { L.met = true; setMet(true); play("chime", 7); buzz([40, 60, 40, 60, 160]); } if (Math.floor(b) !== Math.floor(L.two) && !L.met) play("beat", .35); }
    else if (L.view === "look") { const f = finger.current; for (let i = 0; i < steps; i++) lines.add(0, f?.on ? f.now * .8 : 0); } else for (let i = 1; i <= steps; i++) lines.add(0, trace((a + ((L.phase - a) * i) / steps) % 1));
    const quietly = L.view === "look" || L.view === "tap"; if (Math.floor(a) !== Math.floor(L.phase) && !quietly) knock(now, L.press ? 1 : .55, L.press || L.met);
    L.hold += ((L.press ? 1 : 0) - L.hold) * (1 - Math.exp(-dt * 7)); if (!L.press) { L.v *= Math.exp(-dt * 1.4); L.v -= Math.sin(L.side) * dt * 2.2; } L.side += L.v * dt; L.tick += dt * .06 * (now / 72);
    const round = 60 / now, b = quietly ? 0 : swell((L.phase % 1) * round, round); if (flat.value) { pic.current?.style.setProperty("--b", (b * (.7 + L.hold)).toFixed(3)); return null; } heart.wait(t, .12 + .5 * L.hold, b * (calm.value ? .5 : 1), L.tick, { heat: .18 * L.hold + (L.met ? .16 : 0), side: L.side + (calm.value ? 0 : Math.sin(t * .3) * .16 * (1 - L.hold)) }); const D = 8.6, v = into(heart.j.stage, seat.at(room, heart.j.stage, dt), 2.34, 2.62, D, .02); heart.j.shoot({ at: new Vector3(0, .02, D), to: new Vector3(0, .02, 0), fov: v.fov * (1 - .05 * L.hold), shiftX: v.shiftX, shiftY: v.shiftY, sharp: D - .55, lens: 1.5 }); return heart.j;
  } }));
  // both hearts: where they started, where they meet
  const both0 = useRef([72, 72]), mid = () => (both0.current[0] + both0.current[1]) / 2, near = () => { const x = Math.min(1, Math.max(0, (L.s - 1.6) / 9)); return x * x * (3 - 2 * x); };
  const set = (bpm: number) => { L.bpm = bpm; }, stop = () => { cam.current?.stop(); cam.current = null; finger.current = null; clearInterval(turn.current); }; useEffect(() => stop, []);
  const found = (bpm: number) => { stop(); const s: Sent = { bpm: Math.round(bpm), who: me, at: Date.now() }; kept.current = s; save("dd-pulse", s); set(s.bpm); setSent(s); setNote(""); setView("got"); play("chime", 4); buzz([30, 60, 90]); };
  const byHand = (why = "") => { stop(); setTaps([]); setNote(why); setView("tap"); };
  const look = async () => {
    play("tap"); setPart(0); setOn(false); setNote(""); setView("look"); const f = (finger.current = new Finger()), t0 = performance.now() / 1000;
    try { const e = await eye((t, r, g, b) => f.add(t, r, g, b)); if (finger.current !== f) { e.stop(); return; } cam.current = e; if (!e.light) setNote("There is no lamp on this one. Hold it towards a bright light."); } catch { byHand("The camera is not free. Let's do it the old way."); return; }
    turn.current = window.setInterval(() => { const t = performance.now() / 1000; setOn(f.on); setPart(f.part(t)); const s = f.find(t); if (s.bpm) found(s.bpm); else if (t - t0 > 45) byHand("Your finger is shy today. Let's do it the old way."); }, 480);
  };
  const tap = () => { const now = performance.now() / 1000, l = taps.length && now - taps[taps.length - 1] > 2 ? [now] : [...taps, now]; play("beat", .8); buzz(24); setTaps(l); if (l.length >= 9) { const b = tapped(l); if (b) found(b); else setTaps([]); } };
  const measure = () => { play("tap"); setNote(""); if (mouse || !navigator.mediaDevices?.getUserMedia) byHand(); else setView("how"); };
  const together = () => { const a = sent!; play("tap"); both0.current = [72, a.bpm === 72 ? 76 : a.bpm]; L.s = 0; L.met = false; L.phase = 0; L.two = .43; setMet(false); setBoth(both0.current); setView("one"); };
  const send = async () => { play("tap"); const s = sent ?? kept.current, url = s && beatLink(s); if (!url) { say(home() ? "That did not work, sorry." : "Put the website online first, then it can travel."); return; } const r = await shareLink(`My heart, ${when(s.at)}: ${s.bpm} beats a minute. Hold it in your hand.`, url); if (r !== "none") say(r === "shared" ? "It is on its way." : "Copied. Paste it in your chat."); };
  const down = (e: PointerEvent) => { if (e.button > 0) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.press = true; L.x = e.clientX; L.v = 0; buzz(12); }, move = (e: PointerEvent) => { if (!L.press) return; const d = ((e.clientX - L.x) / Math.max(200, room.w)) * 3.4; L.x = e.clientX; L.side += d; L.v = L.v * .7 + d * 60 * .3; }, up = () => { L.press = false; };
  const seen = sent ?? kept.current, mineNow = view === "mine", from = got && sent === got;
  return (
    <Live name="Feel it" room={room} class={`bt on-${view}`} over={<>{flat.value && <div class="fh" ref={pic}><img src={still()} alt="" /></div>}<button type="button" class="bt-h" aria-label="Hold the heart" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); L.press = true; } }} onKeyUp={up} onBlur={up} /></>}>
      {(mineNow || view === "got") && <><p class="bt-n"><b>{mineNow ? MOODS[mood].bpm : sent!.bpm}</b><span>beats a minute</span></p><p class="bt-t" key={mineNow ? mood : "got"}>{mineNow ? MOODS[mood].text : from ? `This is ${n[got.who]}'s heart, ${when(got.at)}. Hold it.` : about(sent!.bpm)}</p></>}
      {view === "one" ? <><Trace of={pair} label="Two hearts, coming closer to each other" /><p class="bt-two"><span>{n.a} <b>{both[0]}</b></span><span><b>{both[1]}</b> {n.b}</span></p>{met ? <h2>There. One heart.</h2> : <p class="bt-t">When two people in love sit close, their hearts slowly start to beat together. Watch.</p>}</> : view !== "how" && view !== "tap" && <Trace of={lines} label="The line of a heartbeat" />}
      {mineNow && <><div class="seg" role="radiogroup" aria-label="Whose heartbeat">{MOODS.map((m, i) => <button type="button" role="radio" key={m.name} aria-checked={mood === i} class={mood === i ? "on" : ""} onClick={() => { play("tap"); setMood(i); set(m.bpm); }}>{m.name}</button>)}</div><button type="button" class="go wide" onClick={measure}><I n="finger" s={21} />Now measure yours</button>{seen && <button type="button" class="ln" onClick={() => { play("tap"); setSent(seen); set(seen.bpm); setView("got"); }}>{seen.who === me ? `Yours was ${seen.bpm} ${when(seen.at)}` : `${n[seen.who]}'s was ${seen.bpm} ${when(seen.at)}`}</button>}</>}
      {view === "how" && <><h2>I'd like to listen to yours</h2><p class="bt-t">Rest one fingertip on the back camera, so it covers the lens and the lamp. Don't press. It takes about ten seconds, and nobody sees a picture.</p><button type="button" class="go wide" onClick={() => void look()}>I'm ready</button><button type="button" class="ln" onClick={() => { play("tap"); byHand(); }}>Without the camera</button></>}
      {view === "look" && <><p class="bt-t" role="status">{note && !on ? note : !on ? "Put your fingertip on the back camera." : part > .85 ? "I can feel it. One moment." : "Stay like this."}</p><div class="bar" aria-hidden="true"><i style={{ width: `${part * 100}%` }} /></div><button type="button" class="ln" onClick={() => { play("tap"); byHand(); }}>Without the camera</button></>}
      {view === "tap" && <><h2>{note || "Find your pulse"}</h2><p class="bt-t">Two fingers on your neck, just below the jaw. Tap with every beat you feel.</p><button type="button" class="go wide big" onPointerDown={(e) => { if (e.button === 0) tap(); }} onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } }}>{taps.length ? "Again" : "Tap here"}</button><div class="dots" role="status" aria-label={`${taps.length} of 9`}>{Array.from({ length: 9 }, (_, i) => <i key={i} class={i < taps.length ? "on" : ""} />)}</div></>}
      {view === "got" && <><button type="button" class="go wide" onClick={together}><I n="heart" s={21} />{from ? "Put mine next to it" : "Put it next to mine"}</button><div class="duo"><button type="button" class="go two" onClick={measure}>{from ? "Measure mine" : "Once more"}</button>{!from && <button type="button" class="go two" onClick={() => void send()}><I n="share" s={19} />Send it</button>}</div></>}
      {view === "one" && <div class="duo"><button type="button" class="go two" onClick={together}><I n="again" s={19} />Once more</button><button type="button" class="go two" onClick={() => { play("tap"); setView("got"); set(sent!.bpm); }}>Done</button></div>}
    </Live>
  );
}
