import { signal } from "@preact/signals";
import { quiet } from "./state";
import { song } from "../content";
import { toybox } from "../lib/toybox";

/* The song. /music.mp3 if the site has one, otherwise YouTube; if neither can start, a small
   wooden box plays a tune of its own, so it is never silent. */

type YTPlayer = { playVideo(): void; pauseVideo(): void; unMute(): void; setVolume(v: number): void; seekTo(s: number, a: boolean): void; getCurrentTime(): number; getDuration(): number; loadVideoById(o: { videoId: string; startSeconds?: number }): void };
type YTSpace = { Player: new (el: HTMLElement, o: { width: number; height: number; videoId: string; playerVars: Record<string, number | string>; events: Record<string, (e: { data: number; target: YTPlayer }) => void> }) => YTPlayer };
declare global { interface Window { YT?: YTSpace; onYouTubeIframeAPIReady?: () => void } }

export const source = signal<"checking" | "file" | "youtube" | "none">("checking");
/** the real song is playing; the music box is playing instead; the phone wants a tap on the video itself */
export const playing = signal(false);
export const boxed = signal(false);
export const needTap = signal(false);
/** she wants music */
export const wanted = signal(true);

let audio: HTMLAudioElement | null = null, yt: YTPlayer | null = null, ready = false, started = false, dog = 0;
let now = 0, goal = 0.3, timer = 0;

let gain = 1;
const apply = () => { const v = Math.max(0, Math.min(1, now * gain)); if (audio) audio.volume = v; if (yt && ready) yt.setVolume(Math.round(v * 100)); toybox.loud = Math.min(1.3, v * 2); };
/** how loud she wants the song at all: 1 as it is meant, up to 1.4, 0 off */
export function master(v: number) { gain = v; apply(); }
/** how loud, from 0 to 1, reached in s seconds */
export function level(v: number, s = 1.5) {
  goal = v; clearInterval(timer);
  const from = now, t0 = performance.now();
  timer = window.setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (s * 1000)); now = from + (goal - from) * k; apply(); if (k >= 1) clearInterval(timer); }, 90);
}
const boxOn = () => { now = goal; apply(); toybox.start(); boxed.value = true; };
const boxOff = () => { toybox.stop(); boxed.value = false; };

/** find out where the song can come from. host: the place for the YouTube player */
export function prepare(host: HTMLElement) {
  if (song.box) { source.value = "none"; if (started) go(); return; }      // somebody else's mirrors: our song stays ours
  const file = (src: string) => { audio = new Audio(src); audio.loop = true; audio.preload = "auto"; audio.volume = 0; audio.addEventListener("play", () => (playing.value = true)); audio.addEventListener("pause", () => (playing.value = false)); source.value = "file"; if (started) go(); };
  const tube = () => {
    if (!song.youtube.length || !/^https?:$/.test(location.protocol)) { source.value = "none"; if (started) go(); return; }
    source.value = "youtube";
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true;
    const none = () => { if (!ready) source.value = "none"; };
    s.onerror = none; setTimeout(none, 15000);
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      old?.();
      const el = document.createElement("div"); host.appendChild(el); let i = 0;
      yt = new window.YT!.Player(el, {
        width: 256, height: 144, videoId: song.youtube[0],
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, loop: 1, playlist: song.youtube[0], start: song.startAt, rel: 0 },
        events: {
          onReady: () => { ready = true; if (started && wanted.value && !playing.value) tubeOn(); },
          onStateChange: (e) => {
            if (e.data === 1) { if (!wanted.value) { yt?.pauseVideo(); return; } playing.value = true; needTap.value = false; boxOff(); }
            if (e.data === 2) playing.value = false;
            if (e.data === 0) e.target.playVideo();
          },
          onError: () => { i++; if (i < song.youtube.length) yt?.loadVideoById({ videoId: song.youtube[i], startSeconds: song.startAt }); else { source.value = "none"; needTap.value = false; if (wanted.value && started) boxOn(); } },
        },
      });
    };
    document.head.appendChild(s);
  };
  if (!song.file) return tube();
  if (location.protocol === "file:") { const a = new Audio(song.file.slice(1)); a.addEventListener("loadedmetadata", () => file(a.src), { once: true }); a.addEventListener("error", () => { source.value = "none"; if (started) go(); }, { once: true }); }
  else fetch(song.file, { method: "HEAD" }).then((r) => (r.ok && /audio|octet/.test(r.headers.get("content-type") ?? "") ? file(song.file) : tube())).catch(tube);
}
function tubeOn() { if (!yt) return; yt.unMute(); now = Math.min(now, 0.05); yt.setVolume(Math.round(now * 100)); yt.playVideo(); level(goal, 2.5); }

function go() {
  clearTimeout(dog);
  if (source.value === "file" && audio) { now = 0; audio.play().then(() => { boxOff(); level(goal, 2.5); }).catch(boxOn); return; }
  if (source.value === "youtube" || source.value === "checking") {
    if (ready) tubeOn();
    dog = window.setTimeout(() => { if (playing.value || !wanted.value) return; boxOn(); if (ready) needTap.value = true; }, 5000);
    return;
  }
  boxOn();
}
/** start or go on. Call it inside a tap. */
export function start() { started = true; wanted.value = true; go(); }
/** the first touch: the phone learns that she allows it. Nothing can be heard yet */
export function prime() { if (audio) { const a = audio; a.volume = 0; void a.play().then(() => { if (!started) { a.pause(); a.currentTime = 0; } }).catch(() => {}); } }
let begun = false;
/** from here on there is music, this loud. Once it plays it is only turned up or down */
export function begin(v: number) { begun = true; goal = v; if (quiet.value) return; if (playing.value || boxed.value) level(v, 2.5); else if (!started || !wanted.value) start(); else { goal = v; apply(); } }
/** the sound has been switched on again */
export function resume() { if (begun) start(); }
export function stop() { wanted.value = false; clearTimeout(dog); audio?.pause(); if (yt && ready) yt.pauseVideo(); playing.value = false; needTap.value = false; boxOff(); }
/** she looks at something else: the song waits for her, and goes on where it stopped */
let waiting: "" | "song" | "box" = "";
export function away(gone: boolean) {
  if (gone) {
    waiting = playing.value ? "song" : boxed.value ? "box" : ""; clearTimeout(dog);
    if (!waiting && started && wanted.value && !needTap.value) waiting = "song";      // it was just about to begin
    audio?.pause(); if (yt && ready && playing.value) yt.pauseVideo(); if (boxed.value) boxOff();
  } else if (waiting && wanted.value) { const w = waiting; waiting = ""; if (w === "song") go(); else boxOn(); }
}
export const toggle = () => (playing.value || boxed.value ? stop() : start());
export function position(): { t: number; d: number } | null {
  if (audio && audio.duration) return { t: audio.currentTime, d: audio.duration };
  if (yt && ready && playing.value) { const d = yt.getDuration(); return d ? { t: yt.getCurrentTime(), d } : null; }
  return null;
}
export function seek(f: number) { const p = position(); if (!p) return; if (audio) audio.currentTime = f * p.d; else yt?.seekTo(f * p.d, true); }
