// Servis çalışanı: uygulamanın yüklenebilmesini ve internetsiz açılabilmesini sağlar.
// Yapay zeka modelinin kendisi WebLLM tarafından ayrıca saklanır.
const CACHE = "asistanim-v3";
const SHELL = ["./", "index.html", "worker.js", "gizlilik.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
const CDN = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) {
    // Kendi dosyalarımız: önce internet (güncel sürüm), yoksa önbellek
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request).then(r => r || caches.match("./")))
    );
  } else if (CDN.includes(url.hostname)) {
    // Kütüphaneler ve yazı tipleri: sürümleri sabit, önce önbellek
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
        if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return r;
      }))
    );
  }
  // Model dosyaları (huggingface vb.) WebLLM'in kendi önbelleğinde; burada dokunulmaz.
});
