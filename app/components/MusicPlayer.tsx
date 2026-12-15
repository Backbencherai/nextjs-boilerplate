"use client";

import { useEffect, useRef, useState } from "react";
import { content } from "../content";
import { onOpen } from "./events";

export default function MusicPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [available, setAvailable] = useState(Boolean(content.music));
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  // the audio may fail before React is listening: check once mounted
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const check = () => {
      if (a.error || a.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) setAvailable(false);
    };
    check();
    a.addEventListener("error", check);
    const t = setTimeout(check, 2500);
    return () => {
      a.removeEventListener("error", check);
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (!content.music) return;
    return onOpen(() => {
      const a = audio.current;
      if (!a) return;
      try {
        if (content.songStartAt) a.currentTime = content.songStartAt;
      } catch {}
      a.volume = 0;
      a.play()
        .then(() => {
          setPlaying(true);
          // gentle fade-in
          let v = 0;
          const id = setInterval(() => {
            v = Math.min(0.85, v + 0.05);
            a.volume = v;
            if (v >= 0.85) clearInterval(id);
          }, 120);
        })
        .catch((e: DOMException) => {
          setPlaying(false);
          if (e?.name === "NotSupportedError") setAvailable(false);
        });
    });
  }, []);

  if (!available) return null;

  const toggleMute = () => {
    const a = audio.current;
    if (!a) return;
    if (!playing) {
      a.volume = 0.85;
      a.play().then(() => setPlaying(true)).catch(() => {});
      a.muted = false;
      setMuted(false);
      return;
    }
    a.muted = !a.muted;
    setMuted(a.muted);
  };

  const active = playing && !muted;

  return (
    <>
      <audio ref={audio} src={content.music} loop preload="auto" onError={() => setAvailable(false)} />
      <button
        className={`sound ${active ? "on" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          toggleMute();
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
    </>
  );
}
