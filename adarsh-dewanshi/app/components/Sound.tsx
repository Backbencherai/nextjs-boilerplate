"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { music } from "../content";
import { isQuiet, onEnter } from "../lib/events";
import { createMusicBox, type MusicBox } from "../lib/musicbox";
import { setSfx } from "../lib/sfx";

/* A little cassette in the corner. Plays /music.mp3 if the site has one, otherwise streams the song from YouTube.
   If the song can't start (YouTube blocked, or the phone wants a tap on the video
   itself) a small music box plays and a card offers one tap for the real song. */

type YTPlayer = {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (v: number) => void;
  loadVideoById: (o: { videoId: string; startSeconds?: number }) => void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      width: number;
      height: number;
      videoId: string;
      playerVars: Record<string, number | string>;
      events: Record<string, (e: { data: number; target: YTPlayer }) => void>;
    }
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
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

export default function Sound() {
  const audio = useRef<HTMLAudioElement>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const yt = useRef<YTPlayer | null>(null);
  const ytReady = useRef(false);
  const ytPlaying = useRef(false);
  const wantPlay = useRef(false);
  const mutedRef = useRef(false);
  const box = useRef<MusicBox | null>(null);
  const startYT = useRef<() => void>(() => {});
  const [source, setSource] = useState<"checking" | "file" | "youtube" | "none">("checking");
  const [playing, setPlaying] = useState(false);
  const [boxOn, setBoxOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [needTap, setNeedTap] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const startBox = () => {
    box.current ??= createMusicBox();
    if (!box.current) return;
    box.current.setMuted(mutedRef.current);
    box.current.start();
    setBoxOn(true);
  };
  const stopBox = () => {
    box.current?.stop(1800);
    setBoxOn(false);
  };

  // 1. which source?
  useEffect(() => {
    let alive = true;
    const pickYouTube = () => alive && setSource(music.youtube.length ? "youtube" : "none");
    fetch(music.file, { method: "HEAD" })
      .then((r) => {
        if (!alive) return;
        const type = r.headers.get("content-type") || "";
        if (r.ok && !type.includes("text/html")) setSource("file");
        else pickYouTube();
      })
      .catch(pickYouTube);
    return () => {
      alive = false;
    };
  }, []);

  // 2. get YouTube ready before the tap
  useEffect(() => {
    if (source !== "youtube" || !ytHost.current) return;
    const ids = music.youtube;
    let idx = 0;
    let fade = 0;
    const start = () => {
      const p = yt.current;
      if (!p) return;
      p.unMute();
      p.setVolume(0);
      p.playVideo();
      let v = 0;
      clearInterval(fade);
      fade = window.setInterval(() => {
        v = Math.min(85, v + 5);
        p.setVolume(v);
        if (v >= 85) clearInterval(fade);
      }, 120);
    };
    startYT.current = start;
    loadYouTubeAPI()
      .then((YT) => {
        const el = document.createElement("div");
        ytHost.current!.appendChild(el);
        yt.current = new YT.Player(el, {
          width: 256,
          height: 144,
          videoId: ids[0],
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, loop: 1, playlist: ids[0], start: music.startAt, rel: 0 },
          events: {
            onReady: () => {
              ytReady.current = true;
              if (wantPlay.current) start();
            },
            onStateChange: (e) => {
              if (e.data === 1) {
                ytPlaying.current = true;
                if (mutedRef.current) e.target.mute();
                setPlaying(true);
                setNeedTap(false);
                stopBox();
              }
              if (e.data === 0) e.target.playVideo();
            },
            onError: () => {
              idx += 1;
              if (idx < ids.length) yt.current?.loadVideoById({ videoId: ids[idx], startSeconds: music.startAt });
              else {
                setNeedTap(false);
                setSource("none");
              }
            },
          },
        });
      })
      .catch(() => setSource("none"));
    return () => clearInterval(fade);
  }, [source]);

  // 3. start on "Enter with sound"
  useEffect(() => {
    let watchdog = 0;
    const off = onEnter(() => {
      if (isQuiet()) return;
      box.current ??= createMusicBox();
      box.current?.unlock();
      wantPlay.current = true;
      if (source === "file") {
        if (!playing) playFile();
      } else if (source === "youtube") {
        if (ytReady.current && !ytPlaying.current) startYT.current();
        watchdog = window.setTimeout(() => {
          if (ytPlaying.current) return;
          startBox();
          if (ytReady.current) setNeedTap(true);
        }, 4000);
      } else if (source === "none") startBox();
    });
    return () => {
      off();
      clearTimeout(watchdog);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  function playFile() {
    const a = audio.current;
    if (!a) return;
    try {
      if (music.startAt) a.currentTime = music.startAt;
    } catch {}
    a.volume = 0;
    a.muted = mutedRef.current;
    a.play()
      .then(() => {
        setPlaying(true);
        stopBox();
        let v = 0;
        const id = setInterval(() => {
          v = Math.min(0.85, v + 0.05);
          a.volume = v;
          if (v >= 0.85) clearInterval(id);
        }, 120);
      })
      .catch(() => {
        setPlaying(false);
        startBox();
      });
  }

  const toggle = () => {
    if (!playing && !boxOn) {
      mutedRef.current = false;
      setMuted(false);
      box.current ??= createMusicBox();
      box.current?.unlock();
      if (source === "file") return playFile();
      if (source === "youtube" && ytReady.current) {
        startYT.current();
        window.setTimeout(() => {
          if (!ytPlaying.current) {
            startBox();
            setNeedTap(true);
          }
        }, 2500);
        return;
      }
      return startBox();
    }
    const m = !muted;
    mutedRef.current = m;
    setMuted(m);
    if (audio.current) audio.current.muted = m;
    if (yt.current && ytPlaying.current) {
      if (m) yt.current.mute();
      else yt.current.unMute();
    }
    box.current?.setMuted(m);
  };

  const audible = (playing || boxOn) && !muted;
  // the little sound effects follow the music: on with it, off with it
  useEffect(() => setSfx(audible), [audible]);

  return (
    <>
      {source === "file" && <audio ref={audio} src={music.file} loop preload="auto" />}
      {mounted &&
        createPortal(
          <div className={`yt-card ${needTap ? "show" : ""}`} aria-hidden={!needTap}>
            <p>
              Tap the video to play <b>{music.title}</b>
            </p>
            <div ref={ytHost} className="yt-host" />
            <button className="yt-close" onClick={() => setNeedTap(false)} aria-label="Close">
              ×
            </button>
          </div>,
          document.body
        )}
      <button
        className={`cassette ${audible ? "on" : ""}`}
        onClick={toggle}
        data-cursor={audible ? "mute" : "play"}
        aria-label={audible ? `Mute ${music.title}` : `Play ${music.title}`}
        aria-pressed={audible}
      >
        <span className="cs-body">
          <span className="cs-label">{playing || !boxOn ? "jiya dhadak dhadak" : "a little melody"} ♡</span>
          <span className="cs-window">
            <span className="cs-reel" />
            <span className="cs-tape">{audible ? "♪" : "▶"}</span>
            <span className="cs-reel" />
          </span>
        </span>
        <span className="cs-state">{audible ? "playing · tap to mute" : playing || boxOn ? "muted · tap for music" : "tap for music"}</span>
      </button>
    </>
  );
}
