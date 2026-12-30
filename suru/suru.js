// Sürü sayfası: ortak zincir, bugün kim tamamladı, haftalık kapışma
import '../ortak/cevrimdisi.js';
import { otomatikYedek } from '../ortak/hesap.js';
import * as H from '../food/hesap.js';
import { el, tr } from '../food/arac.js';
import { foodAdi } from '../ortak/kopru.js';
import { KARAKTERLER, durus, gecerli, gorsel, gorselleriHazirla, karakterim, kimlik, kimlikYaz, takmaAdim } from '../ortak/karakter.js';
import { karakterSecici } from '../ortak/karakter-secici.js';
import { HAK, OLCU, adlar, akisMetni, gecenGorevler, gorev, siralama } from '../ortak/suru-hesap.js';
import { TERCIH, bildirimAc, bildirimEsitle, bildirimHali, bildirimKapat, hazirlan, tercihYaz, tercihler } from '../ortak/bildirim.js';
import { EN_COK_SURU, davetGecerli, davetKodu, kodYenile, sirGir, ligAyar, ligOku, rekorAdiAcik, rekorAdiYaz, suruAkis, suruDurt, suruMesajSil, suruTepki, suruYaz, suruYenile, suruAyril, suruCikar, suruEsitle, suruGuncelle, suruHali, suruHalleri, suruKatil, suruKur, suruSec, uyelikler } from '../ortak/suru-baglanti.js';

const $ = (s) => document.querySelector(s), img = (src, ek = {}) => el('img', { src, alt: '', draggable: 'false', ...ek });
const KOPEK = new Proxy({}, { get: (_, k) => { const a = gecerli(k) ? k : 'findik'; return { dur: durus(a), kupa: gorsel(a, 'kupa'), yat: gorsel(a, 'dinlen') }; } }); // tanınmayan köpek yerine Sosis
const GUN = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'], KEMIK = '../food/gorsel/i-kemik.webp';
let sekme = 'bugun', akis = null, lig = null, tepkiAcik = null, taslak = '', bolum = 'gym', olcu = 'hacim', kayma = 0, haberZ;
const haber = (m) => { const e = $('#haber'); e.textContent = m; e.classList.add('acik-haber'); clearTimeout(haberZ); haberZ = setTimeout(() => e.classList.remove('acik-haber'), 3200); };
const ust = (ad, sag) => el('div', { class: 'ust' }, el('a', { class: 'yuvarlak', href: '../', 'aria-label': 'Ana ekrana dön' }, '‹'), el('h1', {}, ad), sag);
const dilimli = (ad, sec, secili, f, sinif = 'dilimli') => el('div', { class: sinif, role: 'group', 'aria-label': ad }, Object.entries(sec).map(([k, m]) => el('button', { type: 'button', 'aria-pressed': String(k === secili), onclick: () => f(k) }, m)));
const pencere = (baslik, ...ic) => { const k = $('#pencere'); k.replaceChildren(el('div', { class: 'd-ust' }, el('h2', { id: 'pencere-baslik' }, baslik), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')), ...ic); if (!k.open) k.showModal(); k.scrollTop = 0; return k; };
async function paylas(metin) { // paylaşım menüsü yoksa panoya
  if (navigator.share) { try { await navigator.share({ text: metin }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(metin); haber('Kopyalandı, arkadaşına yapıştırabilirsin.'); } catch { haber('Paylaşılamadı.'); }
}
// Düğmeyi iş bitene kadar kilitler, hatayı olduğu yerde gösterir
async function calis(b, hata, is) { b.disabled = true; hata.textContent = ''; try { await is(); } catch (e) { hata.textContent = e.message; if (e.kod === 'UYE_YOK') { $('#pencere').close(); ciz(); } } finally { b.disabled = false; } }

/* ---------- Sürüsü olmayan ---------- */
const gelenKod = (new URLSearchParams(location.hash.slice(1)).get('kod') || '').replace(/[^0-9a-z]/gi, '').slice(0, 20).toUpperCase(); if (location.hash) history.replaceState(null, '', location.pathname);
function kimlikAlanlari(takma = (takmaAdim() || foodAdi()).slice(0, 16)) {
  const ad = el('input', { type: 'text', maxlength: 16, autocomplete: 'off', value: takma }), k = karakterim(), secici = karakterSecici(k ?? 'demir');
  const kutu = k ? el('details', { class: 'kopegim' }, el('summary', {}, img(durus(k)), el('span', {}, el('b', {}, KARAKTERLER[k].ad), el('small', {}, 'Köpeğini değiştir'))), secici) : secici;
  return { alanlar: [el('label', {}, 'Takma adın', ad), kutu], oku: () => { const v = { takma: ad.value.trim(), avatar: secici.oku() }; kimlikYaz({ karakter: v.avatar, ...(kimlik().takma ? {} : { takma: v.takma }) }); return v; }, dogru: () => ad.value.trim().length >= 2 };
}
const gorunenler = () => el('div', { class: 'dizi' }, el('p', { class: 'ikincil' }, 'Sürüdekiler bunları görür:'), el('ul', { class: 'acik' }, ['Takma adın ve köpeğin', 'Her gün: antrenman, set, kaldırdığın toplam kilo, rekor sayın', 'Kaç öğün yazdığın, kalori ve protein hedefini tutturup tutturmadığın', 'Antrenmanını bitirdiğin ve yazdığın mesajlar. Mesajlar şifrelidir, 30 gün sonra silinir'].map((x) => el('li', {}, x))), el('p', { class: 'ikincil' }, 'Bunlar telefonundan hiç çıkmaz:'), el('ul', { class: 'acik gizli' }, ['Kilon, ne yediğin, kaç kalori aldığın, harcaman'].map((x) => el('li', {}, x))));
function girisAc(kur) {
  const hata = el('p', { class: 'hata', role: 'alert' }), k = kimlikAlanlari(), alan = kur ? el('input', { type: 'text', maxlength: 24, autocomplete: 'off', placeholder: 'Örneğin Demir Sürüsü' }) : el('input', { type: 'text', id: 'kod-kutu', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: gelenKod });
  const b = el('button', { type: 'button', class: 'ana', onclick: () => {
    const v = alan.value.trim(), kod = davetKodu(v); if (kur ? v.length < 2 : !davetGecerli(kod)) { hata.textContent = kur ? 'Sürüne en az 2 harflik bir ad ver.' : 'Davet kodu 20 harf ve rakamdan oluşur. Mesajdaki kodun tamamını yapıştır.'; alan.focus(); return; } if (!k.dogru()) { hata.textContent = 'Takma adın en az 2 harf olsun.'; return; }
    calis(b, hata, async () => { await (kur ? suruKur({ ad: v, ...k.oku() }) : suruKatil({ kod, ...k.oku() })); $('#pencere').close(); ciz(); window.scrollTo(0, 0); haber(kur ? 'Sürün kuruldu. Şimdi arkadaşlarını çağır.' : 'Sürüye katıldın!'); });
  } }, kur ? 'Sürüyü kur' : 'Katıl');
  pencere(kur ? 'Sürü kur' : 'Sürüye katıl', el('div', { class: 'dizi' }, el('label', {}, kur ? 'Sürünün adı' : 'Davet kodu', alan), ...k.alanlar, gorunenler(), hata, b));
}
function bosSayfa() {
  return [el('section', { class: 'sahne' }, ust('Sürü'), el('div', { class: 'zincir' }, el('span', {}, 'Zinciri birlikte tutun')), el('div', { class: 'parti' }, ['pasa', 'boncuk', 'kangal'].map((k) => el('div', { class: 'uye' }, img(durus(k)))))),
    el('div', { class: 'govde' }, el('div', { class: 'kutu dizi' }, el('p', {}, 'Arkadaşlarınla ortak bir zinciriniz olur. O gün antrenman ya da egzersiz yapan, veya en az iki öğün yazan gününü tamamlar.'), el('p', {}, el('b', {}, `Haftada bütün sürünün toplam ${HAK} hakkı var. `), 'Kim kaçırırsa ortak haktan gider. Bitince kaçıran olursa zincir herkes için sıfırlanır.'),
      el('button', { type: 'button', class: 'ana', onclick: () => girisAc(!gelenKod) }, gelenKod ? 'Sürüye katıl' : 'Sürü kur'), el('button', { type: 'button', onclick: () => girisAc(Boolean(gelenKod)) }, gelenKod ? 'Yeni sürü kur' : 'Kodum var, katıl'),
      gelenKod && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && el('p', { class: 'ikincil' }, `Uygulama ana ekranında ekliyse oradan aç, Sürü'ye gir ve bu kodu yaz: ${grupla(gelenKod)}. Burada katılırsan kayıtların uygulamadakiyle birleşmez.`)))];
}

/* ---------- Sürü ---------- */
const grupla = (k) => k.replace(/(.{4})(?=.)/g, '$1-');
const uygulama = new URL('../', location.href).href, davet = (s) => `${s.ad} sürüsüne katıl! 🐾\nUygulama: ${uygulama}\nDavet kodu: ${grupla(s.davet)}\nUygulamayı ana ekranına ekle, oradan aç. Köpeğini seçince kodu soracak.`;
const kacirdi = (s, l) => { const ben = l.some((u) => u.id === s.ben), d = l.filter((u) => u.id !== s.ben).map((u) => u.takma); return !ben ? `${adlar(d)} kaçırdı` : d.length ? `${adlar(['sen', ...d])} kaçırdınız` : 'sen kaçırdın'; };
function zincirSozu(s) { // en önemli tek haber
  const kim = adlar(s.bekleyen.map((u) => (u.id === s.ben ? 'sen' : u.takma))), dun = s.hafta.find((g) => g.gun === H.gunKaydir(H.gunAnahtari(), -1));
  const ilk = s.uyeler.length === 1 ? 'Sürüde şimdilik yalnız sen varsın.' : !s.bekleyen.length && s.tamam.length ? 'Bugün herkes tamam. Zincir sağlam!' : s.bekleyen.length ? `Bugün beklenen: ${kim}.` : 'Bugün ilk tamamlayan sen ol.';
  const iki = s.kirik && H.gunNo(H.gunAnahtari()) - H.gunNo(s.kirik.gun) <= 2 ? `Zincir ${s.kirik.gun === H.gunKaydir(H.gunAnahtari(), -1) ? 'dün' : 'önceki gün'} kırıldı. Yenisi başladı, hep birlikte.` : dun?.durum === 'hak' ? `Dün ${kacirdi(s, dun.eksik)}, ortak haktan ${dun.eksik.length} gitti.` : !s.kalan ? 'Bu hafta hak kalmadı. Kaçıran olursa zincir herkes için kırılır.' : s.benTamam ? '' : 'Sen de antrenmanını yap ya da iki öğün yaz.';
  return [ilk, iki];
}
function lafAt(s, l, o) { // yarıştırır, küçük düşürmez
  const ben = l.find((x) => x.u.id === s.ben), bir = l.filter((x) => x.birinci), f = (n) => `${tr(n, o.basamak && n % 1 ? 1 : 0)} ${o.birim}`; if (l.length < 2) return 'Rakip çağır da kapışma başlasın.'; if (!bir.length) return kayma ? 'O hafta bu dalda ses çıkmamış.' : 'Hafta boş duruyor. İlk hamle senden gelsin.';
  if (ben.birinci) return bir.length > 1 ? `Başa baş gidiyorsunuz, ${f(ben.n)}. Bir adım daha at.` : `Zirve sende, ${f(ben.n)}. ${l[1].u.takma} arkandan geliyor, gevşeme.`;
  return `${adlar(bir.map((x) => x.u.takma))} önde, ${f(bir[0].n)}. Sende ${f(ben.n)}. ${kayma ? 'Bu hafta sıra sende.' : 'Yakalarsın.'}`;
}
function kapisma(s) {
  const bas = H.gunKaydir(H.haftaBasi(H.gunAnahtari()), kayma * 7), o = OLCU[olcu], l = siralama(s.uyeler, olcu, bas), enCok = Math.max(1e-9, l[0].n), yaz = (n) => tr(n, o.basamak && n % 1 ? 1 : 0);
  return el('div', { class: 'kutu' }, dilimli('Bölüm', { gym: 'Gym', food: 'Food' }, bolum, (b) => { bolum = b; olcu = b === 'gym' ? 'hacim' : 'tam'; ciz(); }),
    dilimli('Ne yarışsın?', Object.fromEntries(Object.entries(OLCU).filter(([, x]) => x.bolum === bolum).map(([k, x]) => [k, x.ad])), olcu, (k) => { olcu = k; ciz(); }, 'olculer'), dilimli('Hafta', { 0: 'Bu hafta', '-1': 'Geçen hafta' }, String(kayma), (k) => { kayma = Number(k); ciz(); }),
    el('div', { class: 'laf', style: 'margin-top:14px' }, img(KOPEK.demir.dur), el('p', {}, lafAt(s, l, o))),
    el('ol', { class: 'sira' }, l.map((x) => el('li', { class: `${x.birinci ? 'birinci ' : ''}${x.u.id === s.ben ? 'ben' : ''}` }, img(x.birinci ? KOPEK[x.u.avatar].kupa : KOPEK[x.u.avatar].dur), el('b', {}, `${x.sira}. ${x.u.takma}${x.u.id === s.ben ? ' (sen)' : ''}`), el('strong', {}, yaz(x.n), el('small', {}, ` ${o.birim}`)), el('progress', { max: 100, value: Math.round((x.n / enCok) * 100), 'aria-label': `${x.u.takma}: ${yaz(x.n)} ${o.birim}` })))));
}
function sonGorulme(u) { const g = H.gunNo(H.gunAnahtari()) - H.gunNo(H.gunAnahtari(new Date(u.son))); return g <= 0 ? 'bugün girdi' : g === 1 ? 'dün girdi' : `${g} gündür girmedi`; }
function bildirimAyari() {
  if (bildirimHali() !== 'acik') return []; const hata = el('p', { class: 'hata', role: 'alert' }), t = tercihler();
  return [el('p', {}, el('b', {}, 'Bildirimler')), ...Object.entries(TERCIH).map(([k, ad]) => el('label', { class: 'anahtar' }, el('span', {}, ad), el('input', { type: 'checkbox', checked: t[k], onchange: async (e) => { const i = e.currentTarget, once = t[k]; t[k] = i.checked; hata.textContent = ''; try { await tercihYaz(t); } catch (h) { t[k] = i.checked = once; hata.textContent = h.message; } } }))), hata,
    el('button', { type: 'button', class: 'sade', onclick: (e) => calis(e.currentTarget, hata, async () => { await bildirimKapat(); $('#pencere').close(); ciz(); haber('Bildirimler kapandı.'); }) }, 'Bildirimleri kapat')];
}
function ayarAc(s) {
  const ben = s.uyeler.find((u) => u.id === s.ben), k = kimlikAlanlari(ben.takma), hata = el('p', { class: 'hata', role: 'alert' });
  const kaydet = el('button', { type: 'button', class: 'ana', onclick: () => { if (!k.dogru()) { hata.textContent = 'Takma adın en az 2 harf olsun.'; return; } calis(kaydet, hata, async () => { const v = k.oku(); await suruGuncelle(v.takma, v.avatar); $('#pencere').close(); ciz(); haber('Kaydedildi.'); }); } }, 'Kaydet');
  const onay = (soru, dugme, is) => { const h = el('p', { class: 'hata', role: 'alert' }), b = el('button', { type: 'button', class: 'ana', onclick: () => calis(b, h, is) }, dugme); pencere('Emin misin?', el('div', { class: 'dizi' }, el('p', {}, soru), h, b)); };
  pencere('Sürü ayarları', el('div', { class: 'dizi' }, ...k.alanlar, hata, kaydet, el('div', { class: 'uyeler' }, s.uyeler.map((u) => el('div', {}, el('span', {}, el('b', {}, u.takma), el('small', {}, `${u.kurucu ? 'Kurucu, ' : ''}${sonGorulme(u)}`)), (ben.kurucu || Date.now() - new Date(u.son) > 3 * 864e5) && u.id !== s.ben && el('button', { type: 'button', class: 'tehlike', onclick: () => onay(`${u.takma} sürüden çıkarılsın mı? Sürüdeki sayıları silinir, kendi telefonundaki kayıtları durur. Eski davet kodu geçersiz olur.`, 'Sürüden çıkar', async () => { await suruCikar(u.id); $('#pencere').close(); ciz(); haber(`${u.takma} çıkarıldı. Davet kodu da yenilendi.`); }) }, 'Çıkar')))), el('p', { class: 'ikincil' }, '3 gündür girmeyeni herkes çıkarabilir. Diğerlerini yalnız kurucu çıkarır.'),
    ben.kurucu && el('button', { type: 'button', onclick: () => onay('Davet kodu değişir, eskisiyle artık kimse katılamaz. Sürüdekiler etkilenmez. Kod yanlış ellere geçtiyse bunu yap.', 'Kodu yenile', async () => { await kodYenile(); $('#pencere').close(); ciz(); haber('Davet kodu yenilendi.'); }) }, 'Davet kodunu yenile'),
    el('label', { class: 'anahtar' }, el('span', {}, 'Rekorumda hareketin adı ve kilosu görünsün'), el('input', { type: 'checkbox', checked: rekorAdiAcik(), onchange: (e) => rekorAdiYaz(e.currentTarget.checked) })), ...bildirimAyari(),
    gorunenler(), el('button', { type: 'button', class: 'sade tehlike', onclick: () => onay(`${s.ad} sürüsünden ayrılırsan oradaki takma adın ve sayıların silinir. Telefonundaki kayıtların ve diğer sürülerin durur.`, 'Sürüden ayrıl', async () => { await suruAyril(); $('#pencere').close(); ciz(); haber('Sürüden ayrıldın.'); }) }, 'Sürüden ayrıl')));
}
// Birden çok sürü varsa üstte ad ve zincirleriyle durur
function suruSecimi(s) { const l = suruHalleri(); return l.length < 2 ? '' : el('div', { class: 'suruler', role: 'group', 'aria-label': 'Sürülerin' }, l.map((x) => el('button', { type: 'button', 'aria-pressed': String(x.anahtar === s.anahtar), onclick: () => { suruSec(x.anahtar); kayma = 0; akis = lig = null; ciz(); sekmeAc(sekme); } }, el('b', {}, x.ad), el('small', {}, `${tr(x.zincir)} gün${x.yeni ? `, ${x.yeni} yeni` : x.benTamam ? '' : ', seni bekliyor'}`)))); }
const baskaSuru = () => (uyelikler().length >= EN_COK_SURU ? [] : [el('h2', {}, 'Başka sürü'), el('div', { class: 'kutu dizi' }, el('p', { class: 'ikincil' }, 'Birkaç sürüde birden olabilirsin. Günün hepsinde sayılır, zincirler ve haklar ayrıdır.'), el('div', { class: 'iki' }, el('button', { type: 'button', onclick: () => girisAc(false) }, 'Koda katıl'), el('button', { type: 'button', onclick: () => girisAc(true) }, 'Yeni kur')))]);
/* ---------- Bugün ---------- */
function durtAc(s, u) {
  const metin = `${u.takma}, sürü seni bekliyor! 🐾 Zincir ${s.zincir} günde, bu hafta ${s.kalan ? `ortak ${s.kalan} hak kaldı` : 'hak kalmadı'}. Antrenmanını yap ya da iki öğün yaz.`;
  return suruDurt(u.id).then((gitti) => { akis = null; if (gitti) return haber(`${u.takma} dürtüldü, telefonuna bildirim gitti. 🐾`); pencere(`${u.takma} dürtüldü`, el('div', { class: 'dizi' }, el('p', {}, 'Bildirimi açık değil ya da saat geç, telefonu çalmadı. Uygulamayı açınca akışta görecek.'), el('button', { type: 'button', class: 'ana', onclick: () => paylas(metin) }, 'Mesaj da gönder'))); }, (e) => haber(e.message));
}
function bildirimKutusu() {
  const h = bildirimHali(); if (h === 'acik' || h === 'yok') return ''; const hata = el('p', { class: 'hata', role: 'alert' });
  const yazi = { simge: 'Bildirim için uygulamayı ana ekrandaki simgeden aç. Yoksa Safari’de Paylaş → Ana Ekrana Ekle.', yasak: 'Bildirimler telefon ayarlarından kapalı. Ayarlar → Bildirimler → Gym Food’dan açabilirsin.', kapali: 'Biri dürtünce ya da akşam günün eksik kalınca haber verelim mi? Gece 23.00 ile 08.00 arası telefonun çalmaz.' }[h];
  return el('div', { class: 'kutu dizi bildirim' }, el('p', {}, el('b', {}, 'Bildirimler kapalı')), el('p', { class: 'ikincil' }, yazi), hata, h === 'kapali' && el('button', { type: 'button', class: 'ana', onclick: (e) => calis(e.currentTarget, hata, async () => { await bildirimAc(); ciz(); haber('Bildirimler açıldı.'); }) }, 'Bildirimleri aç'));
}
function gorevKutusu(s) {
  const bugun = H.gunAnahtari(), g = gorev(s.uyeler, H.haftaBasi(bugun), s.ben), eski = gecenGorevler(s.uyeler, bugun);
  return el('div', { class: 'kutu gorev' }, el('p', { class: 'ikincil' }, 'Bu haftanın ortak görevi'), el('p', { class: 'gorev-ad' }, g.ad, g.bitti ? ' 🏅' : ''), el('progress', { max: g.hedef, value: Math.min(g.yapilan, g.hedef), 'aria-label': g.ad }), el('p', {}, el('b', {}, `${tr(g.yapilan)} / ${tr(g.hedef)}`), g.bitti ? ' Tamamladınız!' : `, senin payın ${tr(g.payim)}`),
    eski.length ? el('p', { class: 'ikincil' }, `Geçen haftalar: ${eski.map((x) => (x.bitti ? '🏅' : '○')).join(' ')}`) : '');
}
function bugunSekmesi(s) {
  const bugun = H.gunAnahtari(), [ilk, iki] = zincirSozu(s), digerleri = s.bekleyen.filter((u) => u.id !== s.ben), ISARET = { tam: '✓', kirik: '×', bekliyor: '', bos: '', gelecek: '' };
  const eski = s.an && Date.now() - s.an > 36e5 ? `Son bilgi: ${new Date(s.an).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : '';
  return [el('div', { class: 'kutu durum' }, el('p', {}, ilk), iki && el('p', {}, iki), eski && el('p', { class: 'ikincil' }, eski),
      el('div', { class: 'gunler' }, s.hafta.map((g, i) => el('div', { class: `${g.durum}${g.gun === bugun ? ' simdi' : ''}`, title: g.eksik.length && g.gun < bugun ? adlar(g.eksik.map((u) => u.takma)) : null }, el('i', {}, g.durum === 'hak' ? img(KEMIK, { alt: 'hak kullanıldı' }) : ISARET[g.durum]), GUN[i]))),
      s.uyeler.length === 1 ? el('button', { type: 'button', class: 'ana', onclick: () => paylas(davet(s)) }, 'Arkadaşını çağır') : digerleri.length ? el('div', { class: 'durtler' }, el('span', {}, 'Dürt:'), digerleri.map((u) => el('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; await durtAc(s, u); b.disabled = false; } }, `🐾 ${u.takma}`))) : '',
      s.enUzun > s.zincir ? el('p', { class: 'ikincil not' }, `En uzun zinciriniz ${tr(s.enUzun)} gün.`) : ''),
    bildirimKutusu(), gorevKutusu(s), el('h2', {}, 'Sürüye çağır'), el('div', { class: 'kutu dizi' }, el('div', { class: 'kod' }, el('span', {}, grupla(s.davet)), el('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(grupla(s.davet)); haber('Kod kopyalandı.'); } catch { haber('Kopyalanamadı, kodu elle seç.'); } } }, 'Kopyala')), el('button', { type: 'button', class: s.uyeler.length === 1 ? '' : 'ana', onclick: () => paylas(davet(s)) }, 'Davet gönder')), ...baskaSuru()];
}

/* ---------- Akış ---------- */
const TEPKI = { kas: '💪', ates: '🔥', pati: '🐾', gul: '😂' };
function neZaman(an) { const d = Math.round((Date.now() - new Date(an)) / 60000); return d < 1 ? 'şimdi' : d < 60 ? `${d} dk` : d < 1440 ? `${Math.floor(d / 60)} sa` : new Date(an).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); }
async function akisYukle(eski = false) { const ana = suruHali()?.anahtar; try { const l = await suruAkis(eski ? akis.at(-1).id : null); if (suruHali()?.anahtar !== ana) return; if (eski) { akis = [...akis, ...l]; akis.bitti = l.length < 40; } else { const son = akis?.length > 40 ? akis.filter((x) => !l.length || x.id < l.at(-1).id) : []; const bitti = akis?.bitti; akis = [...l, ...son]; akis.bitti = son.length ? bitti : l.length < 40; } const bilinen = new Set(suruHali().uyeler.map((u) => u.id)); if (l.some((o) => o.uye && !bilinen.has(o.uye))) await suruYenile(); akisCiz(); } catch (e) { if (!akis) { const k = $('#akis'); if (k) k.replaceChildren(el('p', { class: 'hata' }, e.message)); } } }
function akisSatiri(s, o) {
  const u = s.uyeler.find((x) => x.id === o.uye), ben = s.ben, benim = Object.entries(o.tepki).find(([, k]) => k.includes(ben))?.[0], kurucu = s.uyeler.find((x) => x.id === ben)?.kurucu;
  const ver = async (t) => { tepkiAcik = null; const y = benim === t ? null : t; for (const k in o.tepki) o.tepki[k] = o.tepki[k].filter((i) => i !== ben); if (y) (o.tepki[y] ??= []).push(ben); akisCiz(); try { await suruTepki(o.id, y); } catch (e) { haber(e.message); akisYukle(); } };
  return el('li', { class: `${o.tur === 'mesaj' ? 'mesaj' : 'olay'}${o.uye === ben ? ' ben' : ''}` }, u ? img(KOPEK[u.avatar].dur) : el('span', { class: 'emoji' }, o.tur === 'kirildi' ? '💔' : o.tur === 'hak' ? '🦴' : '🔗'),
    el('div', {}, el('p', {}, u && el('b', {}, o.uye === ben ? 'Sen' : u.takma), o.tur === 'mesaj' ? el('span', { class: `balon${o.metin === null ? ' kilitli' : ''}` }, o.metin ?? '🔒 Bu mesaj sende açılmıyor') : `${u ? ' ' : ''}${akisMetni(o, s.uyeler)}`),
      el('div', { class: 'alt' }, el('time', {}, neZaman(o.an)), Object.entries(TEPKI).filter(([k]) => o.tepki[k]?.length).map(([k, e]) => el('button', { type: 'button', class: 'tepki', 'aria-pressed': String(benim === k), title: adlar(o.tepki[k].map((i) => s.uyeler.find((x) => x.id === i)?.takma ?? 'Biri')), onclick: () => ver(k) }, `${e} ${o.tepki[k].length}`)),
        tepkiAcik === o.id ? Object.entries(TEPKI).map(([k, e]) => el('button', { type: 'button', class: 'tepki sec', 'aria-label': `Tepki ver ${e}`, onclick: () => ver(k) }, e)) : el('button', { type: 'button', class: 'tepki ver', 'aria-label': 'Tepki ver', onclick: () => { tepkiAcik = o.id; akisCiz(); } }, '☺+'),
        o.tur === 'mesaj' && (o.uye === ben || kurucu) && tepkiAcik === o.id ? el('button', { type: 'button', class: 'tepki tehlike', onclick: async () => { tepkiAcik = null; try { await suruMesajSil(o.id); akis = akis.filter((x) => x.id !== o.id); akisCiz(); } catch (e) { haber(e.message); } } }, 'Sil') : '')));
}
function akisCiz() { const k = $('#akis'), s = suruHali(); if (!k || !s) return; k.replaceChildren(...(akis ? [akis.length ? el('ul', { class: 'akis' }, akis.map((o) => akisSatiri(s, o))) : el('p', { class: 'ikincil' }, 'Akış henüz boş. İlk mesajı sen yaz ya da antrenmanını bitir, haber buraya düşer.'), akis.length && !akis.bitti ? el('button', { type: 'button', class: 'sade', onclick: () => akisYukle(true) }, 'Daha eskiler') : ''] : [el('p', { class: 'ikincil' }, 'Yükleniyor...')])); }
function akisSekmesi() {
  const kutu = el('textarea', { rows: 1, maxlength: 300, placeholder: 'Sürüye yaz', 'aria-label': 'Mesaj', oninput: () => { taslak = kutu.value; } }), hata = el('p', { class: 'hata', role: 'alert' }); kutu.value = taslak;
  const b = el('button', { type: 'button', class: 'ana', onclick: () => { const m = kutu.value.trim(); if (!m) { kutu.focus(); return; } calis(b, hata, async () => { await suruYaz(m); taslak = kutu.value = ''; await akisYukle(); }); } }, 'Gönder');
  const s = suruHali(), kod = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Güncel davet kodu' }), h2 = el('p', { class: 'hata', role: 'alert' });
  const kilit = el('div', { class: 'kutu dizi' }, el('p', {}, el('b', {}, '🔒 Mesajlar şifreli')), el('p', { class: 'ikincil' }, 'Eski bir davetle katılmışsın. Mesajları okuyup yazmak için sürünün kurucusundan güncel davet kodunu iste, buraya yapıştır.'), kod, h2, el('button', { type: 'button', class: 'ana', onclick: () => { if (sirGir(davetKodu(kod.value))) { akis = null; ciz(); akisYukle(); } else h2.textContent = 'Bu kod bu sürünün güncel davet kodu değil.'; } }, 'Kilidi aç'));
  return [s.sir ? el('div', { class: 'kutu yazma' }, kutu, b, hata) : kilit, el('div', { class: 'kutu', id: 'akis' }), el('p', { class: 'ikincil dip' }, '🔒 Mesajlar telefonunda şifrelenir, yalnız sürüdekiler okur. Uygulamayı yöneten de okuyamaz. 30 gün sonra silinir.')];
}

/* ---------- Lig ---------- */
async function ligYukle() { try { lig = await ligOku(); } catch (e) { lig = { hata: e.message }; } ligCiz(); }
function ligCiz() {
  const k = $('#lig'), s = suruHali(); if (!k || !s) return; const kurucu = s.uyeler.find((u) => u.id === s.ben).kurucu, hata = el('p', { class: 'hata', role: 'alert' }), ay = new Date().toLocaleDateString('tr-TR', { month: 'long' });
  const katil = (x, ad, sinif) => el('button', { type: 'button', class: sinif, onclick: (e) => calis(e.currentTarget, hata, async () => { await ligAyar(x); await ligYukle(); }) }, ad);
  k.replaceChildren(...(!lig ? [el('p', { class: 'ikincil' }, 'Yükleniyor...')] : lig.hata ? [el('p', { class: 'hata' }, lig.hata)] : !lig.katildi ? [el('p', {}, 'Sürüler her ay yarışır. Diğer sürüler yalnız sürünüzün adını, kişi sayısını ve puanını görür; kimlerin olduğunu görmez.'), el('p', { class: 'ikincil' }, lig.sayi ? `Şu an ligde ${lig.sayi} sürü var.` : 'Ligde henüz sürü yok, ilk siz olun.'), hata, kurucu ? katil(true, 'Sürümüzü lige kat', 'ana') : el('p', { class: 'ikincil' }, 'Lige katmayı sürünün kurucusu açabilir.')]
    : [lig.liste.length < 2 ? el('p', {}, 'Şimdilik ligde yalnız siz varsınız. İkinci sürü katılınca yarış başlar.') : '', el('ol', { class: 'sira ligde' }, lig.liste.map((x, i) => el('li', { class: `${i === 0 && lig.liste.length > 1 ? 'birinci ' : ''}${x.biz ? 'ben' : ''}` }, el('span', { class: 'emoji' }, ['🥇', '🥈', '🥉'][i] ?? String(i + 1)), el('b', {}, x.ad), el('strong', {}, tr(x.puan), el('small', {}, ' puan')), el('small', { class: 'ikincil' }, `${x.uye} kişi, günlerin %${x.oran}’i tamam, zincir ${x.zincir}`)))), el('p', { class: 'ikincil' }, `Puan: ${ay} ayında tamamlanan günlerin yüzdesi + zincir (en çok 31). Kalabalık sürü avantajlı olmaz, her ay sıfırdan başlar.`), hata, kurucu ? katil(false, 'Ligden çık', 'sade') : '']));
}

function suruSayfasi(s) {
  const tamam = new Set(s.tamam.map((u) => u.id)), yeni = sekme === 'akis' ? 0 : s.yeni, dar = sekme !== 'bugun';
  return [el('section', { class: `sahne${dar ? ' dar' : ''}` }, ust(s.ad, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sürü ayarları', onclick: () => ayarAc(s) }, img('../food/gorsel/i-ayar.webp', { width: 28, height: 28 }))), suruSecimi(s),
    el('div', { class: 'zincir' }, el('b', {}, tr(s.zincir)), el('span', {}, 'günlük zincir')), el('div', { class: 'haklar' }, Array.from({ length: HAK }, (_, i) => img(KEMIK, { class: i < s.kalan ? '' : 'bitti' })), el('span', {}, s.kalan ? `Bu hafta ortak ${s.kalan} hak kaldı` : 'Bu hafta ortak hak bitti')),
    dar ? '' : el('div', { class: `parti${s.uyeler.length > 6 ? ' kalabalik cok' : s.uyeler.length > 3 ? ' kalabalik' : ''}` }, s.uyeler.map((u) => el('div', { class: `uye${tamam.has(u.id) ? '' : ' bekliyor'}` }, img(tamam.has(u.id) ? KOPEK[u.avatar].dur : KOPEK[u.avatar].yat), el('b', {}, u.id === s.ben ? 'Sen' : u.takma), el('small', {}, tamam.has(u.id) ? '✓ tamam' : 'bekleniyor'))))),
    el('div', { class: 'govde' }, dilimli('Sürü bölümleri', { bugun: 'Bugün', akis: yeni ? `Akış (${yeni})` : 'Akış', kapisma: 'Kapışma' }, sekme, (k) => { sekmeAc(k); window.scrollTo(0, 0); }, 'dilimli sekmeler'),
      ...(sekme === 'akis' ? akisSekmesi() : sekme === 'kapisma' ? [kapisma(s), el('h2', {}, 'Sürü ligi'), el('div', { class: 'kutu dizi', id: 'lig' })] : bugunSekmesi(s)))];
}
function sekmeAc(k) { sekme = k; ciz(); if (!suruHali()) return; if (k === 'akis') akisYukle(); if (k === 'kapisma') ligYukle(); }
setInterval(() => { if (sekme === 'akis' && document.visibilityState === 'visible' && suruHali() && !tepkiAcik && !$('dialog[open]')) akisYukle(); }, 15000);
function ciz() {
  const y = window.scrollY, s = suruHali();
  $('#kok').replaceChildren(...(s ? suruSayfasi(s) : uyelikler().length ? [el('section', { class: 'sahne' }, ust('Sürü'), el('div', { class: 'zincir' }, el('span', {}, 'Sürüne bakıyorum...')), el('div', { class: 'parti' }, el('div', { class: 'uye' }, img(KOPEK.findik.dur))))] : bosSayfa())); if (sekme === 'akis') akisCiz(); if (sekme === 'kapisma') ligCiz(); window.scrollTo(0, y);
}
ciz(); suruEsitle((cikan) => { if (cikan.length) haber(`Artık bu sürüde değilsin: ${adlar(cikan)}`); if (!$('dialog[open]') && document.activeElement?.tagName !== 'TEXTAREA') ciz(); bildirimEsitle(); }); if (uyelikler().length && bildirimHali() === 'kapali') hazirlan();
if (gelenKod) { const x = suruHalleri().find((y) => y.kod === gelenKod.slice(0, 8)); if (x) { sirGir(gelenKod); suruSec(x.anahtar); ciz(); } else girisAc(false); }
window.addEventListener('pageshow', (e) => { if (e.persisted) ciz(); });
otomatikYedek();
gorselleriHazirla();
