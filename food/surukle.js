// Basılı tutma ve basılı tutup sürükleme. Izgarada da tek sütunlu listede de çalışır.
import { kaydirmaBirak } from './kaydir.js';

const TUT = 380, OYNAMA = 8;
// Basılı tuttuktan sonra parmak kalkınca oluşan dokunuş, düğmeyi ayrıca çalıştırmasın
function tiklamaYut() {
  const yut = (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, son = () => { window.removeEventListener('pointerup', son, true); window.removeEventListener('pointercancel', son, true); setTimeout(() => window.removeEventListener('click', yut, true), 350); };
  window.addEventListener('click', yut, true); window.addEventListener('pointerup', son, true); window.addEventListener('pointercancel', son, true);
}
export function basiliTut(kap, secici, fn) {
  kap.addEventListener('contextmenu', (e) => { if (e.target.closest(secici)) e.preventDefault(); });
  kap.addEventListener('pointerdown', (e) => {
    const oge = e.target.closest(secici); if (!oge || !kap.contains(oge) || !e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
    const bak = (m) => { if (m.pointerId === e.pointerId && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > OYNAMA) birak(); }, olaylar = [['pointermove', bak], ['pointerup', () => birak()], ['pointercancel', () => birak()]];
    const saat = setTimeout(() => { birak(); if (!oge.isConnected) return; tiklamaYut(); kaydirmaBirak(); navigator.vibrate?.(25); fn(oge, e); }, TUT);
    function birak() { clearTimeout(saat); olaylar.forEach(([ad, f]) => window.removeEventListener(ad, f)); }
    olaylar.forEach(([ad, f]) => window.addEventListener(ad, f));
  });
}
/* kap: öğeleri doğrudan içerir. secici: taşınan öğe. tutamac: verilirse yalnız oradan tutulur. bitti(eski, yeni) */
export function siralanabilir(kap, secici, bitti, tutamac = secici) {
  let tasiniyor = false; const ogeler = () => [...kap.children].filter((x) => x.matches(secici)), kayan = document.scrollingElement;
  kap.addEventListener('touchmove', (e) => { if (tasiniyor && e.cancelable) e.preventDefault(); }, { passive: false });
  kap.addEventListener('keydown', (e) => { const yon = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!yon || !e.target.closest(tutamac)) return; const l = ogeler(), i = l.findIndex((x) => x.contains(e.target)); if (i < 0 || !l[i + yon]) return; e.preventDefault(); bitti(i, i + yon); });
  basiliTut(kap, tutamac, (t, e) => {
    const l = ogeler(), eski = l.findIndex((x) => x.contains(t)); if (tasiniyor || eski < 0) return;
    const oge = l[eski], yer = l.map((x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, ox: r.left + r.width / 2, oy: r.top + r.height / 2 }; }), kay0 = kayan.scrollTop; let yeni = eski, px = e.clientX, py = e.clientY, kare = 0;
    tasiniyor = true; kap.classList.add('siralaniyor'); oge.classList.add('suruklenen');
    const yerlestir = () => {
      const dx = px - e.clientX, dy = py - e.clientY + kayan.scrollTop - kay0, cx = yer[eski].ox + dx, cy = yer[eski].oy + dy; oge.style.transform = `translate(${dx}px,${dy}px) scale(1.05)`;
      yeni = yer.reduce((iyi, r, i) => (Math.hypot(r.ox - cx, r.oy - cy) < Math.hypot(yer[iyi].ox - cx, yer[iyi].oy - cy) ? i : iyi), eski);
      l.forEach((x, i) => { if (i === eski) return; const h = i > eski && i <= yeni ? i - 1 : i < eski && i >= yeni ? i + 1 : i; x.style.transform = h === i ? '' : `translate(${yer[h].x - yer[i].x}px,${yer[h].y - yer[i].y}px)`; });
    };
    const dongu = () => { const hiz = py < 90 && py < e.clientY - 12 ? -7 : py > innerHeight - 130 && py > e.clientY + 12 ? 7 : 0; // yalnız parmak kenara doğru gidince kayar
      if (hiz) { kayan.scrollTop += hiz; yerlestir(); } kare = requestAnimationFrame(dongu); };
    const oyna = (m) => { if (m.pointerId === e.pointerId) { px = m.clientX; py = m.clientY; yerlestir(); } };
    const son = (m) => {
      if (m.pointerId !== e.pointerId) return; tasiniyor = false; cancelAnimationFrame(kare); for (const [ad, f] of [['pointermove', oyna], ['pointerup', son], ['pointercancel', son]]) window.removeEventListener(ad, f);
      kap.classList.remove('siralaniyor'); oge.classList.remove('suruklenen'); l.forEach((x) => { x.style.transform = ''; }); if (m.type === 'pointerup' && yeni !== eski) bitti(eski, yeni);
    };
    for (const [ad, f] of [['pointermove', oyna], ['pointerup', son], ['pointercancel', son]]) window.addEventListener(ad, f); yerlestir(); kare = requestAnimationFrame(dongu);
  });
}
