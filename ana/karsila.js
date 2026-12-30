/* İlk açılış: önce köpek, sonra takma ad, sonra hesap. Aynı ekran sonradan "köpeğini değiştir" için de açılır. */
import { el } from '../food/arac.js';
import { KARAKTERLER, durus, gorsel, karakterim, kimlikYaz, takmaAdim } from '../ortak/karakter.js';
import { karakterSecici } from '../ortak/karakter-secici.js';
import { foodAdi } from '../ortak/kopru.js';

const $ = (s) => document.getElementById(s), resim = (src) => el('img', { src, alt: '', draggable: 'false' });
const dugme = (ad, is, sinif = '') => el('button', { type: 'button', class: sinif, onclick: is }, ad);
let is_ = {};
function goster(adim, geri, ...ic) {
  const k = $('karsila'); k.replaceChildren(el('div', { class: 'ks-ust' }, geri ? dugme('Geri', geri, 'sade') : el('span'), !is_.duzenle && el('span', { class: 'ks-nokta', role: 'img', 'aria-label': `Adım ${adim} / 3` }, [1, 2, 3].map((n) => el('i', { class: n <= adim ? 'dolu' : '' }))), is_.duzenle ? dugme('Kapat', () => k.close(), 'sade') : el('span')), ...ic.filter(Boolean));
  const h = k.querySelector('h2'); h.tabIndex = -1; h.autofocus = true; if (!k.open) k.showModal(); else h.focus(); k.scrollTop = 0; // odak ilk köpeğe gidip onu seçiliymiş gibi göstermesin
}
function kopekAdimi() {
  const b = dugme('', () => { const k = s.oku(); if (!k) return; kimlikYaz({ karakter: k }); new Image().src = gorsel(k, 'kupa'); is_.degisti?.(); adAdimi(); }, 'ana'), yaz = (k) => { b.textContent = k ? `${KARAKTERLER[k].ad} ile devam` : 'Bir köpek seç'; b.disabled = !k; };
  const s = karakterSecici(karakterim(), yaz); yaz(s.oku());
  goster(1, null, el('h2', { id: 'karsila-baslik' }, is_.duzenle ? 'Köpeğini seç' : 'Yol arkadaşını seç'), el('p', {}, 'Gym’de, Food’da ve sürüde hep yanında olacak. Sonra değiştirebilirsin.'), s,
    el('div', { class: 'ks-alt' }, b, !is_.duzenle && dugme('Zaten hesabım var', () => { $('karsila').close(); is_.giris(); }, 'sade')));
}
function adAdimi() {
  const k = karakterim(), ad = el('input', { type: 'text', maxlength: 16, autocomplete: 'nickname', enterkeyhint: 'done', value: (takmaAdim() || foodAdi()).slice(0, 16), oninput: () => { hata.textContent = ''; } }), hata = el('p', { class: 'hata', role: 'alert' });
  const form = el('form', { class: 'dizi', novalidate: true, onsubmit: (e) => { e.preventDefault(); const v = ad.value.trim(); if (v.length < 2) { hata.textContent = 'Takma adın en az 2 harf olsun.'; ad.focus(); return; } kimlikYaz({ takma: v }); is_.degisti?.(); bitir(); } },
    el('label', {}, 'Takma adın', ad), hata, el('button', { type: 'submit', class: 'ana' }, is_.duzenle && !is_.sonra ? 'Kaydet' : 'Devam'));
  goster(2, kopekAdimi, el('div', { class: 'ks-kopek' }, resim(gorsel(k, 'selam'))), el('h2', { id: 'karsila-baslik' }, 'Sana ne diyelim?'), el('p', {}, `${KARAKTERLER[k].ad} ve sürüdeki arkadaşların seni bu adla görecek.`), form);
}
function bitir() {
  if (is_.sonra) { $('karsila').close(); is_.sonra(); } else if (is_.duzenle) $('karsila').close(); else hesapAdimi();
}
function hesapAdimi() {
  goster(3, adAdimi, el('div', { class: 'ks-kopek' }, resim(gorsel(karakterim(), 'kupa'))), el('h2', { id: 'karsila-baslik' }, `Hazırsın ${takmaAdim()}!`), el('p', {}, 'Hesap açarsan kayıtların şifreli yedeklenir, telefonun değişse de geri gelir. E-posta gerekmez.'),
    el('div', { class: 'dizi' }, dugme('Hesap aç', () => { $('karsila').close(); is_.kayit(); }, 'ana'), dugme('Zaten hesabım var', () => { $('karsila').close(); is_.giris(); }), dugme('Şimdilik hesapsız başla', () => $('karsila').close(), 'sade')));
}
export function karsilaAc(secenek) { is_ = secenek; kopekAdimi(); }
export const kimlikSatiri = (degistir) => { const k = karakterim() ?? 'findik'; return el('button', { type: 'button', class: 'kimlik', onclick: degistir }, resim(durus(k)), el('span', {}, el('b', {}, takmaAdim() || KARAKTERLER[k].ad), el('small', {}, 'Köpeğini ve adını değiştir')), el('i', { 'aria-hidden': 'true' }, '›')); };
