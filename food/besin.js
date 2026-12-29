// Makrolar ve sipariş harcaması sayfaları
import * as H from './hesap.js';
import { el, svg, resim, tr } from './arac.js';
import { donemAdi } from './egzersiz.js';

const tarih = (gun, secenek) => new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...secenek });
export const MAKRO = { protein: { ad: 'Protein', kisa: 'protein', ikon: 'i-tavuk', renk: '#E94B35', kcal: 4 }, karb: { ad: 'Karbonhidrat', kisa: 'karb.', ikon: 'i-ekmek', renk: '#E09112', kcal: 4 }, yag: { ad: 'Yağ', kisa: 'yağ', ikon: 'i-avokado', renk: '#4F9A3A', kcal: 9 } };
export const lira = (n) => `${tr(Math.round(n))}\u00a0₺`;
const nokta = (k) => el('i', { class: 'nokta', style: `background:${MAKRO[k].renk}` });
export const makroSatiri = (o) => (Object.keys(MAKRO).some((k) => o[k] != null) ? el('span', { class: 'makro-satir' }, Object.keys(MAKRO).filter((k) => o[k] != null).map((k) => el('span', {}, nokta(k), `${tr(o[k])} g ${MAKRO[k].kisa}`))) : null);

const adimSec = (n) => [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000].find((s) => n / s <= 4) ?? 50000;
/* Sütun grafik. veri: [{ bas, bit, deger, soluk }], hedef varsa kesik çizgi. ipucu(v) dokununca yazılacak metin. */
function sutunlar({ tur, veri, hedef = 0, renk, bugun, etiket, ipucu }) {
  const G = 350, Y = 190, sol = 44, sag = 4, ust = 18, alt = 26, enCok = Math.max(hedef * 1.1, ...veri.map((v) => v.deger)), adim = adimSec(enCok || 100), tepe = Math.max(adim * 2, Math.ceil(enCok / adim) * adim), dilim = (G - sol - sag) / veri.length, en = Math.min(24, Math.max(4, dilim * 0.62)), Yk = (d) => Y - alt - (d / tepe) * (Y - ust - alt), X = (i) => sol + dilim * (i + 0.5);
  const s = svg('svg', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': etiket }), ip = el('div', { class: 'ipucu', hidden: true });
  for (let d = 0; d <= tepe; d += adim) s.append(svg('line', { class: d ? 'izgara' : 'taban', x1: sol, x2: G - sag, y1: Yk(d), y2: Yk(d) }), svg('text', { x: sol - 8, y: Yk(d) + 4, 'text-anchor': 'end' }, tr(d)));
  veri.forEach((v, i) => {
    const e = tur === 'hafta' ? tarih(v.bas, { weekday: 'short' }) : tur === '6ay' ? tarih(v.bas, { month: 'short' }) : i % 7 === 0 ? String(i + 1) : ''; if (e) s.append(svg('text', { class: v.bas <= bugun && bugun <= v.bit ? 'bugun' : '', x: X(i), y: Y - 7, 'text-anchor': 'middle' }, e));
    if (!v.deger) return; const y = Yk(v.deger), h = Y - alt - y, r = Math.min(4, h, en / 2), x = X(i) - en / 2;
    s.append(svg('path', { fill: renk, opacity: v.soluk ? 0.4 : 1, d: `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + en - r}Q${x + en} ${y} ${x + en} ${y + r}V${y + h}Z` }));
  });
  if (hedef) s.append(svg('line', { class: 'hedef-cizgi', x1: sol, x2: G - sag, y1: Yk(hedef), y2: Yk(hedef) }));
  const goster = (ev) => { const r = s.getBoundingClientRect(), i = Math.min(veri.length - 1, Math.max(0, Math.floor((((ev.clientX - r.left) / r.width) * G - sol) / dilim))); ip.textContent = ipucu(veri[i]); ip.hidden = false; ip.style.left = `${Math.max(0, Math.min(r.width - ip.offsetWidth, (X(i) / G) * r.width - ip.offsetWidth / 2))}px`; };
  return el('div', { class: 'grafik', onpointerdown: goster, onpointermove: goster, onpointerleave: () => { ip.hidden = true; } }, s, ip);
}
const donemSec = (ad, kayma, kaydir) => el('div', { class: 'donem' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Önceki dönem', onclick: () => kaydir(kayma - 1) }, '‹'), el('b', {}, ad), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sonraki dönem', disabled: kayma >= 0, onclick: () => kaydir(kayma + 1) }, '›'));
const baslik = (ad, geri) => el('div', { class: 'geri-bas' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Bugün sayfasına dön', onclick: geri }, '‹'), el('h1', {}, ad));
const gunYaz = (v, tur) => (tur === '6ay' ? tarih(v.bas, { month: 'long' }) : tarih(v.bas, { day: 'numeric', month: 'short' }));

/* ---------- Makroların ---------- */
const mk = { tur: 'hafta', kayma: 0, hangi: 'protein' };
// Hafta yeni başladıysa bitmiş gün yoktur; sayfa boş görünmesin diye geçen haftayla açılır
export function makroAc({ ogunler, hedef, bugun }) {
  const dolu = (kayma) => { const p = H.donem('hafta', bugun, kayma); return H.makroOrt(H.makroGunleri({ ogunler, hedef, bugun, bas: p.bas, bit: p.bit })).n; };
  Object.assign(mk, { tur: 'hafta', kayma: !dolu(0) && dolu(-1) ? -1 : 0 });
}
export function makroSayfasi({ ogunler, hedef, bugun, dilimli, geri, yenile, ac }) {
  const degis = (y) => { Object.assign(mk, y); yenile(); }, p = H.donem(mk.tur, bugun, mk.kayma), gunler = H.makroGunleri({ ogunler, hedef, bugun, bas: p.bas, bit: p.bit }), o = H.makroOrt(gunler), h = o.n ? o.hedef : hedef(p.bit < bugun ? p.bit : bugun), m = MAKRO[mk.hangi];
  const veri = p.cubuklar.map((c) => { const l = gunler.filter((g) => g.gun >= c.bas && g.gun <= c.bit); if (mk.tur === '6ay') return { ...c, deger: H.makroOrt(l)[mk.hangi] || 0 }; return { ...c, deger: l[0]?.[mk.hangi] || 0, soluk: l[0] && !l[0].sayilir }; });
  const kart = (k) => { const oran = o.n ? o[k] / h[k] : 0, fark = Math.round(o[k] - h[k]); return el('button', { type: 'button', class: 'makro-kart', 'aria-pressed': String(mk.hangi === k), onclick: () => degis({ hangi: k }) }, resim(MAKRO[k].ikon), el('b', {}, o.n ? tr(Math.round(o[k])) : '–', el('small', {}, ' g')), el('span', {}, MAKRO[k].ad), el('div', { class: 'cubuk' }, el('i', { style: `width:${Math.min(100, oran * 100)}%;background:${MAKRO[k].renk}` })), el('small', {}, !o.n ? `hedef ${tr(h[k])} g` : Math.abs(oran - 1) <= 0.1 ? 'hedefte' : `${tr(Math.abs(fark))} g ${fark < 0 ? 'eksik' : 'fazla'}`)); };
  const kcal = o.n ? Object.keys(MAKRO).map((k) => [k, o[k] * MAKRO[k].kcal]) : [], top = kcal.reduce((t, [, n]) => t + n, 0), yuzde = (n) => Math.round((n / top) * 100);
  const enCok = H.enCokMakro(ogunler.filter((x) => x.gun >= p.bas && x.gun <= p.bit), mk.hangi);
  return [baslik('Makroların', geri),
    el('div', { class: 'kutu' }, dilimli('Dönem', { hafta: 'Hafta', ay: 'Ay', '6ay': '6 ay' }, mk.tur, (k) => degis({ tur: k, kayma: 0 })), donemSec(donemAdi(mk.tur, p), mk.kayma, (n) => degis({ kayma: n })),
      el('p', { class: 'ikincil', style: 'margin:4px 0 12px' }, o.n ? `Biten ${tr(o.n)} günün günlük ortalaması. Birine dokun, grafiği değişsin.` : mk.kayma ? 'Bu dönemde ortalamaya girecek gün yok.' : 'Henüz biten gün yok. Ortalama, günü tamamlayınca görünür.'),
      el('div', { class: 'makro-kartlar' }, Object.keys(MAKRO).map(kart)),
      sutunlar({ tur: mk.tur, veri, hedef: h[mk.hangi], renk: m.renk, bugun, etiket: `${m.ad} grafiği, hedef ${tr(h[mk.hangi])} gram`, ipucu: (v) => `${gunYaz(v, mk.tur)}: ${v.deger ? `${tr(Math.round(v.deger))} g${mk.tur === '6ay' ? ' ortalama' : ''}` : 'kayıt yok'}` }),
      el('div', { class: 'anahtar' }, el('span', {}, el('i', { class: 'i-hedef' }), `Hedef ${tr(h[mk.hangi])} g`), mk.tur !== '6ay' && el('span', {}, 'Soluk: ortalamaya katılmayan gün')),
      o.eksik ? el('p', { class: 'ikincil', style: 'margin-top:10px' }, `${tr(o.eksik)} öğünün gramları yazılmamış. O günler ortalamaya girmedi.`) : ''),
    top ? el('div', { class: 'kutu' }, el('h2', {}, 'Kalorin nereden geliyor?'), el('div', { class: 'pay', role: 'img', 'aria-label': kcal.map(([k, n]) => `${MAKRO[k].ad} yüzde ${yuzde(n)}`).join(', ') }, kcal.map(([k, n]) => el('i', { style: `flex:${n};background:${MAKRO[k].renk}` }))), el('div', { class: 'pay-yazi' }, kcal.map(([k, n]) => el('span', {}, nokta(k), `${MAKRO[k].ad} %${yuzde(n)}`)))) : '',
    ...(enCok.length ? [el('h2', {}, `En çok ${m.ad.toLocaleLowerCase('tr')} aldığın öğünler`), el('div', { class: 'liste' }, enCok.map((x) => el('button', { type: 'button', class: 'satir', onclick: () => ac(x) }, resim(`i-${x.ogun}`), el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, `${tarih(x.gun, { day: 'numeric', month: 'long' })}, ${tr(x.kcal)} kalori`)), el('span', { class: 'deger' }, `${tr(x[mk.hangi])} g`))))] : [])];
}

/* ---------- Siparişler ---------- */
const sp = { kayma: 0, hepsi: false };
export const siparisAc = () => { sp.kayma = 0; sp.hepsi = false; };
export function siparisSozu(o, sinir) { // sınır koyduysa kalan, koymadıysa ortalama; azarlamadan
  if (sinir) return o.toplam > sinir ? `Aylık sınırını ${lira(o.toplam - sinir)} geçtin` : `Aylık sınırına ${lira(sinir - o.toplam)} kaldı`;
  return o.ort ? `${tr(o.adet)} sipariş, ortalama ${lira(o.ort)}` : `${tr(o.adet)} sipariş`;
}
export function siparisSayfasi({ ogunler, sinir, bugun, geri, yenile, ac, sinirKoy }) {
  const p = H.donem('ay', bugun, sp.kayma), o = H.harcamaOzeti(ogunler, p.bas, p.bit), once = H.donem('ay', bugun, sp.kayma - 1), surer = p.bit >= bugun;
  // Ay bitmediyse geçen ayın aynı gününe kadar olan kısmıyla kıyasla
  const onceBit = surer ? [once.bit, H.gunKaydir(once.bas, H.gunNo(bugun) - H.gunNo(p.bas))].sort()[0] : once.bit, e = H.harcamaOzeti(ogunler, once.bas, onceBit), fark = o.toplam - e.toplam, y = H.yerKalorisi(ogunler, p.bas, p.bit, bugun);
  const aylar = Array.from({ length: 6 }, (_, i) => { const a = H.donem('ay', bugun, sp.kayma - 5 + i); return { bas: a.bas, bit: a.bit, deger: H.harcamaOzeti(ogunler, a.bas, a.bit).toplam }; }), ayAdi = tarih(p.bas, { month: 'long' });
  const giris = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Örneğin 4.000', value: sinir ? tr(sinir) : '' }), hata = el('p', { class: 'hata', role: 'alert' });
  return [baslik('Siparişler', geri),
    el('div', { class: 'kutu' }, donemSec(tarih(p.bas, { month: 'long', year: 'numeric' }), sp.kayma, (n) => { sp.kayma = n; yenile(); }),
      el('p', { class: 'buyuk harcama' }, tr(o.toplam), el('small', {}, ' ₺')), el('p', { style: 'text-align:center' }, o.adet ? `${tr(o.adet)} kez sipariş verdin ya da dışarıda yedin${o.ort ? `, ortalama ${lira(o.ort)}` : ''}.` : `${ayAdi} ayında sipariş kaydın yok.`),
      sinir ? el('div', { class: 'sinir' }, el('div', { class: 'cubuk' }, el('i', { style: `width:${Math.min(100, (o.toplam / sinir) * 100)}%;background:${o.toplam > sinir ? 'var(--mercan)' : 'var(--su)'}` })), el('p', {}, `${siparisSozu(o, sinir)}.`)) : '',
      e.toplam ? el('p', { class: 'ikincil kiyas' }, `Geçen ay${surer ? 'ın aynı gününe' : 'a'} göre ${Math.abs(fark) < 1 ? 'aynı' : `${lira(Math.abs(fark))} ${fark < 0 ? 'az' : 'fazla'}`}.`) : '',
      o.eksik ? el('p', { class: 'ikincil kiyas' }, `${tr(o.eksik)} kaydın tutarı yazılmamış, toplama girmedi.`) : '',
      sutunlar({ tur: '6ay', veri: aylar, renk: 'var(--su)', bugun, etiket: 'Son altı ayın harcaması', ipucu: (v) => `${tarih(v.bas, { month: 'long' })}: ${lira(v.deger)}` })),
    y ? el('div', { class: 'kutu' }, el('h2', {}, 'Kalorin nasıl değişiyor?'), el('div', { class: 'ikili-sayi' }, el('div', {}, el('b', {}, tr(y.dis)), el('small', {}, 'sipariş ya da dışarı günleri')), el('div', {}, el('b', {}, tr(y.ev)), el('small', {}, 'evde yediğin günler'))), el('p', { class: 'ikincil' }, `Günlük ortalama kalori, ${tr(y.disGun)} ve ${tr(y.evGun)} günden.`)) : '',
    ...(o.liste.length ? [el('h2', {}, 'En çok harcadıkların'), el('div', { class: 'kutu liste-kutu' }, H.enCokHarcanan(o.liste).map((x) => el('div', { class: 'ayar-satir' }, el('span', {}, `${x.ad}${x.n > 1 ? `, ${tr(x.n)} kez` : ''}`), el('b', {}, lira(x.toplam))))),
      el('h2', {}, `${ayAdi} kayıtların`), el('div', { class: 'liste' }, (sp.hepsi ? o.liste : o.liste.slice(0, 5)).map((x) => el('button', { type: 'button', class: 'satir', onclick: () => ac(x) }, resim(`i-${x.ogun}`), el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, `${tarih(x.gun, { day: 'numeric', month: 'long' })}, ${x.yer === 'siparis' ? 'sipariş' : 'dışarıda'}, ${tr(x.kcal)} kalori`)), el('span', { class: 'deger' }, x.tutar ? lira(x.tutar) : 'tutar yok')))), o.liste.length > 5 && !sp.hepsi ? el('button', { type: 'button', class: 'ikinci', style: 'width:100%;margin-top:12px', onclick: () => { sp.hepsi = true; yenile(); } }, `Hepsini göster (${tr(o.liste.length)})`) : ''] : [el('p', { class: 'bos-yazi' }, 'Öğün eklerken Sipariş ya da Dışarıda seçip tutarını yaz. Ay sonunda toplamı burada görürsün.')]),
    el('h2', {}, 'Aylık sınır'), el('form', { class: 'kutu dizi', novalidate: true, onsubmit: (ev) => { ev.preventDefault(); const n = giris.value.trim() ? H.sayi(giris.value) : null; if (n !== null && !(n >= 1 && n <= 1e6)) { hata.textContent = 'Sınırı lira olarak yaz ya da boş bırak.'; return; } sinirKoy(n && Math.round(n)); } }, el('label', {}, 'Ayda en çok (₺)', giris), el('p', { class: 'ikincil' }, 'İstersen koy. Boş bırakıp kaydedersen kalkar.'), hata, el('button', { class: 'ana' }, 'Kaydet'))];
}
