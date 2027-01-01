// 页面：先联网拿最新版，3 秒拿不到就用上次存下的；其他文件：存过就直接用。
const C = "qbank-v2", CORE = ["./", "app.webmanifest", "icon-180.png", "icon-192.png", "lib/v3/pdf.min.js", "lib/v3/pdf.worker.min.js", "lib/v3/pdf-lib.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js", "lib/cmaps.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("qbank-") && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/learn/")) return;   // 声音包由 Learn 自己存
  e.respondWith((async () => {
    if (u.pathname.endsWith("/snd.bin")) return fetch(r);
    const c = await caches.open(C);
    if (r.mode === "navigate") {
      const net = fetch("./", { cache: "no-cache" }).then(async x => { if (!x.ok) throw new Error(x.status); await c.put("./", x.clone()); return x });
      const old = await c.match("./");
      if (!old) return net;
      e.waitUntil(net.catch(() => {}));
      return Promise.race([net.catch(() => old), new Promise(k => setTimeout(() => k(old), 3000))]);
    }
    const hit = await c.match(r, { ignoreSearch: true });
    if (hit) return hit;
    const x = await fetch(r);
    if (x.ok && x.status === 200) e.waitUntil(c.put(r, x.clone()));
    return x;
  })());
});
