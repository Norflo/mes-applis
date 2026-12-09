// v1
// Fiches Laser : garde l'appli en cache pour qu'elle s'ouvre même sans Internet.
// À chaque ouverture, la version en ligne est récupérée en arrière-plan : la correction suivante
// est donc active à l'ouverture d'après. Les fiches patients ne passent jamais par ici
// (elles sont lues et écrites directement dans le dossier du PC).
const CACHE = "fiches-laser";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: "no-cache" }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
