// オフラインでも開けるように、アプリのファイルを端末に置いておく。
// 開くときはいつも端末のファイルを使う（速い）。新しい版は裏で取ってきて、次に開いたときから使う。
// ファイルを変えて公開するときは、VERSION を必ず変える（変えないと、スマホやPCに届かない）。

const VERSION = "2026-12-22-5";
const CACHE = `study-app-${VERSION}`;
/** 問題データのファイル。試験を足すときは、ここと index.html に書く */
const DATA = ["R07F", "R07S", "R06F", "R06S", "R05F", "R05S", "R04F", "R04S", "R03F", "R03S", "R02F", "R01F"].map(e => `js/data/${e}.js`);

// 図の画像の一覧は、問題データから作る
importScripts("js/questions.js", ...DATA);
const FIGURES = QUESTIONS.filter((q) => q.hasFigure || q.choicesHaveFigure).map(figurePath);

const FILES = [
  "./", "index.html", "style.css",
  "js/questions.js", ...DATA, "js/logic.js", "js/transfer.js", "js/app.js", "js/qrcode.js",
  "manifest.webmanifest", "img/icon-192.png", "img/icon-512.png",
  ...FIGURES,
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
