// Kişinin ekran düzeni: alt menüdeki sayfalar, Bugün'deki kartlar ve su düğmeleri
import { MENU_EN_COK, MENU_SECENEK, duzenOku } from './hesap.js';
import { tasi } from './malzeme.js';
import { el, resim, svg, tr } from './arac.js';
import { siralanabilir } from './surukle.js';
import { tusAc } from './tus.js';

export const BOLUM = { mutfak: ['Mutfak', 'i-kahvalti'], oruc: ['Oruç', 'i-sure'], kilo: ['Kilo', 'i-tarti'], besin: ['Makrolar', 'i-tavuk'], siparis: ['Sipariş', 'i-ogle'], egzersiz: ['Egzersiz', 'i-ates'], seri: ['Seri', 'i-takvim'] };
const KART = { seri: ['Serin', 'i-takvim'], suru: ['Sürün', 'k-sevinc'], oruc: ['Oruç ve öğün planı', 'i-sure'], su: ['Su', 'i-bardak'], ogunler: ['Öğünler', 'i-dolukase'], siparis: ['Sipariş harcaman', 'i-ogle'] };
export const suAdi = (ml) => (ml <= 330 ? 'Bardak' : ml <= 600 ? 'Şişe' : 'Matara'), suIkon = (ml) => (ml <= 330 ? 'i-bardak' : 'i-sise');
export const suTusu = ({ baslik, ml, dugme, bitti }) => tusAc({ baslik, simge: resim('i-bardak'), miktar: ml, birim: 'ml', hazir: () => [150, 200, 330, 500, 750], dugme, bitti: (n) => bitti(Math.round(n)) });

const tutamac = (ad) => el('button', { type: 'button', class: 'tutamac', 'aria-label': `${ad}: basılı tutup sürükle ya da oklarla taşı` }, svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: 'M5 8h14M5 12h14M5 16h14' })));
export function duzenSayfasi({ d, yaz, yenile, bildir, baslik }) {
  const z = duzenOku(d.duzen), koy = (y) => { d.duzen = { ...z, ...y }; if (yaz()) yenile(); };
  const satir = ([ad, ikon], acik, degis, tut) => el('div', { class: `duzen-satir${acik ? '' : ' kapali'}` }, tut ? tutamac(ad) : el('i', { class: 'tutamac-bos' }), resim(ikon), el('b', {}, ad), degis ? el('button', { type: 'button', class: 'salter-dugme', role: 'switch', 'aria-checked': String(acik), 'aria-label': ad, onclick: degis }, el('i', { class: 'salter' })) : el('small', { class: 'ikincil' }, 'Hep açık'));
  const menu = el('div', { class: 'kutu liste-kutu', 'data-kaydirma': 'yok' }, z.menu.map((k) => satir(BOLUM[k], true, () => koy({ menu: z.menu.filter((x) => x !== k) }), true)),
    MENU_SECENEK.filter((k) => !z.menu.includes(k)).map((k) => satir(BOLUM[k], false, () => { if (z.menu.length >= MENU_EN_COK) { bildir(`Menüye en çok ${MENU_EN_COK} sayfa sığıyor. Önce birini kapat.`); return; } koy({ menu: [...z.menu, k] }); }, false)));
  siralanabilir(menu, '.duzen-satir:not(.kapali)', (e, y) => koy({ menu: tasi(z.menu, e, y) }), '.tutamac');
  const kart = el('div', { class: 'kutu liste-kutu', 'data-kaydirma': 'yok' }, z.kartlar.map((k) => { const acik = !z.gizli.includes(k); return satir(KART[k], acik, k === 'ogunler' ? null : () => koy({ gizli: acik ? [...z.gizli, k] : z.gizli.filter((x) => x !== k) }), true); }));
  siralanabilir(kart, '.duzen-satir', (e, y) => koy({ kartlar: tasi(z.kartlar, e, y) }), '.tutamac');
  return [baslik('Ekranını düzenle'),
    el('p', { class: 'ikincil duzen-not' }, 'Sırayı değiştirmek için üç çizgiye basılı tutup sürükle.'),
    el('h2', {}, 'Alt menü'), el('p', { class: 'ikincil duzen-not' }, `Ana ve Bugün hep durur, yanlarına en çok ${MENU_EN_COK} sayfa seç. Kalanlar Ayarlar’dan açılır.`), menu,
    el('h2', {}, 'Bugün’deki kartlar'), kart,
    el('h2', {}, 'Su düğmeleri'), el('div', { class: 'kutu' }, el('div', { class: 'iki' }, z.su.map((ml, i) => el('button', { type: 'button', class: 'su-sec', onclick: () => suTusu({ baslik: i ? 'İkinci düğme' : 'Birinci düğme', ml, dugme: () => 'Kaydet', bitti: (n) => { if (n < 50 || n > 2000) { bildir('50 ile 2.000 ml arasında seç.'); return; } koy({ su: z.su.map((x, j) => (j === i ? n : x)) }); } }) }, resim(suIkon(ml)), el('span', {}, el('b', {}, suAdi(ml)), el('small', {}, `${tr(ml)} ml`)))))),
    el('button', { type: 'button', class: 'sade', style: 'width:100%;margin-top:18px', onclick: () => { const once = d.duzen; delete d.duzen; if (yaz()) { yenile(); bildir('İlk düzene döndü', () => { d.duzen = once; yaz(); yenile(); }); } } }, 'İlk düzene dön')];
}
