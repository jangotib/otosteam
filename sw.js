const prefix = "otosteam-" + self.registration.scope + "-",
  version = prefix + "3.2.0";
const paths = [
  "./",
  "index.html",
  "style.css",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "a.woff2",
  "b.woff2",
  ...[0, 1, 2, 3, 4].map((i) => i + ".webp"),
  ...[
    "app",
    "config",
    "core",
    "lucide",
    "print",
    "qrcode",
    "staf",
    "v3",
    "start",
  ].map((x) => "js/" + x + ".js"),
].map((x) => new URL(x, self.registration.scope).href);
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(paths))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET" && paths.includes(e.request.url.split("#")[0]))
    e.respondWith(
      caches
        .open(version)
        .then((c) => c.match(e.request.url.split("#")[0]))
        .then((x) => x || fetch(e.request)),
    );
});
