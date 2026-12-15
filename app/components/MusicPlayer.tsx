"use client";

import { useEffect, useRef, useState } from "react";
import { content } from "../content";
import { onOpen } from "./events";

/* Plays /music.mp3 if it exists, otherwise streams the song from YouTube.
   Starts on the opening tap, fades in, and can be muted from the header. */

type YTPlayer = {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (v: number) => void;
  loadVideoById: (o: { videoId: string; startSeconds?: number }) => void;
  getPlayerState: () => number;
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

export default function MusicPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const yt = useRef<YTPlayer | null>(null);
  const ytReady = useRef(false);
  const wantPlay = useRef(false);
  const startYT = useRef<() => void>(() => {});
  const [source, setSource] = useState<"checking" | "file" | "youtube" | "none">("checking");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  // 1. pick a source
  useEffect(() => {
    let alive = true;
    const pickYouTube = () => {
      if (!alive) return;
      setSource(content.youtube?.length ? "youtube" : "none");
    };
    if (!content.music) return pickYouTube();
    fetch(content.music, { method: "HEAD" })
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

  // 2. prepare YouTube early so it is ready the moment she taps
  useEffect(() => {
    if (source !== "youtube" || !ytHost.current) return;
    const ids = content.youtube;
    let idx = 0;
    let fade = 0;
    loadYouTubeAPI()
      .then((YT) => {
        const el = document.createElement("div");
        ytHost.current!.appendChild(el);
        yt.current = new YT.Player(el, {
          width: 200,
          height: 200,
          videoId: ids[0],
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, loop: 1, playlist: ids[0], start: content.songStartAt || 0, rel: 0 },
          events: {
            onReady: () => {
              ytReady.current = true;
              if (wantPlay.current) start();
            },
            onStateChange: (e) => {
              if (e.data === 1) setPlaying(true);
              if (e.data === 0) e.target.playVideo(); // loop
            },
            onError: () => {
              // video not embeddable or removed: try the next one
              idx += 1;
              if (idx < ids.length) yt.current?.loadVideoById({ videoId: ids[idx], startSeconds: content.songStartAt || 0 });
              else setSource("none");
            },
          },
        });
      })
      .catch(() => setSource("none"));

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
    return () => clearInterval(fade);
  }, [source]);

  // 3. start on the opening tap
  useEffect(() => {
    return onOpen(() => {
      // runs once on the tap, and again (immediately) if the source was still being checked then
      if (source === "file") {
        if (!playing) playFile();
      } else if (source === "youtube") {
        wantPlay.current = true;
        if (ytReady.current) startYT.current();
      } else {
        wantPlay.current = true; // still checking: play as soon as we know
      }
    });
  }, [source]);

  function playFile() {
    const a = audio.current;
    if (!a) return;
    try {
      if (content.songStartAt) a.currentTime = content.songStartAt;
    } catch {}
    a.volume = 0;
    a.play()
      .then(() => {
        setPlaying(true);
        let v = 0;
        const id = setInterval(() => {
          v = Math.min(0.85, v + 0.05);
          a.volume = v;
          if (v >= 0.85) clearInterval(id);
        }, 120);
      })
      .catch(() => setPlaying(false));
  }

  const toggle = () => {
    if (source === "file") {
      const a = audio.current;
      if (!a) return;
      if (!playing) return playFile();
      a.muted = !a.muted;
      setMuted(a.muted);
    } else if (source === "youtube") {
      const p = yt.current;
      if (!p || !ytReady.current) return;
      if (!playing) {
        startYT.current();
        setMuted(false);
        return;
      }
      if (muted) p.unMute();
      else p.mute();
      setMuted(!muted);
    }
  };

  const active = playing && !muted;
  const hidden = source === "none";

  return (
    <>
      {source === "file" && <audio ref={audio} src={content.music} loop preload="auto" />}
      <div ref={ytHost} className="yt-host" aria-hidden />
      {!hidden && (
        <button
          className={`sound ${active ? "on" : ""}`}
          data-cursor={active ? "Mute" : "Play"}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          aria-label={active ? "Mute the song" : "Play the song"}
          aria-pressed={active}
        >
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="sound-text">
            <b>{content.songTitle}</b>
            <small>{active ? "Playing · tap to mute" : playing ? "Muted · tap for sound" : "Tap to play"}</small>
          </span>
        </button>
      )}
    </>
  );
}
