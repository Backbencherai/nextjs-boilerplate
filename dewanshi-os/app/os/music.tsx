"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { music as M } from "../content";
import { createMusicBox, type MusicBox } from "../lib/musicbox";

/* One player for the whole OS. It plays /music.mp3 if the site has one, otherwise streams
   the song from YouTube; if neither can start, a small music box plays the tune instead.
   The Music app, the widgets and the menu bar all read the same state. */

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  setVolume: (v: number) => void;
  seekTo: (s: number, allow: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  loadVideoById: (o: { videoId: string; startSeconds?: number }) => void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    o: { width: number; height: number; videoId: string; playerVars: Record<string, number | string>; events: Record<string, (e: { data: number; target: YTPlayer }) => void> }
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type MusicState = {
  source: "checking" | "file" | "youtube" | "none";
  /** the real song is playing */
  playing: boolean;
  /** the music box is playing instead */
  box: boolean;
  /** YouTube needs a tap on the video itself (some phones) */
  needTap: boolean;
  started: boolean;
};

let st: MusicState = { source: "checking", playing: false, box: false, needTap: false, started: false };
const subs = new Set<() => void>();
const set = (p: Partial<MusicState>) => {
  st = { ...st, ...p };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const snap = () => st;
export const useMusic = () => useSyncExternalStore(subscribe, snap, snap);
export const audible = (m: MusicState) => m.playing || m.box;

let audio: HTMLAudioElement | null = null;
let yt: YTPlayer | null = null;
let ytReady = false;
let box: MusicBox | null = null;
let watchdog = 0;
let inited = false;

function startBox() {
  box ??= createMusicBox();
  if (!box) return;
  box.start();
  set({ box: true });
}
function stopBox(fade = 1600) {
  box?.stop(fade);
  set({ box: false });
}

function fadeIn(apply: (v: number) => void, max: number) {
  let v = 0;
  const id = window.setInterval(() => {
    v = Math.min(max, v + max / 16);
    apply(v);
    if (v >= max) clearInterval(id);
  }, 110);
}

function loadYouTubeAPI(): Promise<YTNamespace> {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => reject(new Error("YouTube unavailable"));
    document.head.appendChild(s);
    setTimeout(() => reject(new Error("YouTube timeout")), 15000);
  });
}

function initMusic(host: HTMLElement) {
  if (inited) return;
  inited = true;
  const pickYouTube = () => set({ source: M.youtube.length ? "youtube" : "none" });
  const play = (src: string) => {
    audio = new Audio(src);
    audio.loop = true;
    audio.preload = "auto";
    audio.addEventListener("play", () => set({ playing: true }));
    audio.addEventListener("pause", () => set({ playing: false }));
    set({ source: "file" });
  };
  const look =
    location.protocol === "file:"
      ? // opened straight from the phone's storage: nobody to ask, so try the song next to the page
        new Promise<void>((yes, no) => {
          const a = new Audio(M.file.slice(1));
          a.addEventListener("loadedmetadata", () => yes(play(a.src)), { once: true });
          a.addEventListener("error", no, { once: true });
        })
      : fetch(M.file, { method: "HEAD" }).then((r) => {
          const type = r.headers.get("content-type") || "";
          if (r.ok && !type.includes("text/html")) play(M.file);
          else pickYouTube();
        });
  look
    .catch(pickYouTube)
    .then(() => {
      if (st.source !== "youtube") return;
      let idx = 0;
      return loadYouTubeAPI().then((YT) => {
        const el = document.createElement("div");
        host.appendChild(el);
        yt = new YT.Player(el, {
          width: 256,
          height: 144,
          videoId: M.youtube[0],
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, loop: 1, playlist: M.youtube[0], start: M.startAt, rel: 0 },
          events: {
            onReady: () => {
              ytReady = true;
              if (st.started && !st.playing) playYT();
            },
            onStateChange: (e) => {
              if (e.data === 1) {
                set({ playing: true, needTap: false });
                stopBox();
              }
              if (e.data === 2) set({ playing: false });
              if (e.data === 0) e.target.playVideo();
            },
            onError: () => {
              idx += 1;
              if (idx < M.youtube.length) yt?.loadVideoById({ videoId: M.youtube[idx], startSeconds: M.startAt });
              else set({ source: "none", needTap: false });
            },
          },
        });
      });
    })
    .catch(() => set({ source: "none" }));
}

function playYT() {
  if (!yt) return;
  yt.unMute();
  yt.setVolume(0);
  yt.playVideo();
  fadeIn((v) => yt?.setVolume(v), 85);
}

/** start or resume the song. Call it inside a tap. */
export function play() {
  box ??= createMusicBox();
  box?.unlock();
  set({ started: true });
  clearTimeout(watchdog);
  if (st.source === "file" && audio) {
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        stopBox(400);
        fadeIn((v) => audio && (audio.volume = v), 0.85);
      })
      .catch(() => startBox());
    return;
  }
  if (st.source === "youtube") {
    if (ytReady) playYT();
    watchdog = window.setTimeout(() => {
      if (st.playing) return;
      startBox();
      if (ytReady) set({ needTap: true });
    }, 3500);
    return;
  }
  startBox();
}

export function pause() {
  clearTimeout(watchdog);
  audio?.pause();
  if (yt && st.playing) yt.pauseVideo();
  set({ playing: false, needTap: false });
  stopBox(500);
}

export const toggle = () => (audible(st) ? pause() : play());

export function restart() {
  if (audio) audio.currentTime = 0;
  if (yt && ytReady) yt.seekTo(0, true);
  if (st.box) {
    box?.stop(0);
    box?.start();
  }
  if (!audible(st)) play();
}

/** where the song is, for the progress bar (null for the music box) */
export function position(): { t: number; d: number } | null {
  if (st.source === "file" && audio && audio.duration) return { t: audio.currentTime, d: audio.duration };
  if (st.source === "youtube" && yt && ytReady && st.playing) {
    const d = yt.getDuration();
    return d ? { t: yt.getCurrentTime(), d } : null;
  }
  return null;
}
export function seek(frac: number) {
  const p = position();
  if (!p) return;
  if (audio) audio.currentTime = frac * p.d;
  else yt?.seekTo(frac * p.d, true);
}

/** the hidden YouTube player, shown only if the phone wants a tap on the video itself */
export function MusicHost() {
  const host = useRef<HTMLDivElement>(null);
  const m = useMusic();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && host.current) initMusic(host.current);
  }, [mounted]);
  if (!mounted) return null;
  return createPortal(
    <div className={`yt-card ${m.needTap ? "show" : ""}`} aria-hidden={!m.needTap}>
      <p>
        Tap the video to play <b>{M.title}</b>
      </p>
      <div ref={host} className="yt-host" />
      <button className="yt-close" onClick={() => set({ needTap: false })} aria-label="Close">
        ×
      </button>
    </div>,
    document.body
  );
}
