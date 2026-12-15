"use client";

import { useEffect, useRef, useState } from "react";
import { content } from "../content";
import { onOpen } from "./events";
import { createMusicBox, type MusicBox } from "./musicbox";

/* Plays /music.mp3 if it exists, otherwise streams the song from YouTube.
   Starts on the opening tap, fades in, and can be muted from the header.
   If the song can't start (YouTube blocked, not embeddable, or the phone
   wants a tap on the video itself) a synthesised music box plays instead,
   and a small card invites one tap to start the real song. */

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
  const ytPlaying = useRef(false);
  const wantPlay = useRef(false);
  const mutedRef = useRef(false);
  const box = useRef<MusicBox | null>(null);
  const startYT = useRef<() => void>(() => {});
  const [source, setSource] = useState<"checking" | "file" | "youtube" | "none">("checking");
  const [playing, setPlaying] = useState(false); // the real song
  const [boxOn, setBoxOn] = useState(false); // the music box fallback
  const [muted, setMuted] = useState(false);
  const [needTap, setNeedTap] = useState(false);

  const startBox = () => {
    if (!box.current) box.current = createMusicBox();
    if (!box.current) return;
    box.current.setMuted(mutedRef.current);
    box.current.start();
    setBoxOn(true);
  };
  const stopBox = () => {
    box.current?.stop(1800);
    setBoxOn(false);
  };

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
          width: 256,
          height: 144,
          videoId: ids[0],
          playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, loop: 1, playlist: ids[0], start: content.songStartAt || 0, rel: 0 },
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
              if (e.data === 0) e.target.playVideo(); // loop
            },
            onError: () => {
              // video not embeddable or removed: try the next one
              idx += 1;
              if (idx < ids.length) yt.current?.loadVideoById({ videoId: ids[idx], startSeconds: content.songStartAt || 0 });
              else {
                setNeedTap(false);
                setSource("none");
              }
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

  // 3. start on the opening tap (and again, immediately, once the source is known)
  useEffect(() => {
    let watchdog = 0;
    const off = onOpen(() => {
      if (!box.current) box.current = createMusicBox();
      box.current?.unlock(); // inside the tap, so audio is allowed from now on
      wantPlay.current = true;
      if (source === "file") {
        if (!playing) playFile();
      } else if (source === "youtube") {
        if (ytReady.current && !ytPlaying.current) startYT.current();
        // if the song hasn't started in a few seconds, play the music box and offer a tap
        watchdog = window.setTimeout(() => {
          if (ytPlaying.current) return;
          startBox();
          if (ytReady.current) setNeedTap(true);
        }, 4000);
      } else if (source === "none") {
        startBox();
      }
    });
    return () => {
      off?.();
      clearTimeout(watchdog);
    };
  }, [source]);

  function playFile() {
    const a = audio.current;
    if (!a) return;
    try {
      if (content.songStartAt) a.currentTime = content.songStartAt;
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
    // nothing audible yet: start whatever we can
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
  const title = playing || !boxOn ? content.songTitle : "A little melody";

  return (
    <>
      {source === "file" && <audio ref={audio} src={content.music} loop preload="auto" />}
      <div className={`yt-card ${needTap ? "show" : ""}`} aria-hidden={!needTap}>
        <p>
          Tap the video to play <b>{content.songTitle}</b>
        </p>
        <div ref={ytHost} className="yt-host" />
        <button className="yt-close" onClick={() => setNeedTap(false)} aria-label="Close">
          ×
        </button>
      </div>
      {source !== "checking" && (
        <button
          className={`sound ${audible ? "on" : ""}`}
          data-cursor={audible ? "Mute" : "Play"}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          aria-label={audible ? "Mute the music" : "Play the music"}
          aria-pressed={audible}
        >
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="sound-text">
            <b>{title}</b>
            <small>{audible ? "Playing · tap to mute" : playing || boxOn ? "Muted · tap for sound" : "Tap to play"}</small>
          </span>
        </button>
      )}
    </>
  );
}
