/* Bu dosyayı elle değiştirme: araclar/surum.mjs üretir, kaynağı araclar/sw-kaynak.js.
   Dosyalar önce telefondaki kopyadan açılır, salonda çekmeyen internet uygulamayı bekletmez.
   Yeni sürüm arkada iner ve bir sonraki sayfa geçişinde devreye girer. */
const DEPO = 'gym-food-__SURUM__';
const DOSYALAR = __DOSYALAR__;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(DEPO).then((c) => c.addAll(DOSYALAR.map((x) => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Yalnız kendi eski kopyalarını siler; aynı adresteki başka uygulamalara dokunmaz
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('gym-food-') && x !== DEPO).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(DEPO).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
