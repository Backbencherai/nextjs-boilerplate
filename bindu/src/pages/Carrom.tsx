import { useEffect, useRef, useState } from "preact/hooks";
import { flat } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { say, shiver } from "../app/state";
import { sealed, unsealed } from "../lib/b64";
import { buzz } from "../lib/haptic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { Play } from "./carrom/play";
import { Match, type Side, type Verdict } from "./carrom/rules";
import { Holding, Window } from "./parts";
import { holder, link, names, NOWHERE, other, type Who } from "./two";

/* Carrom, as on a Sunday afternoon. Two people, one phone, and whoever gets the dot gets a wish. */
const WHO: [Who, Who] = ["b", "a"], name = (s: Side) => names()[WHO[s]], tick = (p: number | number[]) => { if (shiver.value) buzz(p); }, shots = (n: number) => (n === 1 ? "one shot" : `${n} shots`);
/** a challenge: who, and in how many shots */
const write = (who: Who, n: number) => sealed(`${who}${n}`), read = (c?: string | null): { who: Who; n: number } | null => { const s = c ? unsealed(c) : null, m = s ? /^([ab])(\d{1,3})$/.exec(s) : null; return m ? { who: m[1] as Who, n: +m[2] } : null; };
function words(m: Match, v: Verdict, who: Side): string {
  const me = name(who), you = name((1 - who) as Side); if (!m.two) return { next: ["Almost.", "Warmer.", "It's watching you.", "One more."][m.shots % 4], again: "Good, but not the red one.", many: "More than one. Still not the red one.", solo: "", both: "The striker went along. That costs one more." }[v.word as "next"] ?? "";
  return { next: `${you}, your turn.`, again: "In. Go again.", many: "Two at once. Go again.", waits: "You have the dot. Now cover it with one of yours.", covered: "The dot is yours. That's one wish.", lost: `Not covered, so it goes back. ${you}, your turn.`, gift: `That was one of ${you}'s. How kind.`, foul: `The striker fell in. ${you}, your turn.`, early: "The dot first. Your last one comes back.", won: "", solo: "", both: "" }[v.word] || me;
}
/** nine small pegs: what is still on the board */
const Pegs = ({ s, n, on }: { s: Side; n: number; on: boolean }) => <div class={`cm-p s${s}${on ? " on" : ""}`}><b>{name(s)}</b><span role="img" aria-label={`${n} to go`}>{Array.from({ length: 9 }, (_, i) => <i key={i} class={i < 9 - n ? "off" : ""} />)}</span></div>;

export function CarromPage({ code }: { code?: string }) {
  const dare = useRef(read(code)).current, [m, setM] = useState<Match | null>(null), [, again] = useState(0), [word, setWord] = useState(""), [k, setK] = useState(0), [u, setU] = useState(0), [won, setWon] = useState<[number, number]>(() => load("bindu-carrom-won", [0, 0])), [best, setBest] = useState<number>(() => load("bindu-carrom-best", 0)), [ask, setAsk] = useState(false), [idle, setIdle] = useState(false);
  const game = useRef<Play | null>(null), L = useRef({ m: null as Match | null, t: 0, id: 0, hint: 0 }).current, area = useRef<HTMLDivElement>(null);
  useEffect(() => () => { clearTimeout(L.t); clearTimeout(L.hint); }, []);
  const make = () => { if (flat.value) return null; const g = (game.current = new Play()); if (import.meta.env.DEV) (window as { __cm?: Play }).__cm = g; g.heard = play; g.aimed = setK; g.done = (f) => { const q = L.m; if (!q) return; const who = q.turn, v = q.judge(f); tick(f.queen ? [20, 40, 20] : f.men.length ? 14 : 5); g.settle(v.back, v.queen, q.dot === "board" ? null : q.by ?? null, q.over); if (v.word === "covered" || v.word === "won" || v.word === "solo") setTimeout(() => play("cheer"), 350); else if (v.word === "waits") setTimeout(() => play("note", 74.4), 300); setWord(words(q, v, who)); again((n) => n + 1); if (q.over) end(q); else next(q); }; return g; };
  /** as soon as everything lies still, the next one may shoot */
  const next = (q: Match) => { clearTimeout(L.t); const g = game.current!; const look = () => { if (L.m !== q || q.over) return; if (g.busy) { L.t = window.setTimeout(look, 120); return; } g.ready(q.turn, q.two); setU(0); }; L.t = window.setTimeout(look, 260); };
  const end = (q: Match) => { game.current?.rest(); if (q.two && q.won !== null) { const w: [number, number] = [won[0] + (q.won === 0 ? 1 : 0), won[1] + (q.won === 1 ? 1 : 0)]; setWon(w); save("bindu-carrom-won", w); } if (!q.two && (!best || q.shots < best)) { setBest(q.shots); save("bindu-carrom-best", q.shots); } };
  const start = (two: boolean) => { play("tap"); const q = new Match(two); L.m = q; setM(q); setAsk(false); setWord(two ? `${name(0)} begins with the light ones.` : "Pull back, aim, let go."); game.current?.rack(); next(q); clearTimeout(L.hint); setIdle(false); L.hint = window.setTimeout(() => setIdle(true), 9000); }, stop = () => { play("tap"); clearTimeout(L.t); L.m = null; setM(null); setAsk(false); game.current?.rest(); game.current?.rack(); };
  const at = (e: PointerEvent): [number, number] => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  const send = async (who: Who) => { const q = L.m; if (!q) return; const l = link("carrom", write(who, q.shots)); if (!l) { say(NOWHERE); return; } const r = await shareLink(`I got the dot in ${shots(q.shots)}. Your turn.`, l); if (r === "copied") say("Copied. Paste it in your chat."); }, challenge = () => { play("tap"); if (holder.value) void send(holder.value); else setAsk(true); };
  const over = m?.over, to = names()[other(holder.value ?? "b")], rival = dare && names()[dare.who];
  return <Window name="Carrom" class="cm" make={make} over={<div class="cm-o" ref={area} onPointerDown={(e) => { if (e.button > 0 || !game.current?.down(...at(e))) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } L.id = e.pointerId; clearTimeout(L.hint); setIdle(false); }} onPointerMove={(e) => { if (e.pointerId === L.id) game.current?.move(...at(e)); }} onPointerUp={(e) => { if (e.pointerId !== L.id) return; L.id = 0; if (game.current?.up()) { tick(10); setWord(""); } }} onPointerCancel={() => { L.id = 0; game.current?.drop(); }}>
      {m && !over && <div class="cm-k" role="application" tabIndex={0} aria-label="The striker. Left and right to aim, up and down for how hard, Enter to shoot" onKeyDown={(e) => { const g = game.current; if (!g) return; const s = e.shiftKey ? .01 : .035; if (e.key === "ArrowLeft") g.nudge(-s, 0); else if (e.key === "ArrowRight") g.nudge(s, 0); else if (e.key === "ArrowUp") g.nudge(0, .05); else if (e.key === "ArrowDown") g.nudge(0, -.05); else if (e.key === "Enter" || e.key === " ") { if (g.up()) setWord(""); } else return; e.preventDefault(); }} />}</div>}>
    {flat.value ? <><h2>This one needs a little more power.</h2><p>The board is made of real light and shadow, and this device can't draw that. Try it on another one.</p></>
    : !m ? <>{dare ? <><h2>{rival} got the dot in {shots(dare.n)}.</h2><p>Can you do it in fewer?</p><button class="bt go" type="button" onClick={() => start(false)}>Try it</button><div class="lns"><button type="button" class="ln" onClick={() => start(true)}>Two of us on this board</button></div></>
      : <><h2>Whoever gets the dot gets a wish.</h2><p>Pull back anywhere on the board, aim with the line of dots, and let go.</p><div class="duo"><button class="bt go" type="button" onClick={() => start(true)}>Two of us</button><button class="bt" type="button" onClick={() => start(false)}>Just me</button></div><p class="cm-b">{won[0] + won[1] > 0 && <span>{name(0)} {won[0]}, {name(1)} {won[1]}</span>}{best > 0 && <span>Best alone: {shots(best)}</span>}</p></>}</>
    : over ? <>{m.two ? <><h2>{name(m.won!)} wins.</h2><p>{m.by === m.won ? "The dot as well. So that's one wish, to be granted today." : `But the dot went to ${name(m.by!)}, and a wish is a wish.`}</p></> : <><h2>{shots(m.shots).replace(/^o/, "O")}.</h2><p>{dare ? (m.shots < dare.n ? `${rival} needed ${dare.n}. You win a wish.` : m.shots === dare.n ? `Exactly like ${rival}. That makes two wishes.` : `${rival} needed ${dare.n}. Once more?`) : m.shots <= best ? "Nobody has done it better yet." : `Your best is ${best}.`}</p></>}
      {ask ? <Holding then={(w) => { setAsk(false); void send(w); }} /> : <div class="duo"><button class="bt go" type="button" onClick={() => start(m.two)}>{m.two ? "Play again" : "Once more"}</button>{!m.two && <button class="bt" type="button" onClick={challenge}><I n="share" s={19} />Dare {to}</button>}</div>}<div class="lns"><button type="button" class="ln" onClick={stop}>{m.two ? "Enough for today" : "Back to the start"}</button></div></>
    : <>{m.two ? <div class="cm-s"><Pegs s={0} n={m.left[0]} on={m.turn === 0} /><Pegs s={1} n={m.left[1]} on={m.turn === 1} /></div> : <p class="cm-n"><b>{m.shots}</b>{m.shots === 1 ? "shot" : "shots"}{(dare || best > 0) && <small>{dare ? `${rival}: ${dare.n}` : `best: ${best}`}</small>}</p>}
      <p class="cm-w" aria-live="polite" key={word}>{k ? <span class="cm-f" style={{ "--k": k }} role="img" aria-label={`How hard: ${Math.round(k * 10)} of 10`}>{Array.from({ length: 10 }, (_, i) => <i key={i} class={i < Math.ceil(k * 10) ? "on" : ""} />)}</span> : word || (idle ? "Pull back anywhere, then let go." : "")}</p>
      <label class="cm-l"><span>Where you shoot from</span><input class="rng" type="range" min={-1} max={1} step={.01} value={u} style={{ "--v": `${(u + 1) * 50}%` }} onInput={(e) => { const v = +e.currentTarget.value; setU(v); game.current?.place(v); }} onChange={() => { const g = game.current; if (g) { const v = g.place(u); setU(v); play("tap", .6); } }} /></label>
      <div class="lns"><button type="button" class="ln" onClick={() => start(m.two)}>Set it up again</button><button type="button" class="ln" onClick={stop}>Stop</button></div></>}
  </Window>;
}
