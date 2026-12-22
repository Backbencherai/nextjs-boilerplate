// Lets the site be put on the home screen like a real app: it gets a name, an icon and opens
// without the browser around it. Built in the page so it also works from the single file.

import { assetNow } from "./asset";

type Ask = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let ask: Ask | null = null;
const subs = new Set<() => void>();

export const installed = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
export const canAsk = () => ask !== null;
export const onInstall = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const isApple = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1));

const png = (u: string) => {
  const a = assetNow(u);
  return a.startsWith("data:") ? a : new URL(a, location.href).href;
};

let done = false;
export async function setupInstall() {
  if (done || typeof window === "undefined" || !location.protocol.startsWith("http")) return;
  done = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    ask = e as Ask;
    subs.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    ask = null;
    subs.forEach((f) => f());
  });
  await (window as unknown as { __assetsReady?: Promise<void> }).__assetsReady;
  const here = location.origin + location.pathname;
  const icon = (size: number, purpose: string, file: string) => ({ src: png(file), sizes: `${size}x${size}`, type: "image/png", purpose });
  const manifest = {
    id: here,
    name: "DewanshiOS",
    short_name: "DewanshiOS",
    description: "a whole phone, made for one person",
    start_url: here,
    scope: here,
    display: "standalone",
    orientation: "any",
    background_color: "#0b0408",
    theme_color: "#0b0408",
    icons: [icon(192, "any", "/icons/icon-192.png"), icon(512, "any", "/icons/icon-512.png"), icon(512, "maskable", "/icons/mask-512.png")],
  };
  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }));
  document.head.appendChild(link);
  const apple = document.createElement("link");
  apple.rel = "apple-touch-icon";
  apple.href = png("/icons/icon-192.png");
  document.head.appendChild(apple);
}

export async function install(): Promise<"accepted" | "dismissed" | "none"> {
  if (!ask) return "none";
  const a = ask;
  ask = null;
  await a.prompt();
  const { outcome } = await a.userChoice;
  subs.forEach((f) => f());
  return outcome;
}
