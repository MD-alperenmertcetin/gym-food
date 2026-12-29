// Vücut modeli: önden ve arkadan. Kas ne kadar çalıştıysa o kadar parlar.
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { kasBilgisi } from './hareketler.js';
import { escapeHtml } from './ortak.js';

// Yalnız sol yarı çizilir, sağ yarı aynadır (orta çizgi x=100)
const BAS = '<ellipse cx="100" cy="27" rx="16.5" ry="20.5"/>';
const SILUET = 'M100 42 L91 42 C91 52 90 58 86 62 C78 67 68 69 60 73 C48 78 43 90 42 106 C41 122 36 134 33 150 C29 166 26 182 24 196 C22 205 18 213 20 221 C23 229 31 227 34 218 C37 208 41 200 45 186 C50 170 55 154 58 138 C61 130 63 124 64 118 C66 134 69 146 69 158 C67 172 61 184 59 200 C56 224 59 246 64 266 C65 276 63 284 61 296 C59 318 65 344 70 364 C70 372 65 378 60 384 C60 391 79 392 83 386 C85 378 84 370 85 360 C89 340 93 318 91 298 C90 288 91 280 93 268 C96 250 98 232 99 214 L100 208 Z';
const KOL = {
  onkol: ['M35 150 C30 164 27 180 26 194 C30 199 36 197 38 190 C44 176 50 162 52 149 C46 156 40 155 35 150 Z'],
  ust: ['M43 111 C39 122 37 133 36 145 C40 153 49 151 53 142 C57 130 59 118 58 107 C54 112 48 113 43 111 Z']
};
const ON = {
  omuz: ['M65 74 C51 77 44 89 43 106 C48 110 55 106 59 98 C63 89 68 82 74 76 C71 74 68 73 65 74 Z'],
  gogus: ['M98.5 77 C90 73 82 73 76 77 C69 84 63 92 62 101 C67 113 86 117 98.5 109 Z'],
  biceps: KOL.ust, onkol: KOL.onkol,
  karin: ['M84 117 Q91 114 98.5 115 V130 H84 Q82 123 84 117 Z', 'M83 133 H98.5 V147 H83 Z', 'M83 150 H98.5 V165 H83 Z', 'M83 168 H98.5 V197 C91 191 85 181 83 168 Z', 'M66 111 C71 115 76 117 80 118 C79 134 79 152 80 166 C81 173 83 180 86 186 C79 182 73 178 70 172 C73 152 68 132 66 111 Z'],
  quad: ['M65 188 C59 206 59 228 65 252 C67 259 71 259 73 253 C77 232 76 208 72 184 C69 183 67 185 65 188 Z', 'M75 186 C80 206 81 230 77 252 C80 263 89 263 91 252 C95 238 97 224 97 211 C89 206 80 198 75 186 Z'],
  baldir: ['M66 282 C61 300 64 324 71 348 C75 338 76 318 75 300 C74 291 71 285 66 282 Z', 'M88 284 C83 300 81 322 80 346 C86 334 90 314 90 298 C90 291 89 287 88 284 Z']
};
const ARKA = {
  sirt: ['M98.5 50 L93 52 C92 62 84 69 72 74 C81 80 91 96 98.5 122 Z', 'M69 80 C63 90 63 102 65 114 C67 130 70 142 74 153 C83 156 91 155 98.5 150 V127 C91 104 81 89 69 80 Z', 'M98.5 154 C91 159 81 160 75 157 C75 165 74 171 73 176 C82 173 91 176 98.5 183 Z'],
  omuz: ['M68 76 C52 78 44 90 43 106 C50 109 57 104 61 97 C61 89 63 82 68 76 Z'],
  triceps: KOL.ust, onkol: KOL.onkol,
  kalca: ['M98.5 187 C91 177 77 176 70 181 C61 194 61 212 67 222 C78 229 92 225 98.5 214 Z'],
  hamstring: ['M65 227 C62 241 63 256 67 270 C71 275 75 271 77 262 C80 250 81 238 80 230 C75 231 70 230 65 227 Z', 'M83 230 C84 243 82 256 80 268 C83 275 88 273 90 266 C94 250 97 236 97 222 C93 227 88 230 83 230 Z'],
  baldir: ['M65 283 C59 300 61 316 67 333 C72 338 76 331 77 320 C78 306 77 294 74 281 C71 285 68 285 65 283 Z', 'M78 283 C80 297 80 314 79 331 C83 336 87 329 89 316 C91 304 91 293 89 283 C85 287 81 287 78 283 Z']
};
const yari = (kaslar, deger) => `<path class="govde" d="${SILUET}"/>${Object.entries(kaslar).map(([k, l]) => `<g data-kas="${k}" class="kas-sekli${deger(k) > 0 ? ' dolu' : ''}" style="--g:${deger(k)}">${l.map(d => `<path d="${d}"/>`).join('')}</g>`).join('')}`;
const figur = (kaslar, deger, ad) => `<svg viewBox="12 2 176 392" role="img" aria-label="${ad}">${`<g class="govde">${BAS}</g>`}<g>${yari(kaslar, deger)}</g><g transform="translate(200 0) scale(-1 1)">${yari(kaslar, deger)}</g></svg>`;

// degerler: { kas: 0..1 }. dokun verilirse kaslar seçilebilir olur.
export function kasModeli(degerler, { dokun, secili, kucuk } = {}) {
  const d = document.createElement('div'), deger = (k) => { const v = Math.min(1, degerler[k] || 0); return v ? +(0.25 + v * 0.75).toFixed(2) : 0; };
  d.className = `kas-modeli${kucuk ? ' kucuk' : ''}`; d.innerHTML = figur(ON, deger, 'Vücudun önü') + figur(ARKA, deger, 'Vücudun arkası');
  const isaretle = (k) => d.querySelectorAll('[data-kas]').forEach(g => g.classList.toggle('secili', g.dataset.kas === k));
  if (secili) isaretle(secili);
  if (dokun) d.addEventListener('click', (e) => { const k = e.target.closest('[data-kas]')?.dataset.kas; if (k) { isaretle(k); dokun(k); } });
  d.sec = isaretle; return d;
}
// Paylaşım görseli için bağımsız SVG metinleri [ön, arka]: renkler içine yazılır
const karis = (a, b, o) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * o + parseInt(b.slice(i, i + 2), 16) * (1 - o)).toString(16).padStart(2, '0')).join('')}`;
export function kasSvg(degerler, { vurgu, govde, bos, cizgi }) {
  const y = (kaslar) => `<path fill="${govde}" d="${SILUET}"/>${Object.entries(kaslar).map(([k, l]) => { const v = Math.min(1, degerler[k] || 0); return l.map(d => `<path fill="${v ? karis(vurgu, bos, .25 + v * .75) : bos}" stroke="${cizgi}" stroke-width="1.3" d="${d}"/>`).join(''); }).join('')}`;
  return [ON, ARKA].map(k => `<svg xmlns="http://www.w3.org/2000/svg" width="704" height="1568" viewBox="12 2 176 392"><g fill="${govde}">${BAS}</g>${y(k)}<g transform="translate(200 0) scale(-1 1)">${y(k)}</g></svg>`);
}
// Hareket listesinden kas başına set: yardımcı kas yarım sayılır. set(ex) hareketin set sayısını verir.
export function kasSetleri(hareketler, set) {
  const t = {}, ekle = (k, n) => { if (MUSCLE_LABELS[k] && n) t[k] = (t[k] || 0) + n; };
  hareketler.forEach(ex => { const { muscleKey, secondary } = kasBilgisi(ex), n = set(ex); ekle(muscleKey, n); if (muscleKey) secondary.forEach(k => ekle(k, n / 2)); });
  return t;
}
// Tek seans ya da gün için: en çok çalışan kas tam parlar
export const oranla = (setler, tavan = Math.max(1, ...Object.values(setler))) => Object.fromEntries(Object.entries(setler).map(([k, n]) => [k, n / tavan]));
export const kasAdlari = (setler, n = 3) => Object.entries(setler).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => MUSCLE_LABELS[k]).join(', ');

const tr = (n) => (Math.round(n * 10) / 10).toLocaleString('tr-TR');
export const durumSinifi = (n) => n >= 10 ? 'yeter' : n ? 'az' : 'yok';
// Kas adı, çubuk, sayı. dokun verilirse satırlar düğme olur.
export function kasListesi(setler, { dokun, yazi = tr, sinif = durumSinifi, tavan = 20 } = {}) {
  const l = document.createElement('div'); l.className = 'kas-satirlari';
  Object.entries(MUSCLE_LABELS).map(([k, ad]) => [k, ad, setler[k] || 0]).sort((a, b) => b[2] - a[2]).forEach(([k, ad, n]) => {
    const s = document.createElement(dokun ? 'button' : 'div'); s.className = `kas ${sinif(n)}`; s.dataset.k = k; if (dokun) { s.type = 'button'; s.onclick = () => dokun(k); }
    s.innerHTML = `<span>${ad}</span><i><i style="width:${Math.min(100, n / tavan * 100)}%"></i></i><b>${yazi(n, k)}</b>`; l.append(s);
  });
  return l;
}
// Bir kası hangi hareketler çalıştırmış: [{ ad, n, yardimci }]
export function katkilar(hareketler, set, kas) {
  const m = new Map();
  hareketler.forEach(ex => { const { muscleKey, secondary } = kasBilgisi(ex), ana = muscleKey === kas, n = set(ex) * (ana ? 1 : muscleKey && secondary.includes(kas) ? .5 : 0); if (n) { const e = m.get(ex.name) || { ad: ex.name, n: 0, yardimci: !ana }; e.n += n; m.set(ex.name, e); } });
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export const katkiListesi = (l) => `<ul class="katki">${l.map(e => `<li>${escapeHtml(e.ad)}${e.yardimci ? ' <small>yardımcı</small>' : ''}<b>${tr(e.n)} set</b></li>`).join('')}</ul>`;
// Program oluşturucunun altındaki haftalık özet
export function programAnalizi(prog, kap) {
  const l = prog.days.flatMap(d => d.exercises || []), set = (ex) => parseFloat(ex.sets ?? ex.sr) || 0, t = kasSetleri(l, set), detay = document.createElement('div'), baslik = document.createElement('h3');
  const model = kasModeli(oranla(t, 20), { dokun: sec }); function sec(k) { model.sec(k); detay.innerHTML = `<p><b>${MUSCLE_LABELS[k]}</b>, haftada ${tr(t[k] || 0)} set</p>${katkiListesi(katkilar(l, set, k))}`; }
  kap.className = 'kas-karti'; baslik.textContent = 'Bu program neyi çalıştırıyor?'; kap.replaceChildren(baslik, model, detay, kasListesi(t, { dokun: sec }));
}
