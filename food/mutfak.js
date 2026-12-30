// Mutfak: öğüne göre değişen dolap, malzemeden tabak kurma, kişinin kendi tarifleri ve ürünleri
import * as M from './malzeme.js';
import { gunAnahtari, satirGecerli } from './hesap.js';
import { el, tr } from './arac.js';
import { makroSatiri } from './besin.js';
import { miktarYaz, sayiYaz, tusAc } from './tus.js';
import { basiliTut, siralanabilir } from './surukle.js';

export const RAFLAR = { kahvalti: 'Kahvaltı', ogle: 'Öğle', aksam: 'Akşam', ara: 'Ara' };
const BASLIK = { kahvalti: 'Kahvaltı dolabın', ogle: 'Öğle dolabın', aksam: 'Akşam dolabın', ara: 'Atıştırma dolabın' }, kucuk = (x) => x.toLocaleLowerCase('tr');
const bos = () => ({ satirlar: [], ad: '', porsiyon: 1 });
// Yarım kalan tabak uygulama kapansa da o gün boyunca durur. Yedeğe girmez.
const TABAK = 'kilo-takip-tabak';
function tabakOku() { try { const x = JSON.parse(localStorage.getItem(TABAK)); if (x?.gun === gunAnahtari() && Array.isArray(x.satirlar)) return { ...bos(), satirlar: x.satirlar.filter(satirGecerli).slice(0, 40), ad: String(x.ad ?? '').slice(0, 60), porsiyon: Math.min(20, Math.max(1, Math.round(x.porsiyon) || 1)) }; } catch { /* boş başlar */ } return bos(); }
function tabakSakla() { try { if (tabak.satirlar.length) localStorage.setItem(TABAK, JSON.stringify({ gun: gunAnahtari(), ...tabak, satirlar: tabak.satirlar.filter((s) => !s.bilinmiyor) })); else localStorage.removeItem(TABAK); } catch (e) { console.error(e); } }
let ogun = 'ogle', duzen = false, tabak = tabakOku();
export function mutfakAc(vakit) { ogun = vakit; duzen = false; }
export function tabakBosalt() { tabak = bos(); tabakSakla(); }

export const kisa = (ad) => ad.replace(/ \((?!.*(çiğ|pişmiş|haşlanmış)).*\)$/, '');
export const simge = (m) => el('span', { class: 'emoji', 'aria-hidden': 'true' }, m?.emoji ?? '🍽️');
const kalori = (s) => Math.round((s.b[0] * s.gram) / 100), temizSatir = (l) => l.map(({ ad, miktar, birim, gram, b }) => ({ ad, miktar, birim, gram, b }));
export const malzemeYazisi = (l) => l.map((s) => `${miktarYaz(s)} ${kucuk(kisa(s.ad))}`).join(', ');
export const tarifOgunu = (t) => ({ ad: t.ad, ...M.topla(t.malzeme, t.porsiyon), malzeme: M.olcekle(t.malzeme, 1 / t.porsiyon), yer: 'ev', tutar: null, porsiyon: 1 });
// Silinmiş bir ürünün satırı da düzenlenebilsin: değerleri kendi üstünde durur
const satirMalzemesi = (s, ozel) => M.malzemeBul(s.ad, ozel) || { ad: s.ad, b: s.b, olc: s.birim === 'g' ? {} : { [s.birim]: s.gram / s.miktar } };
export const malzemeTusu = (m, x) => tusAc({ baslik: kisa(m.ad), simge: simge(m), m, birimler: [...new Set([...M.birimleri(m), x.birim])], ...x });
function koy(hedef, m, miktar, birim, ek = {}) { // aynı malzeme ikinci kez gelirse üstüne eklenir
  const s = hedef.satirlar.find((x) => x.ad === m.ad && !x.bilinmiyor); if (!s) { hedef.satirlar.push({ ...M.satirKur(m, miktar, birim), ...ek }); return; }
  Object.assign(s, s.birim === birim ? M.satirKur(m, s.miktar + miktar, birim) : M.satirKur(m, Math.round(s.gram + M.gramla(m, miktar, birim)), 'g'));
}
const dolapKaydi = (d, ad) => { let e = d.dolap.find((x) => x.ad === ad); if (!e) d.dolap.push(e = { ad, n: {} }); return e; };
const rafi = (d, o = ogun) => M.dolapIcerigi(d.dolap, o, d.malzemeler, d.dolapSira?.[o]);
function rafaKoy(d, ad, o) { const e = dolapKaydi(d, ad); e.sabit = [...new Set([...(e.sabit || []), o])]; e.gizli = (e.gizli || []).filter((x) => x !== o); if (d.dolapSira?.[o]) d.dolapSira = { ...d.dolapSira, [o]: [ad, ...d.dolapSira[o].filter((x) => x !== ad)] }; }
function raftanAl(d, ad, o) { const e = dolapKaydi(d, ad); e.sabit = (e.sabit || []).filter((x) => x !== o); e.gizli = [...new Set([...(e.gizli || []), o])]; delete e.n[o]; if (d.dolapSira?.[o]) d.dolapSira = { ...d.dolapSira, [o]: d.dolapSira[o].filter((x) => x !== ad) }; }
// Dolapta, üründe ya da tarifte yapılan iş geri alınabilsin
function geriAlinir(c, is, soz) { const { d } = c, once = structuredClone({ dolap: d.dolap, dolapSira: d.dolapSira, malzemeler: d.malzemeler, tarifler: d.tarifler }); is(); if (!c.yaz()) return; c.yenile(); c.bildir(soz, () => { Object.assign(d, once); c.yaz(); c.yenile(); }); }

/* ---------- Sayfa ---------- */
export function mutfakSayfasi(c) {
  const { d } = c, ozel = d.malzemeler, raf = rafi(d), t = M.topla(tabak.satirlar, tabak.porsiyon); tabakSakla();
  const oge = (x) => {
    const s = tabak.satirlar.find((r) => r.ad === x.ad && !r.bilinmiyor), kcal = Math.round((x.m.b[0] * M.gramla(x.m, x.miktar, x.birim)) / 100);
    const azalt = () => { const kalan = s.birim === x.birim ? s.miktar - x.miktar : s.gram - M.gramla(x.m, x.miktar, x.birim); if (kalan > 0.001) Object.assign(s, M.satirKur(x.m, Math.round(kalan * 100) / 100, s.birim === x.birim ? s.birim : 'g')); else tabak.satirlar.splice(tabak.satirlar.indexOf(s), 1); c.yenile(); };
    return el('div', { class: 'raf-kap' }, el('button', { type: 'button', class: 'raf-oge', 'data-ad': x.ad, 'aria-pressed': duzen ? null : String(Boolean(s)), 'aria-label': duzen ? `${x.ad}: ayarla ya da oklarla taşı` : null, onclick: () => { if (duzen) { urunAc(c, x.ad); return; } koy(tabak, x.m, x.miktar, x.birim); c.yenile(); } },
      simge(x.m), el('b', {}, kisa(x.ad)), el('small', {}, miktarYaz(x)), el('small', {}, `${tr(kcal)} kalori`)),
      duzen ? el('button', { type: 'button', class: 'raf-kose sil', 'data-ses': 'geri', 'aria-label': `${x.ad}, dolaptan çıkar`, onclick: () => geriAlinir(c, () => raftanAl(d, x.ad, ogun), `${kisa(x.ad)} çıkarıldı`) }, el('i', {}, '×'))
        : s ? [el('i', { class: 'adet' }, miktarYaz(s)), el('button', { type: 'button', class: 'raf-kose eksi', 'data-ses': 'geri', 'aria-label': `${x.ad} azalt`, onclick: azalt }, el('i', {}, '−'))] : '');
  };
  const izgara = el('div', { class: duzen ? 'raf duzende' : 'raf', 'data-kaydirma': duzen ? 'yok' : null }, raf.map(oge), el('button', { type: 'button', class: 'raf-oge yeni', onclick: () => seciciAc(c) }, el('span', { class: 'emoji', 'aria-hidden': 'true' }, '+'), el('b', {}, 'Dolaba ekle')));
  if (duzen) siralanabilir(izgara, '.raf-kap', (eski, yeni) => { d.dolapSira = { ...d.dolapSira, [ogun]: M.tasi(raf.map((x) => x.ad), eski, yeni) }; c.yaz(); c.yenile(); }, '.raf-kap .raf-oge');
  else basiliTut(izgara, '.raf-kap .raf-oge', (b) => miktarAc(c, raf.find((x) => x.ad === b.dataset.ad)));
  return [c.baslik('Mutfak'), c.gunYazi ? el('p', { class: 'ikincil gun-notu' }, `${c.gunYazi} gününe ekliyorsun.`) : '',
    el('div', { class: 'kutu' }, el('div', { class: 'd-ust' }, el('h2', {}, BASLIK[ogun]), el('button', { type: 'button', class: 'sade', onclick: () => { duzen = !duzen; c.yenile(); } }, duzen ? 'Bitti' : 'Düzenle')),
      c.dilimli('Hangi öğün?', RAFLAR, ogun, (o) => { ogun = o; c.yenile(); }),
      el('p', { class: 'ikincil', style: 'margin:10px 0' }, duzen ? 'Dokun: ayarla. Basılı tutup sürükle: sırala.' : 'Dokun: ekle. Basılı tut: miktarını seç.'), izgara,
      duzen && d.dolapSira?.[ogun] && el('button', { type: 'button', class: 'sade', style: 'width:100%;margin-top:8px', onclick: () => geriAlinir(c, () => { const { [ogun]: _, ...kalan } = d.dolapSira; d.dolapSira = kalan; }, 'Sık yediklerin yine öne geçecek') }, 'Sırayı sık yediklerime bırak')),
    el('h2', {}, 'Kendi tariflerim'),
    el('div', { class: 'liste' }, d.tarifler.map((x) => { const o = tarifOgunu(x); return el('button', { type: 'button', class: 'satir', onclick: () => tarifAc(c, x) }, simge(M.malzemeBul(x.malzeme[0].ad, ozel)), el('span', {}, el('b', {}, x.ad), makroSatiri(o)), el('span', { class: 'deger' }, tr(o.kcal))); }),
      !d.tarifler.length && el('p', { class: 'bos-yazi' }, 'Sık yaptığın karışımı bir kez yaz, sonra tek dokunuşla ekle. Örneğin 2 yumurta, 50 g yulaf, 200 ml süt.')),
    el('button', { type: 'button', class: 'ana', style: 'margin-top:14px', onclick: () => tabakAc(c, { ...bos(), id: null }, 'tarif') }, 'Yeni tarif yaz'),
    el('h2', {}, 'Kendi ürünlerim'),
    el('div', { class: 'liste' }, ozel.map((x) => el('button', { type: 'button', class: 'satir', onclick: () => urunFormu(c, x) }, simge(M.ozelMalzeme(x)), el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, `100 gramı ${tr(x.b[0])} kalori, ${tr(x.b[1])} g protein`)), el('span', { class: 'ikincil' }, 'Düzenle'))),
      !ozel.length && el('p', { class: 'bos-yazi' }, 'Protein tozu gibi paketli ürünlerin değerlerini bir kez yaz, burada dursun.')),
    el('button', { type: 'button', style: 'width:100%;margin-top:14px', onclick: () => urunFormu(c, null) }, 'Paketinden ürün yaz'),
    tabak.satirlar.length ? el('div', { class: 'tabak-bar' }, el('button', { type: 'button', class: 'sade', 'data-ses': 'geri', 'aria-label': 'Tabağı boşalt', onclick: () => { const once = tabak; tabak = bos(); c.yenile(); c.bildir('Tabak boşaltıldı', () => { tabak = once; c.yenile(); }); } }, '×'),
      el('button', { type: 'button', class: 'tabak-ozet', 'aria-label': 'Tabağa bak', onclick: () => tabakAc(c, tabak, 'tabak') }, el('b', {}, `${tr(t.kcal)} kalori`), el('small', {}, `${tr(t.protein)} g protein, tabağa bak`)), el('button', { type: 'button', class: 'ana', onclick: () => tabagiYe(c) }, 'Ekle')) : ''];
}
function tabagiYe(c) { // tabağı açmadan öğüne ekler; bakılması gereken bir şey varsa açar
  const t = M.topla(tabak.satirlar, tabak.porsiyon); if (tabak.satirlar.some((s) => s.bilinmiyor || s.not) || !(t.kcal >= 1 && t.kcal <= 6000)) { tabakAc(c, tabak, 'tabak'); return; }
  const l = temizSatir(tabak.satirlar), o = { ad: tabak.ad.trim() || M.tabakAdi(l) || 'Öğün', ...t, malzeme: M.olcekle(l, 1 / tabak.porsiyon), yer: 'ev', tutar: null, porsiyon: 1, ogun };
  c.d.dolap = M.dolabaIsle(c.d.dolap, l, ogun); tabakBosalt(); c.ekle(o);
}

/* ---------- Alttan açılan pencereler ---------- */
const pencere = (baslik, ...ic) => { const k = document.getElementById('ogun-d'); k.replaceChildren(el('div', { class: 'd-ust' }, el('h2', { id: 'ogun-baslik' }, baslik), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')), ...ic.filter(Boolean)); if (!k.open) k.showModal(); k.scrollTop = 0; return k; };
const kutu = (ek = {}) => el('input', { type: 'text', autocomplete: 'off', inputmode: 'decimal', ...ek }), oku = (e, sayi) => (e.value.trim() ? sayi(e.value) : NaN);

// Paketin arkasındaki değerler bir kez yazılır, malzeme bundan sonra tanınır. eski verilirse o ürün düzeltilir.
function paketFormu(c, { ad = '', tane = false, eski = null }, bitti) {
  const yaz = (n) => (n == null ? '' : String(n).replace('.', ',')), v = eski?.b ?? [], adi = kutu({ inputmode: 'text', maxlength: 60, value: eski?.ad ?? ad }), [kcal, pr, kr, yg] = [0, 1, 2, 3].map((i) => kutu({ value: yaz(v[i]) })), tk = kutu({ placeholder: tane ? 'gram' : 'istersen, gram', value: yaz(eski?.tane) }), hata = el('p', { class: 'hata', role: 'alert' });
  return el('div', { class: 'paket' }, el('p', { class: 'ikincil' }, eski ? 'Düzeltince tariflerin de güncellenir. Eklediğin öğünler değişmez.' : 'Paketin arkasındaki 100 gram değerlerini yaz, bir dahakine tanırım.'), el('label', {}, 'Adı', adi),
    el('div', { class: 'iki' }, el('label', {}, 'Kalori', kcal), el('label', {}, 'Protein (g)', pr), el('label', {}, 'Karbonhidrat (g)', kr), el('label', {}, 'Yağ (g)', yg)), el('label', {}, '1 tanesi ya da ölçeği kaç gram?', tk), hata,
    el('button', { type: 'button', class: eski ? 'ana' : '', onclick: () => {
      const b = [kcal, pr, kr, yg].map((e) => oku(e, c.sayi)), g = oku(tk, c.sayi), a = adi.value.trim();
      if (!a) { hata.textContent = 'Ürünün adını yaz.'; return; }
      if (eski && a !== eski.ad && c.d.malzemeler.some((x) => x.ad === a)) { hata.textContent = 'Bu adda bir ürünün zaten var.'; return; }
      if (!(b[0] >= 0 && b[0] <= 900) || b.slice(1).some((n) => !(n >= 0 && n <= 100)) || b[1] + b[2] + b[3] > 101) { hata.textContent = 'Değerleri 100 gram için yaz. Kalori en çok 900, diğerleri toplam 100 gram olabilir.'; return; }
      if (tk.value.trim() || tane ? !(g > 0 && g <= 5000) : false) { hata.textContent = '1 tanesinin kaç gram geldiğini yaz.'; return; }
      const o = { ad: a, b, tane: g > 0 ? g : null }; if (eski) Object.assign(c.d, M.urunDegistir(c.d, eski.ad, o)); else c.d.malzemeler = [...c.d.malzemeler.filter((x) => x.ad !== a), o]; if (c.yaz()) bitti(M.ozelMalzeme(o));
    } }, eski ? 'Kaydet' : 'Ürünü kaydet'));
}
function urunFormu(c, eski) {
  const { d } = c, k = pencere(eski ? 'Ürünü düzenle' : 'Yeni ürün', paketFormu(c, { eski }, (m) => { if (!eski) rafaKoy(d, m.ad, ogun); c.yaz(); k.close(); c.yenile(); c.bildir(eski ? 'Ürün düzeltildi' : `${m.ad} kaydedildi, dolabına koydum`); }),
    eski && el('button', { type: 'button', class: 'sade tehlike', style: 'width:100%;margin-top:10px', 'data-ses': 'geri', onclick: () => { k.close(); geriAlinir(c, () => Object.assign(d, M.urunDegistir(d, eski.ad, null)), 'Ürün silindi'); } }, 'Ürünü sil'));
}

// Dolaptaki ürüne basılı tutunca: tabağa istenen miktar konur
function miktarAc(c, x) {
  if (!x) return; const { d } = c, s = tabak.satirlar.find((r) => r.ad === x.ad && !r.bilinmiyor), hep = el('button', { type: 'button', class: 'onay-satir', role: 'switch', 'aria-checked': 'false', onclick: () => hep.setAttribute('aria-checked', String(hep.getAttribute('aria-checked') !== 'true')) }, el('span', {}, 'Her dokunuşta bu kadar ekle'), el('i', { class: 'salter' }));
  malzemeTusu(x.m, { miktar: s?.miktar ?? x.miktar, birim: s?.birim ?? x.birim, dugme: (m) => `Tabağa koy${m ? `: ${m}` : ''}`, ek: [hep], bitti: (miktar, birim) => {
    if (hep.getAttribute('aria-checked') === 'true') { Object.assign(dolapKaydi(d, x.ad), { miktar, birim, elle: true }); c.yaz(); }
    const y = M.satirKur(x.m, miktar, birim); if (s) Object.assign(s, y); else tabak.satirlar.push(y); c.yenile();
  } });
}
// Düzenlerken ürüne dokununca: dokunuşta eklenen miktar ve hangi öğünlerde duracağı
function urunAc(c, ad) {
  const { d } = c, m = M.malzemeBul(ad, d.malzemeler); if (!m) return; const ic = el('div', { class: 'dizi-ic' });
  const ciz = () => {
    const e = d.dolap.find((x) => x.ad === ad), mik = e?.elle && e.miktar ? e : M.rafMiktari(m), nerede = (o) => rafi(d, o).some((x) => x.ad === ad), kendi = d.malzemeler.find((x) => x.ad === ad);
    ic.replaceChildren(...[el('button', { type: 'button', class: 'onay-satir', onclick: () => malzemeTusu(m, { miktar: mik.miktar, birim: mik.birim, dugme: () => 'Kaydet', bitti: (miktar, birim) => { Object.assign(dolapKaydi(d, ad), { miktar, birim, elle: true }); c.yaz(); c.yenile(); ciz(); } }) }, el('span', {}, 'Her dokunuşta'), el('b', {}, `${miktarYaz(mik)} ›`)),
      el('div', {}, el('p', { class: 'alan-adi' }, 'Hangi dolaplarda dursun?'), el('div', { class: 'coklu', role: 'group', 'aria-label': 'Dolaplar' }, Object.entries(RAFLAR).map(([o, yazi]) => { const var_ = nerede(o); return el('button', { type: 'button', 'aria-pressed': String(var_), onclick: () => { (var_ ? raftanAl : rafaKoy)(d, ad, o); c.yaz(); c.yenile(); ciz(); } }, yazi); }))),
      kendi && el('button', { type: 'button', onclick: () => urunFormu(c, kendi) }, 'Kalorisini ve değerlerini düzelt'), el('button', { type: 'button', class: 'ana', onclick: () => k.close() }, 'Tamam')].filter(Boolean));
  };
  ciz(); const k = pencere(kisa(ad), ic);
}

function seciciAc(c) {
  const { d } = c, benim = 'Benim', bolumler = [...(d.malzemeler.length ? [benim] : []), ...M.BOLUMLER]; let secili = null;
  const ara = kutu({ inputmode: 'search', enterkeyhint: 'search', placeholder: 'Malzeme ara', 'aria-label': 'Malzeme ara', oninput: () => ciz() }), sekme = el('div', { class: 'bolumler', role: 'group', 'aria-label': 'Bölümler' }), liste = el('div', { class: 'secici' }), form = el('div', {});
  const degis = (m, var_) => { (var_ ? raftanAl : rafaKoy)(d, m.ad, ogun); c.yaz(); c.yenile(); ciz(true); };
  const satir = (m, icinde) => { const v = icinde.has(m.ad); return el('button', { type: 'button', 'aria-pressed': String(v), onclick: () => degis(m, v) }, simge(m), el('span', {}, el('b', {}, m.ad), el('small', {}, `100 gramı ${tr(m.b[0])} kalori, ${tr(m.b[1])} g protein`)), el('i', { 'aria-hidden': 'true' }, v ? '✓' : '+')); };
  const ciz = (yerinde) => {
    const q = M.sade(ara.value).trim(), icinde = new Set(rafi(d).map((x) => x.ad)), uyar = (m) => !q || M.sade(m.ad).includes(q) || m.tk.some((t) => t.includes(q)), y = liste.scrollTop;
    sekme.hidden = Boolean(q); sekme.replaceChildren(...bolumler.map((b) => el('button', { type: 'button', 'aria-pressed': String(b === secili), onclick: () => { secili = b === secili ? null : b; ciz(); } }, b)));
    const parca = bolumler.filter((b) => q || !secili || b === secili).flatMap((b) => { const l = (b === benim ? d.malzemeler.map(M.ozelMalzeme) : M.MALZEME.filter((m) => m.bolum === b)).filter(uyar); return l.length ? [el('h3', {}, b), ...l.map((m) => satir(m, icinde))] : []; });
    liste.replaceChildren(...(parca.length ? parca : [el('p', { class: 'bos-yazi' }, 'Listede yok. Aşağıdan paketindeki değerleri yazabilirsin.')])); liste.scrollTop = yerinde ? y : 0;
  };
  const ac = el('button', { type: 'button', class: 'ikinci', onclick: () => { ac.hidden = true; form.replaceChildren(paketFormu(c, { ad: ara.value.trim() }, (m) => { form.replaceChildren(); ac.hidden = false; ara.value = ''; if (!bolumler.includes(benim)) bolumler.unshift(benim); rafaKoy(d, m.ad, ogun); c.yaz(); c.yenile(); ciz(); })); form.scrollIntoView({ block: 'nearest' }); } }, 'Listede yok, paketinden yaz');
  ciz(); pencere(`Dolaba ekle: ${kucuk(RAFLAR[ogun])}`, ara, sekme, liste, ac, form);
}

function tarifAc(c, t) {
  const { d } = c, sayilar = el('div', {}); let p = 1;
  const ciz = () => { const o = M.topla(t.malzeme, t.porsiyon / p); sayilar.replaceChildren(c.dilimli('Porsiyon', { 'x0.5': 'Yarım', x1: '1', 'x1.5': '1,5', x2: '2' }, `x${p}`, (x) => { p = Number(x.slice(1)); ciz(); }), el('p', { class: 'toplam' }, el('b', {}, tr(o.kcal)), ' kalori'), makroSatiri(o)); };
  ciz(); const k = pencere(t.ad, el('div', { class: 'dizi-ic' }, sayilar,
    el('p', { class: 'ikincil' }, `${malzemeYazisi(t.malzeme)}${t.porsiyon > 1 ? `. Toplam ${sayiYaz(t.porsiyon)} porsiyon.` : '.'}`),
    el('button', { type: 'button', class: 'ana', onclick: () => { const o = { ...tarifOgunu(t), ...M.topla(t.malzeme, t.porsiyon / p), malzeme: M.olcekle(t.malzeme, p / t.porsiyon), porsiyon: p, ogun }; k.close(); c.ekle(o); } }, `Öğüne ekle: ${kucuk(RAFLAR[ogun])}`),
    el('div', { class: 'iki' }, el('button', { type: 'button', onclick: () => tabakAc(c, { id: t.id, ad: t.ad, porsiyon: t.porsiyon, satirlar: t.malzeme.map((s) => ({ ...s })) }, 'tarif') }, 'Düzenle'),
      el('button', { type: 'button', class: 'tehlike', 'data-ses': 'geri', onclick: () => { const once = d.tarifler; d.tarifler = once.filter((x) => x.id !== t.id); k.close(); c.yaz(); c.yenile(); c.bildir('Tarif silindi', () => { d.tarifler = once; c.yaz(); c.yenile(); }); } }, 'Tarifi sil'))));
}

/* is: { satirlar, ad, porsiyon, id }. tur: 'tabak' öğüne ekler, 'tarif' tarifi kaydeder, 'ogun' eklenmiş öğünü düzeltir (bitti ile) */
export function tabakAc(c, is, tur, bitti) {
  const { d } = c, tarif = tur === 'tarif', metin = el('textarea', { rows: 2, placeholder: '2 yumurta, 50 g yulaf, 200 ml süt', 'aria-label': 'Malzemeleri yaz' }), hata = el('p', { class: 'hata', role: 'alert' }), liste = el('div', { class: 'mlz-liste' }), toplam = el('div', { class: 'mlz-toplam', role: 'status' });
  const ad = kutu({ inputmode: 'text', maxlength: 60, value: is.ad, placeholder: 'Yumurta, yulaf, süt', oninput: () => { is.ad = ad.value; } });
  const ekle = () => { // yazıyı satırlara çevirir; şüpheli bir şey varsa false
    const asil = metin.value.normalize('NFC'), duz = M.sade(asil), yazdigi = (y) => { const i = duz.length === asil.length ? duz.indexOf(y) : -1; return i < 0 ? y : asil.slice(i, i + y.length); }; // kişinin harfleriyle göster
    const l = M.metniOku(asil, d.malzemeler).map((x) => ({ ...x, yazilan: yazdigi(x.yazilan) })); hata.textContent = ''; if (!l.length) return true; let temiz = true;
    for (const x of l) { if (!x.malzeme) { temiz = false; is.satirlar.push({ ad: (x.yazilan || 'Malzeme').slice(0, 60), miktar: x.miktar, birim: x.birim, gram: 0, b: [0, 0, 0, 0], bilinmiyor: true }); } else { const not = !x.kesin ? `“${x.yazilan}” yerine en yakını bu` : x.bak ? 'Miktarı kontrol et' : ''; if (not) temiz = false; koy(is, x.malzeme, x.miktar, x.birim, { not }); } }
    metin.value = ''; ciz(); return temiz;
  };
  const satir = (s, i) => {
    const m = M.malzemeBul(s.ad, d.malzemeler), sil = el('button', { type: 'button', class: 'sade', 'data-ses': 'geri', 'aria-label': `${s.ad} çıkar`, onclick: () => { is.satirlar.splice(i, 1); ciz(); } }, '×');
    if (s.bilinmiyor) return el('div', { class: 'mlz' }, el('div', { class: 'mlz-ust' }, simge(), el('b', {}, `“${s.ad}” listede yok`), sil), paketFormu(c, { ad: s.ad, tane: !['g', 'ml'].includes(s.birim) }, (y) => { const b = ['g', 'ml'].includes(s.birim) ? s.birim : 'adet'; is.satirlar[i] = M.satirKur(y, s.miktar, b); ciz(); }));
    const mm = satirMalzemesi(s, d.malzemeler), degis = (miktar, birim, asil = mm) => { Object.assign(is.satirlar[i], M.satirKur(asil, miktar, birim), { not: '' }); ciz(); }, es = M.esi(m), oynat = (yon) => degis(M.adimi(s.miktar, s.birim, yon), s.birim);
    return el('div', { class: 'mlz' }, el('div', { class: 'mlz-ust' }, simge(m), el('b', {}, s.ad), sil),
      el('div', { class: 'mlz-alt' }, el('button', { type: 'button', class: 'mlz-adim', 'aria-label': `${s.ad} azalt`, disabled: M.adimi(s.miktar, s.birim, -1) === s.miktar, onclick: () => oynat(-1) }, '−'), el('button', { type: 'button', class: 'mlz-miktar', 'aria-label': `${s.ad} miktarı: ${miktarYaz(s)}, değiştir`, onclick: () => malzemeTusu(mm, { miktar: s.miktar, birim: s.birim, dugme: () => 'Tamam', bitti: (n, b) => degis(n, b) }) }, miktarYaz(s)),
        el('button', { type: 'button', class: 'mlz-adim', 'aria-label': `${s.ad} artır`, onclick: () => oynat(1) }, '+'), el('span', {}, `${tr(kalori(s))} kal`)),
      s.not ? el('p', { class: 'mlz-not' }, s.not) : '', es ? el('button', { type: 'button', class: 'mlz-es', onclick: () => degis(Math.round(s.gram), 'g', es) }, /pişmiş|haşlanmış/.test(es.ad) ? 'Pişmiş hâlini tarttım' : 'Çiğ hâlini tarttım') : '');
  };
  const ciz = () => {
    liste.replaceChildren(...is.satirlar.map(satir)); const t = M.topla(is.satirlar, is.porsiyon); toplam.hidden = !is.satirlar.length;
    const bas = (n) => { is.porsiyon = Math.max(1, Math.min(20, is.porsiyon + n)); ciz(); };
    toplam.replaceChildren(tur === 'ogun' ? '' : el('div', { class: 'porsiyon' }, el('span', {}, 'Kaç porsiyon çıktı?'), el('button', { type: 'button', 'aria-label': 'Porsiyonu azalt', disabled: is.porsiyon <= 1, onclick: () => bas(-1) }, '−'), el('b', {}, tr(is.porsiyon)), el('button', { type: 'button', 'aria-label': 'Porsiyonu artır', onclick: () => bas(1) }, '+')),
      el('p', { class: 'toplam' }, el('b', {}, tr(t.kcal)), is.porsiyon > 1 ? ' kalori, 1 porsiyonda' : ' kalori'), makroSatiri(t));
    if (is === tabak) c.yenile();
  };
  const hazir = () => {
    if (!ekle()) { hata.textContent = 'Listeye ekledim. İşaretli olanlara bir bak, sonra yeniden dokun.'; return false; }
    if (!is.satirlar.length) { hata.textContent = 'Önce malzemeleri yaz.'; metin.focus(); return false; }
    const b = is.satirlar.find((s) => s.bilinmiyor); if (b) { hata.textContent = `“${b.ad}” için paketindeki değerleri yaz ya da listeden çıkar.`; return false; }
    const t = M.topla(is.satirlar, is.porsiyon); if (!(t.kcal >= 1 && t.kcal <= 6000)) { hata.textContent = 'Bir porsiyon 1 ile 6.000 kalori arasında olmalı. Miktarlara ya da porsiyon sayısına bak.'; return false; }
    return true;
  };
  const adi = () => is.ad.trim() || M.tabakAdi(is.satirlar) || 'Öğün', sade = () => temizSatir(is.satirlar);
  const kaydet = () => { const y = { id: is.id ?? c.kimlik(), ad: adi(), porsiyon: is.porsiyon, malzeme: sade() }; d.tarifler = is.id ? d.tarifler.map((x) => (x.id === is.id ? y : x)) : [...d.tarifler, y]; };
  const bitir = (is2) => { if (!hazir()) return; k.close(); const s = sade(), o = { ad: adi(), ...M.topla(s, is.porsiyon), malzeme: M.olcekle(s, 1 / is.porsiyon) }; if (tur === 'ogun') { bitti(o); return; } if (is2.kaydet) kaydet(); if (is2.ye) d.dolap = M.dolabaIsle(d.dolap, s, ogun); if (is === tabak) tabakBosalt(); if (is2.ye) c.ekle({ ...o, yer: 'ev', tutar: null, porsiyon: 1, ogun }); else if (c.yaz()) { c.yenile(); c.bildir('Tarif kaydedildi'); } };
  const ye = el('button', { type: 'button', class: tarif ? '' : 'ana', onclick: () => bitir({ ye: true, kaydet: tarif }) }, tur === 'ogun' ? 'Kaydet' : tarif ? 'Kaydet ve öğüne ekle' : `Öğüne ekle: ${kucuk(RAFLAR[ogun])}`), kay = el('button', { type: 'button', class: tarif ? 'ana' : '', onclick: () => bitir({ kaydet: true }) }, tarif ? 'Tarifi kaydet' : 'Tarif olarak kaydet');
  const yaz = el('div', {}, metin, el('button', { type: 'button', style: 'width:100%;margin-top:8px', onclick: () => ekle() }, 'Listeye ekle')), dolu = is.satirlar.length > 0;
  const k = pencere(tur === 'ogun' ? 'Miktarı düzelt' : is.id ? 'Tarifi düzenle' : tarif ? 'Yeni tarif' : 'Tabağın', el('div', { class: 'dizi-ic' }, dolu ? [liste, yaz] : [yaz, liste], toplam, el('label', {}, tarif ? 'Tarifin adı' : 'Adı (istersen)', ad), hata, ...(tur === 'ogun' ? [ye] : tarif ? [kay, ye] : [ye, kay])));
  ciz();
}
