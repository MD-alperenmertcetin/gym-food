// Alttan açılan pencere. Hareket seçme, bugünkü hareketler ve antrenman düzeltme bunu kullanır.
export function pencereAc(baslik, sinif = '') {
  const d = document.createElement('dialog'), ust = document.createElement('div'), h = document.createElement('h2'), x = document.createElement('button'), govde = document.createElement('div');
  d.className = `pencere ${sinif}`; h.textContent = baslik; x.type = 'button'; x.className = 'pencere-kapat'; x.textContent = 'Kapat'; x.onclick = () => d.close(); govde.className = 'pencere-ic'; ust.className = 'pencere-ust';
  ust.append(h, x); d.append(ust, govde); d.tabIndex = -1;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d && e.clientY < d.getBoundingClientRect().top) d.close(); }); // karartılmış alan
  document.body.append(d); d.showModal(); d.focus();
  return { d, govde, kapat: () => d.close() };
}
export const pencereKapat = () => { const p = [...document.querySelectorAll('dialog.pencere[open]')].at(-1); p?.close(); return Boolean(p); };
