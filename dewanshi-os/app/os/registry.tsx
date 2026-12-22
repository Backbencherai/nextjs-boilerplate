"use client";

import { useEffect, useState } from "react";
import type { AppId, Params } from "./store";
import { load } from "../lib/store";
import { openWhen, voicemails } from "../content";
import { BADGES } from "./badges";
import Messages from "../apps/Messages";
import Photos from "../apps/Photos";
import Camera from "../apps/Camera";
import Music from "../apps/Music";
import Translate from "../apps/Translate";
import Notes from "../apps/Notes";
import Mail from "../apps/Mail";
import Wallet from "../apps/Wallet";
import Games from "../apps/Games";
import Health from "../apps/Health";
import Weather from "../apps/Weather";
import Flowers from "../apps/Flowers";
import Settings from "../apps/Settings";
import Update from "../apps/Update";
import Trash from "../apps/Trash";
import Story from "../apps/Story";
import Words from "../apps/Words";
import Prints from "../apps/Prints";
import PhoneApp from "../apps/PhoneApp";
import Maker from "../make/Maker";

export type AppProps = { id: AppId; params?: Params; visible: boolean; nonce: number };

type Def = {
  name: string;
  C: React.ComponentType<AppProps>;
  /** window size on a computer */
  w: number;
  h: number;
  /** status bar text on a phone: "light" for apps that are dark at the top */
  tone?: "light";
  /** fills the whole screen on a computer, like a film */
  full?: boolean;
};

export const APPS: Record<AppId, Def> = {
  messages: { name: "Messages", C: Messages, w: 860, h: 660 },
  photos: { name: "Photos", C: Photos, w: 940, h: 660 },
  camera: { name: "Camera", C: Camera, w: 820, h: 640, tone: "light" },
  music: { name: "Music", C: Music, w: 880, h: 560, tone: "light" },
  translate: { name: "Translate", C: Translate, w: 900, h: 640 },
  notes: { name: "Notes", C: Notes, w: 880, h: 712 },
  mail: { name: "Mail", C: Mail, w: 880, h: 620 },
  wallet: { name: "Wallet", C: Wallet, w: 900, h: 690, tone: "light" },
  games: { name: "Games", C: Games, w: 900, h: 560 },
  health: { name: "Health", C: Health, w: 900, h: 690 },
  weather: { name: "Weather", C: Weather, w: 920, h: 700, tone: "light" },
  flowers: { name: "Flowers", C: Flowers, w: 880, h: 680 },
  settings: { name: "Settings", C: Settings, w: 860, h: 640 },
  update: { name: "Software Update", C: Update, w: 800, h: 560 },
  trash: { name: "Trash", C: Trash, w: 420, h: 380 },
  story: { name: "Our Story", C: Story, w: 1200, h: 780, tone: "light", full: true },
  words: { name: "22,000", C: Words, w: 860, h: 720, tone: "light" },
  prints: { name: "Print Shop", C: Prints, w: 860, h: 680 },
  phone: { name: "Phone", C: PhoneApp, w: 820, h: 600 },
  maker: { name: "Make one", C: Maker, w: 1000, h: 700 },
};

/** the home screen on a phone, the dock on a phone, and the dock on a computer */
export const GRID: AppId[] = ["story", "words", "prints", "phone", "translate", "notes", "mail", "wallet", "games", "health", "weather", "flowers"];
export const PHONE_DOCK: AppId[] = ["messages", "photos", "camera", "music", "settings"];
export const DESK_DOCK: AppId[] = ["story", "words", "messages", "phone", "photos", "camera", "prints", "music", "translate", "notes", "mail", "wallet", "games", "health", "weather", "flowers", "settings"];

export { BADGES, bumpBadges } from "./badges";

export function useBadges(update: "none" | "available" | "installed") {
  const read = () => ({
    messages: load<boolean>("dos-chat-seen", false) ? 0 : 1,
    mail: Math.max(0, openWhen.length - load<number[]>("dos-mail-read", []).length),
    settings: update === "available" ? 1 : 0,
    phone: Math.max(0, voicemails.length - load<number[]>("dos-vm", []).length),
  });
  const [b, setB] = useState<Partial<Record<AppId, number>>>({});
  useEffect(() => {
    setB(read());
    const on = () => setB(read());
    window.addEventListener(BADGES, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(BADGES, on);
      window.removeEventListener("storage", on);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update]);
  return b;
}
