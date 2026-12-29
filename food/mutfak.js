// Mutfak: öğüne göre değişen dolap, malzemeden tabak kurma ve kişinin kendi tarifleri
import * as M from './malzeme.js';
import { el, tr } from './arac.js';
import { makroSatiri } from './besin.js';

const RAFLAR = { kahvalti: 'Kahvaltı', ogle: 'Öğle', aksam: 'Akşam', ara: 'Ara' }, BASLIK = { kahvalti: 'Kahvaltı dolabın', ogle: 'Öğle dolabın', aksam: 'Akşam dolabın', ara: 'Atıştırma dolabın' };
const bos = () => ({ satirlar: [], ad: '', porsiyon: 1, id: null });
let ogun = 'ogle', duzen = false, tabak = bos(); // tabak: dolaptan seçilenler; öğüne ekleyene ya da boşaltana kadar durur
export function mutfakAc(vakit) { ogun = vakit; duzen = false; }

const kisa = (ad) => ad.replace(/ \((?!.*(çiğ|pişmiş|haşlanmış)).*\)$/, ''), sayiYaz = (n) => tr(n, Number.isInteger(n) ? 0 : Number.isInteger(Math.round(n * 100) / 10) ? 1 : 2);
const miktarYaz = (x) => `${sayiYaz(x.miktar)} ${x.birim === 'g' ? 'g' : M.BIRIM[x.birim]}`, simge = (m) => el('span', { class: 'emoji', 'aria-hidden': 'true' }, m?.emoji ?? '🍽️');
const kalori = (s) => Math.round((s.b[0] * s.gram) / 100);
export const tarifOgunu = (t) => ({ ad: t.ad, ...M.topla(t.malzeme, t.porsiyon), yer: 'ev', tutar: null, porsiyon: 1 });
function koy(hedef, m, miktar, birim, ek = {}) { // aynı malzeme ikinci kez gelirse üstüne eklenir
  const s = hedef.satirlar.find((x) => x.ad === m.ad && !x.bilinmiyor); if (!s) { hedef.satirlar.push({ ...M.satirKur(m, miktar, birim), ...ek }); return; }
  Object.assign(s, s.birim === birim ? M.satirKur(m, s.miktar + miktar, birim) : M.satirKur(m, Math.round(s.gram + M.gramla(m, miktar, birim)), 'g'));
}
const dolapKaydi = (d, ad) => { let e = d.dolap.find((x) => x.ad === ad); if (!e) d.dolap.push(e = { ad, n: {} }); return e; };

/* ---------- Sayfa ---------- */
export function mutfakSayfasi(c) {
  const { d } = c, ozel = d.malzemeler, raf = M.dolapIcerigi(d.dolap, ogun, ozel), t = M.topla(tabak.satirlar);
  const oge = (x) => {
    const s = tabak.satirlar.find((r) => r.ad === x.ad), mik = x.miktar ? x : { ...x, ...M.rafMiktari(x.m) }, kcal = Math.round((x.m.b[0] * M.gramla(x.m, mik.miktar, mik.birim)) / 100);
    return el('button', { type: 'button', class: 'raf-oge', 'aria-pressed': String(Boolean(s) && !duzen), 'aria-label': duzen ? `${x.ad}, dolaptan çıkar` : null, onclick: () => {
      if (duzen) { const e = dolapKaydi(d, x.ad); e.sabit = (e.sabit || []).filter((o) => o !== ogun); e.gizli = [...new Set([...(e.gizli || []), ogun])]; delete e.n[ogun]; c.yaz(); } else koy(tabak, x.m, mik.miktar, mik.birim);
      c.yenile();
    } }, duzen && el('i', { class: 'sil', 'aria-hidden': 'true' }, '×'), s && !duzen && el('i', { class: 'adet' }, miktarYaz(s)), simge(x.m), el('b', {}, kisa(x.ad)), el('small', {}, miktarYaz(mik)), el('small', {}, `${tr(kcal)} kalori`));
  };
  return [el('h1', {}, 'Mutfak'), c.gunYazi ? el('p', { class: 'ikincil gun-notu' }, `${c.gunYazi} gününe ekliyorsun.`) : '',
    el('div', { class: 'kutu' }, el('div', { class: 'd-ust' }, el('h2', {}, BASLIK[ogun]), el('button', { type: 'button', class: 'sade', onclick: () => { duzen = !duzen; c.yenile(); } }, duzen ? 'Bitti' : 'Düzenle')),
      c.dilimli('Hangi öğün?', RAFLAR, ogun, (o) => { ogun = o; c.yenile(); }),
      el('p', { class: 'ikincil', style: 'margin:10px 0' }, duzen ? 'Çıkarmak istediğine dokun.' : 'Dokundukça tabağına eklenir. Sık yediklerin öne geçer.'),
      el('div', { class: 'raf' }, raf.map(oge), el('button', { type: 'button', class: 'raf-oge yeni', onclick: () => seciciAc(c) }, el('span', { class: 'emoji', 'aria-hidden': 'true' }, '+'), el('b', {}, 'Dolaba ekle')))),
    el('h2', {}, 'Kendi tariflerim'),
    el('div', { class: 'liste' }, d.tarifler.map((x) => { const o = tarifOgunu(x); return el('button', { type: 'button', class: 'satir', onclick: () => tarifAc(c, x) }, simge(M.malzemeBul(x.malzeme[0].ad, ozel)), el('span', {}, el('b', {}, x.ad), makroSatiri(o)), el('span', { class: 'deger' }, tr(o.kcal))); }),
      !d.tarifler.length && el('p', { class: 'bos-yazi' }, 'Sık yaptığın karışımı bir kez yaz, sonra tek dokunuşla ekle. Örneğin 2 yumurta, 50 g yulaf, 200 ml süt.')),
    el('button', { type: 'button', class: 'ana', style: 'margin-top:14px', onclick: () => tabakAc(c, bos(), true) }, 'Yeni tarif yaz'),
    tabak.satirlar.length ? el('div', { class: 'tabak-bar' }, el('button', { type: 'button', class: 'sade', onclick: () => { tabak = bos(); c.yenile(); } }, 'Boşalt'), el('span', {}, el('b', {}, `${tr(t.kcal)} kalori`), el('small', {}, `${tr(t.protein)} g protein`)), el('button', { type: 'button', class: 'ana', onclick: () => tabakAc(c, tabak, false) }, 'Tabağa bak')) : ''];
}

/* ---------- Alttan açılan pencereler ---------- */
const pencere = (baslik, ...ic) => { const k = document.getElementById('ogun-d'); k.replaceChildren(el('div', { class: 'd-ust' }, el('h2', { id: 'ogun-baslik' }, baslik), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')), ...ic); if (!k.open) k.showModal(); k.scrollTop = 0; return k; };
const kutu = (ek = {}) => el('input', { type: 'text', autocomplete: 'off', inputmode: 'decimal', ...ek }), oku = (e, sayi) => (e.value.trim() ? sayi(e.value) : NaN);

// Paketin arkasındaki değerler bir kez yazılır, malzeme bundan sonra tanınır
function paketFormu(c, { ad = '', tane = false }, bitti) {
  const adi = kutu({ inputmode: 'text', maxlength: 60, value: ad }), kcal = kutu(), pr = kutu(), kr = kutu(), yg = kutu(), tk = kutu({ placeholder: tane ? 'gram' : 'istersen, gram' }), hata = el('p', { class: 'hata', role: 'alert' });
  return el('div', { class: 'paket' }, el('p', { class: 'ikincil' }, 'Paketin arkasındaki 100 gram değerlerini yaz, bir dahakine tanırım.'), el('label', {}, 'Adı', adi),
    el('div', { class: 'iki' }, el('label', {}, 'Kalori', kcal), el('label', {}, 'Protein (g)', pr), el('label', {}, 'Karbonhidrat (g)', kr), el('label', {}, 'Yağ (g)', yg)), el('label', {}, '1 tanesi ya da ölçeği kaç gram?', tk), hata,
    el('button', { type: 'button', onclick: () => {
      const b = [kcal, pr, kr, yg].map((e) => oku(e, c.sayi)), g = oku(tk, c.sayi), a = adi.value.trim();
      if (!a) { hata.textContent = 'Malzemenin adını yaz.'; return; }
      if (!(b[0] >= 0 && b[0] <= 900) || b.slice(1).some((n) => !(n >= 0 && n <= 100)) || b[1] + b[2] + b[3] > 101) { hata.textContent = 'Değerleri 100 gram için yaz. Kalori en çok 900, diğerleri toplam 100 gram olabilir.'; return; }
      if (tk.value.trim() || tane ? !(g > 0 && g <= 5000) : false) { hata.textContent = '1 tanesinin kaç gram geldiğini yaz.'; return; }
      const o = { ad: a, b, tane: g > 0 ? g : null }; c.d.malzemeler = [...c.d.malzemeler.filter((x) => x.ad !== a), o]; if (c.yaz()) bitti(M.ozelMalzeme(o));
    } }, 'Malzemeyi kaydet'));
}

function seciciAc(c) {
  const { d } = c, ara = kutu({ inputmode: 'text', placeholder: 'Malzeme ara', 'aria-label': 'Malzeme ara', oninput: () => ciz() }), liste = el('div', { class: 'secici' }), form = el('div', {});
  const ekle = (m) => { const e = dolapKaydi(d, m.ad); e.sabit = [...new Set([...(e.sabit || []), ogun])]; e.gizli = (e.gizli || []).filter((o) => o !== ogun); if (!e.miktar) Object.assign(e, M.rafMiktari(m)); c.yaz(); c.yenile(); ciz(); };
  const ciz = () => {
    const q = M.sade(ara.value).trim(), icinde = new Set(M.dolapIcerigi(d.dolap, ogun, d.malzemeler).map((x) => x.ad)), l = [...d.malzemeler.map(M.ozelMalzeme), ...M.MALZEME].filter((m) => !q || M.sade(m.ad).includes(q) || m.tk.some((t) => t.includes(q)));
    liste.replaceChildren(...l.map((m) => el('button', { type: 'button', disabled: icinde.has(m.ad), onclick: () => ekle(m) }, simge(m), el('span', {}, el('b', {}, m.ad), el('small', {}, `100 gramı ${tr(m.b[0])} kalori, ${tr(m.b[1])} g protein`)), el('i', { 'aria-hidden': 'true' }, icinde.has(m.ad) ? '✓' : '+'))), ...(l.length ? [] : [el('p', { class: 'bos-yazi' }, 'Listede yok. Aşağıdan paketindeki değerleri yazabilirsin.')]));
  };
  const ac = el('button', { type: 'button', class: 'ikinci', onclick: () => { ac.hidden = true; form.replaceChildren(paketFormu(c, { ad: ara.value.trim() }, (m) => { form.replaceChildren(); ac.hidden = false; ara.value = ''; ekle(m); })); form.scrollIntoView({ block: 'nearest' }); } }, 'Listede yok, paketinden yaz');
  ciz(); pencere(`Dolaba ekle: ${RAFLAR[ogun].toLocaleLowerCase('tr')}`, ara, liste, ac, form);
}

function tarifAc(c, t) {
  const { d } = c, sayilar = el('div', {}); let p = 1;
  const ciz = () => { const o = M.topla(t.malzeme, t.porsiyon / p); sayilar.replaceChildren(c.dilimli('Porsiyon', { 'x0.5': 'Yarım', x1: '1', 'x1.5': '1,5', x2: '2' }, `x${p}`, (x) => { p = Number(x.slice(1)); ciz(); }), el('p', { class: 'toplam' }, el('b', {}, tr(o.kcal)), ' kalori'), makroSatiri(o)); };
  ciz(); const k = pencere(t.ad, el('div', { class: 'dizi-ic' }, sayilar,
    el('p', { class: 'ikincil' }, `${t.malzeme.map((s) => `${miktarYaz(s)} ${kisa(s.ad).toLocaleLowerCase('tr')}`).join(', ')}${t.porsiyon > 1 ? `. Toplam ${sayiYaz(t.porsiyon)} porsiyon.` : '.'}`),
    el('button', { type: 'button', class: 'ana', onclick: () => { const o = { ...tarifOgunu(t), ...M.topla(t.malzeme, t.porsiyon / p), porsiyon: p, ogun }; k.close(); c.ekle(o); } }, `Öğüne ekle: ${RAFLAR[ogun].toLocaleLowerCase('tr')}`),
    el('div', { class: 'iki' }, el('button', { type: 'button', onclick: () => tabakAc(c, { id: t.id, ad: t.ad, porsiyon: t.porsiyon, satirlar: t.malzeme.map((s) => ({ ...s })) }, true) }, 'Düzenle'),
      el('button', { type: 'button', class: 'tehlike', 'data-ses': 'geri', onclick: () => { const once = d.tarifler; d.tarifler = once.filter((x) => x.id !== t.id); k.close(); c.yaz(); c.yenile(); c.bildir('Tarif silindi', () => { d.tarifler = once; c.yaz(); c.yenile(); }); } }, 'Tarifi sil'))));
}

// is: { satirlar, ad, porsiyon, id }. tarif true ise asıl iş tarifi kaydetmek, değilse öğüne eklemek
function tabakAc(c, is, tarif) {
  const { d } = c, metin = el('textarea', { rows: 2, placeholder: '2 yumurta, 50 g yulaf, 200 ml süt', 'aria-label': 'Malzemeleri yaz' }), hata = el('p', { class: 'hata', role: 'alert' }), liste = el('div', { class: 'mlz-liste' }), toplam = el('div', { class: 'mlz-toplam', role: 'status' });
  const ad = kutu({ inputmode: 'text', maxlength: 60, value: is.ad, placeholder: 'Yumurta, yulaf, süt', oninput: () => { is.ad = ad.value; } });
  const ekle = () => { // yazıyı satırlara çevirir; şüpheli bir şey varsa false
    const asil = metin.value.normalize('NFC'), duz = M.sade(asil), yazdigi = (y) => { const i = duz.length === asil.length ? duz.indexOf(y) : -1; return i < 0 ? y : asil.slice(i, i + y.length); }; // kişinin harfleriyle göster
    const l = M.metniOku(asil, d.malzemeler).map((x) => ({ ...x, yazilan: yazdigi(x.yazilan) })); hata.textContent = ''; if (!l.length) return true; let temiz = true;
    for (const x of l) { if (!x.malzeme) { temiz = false; is.satirlar.push({ ad: (x.yazilan || 'Malzeme').slice(0, 60), miktar: x.miktar, birim: x.birim, gram: 0, b: [0, 0, 0, 0], bilinmiyor: true }); } else { const not = !x.kesin ? `“${x.yazilan}” yerine en yakını bu` : x.bak ? 'Miktarı kontrol et' : ''; if (not) temiz = false; koy(is, x.malzeme, x.miktar, x.birim, { not }); } }
    metin.value = ''; ciz(); return temiz;
  };
  const satir = (s, i) => {
    const m = M.malzemeBul(s.ad, d.malzemeler), sil = el('button', { type: 'button', class: 'sade', 'aria-label': `${s.ad} çıkar`, onclick: () => { is.satirlar.splice(i, 1); ciz(); } }, '×');
    if (s.bilinmiyor) return el('div', { class: 'mlz' }, el('div', { class: 'mlz-ust' }, simge(), el('b', {}, `“${s.ad}” listede yok`), sil), paketFormu(c, { ad: s.ad, tane: !['g', 'ml'].includes(s.birim) }, (y) => { const b = ['g', 'ml'].includes(s.birim) ? s.birim : 'adet'; is.satirlar[i] = M.satirKur(y, s.miktar, b); ciz(); }));
    const degis = (y) => { Object.assign(is.satirlar[i], y, { not: '' }); ciz(); }, es = M.esi(m), birimler = m ? [...new Set([...M.birimleri(m), s.birim])] : [s.birim];
    const mik = kutu({ value: sayiYaz(s.miktar), 'aria-label': `${s.ad} miktarı`, onchange: () => { const n = c.sayi(mik.value); if (n > 0 && n <= 20000) degis(m ? M.satirKur(m, n, s.birim) : { miktar: n, gram: Math.round((s.gram / s.miktar) * n * 10) / 10 }); else mik.value = sayiYaz(s.miktar); } });
    const birim = el('select', { 'aria-label': `${s.ad} ölçüsü`, onchange: () => { const y = birim.value, bir = M.gramla(m, 1, y), n = Math.max(0.5, Math.round((s.gram / bir) * 2) / 2); degis(M.satirKur(m, y === 'g' || y === 'ml' ? Math.round(s.gram / bir) : n, y)); } }, birimler.map((b) => el('option', { value: b, selected: b === s.birim }, M.BIRIM[b])));
    return el('div', { class: 'mlz' }, el('div', { class: 'mlz-ust' }, simge(m), el('b', {}, s.ad), sil), el('div', { class: 'mlz-alt' }, mik, el('div', { class: 'secim' }, birim), el('span', {}, `${tr(kalori(s))} kal`)),
      s.not ? el('p', { class: 'mlz-not' }, s.not) : '', es ? el('button', { type: 'button', class: 'mlz-es', onclick: () => degis(M.satirKur(es, Math.round(s.gram), 'g')) }, /pişmiş|haşlanmış/.test(es.ad) ? 'Pişmiş hâlini tarttım' : 'Çiğ hâlini tarttım') : '');
  };
  const ciz = () => {
    liste.replaceChildren(...is.satirlar.map(satir)); const t = M.topla(is.satirlar, is.porsiyon); toplam.hidden = !is.satirlar.length;
    const bas = (n) => { is.porsiyon = Math.max(1, Math.min(20, is.porsiyon + n)); ciz(); };
    toplam.replaceChildren(el('div', { class: 'porsiyon' }, el('span', {}, 'Kaç porsiyon çıktı?'), el('button', { type: 'button', 'aria-label': 'Porsiyonu azalt', disabled: is.porsiyon <= 1, onclick: () => bas(-1) }, '−'), el('b', {}, tr(is.porsiyon)), el('button', { type: 'button', 'aria-label': 'Porsiyonu artır', onclick: () => bas(1) }, '+')),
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
  const adi = () => is.ad.trim() || M.tabakAdi(is.satirlar) || 'Öğün', sade = () => is.satirlar.map(({ ad: a, miktar, birim, gram, b }) => ({ ad: a, miktar, birim, gram, b }));
  const kaydet = () => { const y = { id: is.id ?? c.kimlik(), ad: adi(), porsiyon: is.porsiyon, malzeme: sade() }; d.tarifler = is.id ? d.tarifler.map((x) => (x.id === is.id ? y : x)) : [...d.tarifler, y]; return y; };
  const bitir = (is2) => { if (!hazir()) return; k.close(); const o = { ad: adi(), ...M.topla(is.satirlar, is.porsiyon), yer: 'ev', tutar: null, porsiyon: 1, ogun }, s = sade(); if (is2.kaydet) kaydet(); if (is2.ye) d.dolap = M.dolabaIsle(d.dolap, s, ogun); if (is === tabak) tabak = bos(); if (is2.ye) c.ekle(o); else if (c.yaz()) { c.yenile(); c.bildir('Tarif kaydedildi'); } };
  const ye = el('button', { type: 'button', class: tarif ? '' : 'ana', onclick: () => bitir({ ye: true, kaydet: tarif }) }, tarif ? 'Kaydet ve öğüne ekle' : `Öğüne ekle: ${RAFLAR[ogun].toLocaleLowerCase('tr')}`), kay = el('button', { type: 'button', class: tarif ? 'ana' : '', onclick: () => bitir({ kaydet: true }) }, tarif ? 'Tarifi kaydet' : 'Tarif olarak kaydet');
  const k = pencere(is.id ? 'Tarifi düzenle' : tarif ? 'Yeni tarif' : 'Tabağın', el('div', { class: 'dizi-ic' }, el('div', {}, metin, el('button', { type: 'button', style: 'width:100%;margin-top:8px', onclick: () => ekle() }, 'Listeye ekle')), liste, toplam, el('label', {}, tarif ? 'Tarifin adı' : 'Adı (istersen)', ad), hata, ...(tarif ? [kay, ye] : [ye, kay])));
  ciz();
}
