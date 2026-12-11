// このファイルは「サービスワーカー」です。リンク集の画面をiPhoneの中に保存しておき、電波がなくても開けるようにします。
// 毎月リンクを直すので、電波があるときは必ずネットの新しい画面を使い、取れないときだけ保存してある画面を出します。
// 保存するファイルを変えたときは、下の VERSION を上げてください。

const VERSION = '1.0.0';
const CACHE = 'kyushoku-' + VERSION;
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kyushoku-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ネットを先に使い、取れたら保存し直す。取れないときは保存してあるものを出す
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then((c) => c.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })
        .then((hit) => hit || (event.request.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
