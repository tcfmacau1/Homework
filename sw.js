const VERSION = "gongke-2026-12-11-backup-offline-v2";
const scope = self.registration.scope;
const versionURL = new URL("version.json", scope).href;
const pages = ["", "homework", "exams", "activities", "review", "settings"];
const core = [
  ...pages.map(page => (page ? page + "/" : "./") + "index.html"),
  "version.json", "manifest.webmanifest", "favicon.svg?v=4",
  "icon-180.png", "icon-192.png?v=4", "icon-512.png?v=4", "icon-192.png", "icon-512.png",
  "__grok/icon-180.png", "__grok/manifest.webmanifest",
  // All application modules, including lazy routes, must be available on first install.
  "assets/backup-offline-v2/activities-D43rr0IC.js",
  "assets/backup-offline-v2/activity-form-D1iTmMED.js",
  "assets/backup-offline-v2/bell-DpyNGX5P.js",
  "assets/backup-offline-v2/card-D3XCYoqu.js",
  "assets/backup-offline-v2/checkbox-Brf7LFJS.js",
  "assets/backup-offline-v2/child-avatar-CkEe_5XU.js",
  "assets/backup-offline-v2/exams-YlVbbv7h.js",
  "assets/backup-offline-v2/homework-BHg5M9gp.js",
  "assets/backup-offline-v2/homework-form-BwMHcRGv.js",
  "assets/backup-offline-v2/index-BDLlaP6O.js",
  "assets/backup-offline-v2/label-CTxwEhNE.js",
  "assets/backup-offline-v2/review-C_9wr7uF.js",
  "assets/backup-offline-v2/routes-BTINDMeF.js",
  "assets/backup-offline-v2/score-fields-Cj6fw0R3.js",
  "assets/backup-offline-v2/selectors-soIc8hMW.js",
  "assets/backup-offline-v2/settings-BQUhtggt.js",
  "assets/backup-offline-v2/sticky-toolbar-YvfQyMNS.js",
  "assets/backup-offline-v2/styles-C0Zl35v9.css",
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // addAll is atomic. A failed download leaves the previous worker in service.
    await cache.addAll(core.map(path => new Request(new URL(path, scope), {cache: "reload"})));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter(key => key !== VERSION && /^gongke-\d{4}-\d{2}-\d{2}(?:T|[-])/.test(key));
    await Promise.all(obsolete.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "skip-waiting") event.waitUntil(self.skipWaiting());
});

async function readVersion(cache) {
  try {
    const response = await fetch(versionURL, {cache: "no-store"});
    if (response.ok && typeof (await response.clone().json()).id === "string") {
      await cache.put(versionURL, response.clone());
      return response;
    }
  } catch { /* Use the last verified version when offline. */ }
  return (await cache.match(versionURL)) || Response.error();
}

async function navigate(request, url, cache) {
  const relative = url.pathname.slice(new URL(scope).pathname.length);
  const page = relative.replace(/(?:^|\/)index\.html$/, "").replace(/\/$/, "");
  const key = pages.includes(page)
    ? new URL((page ? page + "/" : "") + "index.html", scope).href
    : url.href;
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  } catch {
    return (await cache.match(key)) || (await cache.match(new URL("index.html", scope))) || Response.error();
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (url.origin + url.pathname === versionURL) return readVersion(cache);
    if (request.mode === "navigate") return navigate(request, url, cache);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});
