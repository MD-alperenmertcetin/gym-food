// Köpek seçici: üstte seçilenin büyük hâli ve sözü, altında hepsi. sec her dokunuşta çağrılır.
import { el } from '../food/arac.js';
import { KARAKTERLER, gecerli, gorsel } from './karakter.js';

export function karakterSecici(secili, sec = () => {}) {
  let k = gecerli(secili) ? secili : null;
  const buyuk = el('div', { class: 'kr-buyuk', 'aria-live': 'polite' }), resim = (id, poz) => el('img', { src: gorsel(id, poz), alt: '', draggable: 'false' });
  const izgara = el('div', { class: 'kr-izgara', role: 'group', 'aria-label': 'Köpekler' }, Object.entries(KARAKTERLER).filter(([id]) => gecerli(id)).map(([id, v]) => el('button', { type: 'button', 'data-k': id, onclick: () => { k = id; ciz(); sec(id); } }, resim(id, 'selam'), el('b', {}, v.ad))));
  function ciz() {
    const g = k ?? 'demir', v = KARAKTERLER[g]; buyuk.replaceChildren(resim(g, 'selam'), el('div', {}, el('b', {}, v.ad), el('small', {}, `${v.cins}. ${v.tanim}.`), el('p', {}, v.selam)));
    izgara.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
  }
  ciz(); const kap = el('div', { class: 'kr' }, buyuk, izgara); kap.oku = () => k; return kap;
}
