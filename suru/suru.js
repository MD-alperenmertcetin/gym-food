// Sürü sayfası: ortak zincir, bugün kim tamamladı, haftalık kapışma
import '../ortak/cevrimdisi.js';
import { otomatikYedek } from '../ortak/hesap.js';
import * as H from '../food/hesap.js';
import { el, tr } from '../food/arac.js';
import { foodAdi } from '../ortak/kopru.js';
import { HAK, OLCU, adlar, siralama } from '../ortak/suru-hesap.js';
import { EN_COK_SURU, suruAyril, suruCikar, suruEsitle, suruGuncelle, suruHali, suruHalleri, suruKatil, suruKur, suruSec, uyelikler } from '../ortak/suru-baglanti.js';

const $ = (s) => document.querySelector(s), img = (src, ek = {}) => el('img', { src, alt: '', draggable: 'false', ...ek });
const KOPEK = { demir: { ad: 'Demir', dur: '../gym/gorsel/demir-pazi.webp', kupa: '../gym/gorsel/demir-kupa.webp', yat: '../gym/gorsel/demir-dinlen.webp' }, boncuk: { ad: 'Boncuk', dur: '../gym/gorsel/boncuk-selam.webp', kupa: '../gym/gorsel/boncuk-kupa.webp', yat: '../gym/gorsel/boncuk-dinlen.webp' }, findik: { ad: 'Sosis', dur: '../food/gorsel/k-otur.webp', kupa: '../food/gorsel/k-madalya.webp', yat: '../food/gorsel/k-uyku.webp' } };
const GUN = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'], KEMIK = '../food/gorsel/i-kemik.webp';
let bolum = 'gym', olcu = 'hacim', kayma = 0, haberZ;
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
const gelenKod = (new URLSearchParams(location.hash.slice(1)).get('kod') || '').replace(/[^0-9a-z]/gi, '').slice(0, 8).toUpperCase(); if (location.hash) history.replaceState(null, '', location.pathname);
function kimlikAlanlari(takma = foodAdi().slice(0, 16), avatar = 'demir') {
  const ad = el('input', { type: 'text', maxlength: 16, autocomplete: 'off', value: takma });
  const kutu = el('div', { class: 'kopekler', role: 'radiogroup', 'aria-label': 'Köpeğin' }, Object.entries(KOPEK).map(([k, v]) => el('label', {}, el('input', { type: 'radio', name: 'kopek', value: k, checked: k === avatar }), el('span', {}, img(v.dur), v.ad))));
  return { alanlar: [el('label', {}, 'Takma adın', ad), kutu], oku: () => ({ takma: ad.value.trim(), avatar: kutu.querySelector(':checked').value }), dogru: () => ad.value.trim().length >= 2 };
}
const gorunenler = () => el('div', { class: 'dizi' }, el('p', { class: 'ikincil' }, 'Sürüdekiler bunları görür:'), el('ul', { class: 'acik' }, ['Takma adın ve köpeğin', 'Her gün: antrenman, set, kaldırdığın toplam kilo, rekor sayın', 'Kaç öğün yazdığın, kalori ve protein hedefini tutturup tutturmadığın'].map((x) => el('li', {}, x))), el('p', { class: 'ikincil' }, 'Bunlar telefonundan hiç çıkmaz:'), el('ul', { class: 'acik gizli' }, ['Kilon, ne yediğin, kaç kalori aldığın, harcaman'].map((x) => el('li', {}, x))));
function girisAc(kur) {
  const hata = el('p', { class: 'hata', role: 'alert' }), s0 = suruHali(), ben0 = s0?.uyeler.find((u) => u.id === s0.ben), k = ben0 ? kimlikAlanlari(ben0.takma, ben0.avatar) : kimlikAlanlari(), alan = kur ? el('input', { type: 'text', maxlength: 24, autocomplete: 'off', placeholder: 'Örneğin Demir Sürüsü' }) : el('input', { type: 'text', id: 'kod-kutu', maxlength: 9, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: gelenKod });
  const b = el('button', { type: 'button', class: 'ana', onclick: () => {
    const v = alan.value.trim(), kod = v.replace(/[^0-9a-z]/gi, '').toUpperCase(); if (kur ? v.length < 2 : kod.length !== 8) { hata.textContent = kur ? 'Sürüne en az 2 harflik bir ad ver.' : 'Sürü kodu 8 harf ve rakamdan oluşur.'; alan.focus(); return; } if (!k.dogru()) { hata.textContent = 'Takma adın en az 2 harf olsun.'; return; }
    calis(b, hata, async () => { await (kur ? suruKur({ ad: v, ...k.oku() }) : suruKatil({ kod, ...k.oku() })); $('#pencere').close(); ciz(); window.scrollTo(0, 0); haber(kur ? 'Sürün kuruldu. Şimdi arkadaşlarını çağır.' : 'Sürüye katıldın!'); });
  } }, kur ? 'Sürüyü kur' : 'Katıl');
  pencere(kur ? 'Sürü kur' : 'Sürüye katıl', el('div', { class: 'dizi' }, el('label', {}, kur ? 'Sürünün adı' : 'Sürü kodu', alan), ...k.alanlar, gorunenler(), hata, b));
}
function bosSayfa() {
  return [el('section', { class: 'sahne' }, ust('Sürü'), el('div', { class: 'zincir' }, el('span', {}, 'Zinciri birlikte tutun')), el('div', { class: 'parti' }, Object.values(KOPEK).map((k) => el('div', { class: 'uye' }, img(k.dur))))),
    el('div', { class: 'govde' }, el('div', { class: 'kutu dizi' }, el('p', {}, 'Arkadaşlarınla ortak bir zinciriniz olur. O gün antrenman ya da egzersiz yapan, veya en az iki öğün yazan gününü tamamlar.'), el('p', {}, el('b', {}, `Haftada bütün sürünün toplam ${HAK} hakkı var. `), 'Kim kaçırırsa ortak haktan gider. Bitince kaçıran olursa zincir herkes için sıfırlanır.'),
      el('button', { type: 'button', class: 'ana', onclick: () => girisAc(!gelenKod) }, gelenKod ? 'Sürüye katıl' : 'Sürü kur'), el('button', { type: 'button', onclick: () => girisAc(Boolean(gelenKod)) }, gelenKod ? 'Yeni sürü kur' : 'Kodum var, katıl'),
      gelenKod && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && el('p', { class: 'ikincil' }, `Uygulama ana ekranında ekliyse oradan aç, Sürü'ye gir ve bu kodu yaz: ${gelenKod}. Burada katılırsan kayıtların uygulamadakiyle birleşmez.`)))];
}

/* ---------- Sürü ---------- */
const uygulama = new URL('../', location.href).href, davet = (s) => `${s.ad} sürüsüne katıl! 🐾\nUygulama: ${uygulama}\nSürü kodu: ${s.kod}\nAna ekrandaki Sürü'ye girip kodu yaz.`;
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
function ayarAc(s) {
  const ben = s.uyeler.find((u) => u.id === s.ben), k = kimlikAlanlari(ben.takma, ben.avatar), hata = el('p', { class: 'hata', role: 'alert' });
  const kaydet = el('button', { type: 'button', class: 'ana', onclick: () => { if (!k.dogru()) { hata.textContent = 'Takma adın en az 2 harf olsun.'; return; } calis(kaydet, hata, async () => { const v = k.oku(); await suruGuncelle(v.takma, v.avatar); $('#pencere').close(); ciz(); haber('Kaydedildi.'); }); } }, 'Kaydet');
  const onay = (soru, dugme, is) => { const h = el('p', { class: 'hata', role: 'alert' }), b = el('button', { type: 'button', class: 'ana', onclick: () => calis(b, h, is) }, dugme); pencere('Emin misin?', el('div', { class: 'dizi' }, el('p', {}, soru), h, b)); };
  pencere('Sürü ayarları', el('div', { class: 'dizi' }, ...k.alanlar, hata, kaydet, el('div', { class: 'uyeler' }, s.uyeler.map((u) => el('div', {}, el('span', {}, el('b', {}, u.takma), el('small', {}, `${u.kurucu ? 'Kurucu, ' : ''}${sonGorulme(u)}`)), (ben.kurucu || Date.now() - new Date(u.son) > 3 * 864e5) && u.id !== s.ben && el('button', { type: 'button', class: 'tehlike', onclick: () => onay(`${u.takma} sürüden çıkarılsın mı? Sürüdeki sayıları silinir, kendi telefonundaki kayıtları durur.`, 'Sürüden çıkar', async () => { await suruCikar(u.id); $('#pencere').close(); ciz(); haber(`${u.takma} çıkarıldı.`); }) }, 'Çıkar')))), el('p', { class: 'ikincil' }, '3 gündür girmeyeni herkes çıkarabilir. Diğerlerini yalnız kurucu çıkarır.'),
    gorunenler(), el('button', { type: 'button', class: 'sade tehlike', onclick: () => onay(`${s.ad} sürüsünden ayrılırsan oradaki takma adın ve sayıların silinir. Telefonundaki kayıtların ve diğer sürülerin durur.`, 'Sürüden ayrıl', async () => { await suruAyril(); $('#pencere').close(); ciz(); haber('Sürüden ayrıldın.'); }) }, 'Sürüden ayrıl')));
}
// Birden çok sürü varsa üstte ad ve zincirleriyle durur
function suruSecimi(s) { const l = suruHalleri(); return l.length < 2 ? '' : el('div', { class: 'suruler', role: 'group', 'aria-label': 'Sürülerin' }, l.map((x) => el('button', { type: 'button', 'aria-pressed': String(x.anahtar === s.anahtar), onclick: () => { suruSec(x.anahtar); kayma = 0; ciz(); } }, el('b', {}, x.ad), el('small', {}, `${tr(x.zincir)} gün${x.benTamam ? '' : ', seni bekliyor'}`)))); }
const baskaSuru = () => (uyelikler().length >= EN_COK_SURU ? [] : [el('h2', {}, 'Başka sürü'), el('div', { class: 'kutu dizi' }, el('p', { class: 'ikincil' }, 'Birkaç sürüde birden olabilirsin. Günün hepsinde sayılır, zincirler ve haklar ayrıdır.'), el('div', { class: 'iki' }, el('button', { type: 'button', onclick: () => girisAc(false) }, 'Koda katıl'), el('button', { type: 'button', onclick: () => girisAc(true) }, 'Yeni kur')))]);
function suruSayfasi(s) {
  const bugun = H.gunAnahtari(), [ilk, iki] = zincirSozu(s), tamam = new Set(s.tamam.map((u) => u.id)), digerleri = s.bekleyen.filter((u) => u.id !== s.ben), ISARET = { tam: '✓', kirik: '×', bekliyor: '', bos: '', gelecek: '' };
  const eski = s.an && Date.now() - s.an > 36e5 ? `Son bilgi: ${new Date(s.an).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : '';
  return [el('section', { class: 'sahne' }, ust(s.ad, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sürü ayarları', onclick: () => ayarAc(s) }, img('../food/gorsel/i-ayar.webp', { width: 28, height: 28 }))), suruSecimi(s),
    el('div', { class: 'zincir' }, el('b', {}, tr(s.zincir)), el('span', {}, 'günlük zincir')), el('div', { class: 'haklar' }, Array.from({ length: HAK }, (_, i) => img(KEMIK, { class: i < s.kalan ? '' : 'bitti' })), el('span', {}, s.kalan ? `Bu hafta ortak ${s.kalan} hak kaldı` : 'Bu hafta ortak hak bitti')),
    el('div', { class: `parti${s.uyeler.length > 3 ? ' kalabalik' : ''}` }, s.uyeler.map((u) => el('div', { class: `uye${tamam.has(u.id) ? '' : ' bekliyor'}` }, img(tamam.has(u.id) ? KOPEK[u.avatar].dur : KOPEK[u.avatar].yat), el('b', {}, u.id === s.ben ? 'Sen' : u.takma), el('small', {}, tamam.has(u.id) ? '✓ tamam' : 'bekleniyor'))))),
    el('div', { class: 'govde' }, el('div', { class: 'kutu durum' }, el('p', {}, ilk), iki && el('p', {}, iki), eski && el('p', { class: 'ikincil' }, eski),
      el('div', { class: 'gunler' }, s.hafta.map((g, i) => el('div', { class: `${g.durum}${g.gun === bugun ? ' simdi' : ''}`, title: g.eksik.length && g.gun < bugun ? adlar(g.eksik.map((u) => u.takma)) : null }, el('i', {}, g.durum === 'hak' ? img(KEMIK, { alt: 'hak kullanıldı' }) : ISARET[g.durum]), GUN[i]))),
      s.uyeler.length === 1 ? el('button', { type: 'button', class: 'ana', onclick: () => paylas(davet(s)) }, 'Arkadaşını çağır') : digerleri.length ? el('button', { type: 'button', onclick: () => paylas(`${adlar(digerleri.map((u) => u.takma))}, sürü seni bekliyor! 🐾 Zincir ${s.zincir} günde, bu hafta ${s.kalan ? `ortak ${s.kalan} hak kaldı` : 'hak kalmadı'}. Antrenmanını yap ya da iki öğün yaz.`) }, `Dürt: ${adlar(digerleri.map((u) => u.takma))}`) : '',
      s.enUzun > s.zincir ? el('p', { class: 'ikincil not' }, `En uzun zinciriniz ${tr(s.enUzun)} gün.`) : ''),
    el('h2', {}, 'Kapışma'), kapisma(s), el('h2', {}, 'Sürüye çağır'), el('div', { class: 'kutu dizi' }, el('div', { class: 'kod' }, el('span', {}, `${s.kod.slice(0, 4)} ${s.kod.slice(4)}`), el('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(s.kod); haber('Kod kopyalandı.'); } catch { haber(`Kod: ${s.kod}`); } } }, 'Kopyala')), el('button', { type: 'button', class: s.uyeler.length === 1 ? '' : 'ana', onclick: () => paylas(davet(s)) }, 'Davet gönder')), ...baskaSuru())];
}
function ciz() {
  const y = window.scrollY, s = suruHali();
  $('#kok').replaceChildren(...(s ? suruSayfasi(s) : uyelikler().length ? [el('section', { class: 'sahne' }, ust('Sürü'), el('div', { class: 'zincir' }, el('span', {}, 'Sürüne bakıyorum...')), el('div', { class: 'parti' }, el('div', { class: 'uye' }, img(KOPEK.findik.dur))))] : bosSayfa())); window.scrollTo(0, y);
}
ciz(); suruEsitle((cikan) => { if (cikan.length) haber(`Artık bu sürüde değilsin: ${adlar(cikan)}`); if (!$('dialog[open]')) ciz(); });
if (gelenKod) { const x = suruHalleri().find((y) => y.kod === gelenKod); if (x) { suruSec(x.anahtar); ciz(); } else girisAc(false); }
window.addEventListener('pageshow', (e) => { if (e.persisted) ciz(); });
otomatikYedek();
