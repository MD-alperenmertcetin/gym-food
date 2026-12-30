// "Hesap ve yedek" penceresinin hesap kısmı
import { el } from '../food/arac.js';
import { kimlikSatiri } from './karsila.js';
import { kimlik, takmaAdim } from '../ortak/karakter.js';
import { adDuzelt, adGecerli, kodDuzelt, sifreHatasi } from '../ortak/sifre.js';
import { hesap, hesapAc, hesapCik, hesapGir, hesapKurtar, hesapSil, kodSaklandi, kodYenile, otomatikYedek, sifreDegistir, telefonDolu, yedekle, yedektenDon } from '../ortak/hesap.js';

const $ = (s) => document.getElementById(s); let yenile = () => {}, kopekSec = () => {};
const zaman = (t) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const dugme = (ad, is, sinif = '') => el('button', { type: 'button', class: sinif, onclick: is }, ad);
// Bölümü değiştirir. Hesapla ilgili bir adımdayken dosyayla yedek gizlenir, ekran sade kalır
function goster(tek, ...ic) { $('hesap-bolum').replaceChildren(...(tek ? [] : [kimlikSatiri(() => { $('yedek').close(); kopekSec(); })]), ...ic.filter(Boolean)); $('dosya-bolum').hidden = tek; $('yedek').scrollTop = 0; isaret(); }
function isaret() { const h = hesap(); $('yedek-ac').classList.toggle('dikkat', Boolean(h && (!h.kodTamam || h.karar || h.kapali))); }
async function calis(b, hata, is) { const ad = b.textContent; b.disabled = true; b.textContent = 'Bekle...'; hata.textContent = ''; await new Promise((r) => setTimeout(r, 30)); try { await is(); } catch (e) { console.error(e.message); hata.textContent = e.kod || !/[A-Z][a-z]+Error/.test(e.name) ? e.message : 'Bir şey ters gitti, yeniden dene.'; if (e.kod === 'OTURUM_YOK') durum(); } finally { b.disabled = false; b.textContent = ad; } }
const hataKutu = () => el('p', { class: 'hata', role: 'alert' });
function adKutu(deger = '') { return el('input', { type: 'text', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: 20, value: deger }); }
function sifreKutu(yeni) { const i = el('input', { type: 'password', name: 'password', autocomplete: yeni ? 'new-password' : 'current-password', maxlength: 100 }), g = dugme('Göster', () => { const a = i.type === 'password'; i.type = a ? 'text' : 'password'; g.textContent = a ? 'Gizle' : 'Göster'; }, 'goz'); return { i, kutu: el('div', { class: 'sifre-kutu' }, i, g) }; }
const form = (is, ...ic) => { const hata = hataKutu(), b = ic.find((x) => x?.type === 'submit'); return el('form', { class: 'dizi', novalidate: true, onsubmit: (e) => { e.preventDefault(); is(b, hata); } }, ...ic.filter((x) => x !== b), hata, b); };
const gonder = (ad) => el('button', { type: 'submit', class: 'ana' }, ad), geri = (is = durum) => el('div', { class: 'dizi' }, dugme('Geri', () => is(), 'sade'));

export function durum(not = '') {
  const h = hesap(), hata = hataKutu(), haber = not && el('p', { class: 'iyi', role: 'status' }, not);
  if (!h) return goster(false, haber, el('p', {}, 'Hesap açarsan kayıtların kendiliğinden ve şifreli yedeklenir. Telefonun değişse de geçmişin, programların, tariflerin ve sürün geri gelir. E-posta gerekmez.'), el('div', { class: 'dizi' }, dugme('Hesap aç', kayit, 'ana'), dugme('Giriş yap', () => giris())));
  if (h.kapali) return giris(h.ad, 'Oturumun kapanmış. Şifreni değiştirdiysen yenisiyle gir.');
  if (h.karar) return secim();
  if (!h.kodTamam) return goster(true, haber, el('p', {}, el('b', {}, `Merhaba ${h.ad}. `), 'Kurtarma kodunu sakladığını onaylamadın, bu yüzden otomatik yedek başlamadı.'), hata, el('div', { class: 'dizi' }, el('button', { type: 'button', class: 'ana', onclick: (e) => calis(e.currentTarget, hata, async () => kodGoster(await kodYenile())) }, 'Kurtarma kodu al'), cikisDugmesi()));
  goster(false, haber, el('p', { class: 'durum-ekrani' }, el('b', {}, h.ad), h.an ? `, son yedek ${zaman(h.an)}` : ', henüz yedek yok'), el('p', { class: 'soluk' }, 'Kayıtların değiştikçe kendiliğinden yedeklenir.'), hata,
    el('div', { class: 'dizi' }, el('button', { type: 'button', class: 'ana', onclick: (e) => calis(e.currentTarget, hata, async () => { if (!telefonDolu()) throw Object.assign(new Error('Bu telefonda henüz yedeklenecek kayıt yok.'), { kod: 'BOS' }); const y = await yedekle(); yenile(); durum(y.karar ? '' : 'Yedeklendi.'); }) }, 'Şimdi yedekle'),
      el('details', {}, el('summary', {}, 'Hesap ayarları'), el('div', { class: 'dizi' }, dugme('Yedekten geri yükle', () => onay('Hesabındaki son yedek bu telefondakilerin yerine geçer. Son yedekten sonra girdiklerin gider.', 'Geri yükle', async () => { await yedektenDon(); yenile(); durum('Kayıtların geri yüklendi.'); })), dugme('Şifremi değiştir', () => yeniSifre()),
        el('button', { type: 'button', onclick: (e) => calis(e.currentTarget, hata, async () => kodGoster(await kodYenile())) }, 'Yeni kurtarma kodu'), cikisDugmesi(), dugme('Hesabımı sil', () => onay('Sunucudaki hesabın ve yedeklerin kalıcı olarak silinir, geri alınamaz. Bu telefondaki kayıtların durur.', 'Hesabı sil', async () => { await hesapSil(); durum('Hesabın silindi.'); }), 'tehlike')))));
}
const cikisDugmesi = () => dugme('Çıkış yap', () => onay('Çıkınca otomatik yedek durur. Bu telefondaki kayıtların silinmez.', 'Çıkış yap', async () => { await hesapCik(); durum('Çıkış yaptın.'); }));
function onay(soru, ad, is) { const hata = hataKutu(); goster(true, el('p', {}, soru), hata, el('div', { class: 'dizi' }, el('button', { type: 'button', class: 'ana', onclick: (e) => calis(e.currentTarget, hata, is) }, ad), dugme('Vazgeç', () => durum(), 'sade'))); }

function kayit() {
  if (!kimlik().takma) { $('yedek').close(); return kopekSec(() => { kayit(); $('yedek').showModal(); }); } // hesaptan önce köpek ve takma ad seçilir
  const oneri = adDuzelt(takmaAdim()).replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9_]/g, ''), ad = adKutu(adGecerli(oneri) ? oneri : ''), s = sifreKutu(true);
  goster(true, form((b, hata) => { const a = adDuzelt(ad.value); if (!adGecerli(a)) { hata.textContent = 'Kullanıcı adı 3-20 karakter olsun: harf, rakam ve alt çizgi.'; ad.focus(); return; } const z = sifreHatasi(s.i.value, a); if (z) { hata.textContent = z; s.i.focus(); return; } calis(b, hata, async () => kodGoster(await hesapAc(a, s.i.value))); },
    el('label', {}, 'Kullanıcı adı', ad), el('label', {}, 'Şifre', s.kutu), el('p', { class: 'soluk' }, 'En az 10 karakter. Kayıtların telefonundan çıkmadan bu şifreyle kilitlenir, uygulamayı yöneten de okuyamaz.'), gonder('Hesap aç')), geri());
}
function kodGoster(kod) {
  const h = hesap(), tamam = el('input', { type: 'checkbox' }), not = el('p', { class: 'iyi', role: 'status' }), hata = hataKutu(), metin = `Gym ve Food kurtarma kodum\nKullanıcı adı: ${h.ad}\nKod: ${kod}`;
  goster(true, el('p', {}, el('b', {}, 'Kurtarma kodun')), el('p', { class: 'kurtarma' }, kod), el('p', {}, 'Şifreni unutursan yeni telefonda bununla girersin. Bir daha gösterilmez, bizde de kopyası yok. Notlar’a ya da parola uygulamana kaydet, kimseyle paylaşma.'),
    el('div', { class: 'dizi' }, dugme('Kopyala', async () => { try { await navigator.clipboard.writeText(metin); not.textContent = 'Kopyalandı. Şimdi bir yere yapıştır.'; } catch { not.textContent = 'Kopyalanamadı, kodu elle yaz.'; } }), navigator.share && dugme('Kaydet ya da kendine gönder', () => navigator.share({ text: metin }).catch(() => {})), not, el('label', { class: 'onay' }, tamam, 'Kodu sakladım'), hata,
      el('button', { type: 'button', class: 'ana', onclick: (e) => { if (!tamam.checked) { hata.textContent = 'Önce kodu bir yere kaydet, sonra kutuyu işaretle.'; return; } calis(e.currentTarget, hata, async () => { kodSaklandi(); if (hesap().karar) return durum(); if (telefonDolu()) { await yedekle(); yenile(); durum(hesap().karar ? '' : 'Hazır. İlk yedeğin alındı.'); } else durum('Hazır. Kayıt girdikçe yedeklenecek.'); }); } }, 'Tamam')));
}
function giris(ad0 = '', not = '') {
  const ad = adKutu(ad0), s = sifreKutu(false);
  goster(true, not && el('p', {}, not), form((b, hata) => { if (!ad.value.trim() || !s.i.value) { hata.textContent = 'Kullanıcı adını ve şifreni yaz.'; return; } calis(b, hata, async () => { await hesapGir(ad.value, s.i.value); await girince(); }); }, el('label', {}, 'Kullanıcı adı', ad), el('label', {}, 'Şifre', s.kutu), gonder('Giriş yap')), el('div', { class: 'dizi' }, dugme('Şifremi unuttum', () => unuttum(ad.value)), hesap()?.kapali ? cikisDugmesi() : geri(() => durum())));
}
async function girince(sonra = () => durum('Giriş yaptın.')) { if (hesap().karar && !telefonDolu()) { await yedektenDon(); yenile(); durum('Hoş geldin. Kayıtların geri geldi.'); } else sonra(); }
function secim() { // hem hesapta hem telefonda kayıt var; karar verilmeden hiçbirine dokunulmaz
  const h = hesap(), hata = hataKutu();
  goster(true, el('p', {}, el('b', {}, h.cakisma ? 'Başka bir telefondan yeni yedek gelmiş. ' : 'İki yerde de kayıt var. '), 'Hangisi kalsın?'), hata, el('div', { class: 'dizi' },
    el('button', { type: 'button', class: 'secenek', onclick: () => onay('Bu telefondaki kayıtlar silinir, yerine hesabındaki yedek gelir.', 'Hesaptakini getir', async () => { await yedektenDon(); yenile(); durum('Kayıtların geri geldi.'); }) }, el('b', {}, 'Hesabımdaki yedek'), el('small', {}, h.sunucuAn ? zaman(h.sunucuAn) : '')),
    el('button', { type: 'button', class: 'secenek', onclick: () => onay('Bu telefondaki kayıtlar kalır ve hesabına yeni yedek olarak yazılır.', 'Bu telefondakiler kalsın', async () => { await yedekle(true); yenile(); durum('Bu telefondaki kayıtlar yedeklendi.'); }) }, el('b', {}, 'Bu telefondakiler'), el('small', {}, 'Şu an gördüğün kayıtlar')), cikisDugmesi()));
}
function unuttum(ad0 = '') {
  const ad = adKutu(ad0), kod = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 30, placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX' });
  goster(true, el('p', {}, 'Hesabı açarken sakladığın kurtarma kodunu yaz. Başka telefonunda oturumun açıksa kod gerekmez, oradan Hesap ayarları → Şifremi değiştir de.'), form((b, hata) => { if (kodDuzelt(kod.value).length !== 20) { hata.textContent = 'Kurtarma kodu 20 harf ve rakamdan oluşur.'; return; } calis(b, hata, async () => { await hesapKurtar(ad.value, kod.value); await girince(() => {}); yeniSifre('Girdin. Şimdi yeni bir şifre belirle.'); }); }, el('label', {}, 'Kullanıcı adı', ad), el('label', {}, 'Kurtarma kodu', kod), gonder('Devam')), geri(() => giris(ad.value)));
}
function yeniSifre(not = 'Yeni şifre belirleyince diğer telefonlarda oturumun kapanır. Yedeklerin durur.') {
  const h = hesap(), s = sifreKutu(true); goster(true, el('p', {}, not), form((b, hata) => { const z = sifreHatasi(s.i.value, h.ad); if (z) { hata.textContent = z; return; } calis(b, hata, async () => { await sifreDegistir(s.i.value); durum('Şifren değişti.'); }); }, el('input', { type: 'text', name: 'username', autocomplete: 'username', value: h.ad, hidden: true }), el('label', {}, 'Yeni şifre', s.kutu), gonder('Şifreyi kaydet')), geri(() => durum()));
}
// Arka plandaki yedek bitince yalnız durum ekranı tazelenir; kurtarma kodu ya da yarım form silinmesin
export const kayitEkrani = () => kayit(), girisEkrani = () => giris();
export function hesapKur(ciz, sec) { yenile = ciz; kopekSec = sec; isaret(); otomatikYedek(() => { isaret(); ciz(); if ($('yedek').open && $('hesap-bolum').querySelector('.durum-ekrani') && !$('hesap-bolum').querySelector('.iyi')) durum(); }); }
