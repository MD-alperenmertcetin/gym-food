import { gecerli, gorsel, karakterim } from '../ortak/karakter.js';

export const tr = (n, b = 0) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: b, minimumFractionDigits: b }).format(n);
// Metin her zaman düz yazı olarak girer, HTML olarak yorumlanmaz
export function el(etiket, ozellik = {}, ...cocuk) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (k === 'style') e.style.cssText = v; // güvenlik kuralı style özniteliğini engeller
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...cocuk.flat().filter((c) => c != null && c !== false && c !== ''));
  return e;
}
export function svg(etiket, ozellik = {}, ...cocuk) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', etiket);
  for (const [k, v] of Object.entries(ozellik)) e.setAttribute(k, v);
  e.append(...cocuk); return e;
}
// Seçilen köpek Sosis değilse köpek görsellerinin yerine onun pozu gelir
const POZ = { 'k-otur': 'otur', 'k-yemek': 'otur', 'k-merak': 'selam', 'k-kutu': 'selam', 'k-boy': 'pazi', 'k-kos': 'bas', 'k-sevinc': 'kupa', 'k-madalya': 'kupa', 'k-pasta': 'kupa', 'k-uyku': 'dinlen', 'k-su': 'su', 'k-saat': 'isaret', 'k-tarti': 'isaret' };
export const baskaKopek = () => { const k = karakterim(); return gecerli(k) && k !== 'findik' ? k : null; };
export const resimYolu = (ad) => { const k = POZ[ad] && baskaKopek(); return k ? gorsel(k, POZ[ad]) : `gorsel/${ad}.webp`; };
export const resim = (ad, sinif = '') => el('img', { src: resimYolu(ad), alt: '', class: sinif, draggable: 'false' });
