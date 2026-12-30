// Antrenman sonu: köpek, dört sayı, çalışan kaslar, Food'a köprü, paylaşım
import { S } from './durum.js';
import { renderView } from './gezinti.js';
import { calismaSeti, rowMetrics } from './istatistik.js';
import { kasAdlari, kasModeli, kasSetleri, oranla } from './kasmodeli.js';
import { ozetKopegi } from './kopek.js';
import { escapeHtml, showAppToast } from './ortak.js';
import { kartiPaylas, paylasimKarti } from './paylasimkarti.js';
import { foodBugun, gunZamani } from '../../ortak/kopru.js';

const tr = (n, k = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: k });
const oge = (ad, sinif, html = '') => { const e = document.createElement(ad); e.className = sinif; e.innerHTML = html; return e; };

// Açık özet varsa kapatır; geri tuşu da bunu kullanır
export function ozetiKapat() {
  const e = document.getElementById('workout-summary-screen'); if (!e) return false;
  e.remove(); document.getElementById('app-screen').style.display = 'block'; return true;
}
export function showWorkoutCompletionSummary(entry, rekor, an = Date.now()) { // an: antrenmanın bittiği an, yarım kalan sonradan kaydedilmiş olabilir
  const bugunku = gunZamani(an).toDateString() === gunZamani().toDateString();
  const e = oge('section', 'ozet'), dk = Math.max(1, Math.round(entry.duration.split(':').map(Number).reduce((n, x) => n * 60 + x, 0) / 60)), set = entry.exercises.reduce((n, x) => n + calismaSeti(x), 0), ton = entry.totalVolume / 1000;
  const rekorlar = entry.exercises.filter(x => x.isPR).map(x => `${x.name} ${tr(x.weight, 2)} kg`), sayilar = [['dakika', tr(dk)], ['set', tr(set)], ton ? ['ton', tr(ton, 1)] : ['hareket', tr(entry.exercises.length)], ['rekor', tr(rekor)]];
  e.id = 'workout-summary-screen'; e.append(oge('div', 'ozet-ust', `<small>${gunZamani(an).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${escapeHtml(entry.dayLabel)} tamam</h1>`));
  const kopek = ozetKopegi(entry, rekor); if (kopek) e.append(kopek);
  e.append(oge('div', 'ozet-sayilar', sayilar.map(([ad, d]) => `<div><b>${d}</b><span>${ad}</span></div>`).join('')));
  // Aynı günün önceki antrenmanıyla kıyas; yalnız artış söylenir
  const once = S.gecmis.find(r => r.workout_data !== entry && !r.workout_data.hafif && r.workout_data.dayLabel === entry.dayLabel), fark = once ? entry.totalVolume - rowMetrics(once).volume : 0;
  if (fark > 50) e.append(oge('p', 'ozet-kiyas', `Geçen ${escapeHtml(entry.dayLabel)} antrenmanından <b>${tr(Math.round(fark))} kg</b> fazla kaldırdın.`));
  const kas = kasSetleri(entry.exercises, calismaSeti);
  if (Object.keys(kas).length) { const k = oge('section', 'kas-karti', `<h3>${bugunku ? 'Bugün bunlar' : 'Bunlar'} çalıştı</h3>`); k.append(kasModeli(oranla(kas)), oge('p', 'not', `En çok ${kasAdlari(kas)}`)); e.append(k); }
  const f = bugunku && foodBugun(), kalan = f ? f.proteinHedef - f.protein : 0;
  if (kalan > 5) e.append(oge('a', 'ozet-food', `<img src="../food/gorsel/i-tavuk.webp" alt=""><span><b>Sıra yemekte</b>Bugünkü proteine ${tr(Math.round(kalan))} gram kaldı</span>`)), e.lastElementChild.href = '../food/';
  const l = oge('section', 'ozet-liste', `<h3>Yaptıkların</h3><ul>${entry.exercises.map(x => `<li><b>${escapeHtml(x.name)}</b>${x.isPR ? '<em>rekor</em>' : ''}<span>${x.setDetails.filter(s => s.type !== 'W').map(s => `${tr(s.w, 2)}×${s.r}`).join(', ')}</span></li>`).join('')}</ul>${entry.note ? `<p>${escapeHtml(entry.note)}</p>` : ''}`), alt = oge('div', 'ozet-alt', '<button type="button" class="bugun-ikinci" id="ozet-paylas" disabled>Paylaş</button><button type="button" class="bugun-basla" id="tf-summary-return">Tamam</button>'); e.append(l, alt);
  document.getElementById('workout-summary-screen')?.remove(); document.getElementById('app-screen').style.display = 'none'; document.body.append(e); window.scrollTo(0, 0);
  e.querySelector('#tf-summary-return').onclick = () => { ozetiKapat(); renderView(); window.scrollTo(0, 0); };
  // Görsel önceden hazırlanır: iPhone paylaşım menüsünü ancak dokunuşun hemen ardından açar
  const p = e.querySelector('#ozet-paylas'); paylasimKarti(entry, sayilar, rekorlar, an).then(d => { if (!d) return p.remove(); p.disabled = false; p.onclick = async () => { if (await kartiPaylas(d) === 'indirildi') showAppToast('Görsel indirildi.'); }; }, (h) => { console.error(h); p.remove(); });
}
