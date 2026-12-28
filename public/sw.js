// Keeps the app opening instantly (and offline), and shows notifications.
const CACHE = "app-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") {
    // Newest version when online, last good one when not.
    e.respondWith(
      fetch(e.request).then((r) => {
        if (r.ok && url.pathname === "/") { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put("/", copy))); }
        return r;
      }).catch(() => caches.match("/")),
    );
  } else if (url.pathname.startsWith("/_next/static/")) {
    // These file names change whenever their contents do, so a saved copy is always right.
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return r;
    })));
  }
});

self.addEventListener("push", (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.title || "Bloom Society", {
    body: d.body, tag: d.tag, renotify: Boolean(d.tag), icon: "/icon-192.png", badge: "/badge.png", data: { url: d.url || "/" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data.url;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list[0];
    if (!open) return clients.openWindow(url);
    open.postMessage({ open: url });
    return open.focus();
  }));
});
