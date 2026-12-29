// Çizgi ve sütun grafik. Dokununca ya da parmağı kaydırınca seçilen noktanın değeri üstte yazar.
import { escapeHtml } from './ortak.js';

const yaz = (n) => (Math.round(n * 10) / 10).toLocaleString('tr-TR');
const W = 320;
function cerceve(sinif, svg, noktalar, sec, birim) {
  const d = document.createElement('div'), ust = document.createElement('p'), cizim = document.createElement('div');
  d.className = `grafik ${sinif}`; ust.className = 'grafik-deger'; ust.setAttribute('aria-live', 'polite'); cizim.innerHTML = svg; d.append(ust, cizim);
  const goster = (i) => {
    const p = noktalar[i]; if (!p) return;
    ust.innerHTML = `<b>${yaz(p.val)}</b> ${escapeHtml(birim)} <span>${escapeHtml(p.uzun || p.label)}</span>`;
    d.querySelectorAll('[data-i]').forEach(e => e.classList.toggle('secili', Number(e.dataset.i) === i));
  };
  const bul = (e) => { const k = cizim.getBoundingClientRect(); goster(sec((e.clientX - k.left) / k.width * W)); };
  cizim.addEventListener('pointerdown', bul); cizim.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) bul(e); });
  goster(noktalar.length - 1); return d;
}
const eksen = (y, metin, x2 = W - 8) => `<line class="izgara" x1="36" x2="${x2}" y1="${y}" y2="${y}"/><text x="30" y="${y + 4}" text-anchor="end">${metin}</text>`;
const etiketler = (l, xler, H) => { const adim = Math.max(1, Math.ceil(l.length / 4)); return l.map((p, i) => (l.length - 1 - i) % adim ? '' : `<text x="${xler[i]}" y="${H - 6}" text-anchor="middle">${escapeHtml(p.label)}</text>`).join(''); };

// noktalar: [{ label, uzun, val }]. En yüksek değer dolu nokta olarak işaretlenir.
export function cizgiGrafik(noktalar, birim = 'kg') {
  const H = 170, ust = 14, alt = 26, v = noktalar.map(p => p.val), enCok = Math.max(...v), pay = Math.max((enCok - Math.min(...v)) * .12, enCok * .02, 1), a = Math.max(0, Math.min(...v) - pay), u = enCok + pay;
  const x = noktalar.map((_, i) => noktalar.length === 1 ? 170 : +(48 + i * (252 / (noktalar.length - 1))).toFixed(1)), y = v.map(n => +(ust + (1 - (n - a) / (u - a)) * (H - ust - alt)).toFixed(1)), yol = x.map((n, i) => `${i ? 'L' : 'M'}${n} ${y[i]}`).join(' '), tepe = v.lastIndexOf(enCok), taban = H - alt;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${noktalar.length} seans, ilk ${yaz(v[0])}, son ${yaz(v.at(-1))} ${escapeHtml(birim)}">${[u, (u + a) / 2, a].map((n, i) => eksen(ust + i * (taban - ust) / 2, yaz(Math.round(n)))).join('')}${noktalar.length > 1 ? `<path class="alan" d="${yol} L${x.at(-1)} ${taban} L${x[0]} ${taban}Z"/><path class="cizgi" d="${yol}"/>` : ''}${x.map((n, i) => `<circle data-i="${i}" class="${i === tepe ? 'tepe' : ''}" cx="${n}" cy="${y[i]}" r="4.5"/>`).join('')}${etiketler(noktalar, x, H)}</svg>`;
  return cerceve('cizgili', svg, noktalar, (px) => x.reduce((en, n, i) => Math.abs(n - px) < Math.abs(x[en] - px) ? i : en, 0), birim);
}
// hedef verilirse o yükseklikte bir çizgi çizilir ve hedefe ulaşan sütunlar tam renk olur
export function sutunGrafik(noktalar, birim, { hedef = 0, H = 150 } = {}) {
  const ust = 12, taban = H - 24, u = Math.max(1, hedef * 1.15, ...noktalar.map(p => p.val)) * 1.05, aralik = (W - 44) / noktalar.length, en = Math.min(24, aralik - 3), x = noktalar.map((_, i) => +(40 + aralik * i + aralik / 2).toFixed(1)), yer = (n) => +(taban - n / u * (taban - ust)).toFixed(1);
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${noktalar.length} dönem, son değer ${yaz(noktalar.at(-1).val)} ${escapeHtml(birim)}">${eksen(taban, '0')}${hedef ? '' : eksen(yer(u / 1.05), yaz(u / 1.05))}${noktalar.map((p, i) => { const h = Math.max(p.val ? 3 : 0, taban - yer(p.val)), r = Math.min(4, h, en / 2), s = x[i] - en / 2; return `<path data-i="${i}" class="sutun${!hedef || p.val >= hedef ? ' tam' : ''}" d="M${s} ${taban}V${taban - h + r}q0 ${-r} ${r} ${-r}h${en - 2 * r}q${r} 0 ${r} ${r}V${taban}Z"/>`; }).join('')}${hedef ? `<line class="hedef" x1="36" x2="${W - 8}" y1="${yer(hedef)}" y2="${yer(hedef)}"/><text x="30" y="${yer(hedef) + 4}" text-anchor="end">${hedef}</text>` : ''}${etiketler(noktalar, x, H)}</svg>`;
  return cerceve('sutunlu', svg, noktalar, (px) => Math.min(noktalar.length - 1, Math.max(0, Math.floor((px - 40) / aralik))), birim);
}
