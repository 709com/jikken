// このファイルは、引っ越しの後片づけです。「文京区民専用アプリ」は app.bunkyo-kosodate.net へ移りました。
// 前の住所で端末に保存していたファイルを消し、この仕組み自身も外して、開いている画面を新しい住所へ送ります。
// 外部へは何も送りません。
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bunkyo-')).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((list) => Promise.all(list.map((c) => c.navigate('https://app.bunkyo-kosodate.net/').catch(() => {}))))
  );
});
