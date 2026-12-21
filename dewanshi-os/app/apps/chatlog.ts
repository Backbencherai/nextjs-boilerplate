import { load, save } from "../lib/store";
import { bumpBadges } from "../os/badges";

/* The conversation with Adarsh, kept on this device. Other apps can add to it too. */
export type Msg = { id: number; from: "him" | "her"; text?: string; photo?: string; link?: string; t: number; heart?: boolean };

export const CHAT = "dos-chat";
export const CHAT_EVENT = "dos:chat";
export const readChat = () => load<Msg[]>(CHAT, []);

let n = 0;
export function pushChat(m: Omit<Msg, "id" | "t">, unread = false) {
  const msg: Msg = { ...m, id: Date.now() * 100 + (n++ % 100), t: Date.now() };
  save(CHAT, [...readChat(), msg].slice(-300));
  if (unread) {
    save("dos-chat-seen", false);
    bumpBadges();
  }
  window.dispatchEvent(new Event(CHAT_EVENT));
  return msg;
}
export function editChat(f: (log: Msg[]) => Msg[]) {
  save(CHAT, f(readChat()));
  window.dispatchEvent(new Event(CHAT_EVENT));
}

/** languages she has said it in (Messages and Translate both stamp this) */
export const SAID = "dos-said";
export const SAID_EVENT = "dos:said";
export function stamp(lang: string) {
  const said = load<string[]>(SAID, []);
  if (said.includes(lang)) return false;
  save(SAID, [...said, lang]);
  window.dispatchEvent(new Event(SAID_EVENT));
  return true;
}
