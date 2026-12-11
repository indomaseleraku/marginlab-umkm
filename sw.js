const CACHE_NAME = "sakurapi-os-v4.6";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./app-suite.html",
  "./akses-produk.html",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./css/base.css",
  "./css/components.css",
  "./css/suite.css",
  "./js/data.js",
  "./js/calculator.js",
  "./js/app.js",
  "./js/motion.js",
  "./js/suite-config.js",
  "./js/suite-state.js",
  "./js/suite-views.js",
  "./js/suite-planning.js",
  "./js/suite-auth.js",
  "./js/portal-unlock.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let reqUrl;
  try {
    reqUrl = new URL(req.url);
  } catch {
    return;
  }
  if (reqUrl.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./app-suite.html")))
  );
});
