// Makes Clarity work offline once it has been opened.
//  - The page: network first, so a new version arrives as soon as you are online,
//    and the saved copy is used when you are not.
//  - Fonts, icons and the drawing editor's files: saved on first use, then served from the copy.
// Your data is never in here: it lives in the browser's own storage.
// BUILD is filled in when the app is built, so every release gets a fresh copy.
const BUILD = "025e043e97";
const CACHE = `clarity-${BUILD}`;
const PRECACHE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("clarity-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The page asks for the new version to take over when you choose "Reload"
self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Only this app's own files. Dev-server backup calls and other sites go straight through.
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/__clarity/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html").then((hit) => hit || caches.match("./")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
