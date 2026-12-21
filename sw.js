// オフラインでも開けるように、アプリのファイルを端末に置いておく。
// 開くときはいつも端末のファイルを使う（速い）。新しい版は裏で取ってきて、次に開いたときから使う。
// ファイルを変えて公開するときは、VERSION を必ず変える（変えないと、スマホやPCに届かない）。

const VERSION = "2026-12-21-1";
const CACHE = `study-app-${VERSION}`;
const FILES = [
  "./", "index.html", "style.css",
  "js/questions.js", "js/logic.js", "js/transfer.js", "js/app.js", "js/qrcode.js",
];

self.addEventListener("install", (event) => {
  // 全部そろったときだけ新しい版にする
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("study-app-") && k !== CACHE).map((k) => caches.delete(k)))));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(event.request, { ignoreSearch: true }))
    .then((hit) => hit || fetch(event.request)));
});
