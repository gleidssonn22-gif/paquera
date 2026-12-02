// Paquera — Service Worker (cache + push)
const CACHE_NAME = "paquera-v3";
const STATIC_ASSETS = ["/", "/index.html", "/entrar.html", "/cadastro.html", "/css/style.css", "/js/app.js", "/manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(STATIC_ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || e.request.url.includes("/api/")) return;
  e.respondWith(
    caches.match(e.request).then((cached) =>
      cached ||
      fetch(e.request).then((r) => {
        if (!r || r.status !== 200) return r;
        const cl = r.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, cl));
        return r;
      }).catch(() => caches.match("/index.html"))
    )
  );
});

// === PUSH ===
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { data = { body: e.data ? e.data.text() : "" }; }
  const title = data.title || "Paquera 💕";
  const body = data.body || "Você tem uma novidade!";
  const url = data.url || "/matches.html";
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.svg",
      badge: "/icon-192.svg",
      vibrate: [80, 40, 80],
      data: { url },
      tag: data.tag || "paquera"
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.includes(location.origin) && "focus" in c) { c.navigate(url); return c.focus(); }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
