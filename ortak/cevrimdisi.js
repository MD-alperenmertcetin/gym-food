// Uygulamayı çevrimdışı açılır hâle getirir. Geliştirirken eski dosya göstermesin diye yerelde kapalıdır.
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch((e) => console.error(e));
}
