// Gelişim: tek soru, "ilerliyor muyum?" Üstte köpeğin yorumu, altında rekorlar, kaslar ve geçmiş
import { renderMovementPanel } from './analiz.js';
import { aylikOzet } from './aylik.js';
import { seansSil } from './depo.js';
import { S } from './durum.js';
import { sayfayaGit } from './gezinti.js';
import { cizgiGrafik, sutunGrafik } from './grafik.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { GUN_MS, aggregateMuscleVolume, calismaSeti, exList, getAllPRMap, getCoachPreferences, haftaBasi, recentRows, rowMetrics } from './istatistik.js';
import { kasAdlari, kasListesi, kasModeli, kasSetleri, katkiListesi, katkilar, oranla } from './kasmodeli.js';
import { gelisimKopegi } from './kopek.js';
import { seansDuzelt } from './seansduzelt.js';
import { escapeHtml, getLocalDateKey, showConfirmModal } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';

const tr = (n) => (Math.round(n * 10) / 10).toLocaleString('tr-TR'), BOLUM = { rekor: 'Rekorlar', kas: 'Kaslar', gecmis: 'Geçmiş' };
let hepsi = false, seansSayisi = 20;

/* ---------- Yorum: önem sırasıyla [söz adı, değerler] ---------- */
function yorumlar() {
  if (!S.gecmis.length) return [['bos']];
  if (S.gecmis.length < 4) return [['az', 4 - S.gecmis.length]];
  const l = [], simdi = Date.now(), hareketler = getAllPRMap().map(h => {
    const s = h.series.filter(p => simdi - p.date <= 90 * GUN_MS && p.est1RM > 0); if (s.length < 4) return null;
    const bas = (s[0].est1RM + s[1].est1RM) / 2, son = (s.at(-1).est1RM + s.at(-2).est1RM) / 2;
    return { ad: h.name, oran: son / bas - 1, kg: s.at(-1).weight - s[0].weight };
  }).filter(Boolean).sort((a, b) => b.oran - a.oran);
  const iyi = hareketler.find(h => h.oran >= .03 && h.kg > 0), kotu = hareketler.findLast(h => h.oran <= -.05);
  if (iyi) l.push(['ilerleme', iyi.ad, tr(iyi.kg)]);
  const set = (a, b) => S.gecmis.reduce((n, r) => { const g = (simdi - new Date(r.created_at)) / GUN_MS; return g >= a && g < b ? n + rowMetrics(r).sets : n; }, 0), bu = set(0, 7), once = set(7, 14);
  const hafifti = S.gecmis.some(r => r.workout_data.hafif && (simdi - new Date(r.created_at)) / GUN_MS < 14); // hafif haftadan dönüş sıçrama sayılmaz
  if (!hafifti && once >= 8 && bu >= once * 1.4) l.push(['cokArtti', once, bu]);
  const gun = new Set(recentRows(14).map(x => getLocalDateKey(gunZamani(x.date)))).size, { sets: kas, taninmayan } = aggregateMuscleVolume(14), eksik = taninmayan.length ? null : ['sirt', 'gogus', 'quad', 'hamstring', 'omuz', 'kalca', 'karin'].find(k => !kas[k]);
  if (gun >= 3 && eksik) l.push(['eksikKas', MUSCLE_LABELS[eksik]]);
  const ort = new Set(recentRows(28).map(x => getLocalDateKey(gunZamani(x.date)))).size / 4, hedef = getCoachPreferences().trainingDays;
  if (ort < hedef - 1.25) l.push(['seyrek', tr(ort), hedef]);
  if (kotu) l.push(['dusus', kotu.ad]);
  return l.length ? l : [['iyi']];
}

/* ---------- Bölümler ---------- */
function bolmeli(secenekler, ilk, degisti) { // yan yana seçenekler
  const d = document.createElement('div'); d.className = 'bolmeli'; d.setAttribute('role', 'group');
  const sec = (k) => { [...d.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); degisti(k); };
  secenekler.forEach(([k, ad]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = ad; b.onclick = () => sec(k); d.append(b); });
  sec(ilk); return d;
}
function acilir(baslik, ciz, sinif = '') { // içeriği ilk açılışta çizilir
  const d = document.createElement('details'), s = document.createElement('summary'), ic = document.createElement('div');
  d.className = `acilir ${sinif}`; if (typeof baslik === 'string') s.textContent = baslik; else s.append(...baslik); d.append(s, ic);
  d.addEventListener('toggle', () => { if (d.open && !ic.childElementCount) ciz(ic); });
  return d;
}
const oge = (ad, metin, sinif) => { const e = document.createElement(ad); if (metin !== undefined) e.textContent = metin; if (sinif) e.className = sinif; return e; };
const bos = (metin) => oge('p', metin, 'bos');

function rekorlar() {
  const l = getAllPRMap().sort((a, b) => b.series.length - a.series.length || b.last.date - a.last.date);
  if (!l.length) return [bos('Ağırlıkla yaptığın ilk antrenmandan sonra rekorların burada birikir.')];
  const cik = (hepsi ? l : l.slice(0, 8)).map(h => {
    const ilk = h.series[0].weight, fark = h.last.weight - ilk, sol = oge('span', undefined, 'sol'), sag = oge('span', undefined, 'sag');
    sol.append(oge('b', h.name), oge('small', `${h.series.length} seans`));
    sag.append(oge('b', `${tr(h.bestWeight)} kg`), oge('small', h.series.length > 1 && fark ? `${fark > 0 ? '+' : '−'}${tr(Math.abs(fark))} kg` : 'aynı', fark > 0 ? 'arti' : ''));
    return acilir([sol, sag], (ic) => {
      const son = h.series.slice(-16), OLCU = { weight: ['En ağır set', 'kg'], est1RM: ['Güç', 'kg'], volume: ['Hacim', 'kg'] }, cizim = oge('div'), sec = bolmeli(Object.entries(OLCU).map(([k, [ad]]) => [k, ad]), 'weight', (k) => cizim.replaceChildren(cizgiGrafik(son.map(p => ({ label: p.dateLabel, uzun: p.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), val: p[k] })), OLCU[k][1])));
      const tablo = oge('table'); tablo.innerHTML = `<thead><tr><th>Tarih</th><th>Kilo</th><th>Tekrar</th><th>Güç</th></tr></thead><tbody>${h.series.slice(-6).reverse().map(p => `<tr${p.weight === h.bestWeight ? ' class="en"' : ''}><td>${escapeHtml(p.dateLabel)}</td><td>${tr(p.weight)}</td><td>${tr(p.repsAvg)}</td><td>${tr(p.est1RM)}</td></tr>`).join('')}</tbody>`;
      ic.append(sec, cizim, tablo, oge('p', 'Güç: tek tekrarda kaldırabileceğin tahmini kilo.', 'not'));
    }, 'satir');
  });
  if (l.length > 8 && !hepsi) { const b = oge('button', `Hepsini göster (${l.length})`, 'bugun-ikinci'); b.type = 'button'; b.onclick = () => { hepsi = true; renderGelisim(); }; cik.push(b); }
  return cik;
}
const haftalar = (n) => Array.from({ length: n }, (_, i) => { const d = haftaBasi(); d.setDate(d.getDate() - (n - 1 - i) * 7); const son = new Date(d); son.setDate(son.getDate() + 7); return { bas: d.getTime(), son: son.getTime(), label: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), uzun: i === n - 1 ? 'bu hafta' : `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} haftası` }; });
// Kas sayıları son 7 güne baktığı için buradaki sütunlar da yedişer günlük
const yediGunler = (n) => Array.from({ length: n }, (_, i) => { const son = Date.now() - (n - 1 - i) * 7 * GUN_MS, t = new Date(son).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); return { bas: son - 7 * GUN_MS, son: son + 1, label: i === n - 1 ? 'bugün' : t, uzun: i === n - 1 ? 'son 7 gün' : `${t} öncesi 7 gün` }; });
function kaslar() {
  const kart = oge('section', undefined, 'kas-karti'), govde = oge('div'), harekat = (gun) => recentRows(gun).flatMap(({ row }) => exList(row));
  const son = {}; recentRows(60).forEach(({ row, date }) => Object.keys(kasSetleri(exList(row), calismaSeti)).forEach(k => { son[k] = Math.max(son[k] || 0, date.getTime()); }));
  const gunOnce = (k) => son[k] ? Math.round((gunZamani().setHours(0, 0, 0, 0) - gunZamani(son[k]).setHours(0, 0, 0, 0)) / GUN_MS) : null;
  function ciz(mod) {
    const dinlen = mod === 'dinlen', gun = mod === '30' ? 30 : 7, { sets, taninmayan } = aggregateMuscleVolume(gun), t = {}, detay = oge('div', undefined, 'kas-detay');
    Object.keys(MUSCLE_LABELS).forEach(k => { const g = gunOnce(k); t[k] = dinlen ? (g === null ? 0 : Math.max(0, 3 - g)) : (sets[k] || 0) * 7 / gun; });
    const sec = (k) => {
      model.sec(k); liste.querySelectorAll('.kas').forEach(e => e.classList.toggle('secili', e.dataset.k === k));
      const l = yediGunler(8).map(h => ({ ...h, val: kasSetleri(S.gecmis.filter(r => { const z = new Date(r.created_at).getTime(); return z >= h.bas && z < h.son; }).flatMap(exList), calismaSeti)[k] || 0 })), g = gunOnce(k), n = t[k];
      detay.innerHTML = `<h3>${MUSCLE_LABELS[k]}</h3><p>${dinlen ? (g === null ? 'Son iki ayda çalışmamış.' : `En son ${g ? (g === 1 ? 'dün' : `${g} gün önce`) : 'bugün'} çalıştı.`) : !n ? 'Bu dönemde çalışmamış.' : `${tr(n)} set${gun === 30 ? ' (haftalık ortalama)' : ''}. ${n < 10 ? `10 sete ${tr(10 - n)} kaldı.` : n <= 20 ? 'Aralık iyi.' : 'Yüksek. Toparlanmana dikkat et.'}`}</p>`;
      detay.append(sutunGrafik(l, 'set', { hedef: 10, H: 130 })); const kat = katkilar(harekat(gun), calismaSeti, k); if (kat.length) detay.insertAdjacentHTML('beforeend', `<p class="not">Son ${gun} günde çalıştıranlar</p>${katkiListesi(kat)}`);
      detay.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const model = kasModeli(oranla(t, dinlen ? 3 : 20), { dokun: sec }), liste = kasListesi(t, { dokun: sec, tavan: dinlen ? 3 : 20, ...(dinlen ? { sinif: (n) => n ? 'az' : 'yok', yazi: (n, k) => { const g = gunOnce(k); return g === null ? '-' : g ? `${g} gün` : 'bugün'; } } : {}) });
    detay.append(oge('p', 'Ayrıntı için modelde bir kasa dokun.', 'not'));
    const aciklama = dinlen ? 'Parlayan kas yeni çalıştı. Aynı kası yeniden zorlamadan önce genelde iki gün yeter.' : 'Parlak: çok çalıştı. Kas gelişimi için haftada kas başına 10-20 set iyi bir aralık.';
    govde.replaceChildren(model, oge('p', aciklama, 'not'), detay, liste); if (taninmayan.length && !dinlen) govde.append(oge('p', `Kası bilinmediği için sayılmayan: ${taninmayan.join(', ')}`, 'not'));
  }
  kart.append(bolmeli([['7', '7 gün'], ['30', '30 gün'], ['dinlen', 'Dinlenme']], '7', ciz), govde);
  return [kart, acilir('Hareket dengesi: itiş, çekiş, bacak', (ic) => { const p = oge('section'); ic.append(p); renderMovementPanel(p); })];
}
function aktivite() { // son 12 hafta ya da ay
  const kart = oge('section', undefined, 'kas-karti'), cizim = oge('div'), OLCU = { seans: 'antrenman', set: 'set', ton: 'ton' }; let olcu = 'seans', aylik = false;
  const ciz = () => {
    const l = aylik ? Array.from({ length: 12 }, (_, i) => { const b = gunZamani(); b.setHours(0, 0, 0, 0); b.setDate(1); b.setMonth(b.getMonth() - 11 + i); const s = new Date(b); s.setMonth(s.getMonth() + 1); return { bas: b.getTime(), son: s.getTime(), label: b.toLocaleDateString('tr-TR', { month: 'short' }), uzun: b.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) }; }) : haftalar(12);
    cizim.replaceChildren(sutunGrafik(l.map(h => ({ ...h, val: S.gecmis.reduce((n, r) => { const t = gunZamani(r.created_at).getTime(); if (t < h.bas || t >= h.son) return n; const m = rowMetrics(r); return n + (olcu === 'seans' ? 1 : olcu === 'set' ? m.sets : m.volume / 1000); }, 0) })), OLCU[olcu]));
  };
  const don = oge('button', 'Aylara bak', 'grafik-donem'); don.type = 'button'; don.onclick = () => { aylik = !aylik; don.textContent = aylik ? 'Haftalara bak' : 'Aylara bak'; ciz(); };
  kart.append(bolmeli([['seans', 'Antrenman'], ['set', 'Set'], ['ton', 'Ton']], 'seans', (k) => { olcu = k; ciz(); }), cizim, don); return kart;
}
const setYaz = (s) => `${s.type === 'W' ? 'ısınma ' : ''}${tr(Number(s.w) || 0)}×${s.r}`;
// Son 17 hafta, gün gün: ne kadar çok set, o kadar parlak
function takvim() {
  const kart = oge('section', undefined, 'kas-karti'), izgara = oge('div', undefined, 'gun-izgarasi'), yazi = oge('p', undefined, 'not'), gun = {}, bas = haftaBasi(); bas.setDate(bas.getDate() - 16 * 7);
  S.gecmis.forEach(r => { const t = gunZamani(r.created_at); if (t >= bas) { const k = getLocalDateKey(t), g = (gun[k] ||= { set: 0, ad: [] }); g.set += rowMetrics(r).sets; g.ad.push(r.workout_data.dayLabel || 'Antrenman'); } });
  const enCok = Math.max(1, ...Object.values(gun).map(g => g.set)), bugun = getLocalDateKey(), genel = `Son 4 ayda ${Object.keys(gun).length} gün antrenman`; yazi.textContent = genel;
  for (let i = 0; i < 17 * 7; i++) { const t = new Date(bas); t.setDate(t.getDate() + i); const k = getLocalDateKey(t), g = gun[k], b = document.createElement('i'); if (k > bugun) b.className = 'ileri'; else if (g) { b.className = 'var'; b.style.setProperty('--g', (.35 + .65 * g.set / enCok).toFixed(2)); } if (k === bugun) b.classList.add('simdi'); b.dataset.y = `${t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}: ${g ? `${g.ad.join(', ')}, ${g.set} set` : 'dinlenme'}`; izgara.append(b); }
  izgara.setAttribute('role', 'img'); izgara.setAttribute('aria-label', genel);
  izgara.addEventListener('click', (e) => { const b = e.target.closest('i:not(.ileri)'); izgara.querySelector('.secili')?.classList.remove('secili'); if (b) { b.classList.add('secili'); yazi.textContent = b.dataset.y; } });
  kart.append(izgara, yazi); return kart;
}
function gecmis() {
  if (!S.gecmis.length) return [bos('Bitirdiğin antrenmanlar burada görünür.')];
  const cik = []; let ay = '';
  S.gecmis.slice(0, seansSayisi).forEach(r => {
    const w = r.workout_data, t = gunZamani(r.created_at), buAy = t.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); if (!w?.exercises) return;
    if (buAy !== ay) { ay = buAy; cik.push(oge('h3', ay)); }
    const sol = oge('span', undefined, 'sol'), sag = oge('span', undefined, 'sag'), rekor = w.exercises.filter(e => e.isPR).length;
    sol.append(oge('b', w.dayLabel || 'Antrenman'), oge('small', t.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })));
    sag.append(oge('b', `${rowMetrics(r).sets} set`), oge('small', rekor ? `${rekor} rekor` : w.duration ? `${Math.max(1, Math.round(w.duration.split(':').map(Number).reduce((n, x) => n * 60 + x, 0) / 60))} dk` : '', rekor ? 'arti' : ''));
    cik.push(acilir([sol, sag], (ic) => {
      ic.innerHTML = `<ul>${w.exercises.map(e => `<li><b>${escapeHtml(e.name)}</b>${e.isPR ? ' <em>rekor</em>' : ''}<br>${e.setDetails?.length ? e.setDetails.map(setYaz).join(', ') : `${e.sets} set, ${tr(Number(e.weight) || 0)} kg`}${e.note ? `<br>${escapeHtml(e.note)}` : ''}</li>`).join('')}</ul>${w.note ? `<p>${escapeHtml(w.note)}</p>` : ''}`;
      const kas = kasSetleri(w.exercises, calismaSeti); if (Object.keys(kas).length) { const ust = oge('div', undefined, 'seans-kaslari'); ust.append(kasModeli(oranla(kas), { kucuk: true }), oge('p', kasAdlari(kas, 4))); ic.prepend(ust); }
      const sil = oge('button', 'Sil', 'hist-del'); sil.type = 'button';
      sil.onclick = () => showConfirmModal('Bu antrenman silinsin mi? Food\'daki egzersiz kaydı da silinir.', () => { if (seansSil(r.id).ok) renderGelisim(); }, 'Kaydı Sil');
      const duzelt = oge('button', 'Düzelt', 'bugun-ikinci'), isler = oge('div', undefined, 'seans-isleri'); duzelt.type = 'button'; duzelt.onclick = () => seansDuzelt(r, renderGelisim); isler.append(duzelt, sil); ic.append(isler);
    }, 'satir'));
  });
  if (S.gecmis.length > seansSayisi) { const b = oge('button', 'Daha eskileri göster', 'bugun-ikinci'); b.type = 'button'; b.onclick = () => { seansSayisi += 30; renderGelisim(); }; cik.push(b); }
  cik.unshift(takvim(), aktivite());
  return cik;
}

export function renderGelisim() {
  const main = document.getElementById('main'), sayfa = oge('div', undefined, 'gelisim'), y = yorumlar(), bas = haftaBasi().getTime(), topla = (a, b) => S.gecmis.reduce((n, r) => { const t = gunZamani(r.created_at).getTime(); if (t < a || t >= b) return n; const m = rowMetrics(r); return { seans: n.seans + 1, set: n.set + m.sets, ton: n.ton + m.volume / 1000 }; }, { seans: 0, set: 0, ton: 0 });
  if (!BOLUM[S.historySubTab]) S.historySubTab = 'rekor';
  sayfa.append(gelisimKopegi(y));
  if (S.gecmis.length) {
    const bu = topla(bas, Infinity), once = topla(bas - 7 * GUN_MS, bas), kutu = oge('section', undefined, 'hafta-ozeti');
    kutu.innerHTML = [['antrenman', bu.seans, once.seans], ['set', bu.set, once.set], ['ton', bu.ton, once.ton]].map(([ad, a, b]) => `<div><b>${tr(a)}</b><span>${ad}</span><small>önceki ${tr(b)}</small></div>`).join('');
    const ay = oge('button', 'Aylık özetini gör', 'bugun-ikinci'); ay.type = 'button'; ay.onclick = () => aylikOzet(); sayfa.append(oge('h2', 'Bu hafta'), kutu, ay);
  }
  const sekme = oge('div', undefined, 'sekmeler'); sekme.setAttribute('role', 'tablist');
  Object.entries(BOLUM).forEach(([k, ad]) => { const b = oge('button', ad); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.historySubTab === k)); b.onclick = () => { S.historySubTab = k; const yer = window.scrollY; renderGelisim(); window.scrollTo(0, yer); }; sekme.append(b); });
  const govde = oge('div', undefined, 'bolum'); govde.append(...{ rekor: rekorlar, kas: kaslar, gecmis }[S.historySubTab]());
  const olcum = oge('button', 'Kilo ve vücut ölçümleri', 'bugun-ikinci'); olcum.type = 'button'; olcum.onclick = () => sayfayaGit(5);
  sayfa.append(sekme, govde, olcum); main.replaceChildren(sayfa);
}
