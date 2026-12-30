// Miktar tuş takımı: hazır miktarlar, büyük rakamlar ve yazdıkça değişen kalori. Telefon klavyesi hiç açılmaz.
import * as M from './malzeme.js';
import { el, tr } from './arac.js';

export const sayiYaz = (n) => tr(n, Number.isInteger(n) ? 0 : Number.isInteger(Math.round(n * 100) / 10) ? 1 : 2);
export const miktarYaz = (x) => `${sayiYaz(x.miktar)} ${x.birim === 'g' ? 'g' : M.BIRIM[x.birim] ?? x.birim}`;
const KESIR = { 0.5: '½' }, EN_COK = 5000;

/* m: malzeme (kalorisi gösterilir) ya da null. birimler: seçilebilen ölçüler. hazir(birim): hazır miktarlar.
   dugme(miktar yazısı): asıl düğmenin yazısı. bitti(miktar, birim). ek: altına konacak öğeler. */
export function tusAc({ baslik, simge, m = null, miktar, birim, birimler = [birim], hazir = (b) => M.hazirMiktar(m, b), dugme, bitti, ek = [] }) {
  const k = document.getElementById('tus-d'); let yazi = sayiYaz(miktar).replace(/\./g, ''), ilk = true; // ilk rakam eski sayının yerine geçer
  const deger = () => Number(yazi.replace(',', '.')) || 0, gecerli = () => deger() > 0 && deger() <= EN_COK;
  const sayi = el('b', {}), olcu = el('span', {}), besin = el('p', { class: 'tus-besin' }), ana = el('button', { type: 'button', class: 'ana', onclick: () => { if (!gecerli()) return; k.close(); bitti(deger(), birim); } });
  const olculer = el('div', { class: 'tus-olcu', role: 'group', 'aria-label': 'Ölçü' }), hazirlar = el('div', { class: 'tus-hazir', role: 'group', 'aria-label': 'Hazır miktarlar' });
  const ciz = () => {
    sayi.textContent = yazi || '0'; olcu.textContent = M.BIRIM[birim] ?? birim; const d = deger(), g = m ? M.gramla(m, d, birim) : 0;
    besin.textContent = d > EN_COK ? `En çok ${tr(EN_COK)} yazabilirsin.` : m ? `${tr(Math.round((m.b[0] * g) / 100))} kalori, ${tr(Math.round((m.b[1] * g) / 100))} g protein` : ''; besin.hidden = !m && d <= EN_COK;
    ana.disabled = !gecerli(); ana.textContent = dugme(gecerli() ? miktarYaz({ miktar: d, birim }) : '');
    olculer.hidden = birimler.length < 2; olculer.replaceChildren(...birimler.map((b) => el('button', { type: 'button', 'aria-pressed': String(b === birim), onclick: () => { if (b !== birim) { if (m && gecerli()) yazi = sayiYaz(M.cevir(m, d, birim, b)).replace(/\./g, ''); birim = b; ilk = true; ciz(); } } }, M.BIRIM[b] ?? b)));
    hazirlar.replaceChildren(...hazir(birim).map((n) => el('button', { type: 'button', 'aria-pressed': String(n === d), onclick: () => { yazi = sayiYaz(n); ilk = true; ciz(); } }, KESIR[n] ?? sayiYaz(n))));
  };
  const bas = (t) => {
    if (t === 'sil') yazi = ilk ? '' : yazi.slice(0, -1); else if (t === ',') { if (ilk) yazi = '0,'; else if (!yazi.includes(',')) yazi = `${yazi || '0'},`; }
    else { if (ilk) yazi = ''; const [tam, kesir] = `${yazi}${t}`.split(','); if (tam.length <= 4 && (kesir ?? '').length <= 2) yazi = `${yazi === '0' ? '' : yazi}${t}`; }
    ilk = false; ciz();
  };
  const tuslar = el('div', { class: 'tuslar' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'sil'].map((t) => el('button', { type: 'button', 'aria-label': t === 'sil' ? 'Sil' : t === ',' ? 'Virgül' : null, onclick: () => bas(t) }, t === 'sil' ? '⌫' : t)));
  k.replaceChildren(el('div', { class: 'd-ust' }, el('h2', { id: 'tus-baslik' }, simge ?? '', baslik), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')),
    el('p', { class: 'tus-deger', role: 'status', tabindex: '-1' }, sayi, ' ', olcu), besin, olculer, hazirlar, tuslar, ana, ...ek);
  k.onkeydown = (e) => { const t = e.key === '.' ? ',' : e.key === 'Backspace' ? 'sil' : e.key; if (/^(\d|,|sil)$/.test(t)) { e.preventDefault(); bas(t); } };
  const acildi = performance.now(); k.onclick = (e) => { if (e.target === k && performance.now() - acildi > 500) k.close(); }; // basılı tutan parmak kalkarken kapanmasın
  ciz(); k.showModal(); k.scrollTop = 0; k.querySelector('.tus-deger').focus({ preventScroll: true }); return k;
}
