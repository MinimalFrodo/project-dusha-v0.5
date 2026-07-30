const CACHE_VERSION = "soul-alpha-0.5.0";
const SHELL_CACHE = `${CACHE_VERSION}:shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}:runtime`;
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/offline.html",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/art/forest-desktop.webp",
  "/art/forest-mobile.webp",
  "/art/room-desktop.webp",
  "/art/room-mobile.webp",
  "/art/beach-desktop.webp",
  "/art/beach-mobile.webp",
  "/art/cemetery-desktop.webp",
  "/art/cemetery-mobile.webp",
  "/art/ram-forest.png",
  "/art/ram-punk.png",
  "/art/ram-home.png",
  "/art/talk-ram-home.png",
  "/art/talk-ram-punk.png",
  "/art/talk/ram-neutral.png",
  "/art/talk/ram-warm.png",
  "/art/talk/ram-concerned.png",
  "/art/objects/food.svg",
  "/art/objects/wash.svg",
  "/art/objects/sleep.svg",
  "/art/objects/leisure.svg",
  "/art/objects/wardrobe.svg",
  "/art/objects/clean.svg",
  "/art/objects/travel.svg",
  "/audio/music/signal.mp3",
  "/audio/sfx/confirm.mp3",
  "/audio/sfx/joy.mp3",
  "/audio/sfx/tenderness.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("soul-alpha-") &&
                key !== SHELL_CACHE &&
                key !== RUNTIME_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableAsset(request, url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") ||
      ["script", "style", "font", "image", "audio"].includes(
        request.destination
      ))
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function navigationNetworkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (
      (await caches.match(request)) ||
      (await caches.match("/")) ||
      (await caches.match("/offline.html"))
    );
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    request.headers.has("range") ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(navigationNetworkFirst(request));
    return;
  }

  if (isCacheableAsset(request, url)) {
    event.respondWith(cacheFirst(request));
  }
});
