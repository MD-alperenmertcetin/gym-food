// Program ekranındaki "neye dayanıyor" bölümü: haftalık set sayımı, eksik kalan kaslar ve araştırmalar
import { parseSetsTotal } from './antrenman.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getCoachPreferences } from './istatistik.js';
import { kasSetleri, programAnalizi } from './kasmodeli.js';
import { escapeHtml } from './ortak.js';
import { BUYUK_KASLAR, KAYNAKLAR } from './programkur.js';

const tr = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
// Kas için 10 set (ACSM 2026), güç ve form için en az 4 set (Iversen 2021)
export function setYorumu(program, amac) {
  const t = kasSetleri(program.days.flatMap(d => d.exercises || []), ex => parseSetsTotal(ex.sets ?? ex.sr)), esik = amac === 'hypertrophy' ? 10 : 4, az = BUYUK_KASLAR.filter(k => (t[k] || 0) < esik * .9); // 9 ile 10 set arasında fark aranmaz
  const kural = amac === 'hypertrophy' ? 'Kas geliştirmek için haftada kas başına en az 10 set öneriliyor.' : 'Güçlenmek ve formda kalmak için kas başına haftada 4 set alt sınır sayılıyor.';
  if (!az.length) return `${kural} Bu programda büyük kasların hepsi ${amac === 'hypertrophy' ? '10 set civarında ya da üstünde' : 'bunu geçiyor'}.`;
  return `${kural} Altında kalanlar: ${az.map(k => `${MUSCLE_LABELS[k].toLocaleLowerCase('tr')} (${tr(t[k] || 0)})`).join(', ')}. ${program.days.length < 4 && amac === 'hypertrophy' ? 'Bir gün daha gelebilirsen ya da birer set eklersen tamamlanır.' : 'Birer set ekleyerek tamamlayabilirsin.'}`;
}
export function dayanakBolumu(program) {
  const d = document.createElement('details'); d.className = 'acilir dayanak'; d.innerHTML = '<summary>Bu program yeterli mi? Bilim ne diyor?</summary><div></div>';
  d.addEventListener('toggle', () => {
    const ic = d.lastElementChild; if (!d.open || ic.childElementCount) return;
    const ozet = document.createElement('p'), analiz = document.createElement('section'), kaynak = document.createElement('div');
    ozet.className = 'dayanak-ozet'; ozet.textContent = setYorumu(program, getCoachPreferences().goal); programAnalizi(program, analiz);
    kaynak.className = 'kaynaklar'; kaynak.innerHTML = `<h3>Hazır programlar şunlara göre kuruluyor</h3><ul>${KAYNAKLAR.map(([ne, kim, doi]) => `<li>${escapeHtml(ne)} <a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">${escapeHtml(kim)}</a></li>`).join('')}</ul><p>Seviyeye göre set sayısı bu araştırmalardan yola çıkan bir yorum. Rahat toparlanıyorsan birer set ekle, yorgunluğun geçmiyorsa azalt. Ağrı veren hareketi değiştir.</p>`;
    ic.append(ozet, analiz, kaynak);
  }); return d;
}
