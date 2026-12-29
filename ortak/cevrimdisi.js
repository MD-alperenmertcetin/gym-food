/* Bütün sayfalarda ortak: internetsiz açılma, yeni sürüm haberi ve kayıtların kalıcı saklanması.
   Geliştirirken eski dosya göstermesin diye çevrimdışı kopya yerelde kapalıdır. */
const sw = navigator.serviceWorker, SAAT = 36e5;
if (sw && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  const eskiVardi = Boolean(sw.controller); // ilk kurulumda haber verilecek bir yenilik yok
  sw.addEventListener('controllerchange', () => { if (eskiVardi) yeniSurumHaberi(); });
  sw.register(new URL('../sw.js', import.meta.url)).then((k) => {
    // Ana ekrandan açılan uygulama günlerce kapanmayabilir; öne gelince saatte bir yenisine bakar
    let son = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - son > SAAT) { son = Date.now(); k.update().catch(() => {}); } });
  }).catch((e) => console.error(e));
}
// Telefonun yeri azalınca kayıtların silinmemesini ister; iPhone ve Chrome soru sormaz
navigator.storage?.persist?.().catch(() => {});

// Yazılan bir şey ya da süren antrenman varken görünmez, işi bitince çıkar
const mesgul = () => Boolean(document.querySelector('dialog[open], .ex-modal.active, #workout-summary-screen, #g-kurulum:not([hidden]), #g-plan:not([hidden])')
  || getComputedStyle(document.getElementById('workout-mode-screen') ?? document.head).display === 'flex' || document.activeElement?.matches('input:not([type=radio]):not([type=checkbox]), textarea, select'));
export function yeniSurumHaberi() {
  if (document.getElementById('yeni-surum')) return;
  const kutu = document.createElement('div'), yazi = document.createElement('b'), yenile = document.createElement('button'), sonra = document.createElement('button'), menu = document.querySelector('#menu, #gym-menu');
  kutu.id = 'yeni-surum'; kutu.setAttribute('role', 'status'); yazi.textContent = 'Yeni sürüm hazır'; yenile.textContent = 'Yenile'; sonra.textContent = 'Sonra';
  kutu.style.cssText = `position:fixed;z-index:50;left:14px;right:14px;bottom:calc(${menu ? 104 : 14}px + env(safe-area-inset-bottom));max-width:452px;margin:auto;align-items:center;gap:8px;padding:8px 8px 8px 18px;border-radius:20px;background:#3B2130;color:#fff;font-size:16px;box-shadow:0 6px 20px rgb(0 0 0/.35)`;
  yazi.style.cssText = 'flex:1;color:#fff';
  for (const [b, zemin, renk] of [[sonra, 'transparent', '#fff'], [yenile, '#FFD35C', '#3B2130']]) { b.type = 'button'; b.style.cssText = `font:inherit;font-weight:700;min-height:44px;padding:0 16px;border:0;border-radius:14px;box-shadow:none;width:auto;background:${zemin};color:${renk}`; }
  const goster = () => { kutu.style.display = mesgul() ? 'none' : 'flex'; }, z = setInterval(goster, 1000);
  yenile.onclick = () => location.reload(); sonra.onclick = () => { clearInterval(z); kutu.remove(); };
  kutu.append(yazi, sonra, yenile); document.body.append(kutu); goster();
}
