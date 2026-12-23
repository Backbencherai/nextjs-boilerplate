"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { useWide } from "../os/size";
import { AppIcon, G } from "../os/icons";
import { wallThumb } from "../os/wall";
import { useMusic, audible, toggle } from "../os/music";
import { BOTH, thumb, us, wallpapers } from "../content";
import { LANGUAGES } from "../data/languages";
import { calm, gsap, reduced, setCalm } from "../lib/gsap";
import { load } from "../lib/store";
import { loveLink } from "../lib/lovelink";
import { canAsk, install, installed, isApple, onInstall } from "../lib/install";
import { sfx } from "../lib/sfx";
import { useToast } from "./ui";

type Page = "root" | "wallpaper" | "about" | "note" | "home";
const PAGES: Page[] = ["wallpaper", "about", "note", "home"];

function Back({ to }: { to: () => void }) {
  return (
    <header className="app-head small">
      <button className="back" onClick={to} aria-label="Back to Settings">
        <G n="back" />
        <span>Settings</span>
      </button>
    </header>
  );
}

/* a note that travels inside a link and lands on this phone as a message */
function NotePage({ show }: { show: (t: string) => void }) {
  const [text, setText] = useState("");
  const t = text.trim();
  const online = typeof location !== "undefined" && location.protocol.startsWith("http");
  const link = () => loveLink({ kind: "note", text: t });
  const line = () => `a little something for you ♥\n${link()}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link());
      sfx.success();
      show("Link copied ♥");
    } catch {
      show("Couldn’t copy it here. Try WhatsApp.");
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text: line() });
    } catch {
      /* she changed her mind */
    }
  };
  const can = typeof navigator !== "undefined" && !!navigator.share;
  return (
    <>
      <h2 className="sec-title">
        Send a love note
        <small>Write it and send the link. Whoever opens it gets the note right here, as a message from {us.from}.</small>
      </h2>
      <label className="st-paper">
        <span className="sr-only">Your note</span>
        <textarea className="hand" rows={6} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={`${us.her}, look up at the moon tonight…`} />
        <small>{text.length} / 300</small>
      </label>
      {online ? (
        <div className="st-send">
          <a
            className="btn"
            aria-disabled={!t}
            href={t ? `https://wa.me/?text=${encodeURIComponent(line())}` : undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (t) return;
              e.preventDefault();
              show("Write a few words first");
            }}
          >
            <G n="send" />
            WhatsApp
          </a>
          <button className="btn soft" disabled={!t} onClick={copy}>
            <G n="link" />
            Copy link
          </button>
          {can && (
            <button className="btn soft" disabled={!t} onClick={share}>
              <G n="share" />
              Share
            </button>
          )}
        </div>
      ) : (
        <p className="st-foot">Links work once the site is online.</p>
      )}
      <p className="st-foot">The words are inside the link itself. They are not saved anywhere else.</p>
    </>
  );
}

/* on the home screen it opens like a real app */
function HomePage({ show }: { show: (t: string) => void }) {
  const [, again] = useState(0);
  useEffect(() => onInstall(() => again((n) => n + 1)), []);
  const phone = useOS().mode === "phone";
  const steps = isApple()
    ? ["Open this page in Safari", "Tap the Share button", "Choose “Add to Home Screen”"]
    : phone
      ? ["Open this page in Chrome", "Tap the three dots at the top", "Choose “Add to Home screen”, then Install"]
      : ["Open this page in Chrome or Edge", "Click the install icon in the address bar", "Click Install"];
  return (
    <>
      <div className="st-about-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="st-rose" src="/icons/icon-512.png" alt="" />
        <h2>{phone ? "Put it on your home screen" : "Keep it as an app"}</h2>
        <p>{installed() ? "It’s already there. Hi ♥" : "With its own icon, full screen, no browser around it."}</p>
      </div>
      {!installed() &&
        (canAsk() ? (
          <button
            className="btn st-install"
            onClick={async () => {
              if ((await install()) === "accepted") {
                sfx.success();
                show("Installed ♥");
              }
            }}
          >
            <G n="download" />
            Install DewanshiOS
          </button>
        ) : (
          <ol className="list plain st-how">
            {steps.map((x, i) => (
              <li key={x} className="row">
                <b>{i + 1}</b>
                <span className="row-main">{x}</span>
              </li>
            ))}
          </ol>
        ))}
    </>
  );
}

export default function Settings({ params, nonce }: AppProps) {
  const os = useOS();
  const wide = useWide();
  const p = os.s.prefs;
  const on = audible(useMusic());
  const [page, setPage] = useState<Page>("root");
  const [toast, show] = useToast();
  const [erase, setErase] = useState(false);
  const [less, setLess] = useState(calm);
  const loveRow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (PAGES.includes(params?.page as Page)) setPage(params!.page as Page);
  }, [nonce, params?.page]);

  const love = () => {
    sfx.beep();
    show("Nice try. Love can’t be turned off ♥");
    if (!reduced() && loveRow.current) gsap.to(loveRow.current, { keyframes: { x: [0, -10, 10, -7, 7, -3, 0] }, duration: 0.5, ease: "none" });
  };

  const wipe = async () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("dos-"))
        .forEach((k) => localStorage.removeItem(k));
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

  const about = () => {
    const date = load<number>("dos-update-date", 0);
    const rows: [string, string][] = [
      ["Name", "DewanshiOS"],
      ["Version", "22.117"],
      ["Forever", os.s.update === "installed" ? `1.0, installed ${date ? new Date(date).toLocaleDateString([], { day: "numeric", month: "short" }) : ""}` : os.s.update === "available" ? "1.0 ready to install" : "coming soon"],
      ["Made by", `${us.from}, for ${us.her}`],
      ["Photos", `${BOTH.length} of us`],
      ["Languages", `${LANGUAGES.length}`],
      ["I love yous", `${(us.total + load<number>("dos-count-extra", 0)).toLocaleString("en-US")} and counting`],
      ["Storage", "Full of us"],
      ["Warranty", "Lifetime"],
    ];
    return (
      <>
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
      </>
    );
  };
  const walls = () => (
    <>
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
            <img src={wallThumb(id)} alt="" loading="lazy" />
            {p.wallpaper === id && (
              <span className="st-tick">
                <G n="check" />
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
  const inside = (which: Page) => (which === "note" ? <NotePage show={show} /> : which === "home" ? <HomePage show={show} /> : which === "about" ? about() : walls());

  if (page !== "root" && !wide)
    return (
      <div className="app st-app">
        <Back to={() => setPage("root")} />
        <div className="app-body st-body">{inside(page)}</div>
        {toast}
      </div>
    );

  // on a tablet or a computer the list stays, and the page opens beside it
  const side = page === "root" ? "wallpaper" : page;
  const at = (which: Page) => (wide && side === which ? "on" : "");

  return (
    <div className={`app st-app ${wide ? "wide" : ""}`}>
      <div className="st-list">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Settings</h1>
        </div>
      </header>
      <div className="app-body st-body">
        <div className="list st-me">
          <div className="row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="st-av" src={thumb("014")} alt="" />
            <span className="row-main">
              <b>{us.her}</b>
              <small>Love ID · made by {us.from}</small>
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
          <button className={`row ${at("wallpaper")}`} aria-current={at("wallpaper") ? "page" : undefined} onClick={() => setPage("wallpaper")}>
            <span className="row-ic" style={{ background: "#2fa4ff" }}>
              <G n="image" />
            </span>
            <span className="row-main">Wallpaper</span>
            <span className="row-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="st-wall-mini" src={wallThumb(p.wallpaper)} alt="" />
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
        <div className="list">
          {sw("Do Not Disturb", p.dnd, () => os.setPrefs({ dnd: !p.dnd }), "pauses the little notifications", <G n="moon" />, "#6e56cf")}
          {sw("Less movement", less, () => (setCalm(!less), setLess(!less)), "calmer, without the big flights", <G n="film" />, "#2f9e8f")}
        </div>

        <p className="list-label">Love</p>
        <div className="list" ref={loveRow}>
          {sw("Love", true, love, "always on", <G n="heartFill" />, "var(--accent)")}
          <button className={`row ${at("note")}`} aria-current={at("note") ? "page" : undefined} onClick={() => setPage("note")}>
            <span className="row-ic" style={{ background: "#25a55f" }}>
              <G n="link" />
            </span>
            <span className="row-main">
              Send a love note
              <small>a link that opens as a message</small>
            </span>
            <span className="row-end">
              <G n="next" />
            </span>
          </button>
          <button className="row" onClick={(e) => os.open("maker", undefined, e.currentTarget)}>
            <span className="row-ic" style={{ background: "linear-gradient(140deg, #ff5d84, #ff9f5a)" }}>
              <G n="plusheart" />
            </span>
            <span className="row-main">
              Make one for your partner
              <small>your names, a free template, one link</small>
            </span>
            <span className="row-end">
              <G n="next" />
            </span>
          </button>
        </div>

        <p className="list-label">System</p>
        <div className="list">
          <button className={`row ${at("about")}`} aria-current={at("about") ? "page" : undefined} onClick={() => setPage("about")}>
            <span className="row-ic" style={{ background: "#8e8e93" }}>
              <G n="info" />
            </span>
            <span className="row-main">About</span>
            <span className="row-end">
              <G n="next" />
            </span>
          </button>
          <button className={`row ${at("home")}`} aria-current={at("home") ? "page" : undefined} onClick={() => setPage("home")}>
            <span className="row-ic" style={{ background: "#0a84ff" }}>
              <G n="home" />
            </span>
            <span className="row-main">{os.mode === "phone" ? "Put it on your home screen" : "Keep it as an app"}</span>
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
            <span className="row-main">
              Restart
              <small>and watch the flower grow again</small>
            </span>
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
        <p className="st-foot">DewanshiOS 22.117 · made by {us.from} · for {us.her} only</p>
      </div>
      </div>
      {wide && (
        <main className="st-page" key={side}>
          <div className="st-body">{inside(side)}</div>
        </main>
      )}
      {toast}
    </div>
  );
}
