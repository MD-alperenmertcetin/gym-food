/* İlk açılış: tarayıcıdaysa önce ana ekrana ekleme, sonra köpek, takma ad, davet kodu, hesap. Aynı ekran sonradan "köpeğini değiştir" için de açılır. */
import { el, svg } from '../food/arac.js';
import { KARAKTERLER, durus, gorsel, karakterim, kimlikYaz, takmaAdim } from '../ortak/karakter.js';
import { karakterSecici } from '../ortak/karakter-secici.js';
import { foodAdi } from '../ortak/kopru.js';
import { davetGecerli, davetKodu, suruHali, suruKatil, uyelikler } from '../ortak/suru-baglanti.js';

const $ = (s) => document.getElementById(s), resim = (src) => el('img', { src, alt: '', draggable: 'false' });
const dugme = (ad, is, sinif = '') => el('button', { type: 'button', class: sinif, onclick: is }, ad);
let is_ = {};
const ADIM = 4;
function goster(adim, geri, ...ic) {
  const k = $('karsila'); k.replaceChildren(el('div', { class: 'ks-ust' }, geri ? dugme('Geri', geri, 'sade') : el('span'), !is_.duzenle && el('span', adim ? { class: 'ks-nokta', role: 'img', 'aria-label': `Adım ${adim} / ${ADIM}` } : {}, adim ? Array.from({ length: ADIM }, (_, i) => el('i', { class: i < adim ? 'dolu' : '' })) : ''), is_.duzenle ? dugme('Kapat', () => k.close(), 'sade') : el('span')), ...ic.filter(Boolean));
  const h = k.querySelector('h2'); h.tabIndex = -1; h.autofocus = true; if (!k.open) k.showModal(); else h.focus(); k.scrollTop = 0; // odak ilk köpeğe gidip onu seçiliymiş gibi göstermesin
}
/* ---------- Ana ekrana ekleme ---------- iPhone'da Safari ile simgenin kayıtları ayrıdır; tarayıcıda başlayan sonra sıfırdan başlar */
const UA = navigator.userAgent, iPhone = /iPhone|iPad|iPod/.test(UA), telefonda = iPhone || /Android/.test(UA), simgeden = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let kurSorusu = null; window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); kurSorusu = e; if (document.querySelector('.ks-kur')) kurAdimi(); });
window.addEventListener('appinstalled', () => { kurSorusu = null; if (document.querySelector('.ks-kur')) kurAdimi(true); });
const CIZIM = { paylas: 'M12 15V4m0 0L8 8m4-4 4 4M7 11H5.5v9h13v-9H17', ekle: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8v8m-4-4h8', uc: 'M12 5.5v.01M12 12v.01M12 18.5v.01' };
const cizim = (k) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: CIZIM[k] })), adimSatiri = (ikon, ad, alt) => el('li', {}, el('span', { class: 'ikon' }, ikon), el('span', {}, el('b', {}, ad), alt && el('small', {}, alt)));
function kurAdimi(kuruldu = false) {
  const logo = resim('ortak/ikon-192.png'), uygulamaIci = iPhone && !/Safari\//.test(UA); // Instagram gibi uygulamaların içindeki tarayıcı ana ekrana ekleyemez
  const l = uygulamaIci ? [adimSatiri(cizim('uc'), 'Bağlantıyı Safari’de aç', 'Köşedeki menüden “Safari’de aç”ı seç')] : iPhone ? [adimSatiri(cizim('paylas'), 'Paylaş’a dokun', 'Yoksa adresin solundaki simgeye ya da ··· düğmesine bas, orada'), adimSatiri(cizim('ekle'), 'Ana Ekrana Ekle’yi seç', 'Görünmüyorsa sağ alttaki Daha Fazla’ya dokun'), adimSatiri(logo, 'Ekle’ye bas, simgeden aç', 'Buraya dönmene gerek yok')] : [adimSatiri(cizim('uc'), 'Sağ üstteki ⋮ menüsünü aç'), adimSatiri(cizim('ekle'), 'Ana ekrana ekle’yi seç', '“Uygulamayı yükle” de yazabilir'), adimSatiri(logo, 'Simgeden aç')];
  goster(0, null, el('div', { class: 'ks-kopek' }, resim(gorsel('demir', 'isaret'))), el('h2', { id: 'karsila-baslik' }, kuruldu ? 'Eklendi, şimdi simgeden aç' : 'Önce ana ekranına ekle'), el('p', {}, kuruldu ? 'Ana ekranındaki Gym Food simgesine dokun, oradan devam edelim.' : iPhone ? 'Tarayıcıda başlarsan kayıtların uygulamaya geçmez. Bir kez ekle, hep oradan gir.' : 'Uygulama gibi açılır, internetsiz de çalışır ve bildirim gönderebilir.'),
    !kuruldu && !kurSorusu && el('ol', { class: 'ks-kur' }, l), !kuruldu && kurSorusu && el('div', { class: 'dizi ks-kur' }, dugme('Ana ekrana ekle', async () => { const s = kurSorusu; kurSorusu = null; try { await s.prompt(); if ((await s.userChoice).outcome !== 'accepted') kurAdimi(); } catch { kurAdimi(); } }, 'ana')),
    el('div', { class: 'ks-alt' }, dugme('Şimdilik tarayıcıda devam et', kopekAdimi, 'sade')));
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
  if (is_.sonra) { $('karsila').close(); is_.sonra(); } else if (is_.duzenle) $('karsila').close(); else if (uyelikler().length) hesapAdimi(); else davetAdimi();
}
function davetAdimi() {
  const hata = el('p', { class: 'hata', role: 'alert' }), kod = el('input', { type: 'text', id: 'ks-kod', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'Mesajı olduğu gibi yapıştır', oninput: () => { hata.textContent = ''; const k = davetKodu(kod.value); if (kod.value.length > 30 && davetGecerli(k)) kod.value = k.replace(/(.{4})(?=.)/g, '$1-'); } }), b = el('button', { type: 'submit', class: 'ana' }, 'Sürüye katıl');
  goster(3, adAdimi, el('div', { class: 'ks-kopek ks-suru' }, [...['pasa', 'boncuk', 'demir'].filter((k) => k !== karakterim()).slice(0, 2), karakterim()].map((k) => resim(gorsel(k, 'pazi')))), el('h2', { id: 'karsila-baslik' }, 'Davet kodun var mı?'), el('p', {}, 'Bir arkadaşın çağırdıysa kodu yapıştır, sürüsüne hemen katıl.'),
    el('form', { class: 'dizi', novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); const k = davetKodu(kod.value); if (!davetGecerli(k)) { hata.textContent = 'Kod 20 harf ve rakam. Mesajın tamamını da yapıştırabilirsin.'; kod.focus(); return; }
      b.disabled = true; b.textContent = 'Bekle...'; try { await suruKatil({ kod: k, takma: takmaAdim(), avatar: karakterim() }); is_.degisti?.(); hesapAdimi(); } catch (h) { hata.textContent = h.kod ? h.message : 'Bir şey ters gitti, yeniden dene.'; if (!h.kod) console.error(h.message); } finally { b.disabled = false; b.textContent = 'Sürüye katıl'; }
    } }, el('label', {}, 'Davet kodu', kod), hata, el('p', { class: 'soluk' }, 'Sürüdekiler takma adını, köpeğini, antrenman sayılarını, kaç öğün yazdığını ve hedefini tutturup tutturmadığını görür. Kilonu, ne yediğini, kaç kalori aldığını ve harcamanı görmez.'), b, dugme('Kodum yok, geç', hesapAdimi, 'sade')));
}
function hesapAdimi() {
  const suru = uyelikler().length ? suruHali()?.ad ?? 'Sürü' : '';
  goster(4, suru ? null : davetAdimi, el('div', { class: 'ks-kopek' }, resim(gorsel(karakterim(), 'kupa'))), el('h2', { id: 'karsila-baslik' }, `Hazırsın ${takmaAdim()}!`), suru && el('p', {}, el('b', {}, `${suru} sürüsüne katıldın.`)), el('p', {}, 'Hesap açarsan kayıtların şifreli yedeklenir, telefonun değişse de geri gelir. E-posta gerekmez.'),
    el('div', { class: 'dizi' }, dugme('Hesap aç', () => { $('karsila').close(); is_.kayit(); }, 'ana'), dugme('Zaten hesabım var', () => { $('karsila').close(); is_.giris(); }), dugme('Şimdilik hesapsız başla', () => $('karsila').close(), 'sade')));
}
export function karsilaAc(secenek) { is_ = secenek; if (!secenek.duzenle && telefonda && !simgeden()) kurAdimi(); else kopekAdimi(); }
export const kimlikSatiri = (degistir) => { const k = karakterim() ?? 'findik'; return el('button', { type: 'button', class: 'kimlik', onclick: degistir }, resim(durus(k)), el('span', {}, el('b', {}, takmaAdim() || KARAKTERLER[k].ad), el('small', {}, 'Köpeğini ve adını değiştir')), el('i', { 'aria-hidden': 'true' }, '›')); };
