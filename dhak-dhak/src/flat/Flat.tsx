import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { signal } from "@preact/signals";
import { first, LAST, letter, reel, rooms, says, second, wall } from "../content";
import { landed, setClock } from "../app/director";
import { I } from "../app/icons";
import { Pic, thumb } from "../app/Pic";
import { play } from "../app/sound";
import { calm, quiet } from "../app/state";
import { now as enamel } from "../enamel";
import { Line, Words } from "../film/Screen";
import { LANGUAGES } from "../lib/languages";
import { photos, ratio } from "../photos";
import "../styles/flat.css";

/* For phones that cannot draw in three dimensions: the same heart, the same way through it and the same pages, made of pictures, light and words. */

/** the heart from the first page. n: which enamel */
export const still = (n = enamel.i) => (n === enamel.i ? (document.getElementById("pic") as HTMLImageElement | null)?.src || "/still.webp" : n ? `/still-${n}.webp` : "/still.webp");
/** the golden frame, without depth */
export function Frame({ r = .7048, children, class: cls = "" }: { r?: number; children?: ComponentChildren; class?: string }) {
  const el = useRef<HTMLDivElement>(null); useLayoutEffect(() => { const f = el.current!, box = f.parentElement!, fit = () => { const w = Math.min(box.clientWidth * .92, (box.clientHeight - 30) * .97 * r); if (w > 20) { f.style.width = `${w}px`; f.style.height = `${w / r}px`; } }; fit(); const o = new ResizeObserver(fit); o.observe(box); return () => o.disconnect(); }, [r]);
  return <div class={`fx ${cls}`} ref={el}><div class="fx-i">{children}</div></div>;
}
/** puts something into the page that was made elsewhere */
export const Slot = ({ of }: { of: HTMLElement | null }) => { const el = useRef<HTMLDivElement>(null); useEffect(() => { if (of) el.current?.replaceChildren(of); }, [of]); return <div class="fs" ref={el} />; };

/* ── home ── */
const mod = (a: number, n: number) => ((a % n) + n) % n, index = signal(0);
/** what the golden frame at home is asked for */
export const paper = { index, get list() { return photos; }, step(d: number) { index.value = mod(index.value + d, photos.length); play("wave", .5); }, room: { x: 0, y: 0, w: 0, h: 0 } };
export function FlatPhoto() {
  const id = photos[index.value].id, x = useRef(0);
  return <div class="fl-p" onPointerDown={(e) => { x.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - x.current; if (Math.abs(d) > 40) paper.step(d < 0 ? 1 : -1); }}><Frame key={id} r={ratio(id)} class="new"><Pic id={id} h={1000} now /></Frame></div>;
}

/* ── the film ── */
type Shot = { art: "heart" | "in" | "drum" | "reel" | "wall" | "page" | "back" | "last"; s: number; text: string; sub?: string; room?: [string, string]; sound?: [string, number?]; big?: boolean };
const cards = () => reel.filter((c) => c.photo);
const shots = (): Shot[] => [
  { art: "heart", s: 3, text: first[0].text, sound: ["dhak"] }, { art: "heart", s: 3.4, text: first[1].text }, { art: "in", s: 4.4, text: first[2].text, sound: ["fly", .8] },
  { art: "drum", s: 5.4, ...pick(says.count[0]), room: rooms.count, sound: ["ding"] }, { art: "drum", s: 5, ...pick(says.count[1]), room: rooms.count },
  { art: "reel", s: 2.4 + cards().length * .9, ...pick(says.laugh[0]), room: rooms.laugh },
  { art: "wall", s: 5.2, ...pick(says.dance[0]), room: rooms.dance, sound: ["mirrors"] }, { art: "wall", s: 5.6, ...pick(says.dance[1]), room: rooms.dance },
  { art: "page", s: 8.5, ...pick(says.write[0]), room: rooms.write },
  { art: "back", s: 4.6, ...pick(says.back[1]), sound: ["gather"] },
  { art: "last", s: 3, text: second[0].text, sound: ["dhuk"] }, { art: "last", s: 3.6, text: second[1].text }, { art: "last", s: 2.9, text: second[2].text, big: true }, { art: "last", s: 5, text: second[3].text, big: true },
];
const pick = (s: { text: string; sub?: string }) => ({ text: s.text, sub: s.sub });

/** counts up, a little faster every moment */
function Count() { const [n, set] = useState(0); useEffect(() => { let on = true; const t0 = performance.now(), go = (t: number) => { if (!on) return; const k = Math.min(1, (t - t0) / 4600); set(Math.round(22000 * k * k)); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); return () => { on = false; }; }, []); return <b class="fd-n">{[...String(n).padStart(5, "0")].map((c, i) => <i key={i}>{c}</i>)}</b>; }
const Drum = () => <div class="fd"><Count /><div class="fd-r"><ul>{LANGUAGES.slice(0, 40).concat(LANGUAGES.slice(0, 12)).map((l, i) => <li key={i} dir="auto">{l.text}</li>)}</ul></div></div>;
function Reel() { const [all] = useState(cards), [i, set] = useState(0), c = all[i % all.length]; useEffect(() => { const t = setInterval(() => { set((n) => n + 1); play("flip"); }, 900); return () => clearInterval(t); }, []); return <Frame class="card" key={i} r={ratio(c.photo!)}><Pic id={c.photo!} h={720} now /></Frame>; }
/** small mirrors turn, one after another, and every time there is another photo behind them */
function Wall() {
  const [i, set] = useState(0), [src, put] = useState<string[]>([]), W = 9, H = 12;
  useEffect(() => { void Promise.all(wall.map((id) => thumb(id, 900))).then(put).catch(() => {}); const t = setInterval(() => { set((n) => n + 1); play("wave", .7); }, 2500); return () => clearInterval(t); }, []);
  const a = src[i % 4], b = src[(i + 1) % 4], size = `${W * 100}% ${H * 100}%`; if (!a) return <Frame />;
  return <Frame><div class="fw" key={i} style={{ backgroundImage: `url(${b})`, "--w": W }}>{Array.from({ length: W * H }, (_, k) => { const x = k % W, y = Math.floor(k / W); return <i key={k} style={{ "--k": Math.hypot(x - W * .5, y - H * .6).toFixed(2) }}><s style={{ backgroundImage: `url(${a})`, backgroundSize: size, backgroundPosition: `${(x / (W - 1)) * 100}% ${(y / (H - 1)) * 100}%` }} /></i>; })}</div></Frame>;
}
const Paper = () => <div class="fp">{[letter.hello, ...letter.text, ...Array.from({ length: letter.times }, () => letter.word), ...letter.end, letter.sign].map((t, i, all) => <p key={i} class={i === all.length - 1 ? "s" : i > letter.text.length && i <= letter.text.length + letter.times ? "w" : ""} style={{ "--i": i }}>{t}</p>)}</div>;
const Heart = () => <div class="fh"><img src={still()} alt="" /></div>;

export function FlatFilm() {
  const [all] = useState(shots), [i, set] = useState(0), q = all[i], here = useRef(true), art = q.art, next = () => (i + 1 < all.length ? set(i + 1) : landed());
  useEffect(() => {
    const sum = (n: number) => all.slice(0, n).reduce((a, s) => a + s.s, 0) / all.reduce((a, s) => a + s.s, 0), a = sum(i) * .3, b = sum(i + 1) * .3, t0 = performance.now(); let on = true; if (q.sound) play(q.sound[0], q.sound[1] ?? 1);
    const go = (t: number) => { if (!on) return; requestAnimationFrame(go); setClock(a + (b - a) * Math.min(1, (t - t0) / 1000 / q.s)); }; requestAnimationFrame(go); const t = setTimeout(next, q.s * 1000 * (calm.value ? 1.2 : 1)); return () => { on = false; clearTimeout(t); };
  }, [i]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") landed(); if (e.key === "ArrowDown" || e.key === "ArrowRight") next(); }; addEventListener("keydown", key); return () => { here.current = false; removeEventListener("keydown", key); }; }, [i]);
  return (
    <div class={`fm film ff${art === "last" ? " end" : ""}`} onClick={next}>
      <div class={`ff-a ${art}`} key={art}>{art === "drum" ? <Drum /> : art === "reel" ? <Reel /> : art === "wall" ? <Wall /> : art === "page" ? <Paper /> : art === "last" ? <Frame r={ratio(LAST.photo)}><Pic id={LAST.photo} h={1000} now /></Frame> : <Heart />}</div>
      <Line /><div class="fm-top"><button type="button" onClick={(e) => { e.stopPropagation(); quiet.value = !quiet.value; }} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button><button type="button" class="t" onClick={(e) => { e.stopPropagation(); landed(); }}>Skip</button></div>
      <p class={`fm-room${q.room ? " on" : ""}`} aria-hidden={!q.room}>{q.room && <><b>{q.room[0]}</b><span>{q.room[1]}</span></>}</p>
      <div class={`fm-say on${q.big ? " big" : ""}`} role="status" key={i}><p><Words text={q.text} /></p>{q.sub && <small>{q.sub}</small>}</div>
    </div>
  );
}
/** the two outlines in the frame, before the camera is open */
export const Outlines = () => <Frame><div class="fo"><Wire /></div></Frame>;
function Wire() { const [src, set] = useState(""); useEffect(() => { let here = true; void import("../app/Art").then(({ art }) => art("/photos/wire.webp")).then((u) => here && set(u)).catch(() => {}); return () => { here = false; }; }, []); return src ? <img src={src} alt="" /> : null; }
/** a golden drum with one word on it */
export const Word = ({ n }: { n: number }) => <div class="fd one"><div class="fd-r"><ul key={n}>{[-2, -1, 0, 1, 2].map((d) => <li key={d} class={d ? "" : "on"} dir="auto">{LANGUAGES[mod(n + d, LANGUAGES.length)].text}</li>)}</ul></div></div>;
