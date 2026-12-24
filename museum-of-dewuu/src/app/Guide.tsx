import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { carved, catalogue, curator, labels, mirrored, song, us, works } from "../content";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { I } from "./icons";
import * as music from "./music";
import { Pic } from "./Pic";
import { Scr } from "./Scr";
import { play } from "./sound";
import { mouse, quiet } from "./state";
import { CODES, guide, hush, speak, voiceFor } from "./voice";

/* The audio guide. Every number does something; some of them are not written anywhere. */

type Track = { no: string; title: string; text: string; photo?: string; song?: boolean; lang?: string };
const plain = (id: string): Omit<Track, "no"> => ({ title: catalogue[id].title, text: catalogue[id].text, photo: id });
function track(no: string): Track | null {
  const n = Number(no);
  if (no === "22000") return { no, title: song.title, text: song.why, song: true };
  if (no === "0" || no === "00") return { no: "0", title: `Welcome, ${us.pet}`, text: `This is the audio guide of your museum. Type the number of a picture and press OK. If you get lost, type 1. If you miss me, type 143.` };
  if (no === "143") { const l = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)]; return { no, title: l.text, text: `That was ${l.lang}. Type it again, there are ${LANGUAGES.length - 1} more.`, lang: l.lang }; }
  if (no === "404") return { no, title: "Not found", text: "This work is missing. It was the heart of the curator. The guard has a suspect, and she is "+(mouse ? "sitting in front of this screen." : "holding this phone.") };
  if (no === "1710") return { no, title: "The seventeenth of October", text: "On this evening a lot of people danced. One person only watched one other person dance. That is the whole story, and it is my favourite one.", photo: "042" };
  if (no === "100") return { no, title: "One hundred per cent", text: "That is how sure I am." };
  if (n >= 1 && n <= works.length) { const w = works[n - 1]; return { no: String(n), title: w.title, text: w.text, photo: w.hang[0].photo }; }
  if (n >= 11 && n <= 17) return { no: String(n), ...plain(carved[n - 11]) };
  if (n === 18) return { no, ...plain(mirrored) };
  if (n === 19) return { no, ...plain("057") };
  if (n === 20) return { no, ...plain("055") };
  if (n === 21) return { no, title: curator.title, text: curator.text.slice(1).join(" ") };
  if (n === 30) return { no, title: labels["13b"].title, text: labels["13b"].text };
  if (n === 31) return { no, title: labels["14"].title, text: labels["14"].text };
  if (n > 0 && n < 100) return { no: String(n), title: "Reserved", text: "This number belongs to a picture we have not taken yet." };
  return null;
}
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"], TRY = ["1", "5", "8", "18", "143", "404", "22000"];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Guide() {
  const [typed, setTyped] = useState(""), [now, setNow] = useState<Track>(() => track("0")!), [on, setOn] = useState(false), [at, setAt] = useState(-1), [bad, setBad] = useState(false), [pos, setPos] = useState<{ t: number; d: number } | null>(null), timer = useRef(0), here = useRef(true);
  // the text, word by word, with the place where every word begins
  const words = useMemo(() => { let i = 0; return now.text.split(/(?<=\s)/).map((w) => { const r = { w, i }; i += w.length; return r; }); }, [now]);
  const stop = () => { hush(); clearInterval(timer.current); music.level(0.5, 1.2); if (here.current) { setOn(false); setAt(-1); } };
  useEffect(() => { here.current = true; return () => { here.current = false; stop(); }; }, []);
  useEffect(() => { if (!now.song) return; const f = () => setPos(music.position()); f(); const t = setInterval(f, 500); return () => clearInterval(t); }, [now]);

  const run = (t: Track) => {
    hush(); clearInterval(timer.current); setNow(t); setTyped(""); setBad(false); setAt(0); setOn(true); play("chime", Number(t.no) % 9); buzz(18);
    if (t.song) { setOn(false); setAt(-1); if (quiet.value) quiet.value = false; else if (!music.playing.value && !music.boxed.value) music.start(); music.level(0.8, 0.8); return; }
    music.level(0.12, 0.7); let ended = false; const end = () => { if (ended || !here.current) return; ended = true; clearInterval(timer.current); setOn(false); setAt(-1); music.level(0.5, 1.6); };
    const lead = t.lang ? 0 : t.title.length + 2;
    const read = () => { // nobody to read it out: the words come by themselves
      let i = 0; const all = t.text.split(/(?<=\s)/); clearInterval(timer.current); timer.current = window.setInterval(() => { i++; if (i >= all.length) { end(); return; } setAt(all.slice(0, i).join("").length); }, 300); };
    if (quiet.value) { read(); return; }
    const say = () => speak(t.lang ? t.text : `${t.title}. ${t.text}`, guide(), { word: (n) => setAt(Math.max(0, n - lead)), end });
    if (t.lang) { if (!speak(t.title, voiceFor(CODES[t.lang]), { rate: 0.86, end: () => { if (!say()) read(); } }) && !say()) read(); } else if (!say()) read();
  };
  const press = (k: string) => {
    play("key", 1); buzz(8);
    if (k === "C") { setTyped(""); setBad(false); if (on) stop(); return; }
    if (k === "OK") { const t = typed ? track(typed) : on ? null : now; if (t) run(t); else if (typed) { play("no"); buzz([10, 40, 10]); setBad(true); } else stop(); return; }
    setBad(false); setTyped((bad ? "" : typed).length >= 5 ? k : (bad ? "" : typed) + k);
  };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = /^\d$/.test(e.key) ? e.key : e.key === "Backspace" || e.key === "Delete" ? "C" : ""; if (k) { e.preventDefault(); press(k); } else if (e.key === "Enter" && !(e.target as HTMLElement).closest("button,input")) press("OK"); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); });
  const singing = now.song && (music.playing.value || music.boxed.value);

  return (
    <Scr title="The audio guide" tone="t-stone">
      <div class="gd">
        <section class="gd-t" aria-live="polite">
          {now.photo && <button type="button" class="gd-p" aria-label={`Number ${now.no}`} tabIndex={-1}><Pic id={now.photo} h={620} now /></button>}
          <div>
            <h2 key={now.title}>{now.title}</h2>
            <p class={on ? "say" : ""}>{words.map((w) => <span key={w.i} class={!on || w.i <= at ? "" : "yet"}>{w.w}</span>)}</p>
            {now.song && <div class="gd-s">
              <button class="round" type="button" aria-label={singing ? "Pause the song" : "Play the song"} onClick={() => { play("tap"); if (quiet.value) quiet.value = false; else music.toggle(); }}><I n={singing ? "pause" : "play"} s={20} /></button>
              {pos ? <><input type="range" min={0} max={1000} value={Math.round((pos.t / pos.d) * 1000)} aria-label="Place in the song" onInput={(e) => { music.seek(Number(e.currentTarget.value) / 1000); setPos(music.position()); }} /><small>{clock(pos.t)} / {clock(pos.d)}</small></> : <small>{music.boxed.value ? "The music box plays until the song is here" : "The song comes from YouTube"}</small>}
            </div>}
            {quiet.value && !now.song && <button type="button" class="gd-q" onClick={() => { quiet.value = false; }}>The sound is off. Turn it on</button>}
          </div>
        </section>
        <div class="hs">
          <div class="hs-ear" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div class={`hs-lcd ${bad ? "bad" : ""}`} role="status">
            <small>{bad ? "No such number" : typed ? "Then press OK" : on ? "Speaking" : now.song ? (singing ? "Playing" : "Paused") : "Type a number"}</small>
            <b>{typed || now.no}</b>
            <span class={`eq ${on || singing ? "on" : ""}`} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>
          </div>
          <div class="hs-keys">{KEYS.map((k) => <button key={k} type="button" class={k === "OK" ? "ok" : k === "C" ? "no" : ""} aria-label={k === "C" ? "Clear" : k === "OK" ? "OK, listen" : k} onClick={() => press(k)}>{k}</button>)}</div>
          <p class="hs-b" aria-hidden="true">Property of {us.pet}</p>
        </div>
        <p class="gd-n">Try {TRY.map((k) => <button key={k} type="button" onClick={() => { const t = track(k); if (t) run(t); }}>{k}</button>)}</p>
      </div>
    </Scr>
  );
}
