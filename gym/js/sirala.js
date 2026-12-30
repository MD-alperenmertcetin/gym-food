// Listeyi ≡ tutamacından sürükleyerek sıralama ve aynı bölgenin hareketlerini yan yana getirme
import { kasBilgisi } from './hareketler.js';

export function tutamac(ad) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tutamac'; b.setAttribute('aria-label', `${ad}: basılı tutup sürükle, ya da yukarı aşağı oklarla taşı`);
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>'; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }); return b;
}
/* liste: satırları doğrudan içeren öğe; her satırda bir .tutamac bulunur. bitti(eski, yeni) bırakınca çağrılır.
   kayan: kenara gelince kaydırılacak öğe.
   Satır ancak TUT kadar basılı tutulunca kalkar. Parmak daha önce oynarsa sayfa kaydırılıyordur, sıra değişmez. */
const TUT = 380, OYNAMA = 8;
export function siralanabilir(liste, bitti, kayan = document.scrollingElement) {
  let tasiniyor = false; // satır kalktıktan sonra sayfa parmakla kaymasın
  liste.addEventListener('touchmove', (e) => { if (tasiniyor && e.cancelable) e.preventDefault(); }, { passive: false });
  liste.addEventListener('contextmenu', (e) => { if (e.target.closest('.tutamac')) e.preventDefault(); });
  const satirlar = () => [...liste.children].filter(s => s.querySelector('.tutamac'));
  liste.addEventListener('keydown', (e) => { if (!e.target.closest('.tutamac') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const l = satirlar(), i = l.findIndex(s => s.contains(e.target)), k = i + (e.key === 'ArrowUp' ? -1 : 1); if (l[k]) bitti(i, k); });
  liste.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.tutamac'); if (!t || tasiniyor || !e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
    const satir = satirlar().find(s => s.contains(t)), olaylar = [['pointermove', bak], ['pointerup', birak], ['pointercancel', birak]]; let sonY = e.clientY; satir.classList.add('tutuluyor');
    const saat = setTimeout(() => { birak(); kaldir(e, t, sonY); }, TUT);
    function bak(m) { if (m.pointerId !== e.pointerId) return; sonY = m.clientY; if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > OYNAMA) birak(); }
    function birak() { clearTimeout(saat); satir.classList.remove('tutuluyor'); olaylar.forEach(([ad, f]) => window.removeEventListener(ad, f)); }
    olaylar.forEach(([ad, f]) => window.addEventListener(ad, f));
  });
  function kaldir(e, t, basY) {
    const l = satirlar(), eski = l.findIndex(s => s.contains(t)), satir = l[eski], kutu = l.map(s => { const r = s.getBoundingClientRect(); return { orta: r.top + r.height / 2, boy: r.height }; }), aralik = l[1] ? l[1].getBoundingClientRect().top - l[0].getBoundingClientRect().bottom : 0, y0 = basY, kay0 = kayan.scrollTop, adim = kutu[eski].boy + aralik, enAlt = Math.max(0, kayan.scrollHeight - kayan.clientHeight), ilkUst = kutu[0].orta - kutu[0].boy / 2, sonAlt = kutu.at(-1).orta + kutu.at(-1).boy / 2;
    let yeni = eski, y = y0, kare = 0; try { t.setPointerCapture(e.pointerId); } catch { return; } tasiniyor = true; satir.classList.add('suruklenen'); liste.classList.add('siralaniyor'); navigator.vibrate?.(25);
    const yerlestir = () => {
      const ust = kutu[eski].orta - kutu[eski].boy / 2, fark = Math.min(sonAlt - ust - kutu[eski].boy + 12, Math.max(ilkUst - ust - 12, y - y0 + kayan.scrollTop - kay0)), orta = kutu[eski].orta + fark; satir.style.transform = `translateY(${fark}px) scale(1.02)`;
      yeni = eski; kutu.forEach((k, i) => { if (i < eski && orta < k.orta) yeni = Math.min(yeni, i); if (i > eski && orta > k.orta) yeni = Math.max(yeni, i); });
      l.forEach((s, i) => { if (i !== eski) s.style.transform = i > eski && i <= yeni ? `translateY(${-adim}px)` : i < eski && i >= yeni ? `translateY(${adim}px)` : ''; });
    };
    const dongu = () => { const r = kayan === document.scrollingElement ? { top: 0, bottom: innerHeight } : kayan.getBoundingClientRect(), hiz = y < r.top + 70 ? -8 : y > r.bottom - 110 ? 8 : 0; if (hiz) { kayan.scrollTop = Math.min(enAlt, kayan.scrollTop + hiz); // taşınan satır sayfayı uzatır, asıl sonu geçme
      yerlestir(); } kare = requestAnimationFrame(dongu); };
    const oyna = (m) => { if (m.pointerId === e.pointerId) { y = m.clientY; yerlestir(); } };
    const son = (m) => {
      if (m.pointerId !== e.pointerId) return; tasiniyor = false; cancelAnimationFrame(kare); for (const [ad, f] of [['pointermove', oyna], ['pointerup', son], ['pointercancel', son]]) t.removeEventListener(ad, f);
      satir.classList.remove('suruklenen'); liste.classList.remove('siralaniyor'); l.forEach(s => { s.style.transform = ''; }); if (m.type === 'pointerup' && yeni !== eski) bitti(eski, yeni);
    };
    t.addEventListener('pointermove', oyna); t.addEventListener('pointerup', son); t.addEventListener('pointercancel', son); yerlestir(); kare = requestAnimationFrame(dongu);
  }
}
/* Bir hareketi taşır. Süper set bağı yan yanalığa bağlıdır: taşınanın eski bağları ve araya girdiği bağ kopar. */
export function tasi(l, eski, yeni) {
  const ust = Math.min(eski, yeni); // yalnız iki eş kendi arasında yer değiştirirse süper set sürer
  if (Math.abs(eski - yeni) === 1 && l[ust].superset && !l[ust - 1]?.superset && !l[ust + 1].superset) { [l[ust], l[ust + 1]] = [l[ust + 1], l[ust]]; l[ust].superset = true; l[ust + 1].superset = false; return l; }
  if (l[eski - 1]) l[eski - 1].superset = false; const [h] = l.splice(eski, 1); h.superset = false; l.splice(yeni, 0, h); if (l[yeni - 1]) l[yeni - 1].superset = false; if (l.length) l.at(-1).superset = false; return l;
}

// Süper set bağını gösteren sınıflar: sonrakine bağlıysa bagli, öncekine bağlıysa bagli-alt
export const bagSinifi = (l, i) => `${l[i].superset && l[i + 1] ? ' bagli' : ''}${l[i - 1]?.superset ? ' bagli-alt' : ''}`;

/* ---------- Bölgeye göre ---------- */
const BOLGE = { gogus: 'gogus', sirt: 'sirt', omuz: 'omuz', biceps: 'kol', triceps: 'kol', onkol: 'kol', quad: 'bacak', hamstring: 'bacak', kalca: 'bacak', baldir: 'bacak', karin: 'karin' };
// İlk hangi bölge başlıyorsa o başta kalır, karın sona gider. Süper set olanlar birbirinden ayrılmaz.
export function bolgeyeGore(l) {
  const grup = []; let zincir = [];
  l.forEach((ex, i) => { zincir.push(ex); if (ex.superset && i < l.length - 1) return; const b = BOLGE[kasBilgisi(zincir[0]).muscleKey] || 'diger', g = grup.find(x => x.b === b); if (g) g.l.push(...zincir); else grup.push({ b, l: [...zincir] }); zincir = []; });
  return [...grup.filter(g => g.b !== 'karin'), ...grup.filter(g => g.b === 'karin')].flatMap(g => g.l);
}
export const bolgeliMi = (l) => bolgeyeGore(l).every((x, i) => x === l[i]);
