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
  e.respondWith(caches.open(DEPO).then(async (c) => {
    const var_ = await c.match(e.request, { ignoreSearch: true }); if (var_) return var_;
    const r = await fetch(e.request); if (r.ok && r.status === 200 && new URL(e.request.url).pathname.includes('/gym/gorsel/')) c.put(e.request, r.clone()).catch(() => {}); // köpek pozları görüldükçe saklanır
    return r;
  }));
});
// Sürü bildirimi. Aynı etiketli olan öncekinin yerine geçer, telefon bildirimle dolmaz.
self.addEventListener('push', (e) => {
  let y = {}; try { y = e.data.json(); } catch { /* boş bildirim de gösterilmek zorunda */ }
  e.waitUntil(self.registration.showNotification(y.baslik || 'Sürü', { body: y.metin || '', tag: y.etiket || 'suru', renotify: Boolean(y.etiket), icon: 'ortak/ikon-192.png', badge: 'ortak/ikon-192.png', data: { ac: 'suru/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const hedef = new URL(e.notification.data?.ac || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const p = l.find((x) => x.url.startsWith(hedef)); return p ? p.focus() : self.clients.openWindow(hedef); }));
});
