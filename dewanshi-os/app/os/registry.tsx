"use client";

import { useEffect, useState } from "react";
import type { AppId, Params } from "./store";
import { load } from "../lib/store";
import { openWhen } from "../content";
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

export type AppProps = { id: AppId; params?: Params; visible: boolean; nonce: number };

type Def = {
  name: string;
  C: React.ComponentType<AppProps>;
  /** window size on a computer */
  w: number;
  h: number;
  /** status bar text on a phone: "light" for apps that are dark at the top */
  tone?: "light";
};

export const APPS: Record<AppId, Def> = {
  messages: { name: "Messages", C: Messages, w: 440, h: 680 },
  photos: { name: "Photos", C: Photos, w: 940, h: 660 },
  camera: { name: "Camera", C: Camera, w: 820, h: 640, tone: "light" },
  music: { name: "Music", C: Music, w: 420, h: 700, tone: "light" },
  translate: { name: "Translate", C: Translate, w: 480, h: 700 },
  notes: { name: "Notes", C: Notes, w: 860, h: 620 },
  mail: { name: "Mail", C: Mail, w: 880, h: 620 },
  wallet: { name: "Wallet", C: Wallet, w: 440, h: 700, tone: "light" },
  games: { name: "Games", C: Games, w: 560, h: 700 },
  health: { name: "Health", C: Health, w: 460, h: 700 },
  weather: { name: "Weather", C: Weather, w: 440, h: 700, tone: "light" },
  flowers: { name: "Flowers", C: Flowers, w: 600, h: 700 },
  settings: { name: "Settings", C: Settings, w: 680, h: 620 },
  update: { name: "Software Update", C: Update, w: 480, h: 640 },
  trash: { name: "Trash", C: Trash, w: 420, h: 380 },
};

/** the home screen on a phone, the dock on a phone, and the dock on a computer */
export const GRID: AppId[] = ["translate", "notes", "mail", "wallet", "games", "health", "weather", "flowers"];
export const PHONE_DOCK: AppId[] = ["messages", "photos", "camera", "music", "settings"];
export const DESK_DOCK: AppId[] = ["messages", "photos", "camera", "music", "translate", "notes", "mail", "wallet", "games", "health", "weather", "flowers", "settings"];

export { BADGES, bumpBadges } from "./badges";

export function useBadges(update: "none" | "available" | "installed") {
  const read = () => ({
    messages: load<boolean>("dos-chat-seen", false) ? 0 : 1,
    mail: Math.max(0, openWhen.length - load<number[]>("dos-mail-read", []).length),
    settings: update === "available" ? 1 : 0,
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
