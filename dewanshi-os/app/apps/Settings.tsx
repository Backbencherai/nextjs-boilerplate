"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { AppIcon, G } from "../os/icons";
import { useMusic, audible, toggle } from "../os/music";
import { BOTH, thumb, us, wallpapers } from "../content";
import { LANGUAGES } from "../data/languages";
import { gsap, reduced } from "../lib/gsap";
import { load } from "../lib/store";
import { sfx } from "../lib/sfx";
import { useToast } from "./ui";

type Page = "root" | "wallpaper" | "about";

export default function Settings({ params, nonce }: AppProps) {
  const os = useOS();
  const p = os.s.prefs;
  const on = audible(useMusic());
  const [page, setPage] = useState<Page>("root");
  const [toast, show] = useToast();
  const [erase, setErase] = useState(false);
  const loveRow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (params?.page === "about" || params?.page === "wallpaper") setPage(params.page);
  }, [nonce, params?.page]);

  const love = () => {
    sfx.beep();
    show("Nice try. Love can’t be turned off ♥");
    if (!reduced() && loveRow.current) gsap.to(loveRow.current, { keyframes: { x: [0, -10, 10, -7, 7, -3, 0] }, duration: 0.5, ease: "none" });
  };

  const wipe = async () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("dos-"))
      .forEach((k) => localStorage.removeItem(k));
    try {
      indexedDB.deleteDatabase("dewanshi-os-booth");
    } catch {
      /* nothing kept there */
    }
    window.location.reload();
  };

  const sw = (label: string, value: boolean, set: () => void, sub?: string, ic?: React.ReactNode, tone?: string) => (
    <div className="row">
      <span className="row-ic" style={{ background: tone }}>
        {ic}
      </span>
      <span className="row-main">
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <button className="switch" role="switch" aria-checked={value} aria-label={label} onClick={set} />
    </div>
  );

  if (page === "wallpaper")
    return (
      <div className="app st-app">
        <header className="app-head small">
          <button className="back" onClick={() => setPage("root")} aria-label="Back to Settings">
            <G n="back" />
            <span>Settings</span>
          </button>
        </header>
        <div className="app-body st-body">
          <h2 className="sec-title">Wallpaper</h2>
          <div className="st-walls">
            {[...wallpapers.map((w) => w.id), ...BOTH.filter((id) => !wallpapers.some((w) => w.id === id))].map((id) => (
              <button
                key={id}
                className={`st-wall ${p.wallpaper === id ? "on" : ""}`}
                aria-pressed={p.wallpaper === id}
                aria-label={wallpapers.find((w) => w.id === id)?.label ?? `Photo ${id}`}
                onClick={() => {
                  os.setPrefs({ wallpaper: id });
                  sfx.tap();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(id)} alt="" loading="lazy" />
                {p.wallpaper === id && (
                  <span className="st-tick">
                    <G n="check" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    );

  if (page === "about") {
    const date = load<number>("dos-update-date", 0);
    const rows: [string, string][] = [
      ["Name", "DewanshiOS"],
      ["Version", "22.117"],
      ["Forever", os.s.update === "installed" ? `1.0, installed ${date ? new Date(date).toLocaleDateString([], { day: "numeric", month: "short" }) : ""}` : os.s.update === "available" ? "1.0 ready to install" : "coming soon"],
      ["Made by", `${us.him}, for ${us.her}`],
      ["Photos", `${BOTH.length} of us`],
      ["Languages", `${LANGUAGES.length}`],
      ["I love yous", `${(us.total + load<number>("dos-count-extra", 0)).toLocaleString("en-US")} and counting`],
      ["Storage", "Full of us"],
      ["Warranty", "Lifetime"],
    ];
    return (
      <div className="app st-app">
        <header className="app-head small">
          <button className="back" onClick={() => setPage("root")} aria-label="Back to Settings">
            <G n="back" />
            <span>Settings</span>
          </button>
        </header>
        <div className="app-body st-body">
          <div className="st-about-top">
            <AppIcon id="update" className="st-about-ic" />
            <h2>DewanshiOS</h2>
            <p>a whole phone, made for one person</p>
          </div>
          <div className="list plain">
            {rows.map(([k, v]) => (
              <div key={k} className="row">
                <span className="row-main">{k}</span>
                <span className="row-end">{v}</span>
              </div>
            ))}
          </div>
          <p className="st-foot">Everything here stays on this device. Nothing is uploaded anywhere.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app st-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Settings</h1>
        </div>
      </header>
      <div className="app-body st-body">
        <div className="list st-me">
          <div className="row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="st-av" src={thumb("069")} alt="" />
            <span className="row-main">
              <b>{us.her}</b>
              <small>Love ID · made by {us.him}</small>
            </span>
          </div>
        </div>

        <div className="list">
          <button className="row" onClick={(e) => os.open("update", undefined, e.currentTarget)}>
            <span className="row-ic ic-update" style={{ background: "var(--tile)" }}>
              <G n="replay" />
            </span>
            <span className="row-main">
              Software Update
              <small>{os.s.update === "installed" ? "Forever 1.0 installed" : os.s.update === "available" ? "Forever 1.0 is ready" : "DewanshiOS 22.117"}</small>
            </span>
            <span className="row-end">
              {os.s.update === "available" && <span className="badge st-badge">1</span>}
              <G n="next" />
            </span>
          </button>
        </div>

        <p className="list-label">Appearance</p>
        <div className="list">
          <div className="row">
            <span className="row-ic" style={{ background: "#5b5bd6" }}>
              <G n={p.theme === "dark" ? "moon" : "sun"} />
            </span>
            <span className="row-main">Theme</span>
            <div className="seg st-theme" role="group" aria-label="Theme">
              <button aria-pressed={p.theme === "light"} onClick={() => os.setPrefs({ theme: "light" })}>
                Light
              </button>
              <button aria-pressed={p.theme === "dark"} onClick={() => os.setPrefs({ theme: "dark" })}>
                Dark
              </button>
            </div>
          </div>
          <button className="row" onClick={() => setPage("wallpaper")}>
            <span className="row-ic" style={{ background: "#2fa4ff" }}>
              <G n="image" />
            </span>
            <span className="row-main">Wallpaper</span>
            <span className="row-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="st-wall-mini" src={thumb(p.wallpaper)} alt="" />
              <G n="next" />
            </span>
          </button>
        </div>

        <p className="list-label">Sound</p>
        <div className="list">
          {sw("Sounds", p.sounds, () => os.setPrefs({ sounds: !p.sounds }), "taps, pings and the camera shutter", <G n="speaker" />, "#ff5f57")}
          {sw("Our song", on, () => toggle(), "Jiya Dhadak Dhadak", <G n="play" />, "#d63a77")}
        </div>

        <p className="list-label">Focus</p>
        <div className="list">{sw("Do Not Disturb", p.dnd, () => os.setPrefs({ dnd: !p.dnd }), "pauses his little notifications", <G n="moon" />, "#6e56cf")}</div>

        <p className="list-label">Love</p>
        <div className="list" ref={loveRow}>
          {sw("Love", true, love, "always on", <G n="heartFill" />, "var(--accent)")}
        </div>

        <p className="list-label">System</p>
        <div className="list">
          <button className="row" onClick={() => setPage("about")}>
            <span className="row-ic" style={{ background: "#8e8e93" }}>
              <G n="info" />
            </span>
            <span className="row-main">About</span>
            <span className="row-end">
              <G n="next" />
            </span>
          </button>
          <button className="row" onClick={() => os.setStage("lock")}>
            <span className="row-ic" style={{ background: "#3a3a3c" }}>
              <G n="lock" />
            </span>
            <span className="row-main">Lock Screen</span>
          </button>
          <button className="row" onClick={() => os.restart()}>
            <span className="row-ic" style={{ background: "#ff9f0a" }}>
              <G n="power" />
            </span>
            <span className="row-main">Restart</span>
          </button>
          {!erase ? (
            <button className="row" onClick={() => setErase(true)}>
              <span className="row-ic" style={{ background: "#ff3b30" }}>
                <G n="trash" />
              </span>
              <span className="row-main st-danger">Erase All Content</span>
            </button>
          ) : (
            <div className="row st-erase" role="alertdialog" aria-label="Erase all content?">
              <span className="row-main">
                Erase everything?
                <small>Letters opened, stamps, coupons, camera photos. The love stays.</small>
              </span>
              <button className="btn sm soft" onClick={() => setErase(false)}>
                Cancel
              </button>
              <button className="btn sm" style={{ background: "#ff3b30" }} onClick={wipe}>
                Erase
              </button>
            </div>
          )}
        </div>
        <p className="st-foot">DewanshiOS 22.117 · made by {us.him} · for {us.her} only</p>
      </div>
      {toast}
    </div>
  );
}
