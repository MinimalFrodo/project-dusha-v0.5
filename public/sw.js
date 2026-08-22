const CACHE_VERSION = "soul-alpha-0.8.0";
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
  "/art/characters/starlight/talk.webp",
  "/art/characters/thorn/talk.webp",
  "/art/characters/tide/talk.webp",
  "/art/characters/v2/fullbody/core/slim.png",
  "/art/characters/v2/fullbody/core/fit.png",
  "/art/characters/v2/fullbody/core/curvy.png",
  "/art/characters/v2/fullbody/core/soft.png",
  "/art/characters/v2/fullbody/hair/copper_waves.png",
  "/art/characters/v2/fullbody/hair/silver_ponytail.png",
  "/art/characters/v2/fullbody/hair/black_bob.png",
  "/art/characters/v2/fullbody/hair/rose_braid.png",
  "/art/characters/v2/fullbody/hair/chestnut_bun.png",
  "/art/characters/v2/fullbody/fantasy_back/wings-angel.png",
  "/art/characters/v2/fullbody/fantasy_back/wings-demon.png",
  "/art/characters/v2/fullbody/fantasy_back/wings-fairy.png",
  "/art/characters/v2/fullbody/fantasy_back/tail-fluffy.png",
  "/art/characters/v2/fullbody/fantasy_back/tail-demon.png",
  "/art/characters/v2/fullbody/fantasy_back/tail-water.png",
  "/art/characters/v2/fullbody/fantasy_mid/ears-ram.png",
  "/art/characters/v2/fullbody/fantasy_mid/ears-elf.png",
  "/art/characters/v2/fullbody/fantasy_mid/horns-ram.png",
  "/art/characters/v2/fullbody/fantasy_mid/horns-demon.png",
  "/art/characters/v2/fullbody/fantasy_front/halo.png",
  "/art/activities/thoughts/portrait-tension.png",
  "/art/activities/thoughts/cloud-eye.png",
  "/art/activities/thoughts/cloud-knot.png",
  "/art/activities/thoughts/cloud-heart.png",
  "/art/activities/thoughts/cloud-rain.png",
  "/art/activities/thoughts/cloud-lightning.png",
  "/art/activities/thoughts/cloud-figure.png",
  "/art/activities/thoughts/cloud-moon.png",
  "/art/activities/thoughts/cloud-spiral.png",
  "/art/activities/wash/bath-back.png",
  "/art/activities/wash/bathroom.webp",
  "/art/activities/wash/foam-foreground.png",
  "/art/activities/clean/half-kneel.png",
  "/art/activities/clean/stain-splash.png",
  "/art/activities/clean/stain-boot.png",
  "/art/activities/clean/stain-dust.png",
  "/art/activities/clean/stain-dry.png",
  "/art/activities/clean/stain-oil.png",
  "/art/activities/clean/stain-magic.png",
  "/art/activities/clean/stain-foam.png",
  "/art/activities/clean/stain-wipe.png",
  "/art/objects/food.svg",
  "/art/objects/wash.svg",
  "/art/objects/sleep.svg",
  "/art/objects/leisure.svg",
  "/art/objects/wardrobe.svg",
  "/art/objects/clean.svg",
  "/art/objects/travel.svg",
  "/art/minigames/clean/paper.svg",
  "/art/minigames/clean/cup.svg",
  "/art/minigames/clean/sock.svg",
  "/art/minigames/clean/can.svg",
  "/art/minigames/clean/leaves.svg",
  "/art/minigames/clean/dust.svg",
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
