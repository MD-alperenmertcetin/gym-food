// Gelişim: tek soru, "ilerliyor muyum?" Üstte köpeğin yorumu, altında rekorlar, kaslar ve geçmiş
import { renderActivityPanel, renderMovementPanel } from './analiz.js';
import { seansSil } from './depo.js';
import { S } from './durum.js';
import { sayfayaGit } from './gezinti.js';
import { buildLineChartSVG } from './grafik.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { GUN_MS, aggregateMuscleVolume, getAllPRMap, getCoachPreferences, haftaBasi, recentRows, rowMetrics } from './istatistik.js';
import { buildTrainingHistoryProgram, renderAnalysis } from './kasharitasi.js';
import { gelisimKopegi } from './kopek.js';
import { escapeHtml, getLocalDateKey, showConfirmModal } from './ortak.js';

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
  if (once >= 8 && bu >= once * 1.4) l.push(['cokArtti', once, bu]);
  const gun = new Set(recentRows(14).map(x => getLocalDateKey(x.date))).size, { sets: kas, taninmayan } = aggregateMuscleVolume(14), eksik = taninmayan.length ? null : ['sirt', 'gogus', 'quad', 'hamstring', 'omuz', 'kalca', 'karin'].find(k => !kas[k]);
  if (gun >= 3 && eksik) l.push(['eksikKas', MUSCLE_LABELS[eksik]]);
  const ort = new Set(recentRows(28).map(x => getLocalDateKey(x.date))).size / 4, hedef = getCoachPreferences().trainingDays;
  if (ort < hedef - 1.25) l.push(['seyrek', tr(ort), hedef]);
  if (kotu) l.push(['dusus', kotu.ad]);
  return l.length ? l : [['iyi']];
}

/* ---------- Bölümler ---------- */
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
      const s = h.series.slice(-12);
      ic.innerHTML = `<p>Seansın en ağır seti</p>${buildLineChartSVG(s.map(p => ({ label: p.dateLabel, val: p.weight })))}<p>Tek tekrarda yaklaşık <b>${tr(h.best1RM)} kg</b> kaldırabilirsin. Son seans <b>${tr(h.last.weight)} kg × ${tr(h.last.repsAvg)}</b>.</p>`;
    }, 'satir');
  });
  if (l.length > 8 && !hepsi) { const b = oge('button', `Hepsini göster (${l.length})`, 'bugun-ikinci'); b.type = 'button'; b.onclick = () => { hepsi = true; renderGelisim(); }; cik.push(b); }
  return cik;
}
function kaslar() {
  const { sets, taninmayan } = aggregateMuscleVolume(7), kart = oge('section', undefined, 'kas-listesi'), l = Object.entries(MUSCLE_LABELS).map(([k, ad]) => ({ ad, set: sets[k] || 0 })).sort((a, b) => b.set - a.set);
  kart.append(oge('p', 'Son 7 günde kas başına set. Kas gelişimi için haftada 10-20 iyi bir aralık.', 'not'));
  l.forEach(({ ad, set }) => {
    const s = oge('div', undefined, 'kas'), cubuk = oge('i'), dolu = oge('i');
    s.classList.add(set >= 10 ? 'yeter' : set ? 'az' : 'yok'); dolu.style.width = `${Math.min(100, set / 20 * 100)}%`; cubuk.append(dolu);
    s.append(oge('span', ad), cubuk, oge('b', tr(set))); kart.append(s);
  });
  if (taninmayan.length) kart.append(oge('p', `Kası bilinmediği için sayılmayan: ${taninmayan.join(', ')}`, 'not'));
  return [kart, acilir('Vücut haritasında gör', (ic) => { S.selectedAnalysisMode = 'volume'; const m = document.createElement('div'); ic.append(m); renderAnalysis(buildTrainingHistoryProgram(7), m); m.querySelector('.analysis-title')?.remove(); m.querySelector('.analysis-mode-btn')?.parentElement.remove(); }),
    acilir('Hareket dengesi: itiş, çekiş, bacak', (ic) => { const p = oge('section'); ic.append(p); renderMovementPanel(p); })];
}
const setYaz = (s) => `${s.type === 'W' ? 'ısınma ' : ''}${tr(Number(s.w) || 0)}×${s.r}`;
function gecmis() {
  if (!S.gecmis.length) return [bos('Bitirdiğin antrenmanlar burada görünür.')];
  const cik = []; let ay = '';
  S.gecmis.slice(0, seansSayisi).forEach(r => {
    const w = r.workout_data, t = new Date(r.created_at), buAy = t.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); if (!w?.exercises) return;
    if (buAy !== ay) { ay = buAy; cik.push(oge('h3', ay)); }
    const sol = oge('span', undefined, 'sol'), sag = oge('span', undefined, 'sag'), rekor = w.exercises.filter(e => e.isPR).length;
    sol.append(oge('b', w.dayLabel || 'Antrenman'), oge('small', t.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })));
    sag.append(oge('b', `${rowMetrics(r).sets} set`), oge('small', rekor ? `${rekor} rekor` : w.duration ? `${Math.max(1, Math.round(w.duration.split(':').map(Number).reduce((n, x) => n * 60 + x, 0) / 60))} dk` : '', rekor ? 'arti' : ''));
    cik.push(acilir([sol, sag], (ic) => {
      ic.innerHTML = `<ul>${w.exercises.map(e => `<li><b>${escapeHtml(e.name)}</b>${e.isPR ? ' <em>rekor</em>' : ''}<br>${e.setDetails?.length ? e.setDetails.map(setYaz).join(', ') : `${e.sets} set, ${tr(Number(e.weight) || 0)} kg`}${e.note ? `<br>${escapeHtml(e.note)}` : ''}</li>`).join('')}</ul>${w.note ? `<p>${escapeHtml(w.note)}</p>` : ''}`;
      const sil = oge('button', 'Antrenmanı sil', 'hist-del'); sil.type = 'button';
      sil.onclick = () => showConfirmModal('Bu antrenman silinsin mi? Food\'daki egzersiz kaydı da silinir.', () => { if (seansSil(r.id).ok) renderGelisim(); }, 'Kaydı Sil');
      ic.append(sil);
    }, 'satir'));
  });
  if (S.gecmis.length > seansSayisi) { const b = oge('button', 'Daha eskileri göster', 'bugun-ikinci'); b.type = 'button'; b.onclick = () => { seansSayisi += 30; renderGelisim(); }; cik.push(b); }
  cik.unshift(acilir('Aktivite grafiği', (ic) => { const p = oge('section'); ic.append(p); renderActivityPanel(p); }));
  return cik;
}

export function renderGelisim() {
  const main = document.getElementById('main'), sayfa = oge('div', undefined, 'gelisim'), y = yorumlar(), bas = haftaBasi().getTime(), topla = (a, b) => S.gecmis.reduce((n, r) => { const t = new Date(r.created_at).getTime(); if (t < a || t >= b) return n; const m = rowMetrics(r); return { seans: n.seans + 1, set: n.set + m.sets, ton: n.ton + m.volume / 1000 }; }, { seans: 0, set: 0, ton: 0 });
  if (!BOLUM[S.historySubTab]) S.historySubTab = 'rekor';
  sayfa.append(gelisimKopegi(y));
  if (S.gecmis.length) {
    const bu = topla(bas, Infinity), once = topla(bas - 7 * GUN_MS, bas), kutu = oge('section', undefined, 'hafta-ozeti');
    kutu.innerHTML = [['antrenman', bu.seans, once.seans], ['set', bu.set, once.set], ['ton', bu.ton, once.ton]].map(([ad, a, b]) => `<div><b>${tr(a)}</b><span>${ad}</span><small>önceki ${tr(b)}</small></div>`).join('');
    sayfa.append(oge('h2', 'Bu hafta'), kutu);
  }
  const sekme = oge('div', undefined, 'sekmeler'); sekme.setAttribute('role', 'tablist');
  Object.entries(BOLUM).forEach(([k, ad]) => { const b = oge('button', ad); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.historySubTab === k)); b.onclick = () => { S.historySubTab = k; const yer = window.scrollY; renderGelisim(); window.scrollTo(0, yer); }; sekme.append(b); });
  const govde = oge('div', undefined, 'bolum'); govde.append(...{ rekor: rekorlar, kas: kaslar, gecmis }[S.historySubTab]());
  const olcum = oge('button', 'Kilo ve vücut ölçümleri', 'bugun-ikinci'); olcum.type = 'button'; olcum.onclick = () => sayfayaGit(5);
  sayfa.append(sekme, govde, olcum); main.replaceChildren(sayfa);
}
