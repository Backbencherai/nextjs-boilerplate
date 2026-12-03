/* Sky for Two (and Bhavan's Multiplayer) service worker: installable + offline. */
const VERSION = "sky2-v1";
const CORE = ["/", "/fly/", "/nation/", "/city/", "/world/", "/install/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];
// the flight game's heavy files, fetched in the background after install so the second launch is instant
const WARM = ["/models/sf/piper.glb", "/models/sf/cessna.glb", "/models/sf/pine.glb", "/models/sf/palm.glb", "/tex/fly/grass_diff.webp", "/tex/fly/grass_nor.webp", "/tex/fly/sand_diff.webp", "/tex/fly/sand_nor.webp", "/tex/fly/rock_diff.webp", "/tex/fly/rock_nor.webp", "/tex/fly/snow_diff.webp", "/tex/fly/snow_nor.webp", "/tex/fly/forest_diff.webp", "/tex/fly/forest_nor.webp"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE).catch(() => {}).then(() => { for (const u of WARM) c.add(u).catch(() => {}); })).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  const asset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/models/") || url.pathname.startsWith("/hdri/") || url.pathname.startsWith("/tex/") || /\.(png|svg|ico|woff2?)$/.test(url.pathname);
  if (asset) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return res; })));
    return;
  }
  e.respondWith(fetch(req).then((res) => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true }).then((h) => h || caches.match("/"))));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { for (const c of l) if ("focus" in c) return c.focus(); return self.clients.openWindow("/"); }));
});
