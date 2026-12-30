/* Antrenman ekranı. S.wmState: bugünkü hareketler, sırayla. Program değişmez; yer değiştirme, ekleme ve
   alternatif yalnız bu antrenman içindir. Set kayıtları antrenman.js'te hareketin kimliğiyle tutulur. */
import { buildSetDetailsPanel, clearSetLogsForExercise, getExNote, getExerciseCoachingSignal, getSetLogs, getWeight, parseRestSeconds, parseSetsTotal, saveSetLogs, setPenceresi, setPenceresiniKapat, setSetsDone, setWeight, summarizeExerciseForHistory } from './antrenman.js';
import { getAppSettings, playTimerBeep, sesHazirla } from './ayar.js';
import { kaydet, seansKaydet, yarimSeansOku, yarimSeansSil, yarimSeansYaz } from './depo.js';
import { S } from './durum.js';
import { antrenmanAcik, renderView } from './gezinti.js';
import { hafifKalan, hafifKilo, hafifSet } from './hafif.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { ADIMLAR, adimYaz, kasBilgisi, kiloAdimi } from './hareketler.js';
import { hareketSec } from './hareketsec.js';
import { getExerciseHistoryStats } from './istatistik.js';
import { kasModeli } from './kasmodeli.js';
import { molaKopegi, molaSus, oneriKopegi, rekorAni, zorlukSorusu } from './kopek.js';
import { clearPageIntervals, cpUid, escapeHtml, fmtTime, openImageModal, showAppToast, showConfirmModal } from './ortak.js';
import { simdiYedekle } from '../../ortak/hesap.js';
import { gunZamani } from '../../ortak/kopru.js';
import { showWorkoutCompletionSummary } from './ozet.js';
import { pencereAc, pencereKapat } from './pencere.js';
import { bagSinifi, bolgeliMi, bolgeyeGore, siralanabilir, tasi, tutamac } from './sirala.js';

const $ = (id) => document.getElementById(id), tr = (n) => (Math.round(n * 100) / 100).toLocaleString('tr-TR'), GECICI = 'gecici-';
let kartlar = [], molaBorcu = null; // molaBorcu: hareket bitince başlayan, sonraki harekette görünen mola

/* ---------- Ekranı açık tutma ---------- */
let kilit = null;
async function ekraniAcikTut() {
  if (kilit || !antrenmanAcik() || !navigator.wakeLock) return;
  try { const k = await navigator.wakeLock.request('screen'); if (!antrenmanAcik()) return void k.release(); kilit = k; k.addEventListener('release', () => { if (kilit === k) kilit = null; }); } catch { /* pil tasarrufu izin vermeyebilir */ }
}
const ekraniBirak = () => { kilit?.release().catch(() => {}); kilit = null; };
// Başka uygulamaya geçince telefon kilidi bırakır; dönünce yeniden istenir
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ekraniAcikTut(); });

/* ---------- Açma, sürdürme, kapatma ---------- */
function durumKur(ex, idx) {
  const gun = S.wmCurrentDayObj, defaultReps = ex.reps || (String(ex.sr || '').includes('x') ? String(ex.sr).split('x')[1] : '10'), setsTotal = parseSetsTotal(ex.sr || ex.sets), w = getWeight(gun.id, idx, ex, ex.start || 0) || getExerciseHistoryStats(ex.name).last?.weight || 0; // programda kilo yoksa son yapılan
  const l = getSetLogs(gun.id, idx, ex, setsTotal, w, defaultReps), restSeconds = parseRestSeconds(ex.rest);
  return { id: ex.id, originalIdx: idx, name: ex.name, muscleKey: ex.muscleKey, secondaryMuscles: ex.secondaryMuscles, sr: ex.sr || `${ex.sets}x${defaultReps}`, defaultReps, rest: ex.rest || '90 sn', superset: Boolean(ex.superset),
    setsTotal: l.length, setsDone: l.filter(x => x.done).length, weight: w, restSeconds, timeLeft: restSeconds, timerRunning: false, targetEndTime: 0 };
}
// Hafif haftada setler azalır, kilo düşer; programdaki kilo antrenman bitince eski hâline döner
function hafiflet(ex) {
  const gunId = S.wmCurrentDayObj.id, son = getExerciseHistoryStats(ex.name).last?.weight || ex.weight; ex.asilKilo = ex.weight; if (ex.setsDone) return;
  ex.setsTotal = hafifSet(ex.setsTotal); ex.sr = `${ex.setsTotal}x${ex.defaultReps}`; if (son > 0) ex.weight = hafifKilo(son, kiloAdimi(ex.name));
  clearSetLogsForExercise(gunId, ex.originalIdx, ex); getSetLogs(gunId, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps);
}
export function openWorkoutMode(dayObj) {
  clearPageIntervals(); sesHazirla();
  S.wmCurrentDayObj = dayObj; S.wmActiveIndex = 0; S.wmSessionNote = ''; S.wmGlobalStartTime = S.wmSon = Date.now();
  S.wmHafif = hafifKalan() > 0; S.wmState = dayObj.exercises.map(durumKur); if (S.wmHafif) S.wmState.forEach(hafiflet);
  ekraniAc(); sakla();
}
export function resumeActiveWorkout() {
  $('recovery-modal').classList.remove('active'); sesHazirla();
  const y = yarimSeansOku(); if (!y) { renderView(); return; }
  yarimiKur(y); ekraniAc();
}
function yarimiKur(y) {
  S.wmCurrentDayObj = y.dayObj; S.wmActiveIndex = Math.min(y.activeIndex || 0, y.state.length - 1); S.wmGlobalStartTime = y.startTime || Date.now(); S.wmSessionNote = y.sessionNote || ''; S.wmHafif = Boolean(y.hafif);
  S.wmState = y.state.map(ex => ({ ...ex, timerRunning: false, timeLeft: ex.restSeconds }));
  S.wmSon = sonAn(y);
}
/* Antrenmanın gerçek süresi. Son işlemden sonra bir saatten çok ara verildiyse ara sayılmaz:
   bitirilirse son işlemde bitmiş olur, sürdürülürse başlangıç ara kadar ileri alınır. */
const ARA = 36e5, YARIM_SOR = 3 * 36e5;
const bitisAni = () => (Date.now() - S.wmSon > ARA ? S.wmSon : Date.now()), gecenSn = () => Math.floor((bitisAni() - S.wmGlobalStartTime) / 1000);
const bitenSet = (l) => l.reduce((n, x) => n + (x.setsDone || 0), 0);
const sonAn = (y) => y.son || Math.min(Date.now(), (y.startTime || Date.now()) + bitenSet(y.state) * 132e3); // eski kayıtta son an yok: set başına 2,2 dakika
export function yarimSor() {
  const y = yarimSeansOku(); if (!y) return;
  const son = sonAn(y), set = bitenSet(y.state), uzun = Date.now() - son > YARIM_SOR, gun = Math.round((gunZamani().setHours(0, 0, 0, 0) - gunZamani(son).setHours(0, 0, 0, 0)) / 864e5), ad = y.dayObj.name || y.dayObj.title || 'Antrenman';
  const zaman = gun <= 0 ? 'Bugün' : gun === 1 ? 'Dün' : `${gunZamani(son).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} günü`;
  $('yarim-yazi').textContent = `${zaman} başladığın ${ad} yarım kaldı${set ? `, ${set} set yapmıştın` : ''}. ${uzun && set ? 'O günkü hâliyle kaydedeyim mi?' : 'Kaldığın yerden sürdürelim mi?'}`;
  $('yarim-bitir').hidden = !(uzun && set); $('recovery-modal').classList.add('active');
}
export function yarimBitir() {
  $('recovery-modal').classList.remove('active');
  const y = yarimSeansOku(); if (!y) { renderView(); return; }
  yarimiKur(y); bitir(S.wmSessionNote);
}
function ekraniAc() {
  const gun = S.wmCurrentDayObj, saat = $('wm-global-timer'), yaz = () => { saat.textContent = fmtTime(gecenSn()); };
  $('wm-session-title').textContent = gun.name || gun.title || gun.shortLabel || 'Antrenman';
  $('app-screen').style.display = 'none'; $('workout-mode-screen').style.display = 'flex';
  clearInterval(S.wmGlobalTimerInterval); S.wmGlobalTimerInterval = setInterval(yaz, 1000); yaz();
  molaBorcu = null; kartlariKur(); ekraniAcikTut();
  history.pushState(history.state, ''); // geri tuşu antrenmandan çıkarmadan önce sorsun
}
// islem: kişi bir şey yaptı. Molanın kendiliğinden bitmesi işlem sayılmaz.
function sakla(islem = true) {
  if (!antrenmanAcik()) return;
  if (islem) { const an = Date.now(); if (an - S.wmSon > ARA) S.wmGlobalStartTime += an - S.wmSon; S.wmSon = an; }
  yarimSeansYaz({ dayObj: S.wmCurrentDayObj, activeIndex: S.wmActiveIndex, state: S.wmState, startTime: S.wmGlobalStartTime, son: S.wmSon, sessionNote: S.wmSessionNote, hafif: S.wmHafif });
}
function setleriTemizle(gunId, state) {
  state.forEach(ex => {
    setSetsDone(gunId, ex.originalIdx, ex, 0); clearSetLogsForExercise(gunId, ex.originalIdx, ex);
    if (String(ex.id).startsWith(GECICI)) { delete S.veri.session_state[`${gunId}_${ex.id}`]; delete S.veri.weights[`${gunId}_${ex.id}`]; }
  });
}
export function discardActiveWorkout() {
  $('recovery-modal').classList.remove('active');
  const y = yarimSeansOku(); if (y) setleriTemizle(y.dayObj.id, y.state);
  yarimSeansSil(); renderView();
}

/* ---------- Süper set ---------- */
// Birbirine bağlı hareketlerin sıra numaraları; bağ yoksa yalnız kendisi
function grup(i) {
  let a = i, b = i; const l = S.wmState;
  while (a > 0 && l[a - 1].superset) a--; while (b < l.length - 1 && l[b].superset) b++;
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
}
const eksik = (i) => S.wmState[i].setsDone < S.wmState[i].setsTotal;

/* ---------- Kartlar ---------- */
function kartlariKur() {
  kartlar.forEach(k => k.durdur());
  const suren = S.wmState.find(ex => ex.timerRunning && ex.targetEndTime > Date.now());
  kartlar = S.wmState.map(kartKur); $('wm-track').replaceChildren(...kartlar.map(k => k.card));
  goster(0); if (suren) kartlar[S.wmState.indexOf(suren)].molaBaslat((suren.targetEndTime - Date.now()) / 1000);
}
function kartKur(ex, i) {
  const gunId = S.wmCurrentDayObj.id, card = document.createElement('div'), q = (s) => card.querySelector(s), l = S.wmState, hist = getExerciseHistoryStats(ex.name), esler = grup(i).filter(k => k !== i).map(k => l[k].name);
  const gecen = (hist.last?.setDetails || []).filter(s => s.type !== 'W' && Number(s.r) > 0);
  card.className = `wm-card${esler.length ? ' superset' : ''}`; card.id = `wm-card-${i}`;
  card.innerHTML = `
    <div class="wm-bas">
      <small>Hareket ${i + 1}/${l.length}</small>
      <div class="ex-name">${escapeHtml(ex.name)}<span class="pr-live-slot"></span></div>
      <p>Hedef <b>${escapeHtml(String(ex.sr).replace('undefined', '').replace('x', '×'))}</b>, mola <b>${ex.restSeconds} sn</b></p>
      ${esler.length ? `<p class="ss-es">Süper set: <b>${escapeHtml(esler.join(', '))}</b></p>` : ''}
    </div>
    <div class="kopek-oneri" aria-live="polite" hidden></div>
    <div class="wm-ikili">
      <div class="wm-ayar"><label for="wm-kg-${i}">Kilo</label><input id="wm-kg-${i}" type="number" inputmode="decimal" class="wnum-input" step="0.25" min="0"/>
        <div><button class="minus" aria-label="Ağırlığı azalt">−</button><button class="plus" aria-label="Ağırlığı artır">+</button></div></div>
      <div class="wm-ayar"><label for="wm-tekrar-${i}">Tekrar</label><input id="wm-tekrar-${i}" type="number" inputmode="numeric" class="wnum-input tekrar-input" min="0"/>
        <div><button class="tekrar-eksi" aria-label="Tekrarı azalt">−</button><button class="tekrar-arti" aria-label="Tekrarı artır">+</button></div></div>
    </div>
    <button class="last-session-pill" hidden></button>
    <button class="dots" aria-label="Setleri tek tek düzenle"></button>
    <button class="set-btn"><span class="set-label"></span></button>
    <div class="kopek-soru" hidden></div>
    <section class="wm-rest-panel" aria-label="Mola sayacı">
      <div class="wm-mola"><span>Mola</span><div class="timer-display"></div><button class="timer-btn start">Başlat</button></div>
      <div class="wm-mola-ayar"><button class="timer-btn timer-adjust" data-seconds="-15">−15 sn</button><button class="timer-btn timer-adjust" data-seconds="15">+15 sn</button><button class="timer-btn reset">Molayı geç</button></div>
    </section>
    <div class="wm-gecis"><button class="wm-versiyon-btn">Farklı versiyon</button><button class="wm-skip-btn"></button></div>
    <div class="kopek-mola" aria-live="polite" hidden></div>
    <details class="wm-fazla">
      <summary>Daha fazla</summary>
      <div class="hareket-kaslari"></div>
      <div class="kilo-adimi" role="group" aria-label="Kilo adımı"><span>+ ve − kaç kilo?</span>${ADIMLAR.map(a => `<button data-adim="${a}">${tr(a)}</button>`).join('')}</div>
      <button class="warmup-add">Isınma setlerini ekle</button>
      <button class="details-toggle-btn">Setleri tek tek düzenle, not yaz</button>
      <button class="link-btn">Hareketi görsellerde ara</button>
      <button class="set-reset">Setleri sıfırla</button>
    </details>
    <dialog class="set-details-panel" aria-label="Set düzenleme"></dialog>`;

  const setler = () => getSetLogs(gunId, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps), yazSet = (s) => saveSetLogs(gunId, ex.originalIdx, ex, s);
  const calisma = (s) => s.filter(x => x.type !== 'W'), kg = q('.wm-ayar .wnum-input'), tekrar = q('.tekrar-input'), saat = q('.timer-display'), dugme = q('.timer-btn.start'), kopekKutu = q('.kopek-mola');
  let detay = null, sayac = null;

  /* Kilo ve tekrar, kalan bütün çalışma setlerine uygulanır. Isınma setlerinin kilosu kendine ait. */
  const kiloKoy = (v) => { ex.weight = Math.max(0, Math.round((parseFloat(v) || 0) * 100) / 100); setWeight(gunId, ex.originalIdx, ex, ex.weight); const s = setler(); calisma(s).forEach(x => { if (!x.done) x.w = ex.weight; }); yazSet(s); tazele(); sakla(); };
  const tekrarKoy = (v) => { const r = Math.max(0, parseInt(v, 10) || 0), s = setler(); calisma(s).forEach(x => { if (!x.done) x.r = r; }); yazSet(s); tazele(); sakla(); };
  const tekrarOku = () => { const c = calisma(setler()); return Number((c.find(x => !x.done) || c.at(-1))?.r) || 0; };
  const adim = () => kiloAdimi(ex.name);
  q('.minus').onclick = () => kiloKoy(ex.weight - adim()); q('.plus').onclick = () => kiloKoy(ex.weight + adim()); kg.onchange = () => kiloKoy(kg.value);
  q('.tekrar-eksi').onclick = () => tekrarKoy(tekrarOku() - 1); q('.tekrar-arti').onclick = () => tekrarKoy(tekrarOku() + 1); tekrar.onchange = () => tekrarKoy(tekrar.value);

  const sinyal = getExerciseCoachingSignal({ sr: ex.sr, reps: ex.defaultReps }, hist);
  function tazele(detayDa = true) {
    const s = setler(), sira = s.find(x => !x.done), no = sira ? calisma(s.slice(0, s.indexOf(sira))).length : 0, r = tekrarOku(), eski = gecen[Math.max(0, no)] || gecen.at(-1), hap = q('.last-session-pill');
    ex.setsTotal = s.length; ex.setsDone = s.filter(x => x.done).length;
    kg.value = ex.weight; tekrar.value = r;
    q('.dots').replaceChildren(...s.slice(0, 12).map(x => { const n = document.createElement('span'); n.className = `set-dot${x.done ? ' filled' : ''}${x.type === 'W' ? ' isinma' : ''}`; if (x.done) n.textContent = `${tr(Number(x.w) || 0)}×${x.r}`; return n; }));
    q('.set-label').textContent = !sira ? 'Setler tamam ✓' : sira.type === 'W' ? `Isınma: ${tr(sira.w)} kg × ${sira.r} bitti` : `${no + 1}. seti bitir`;
    q('.set-btn').classList.toggle('complete', !sira); card.classList.toggle('bitti', !sira); if (sira) q('.kopek-soru').hidden = true;
    hap.hidden = !eski || !sira || S.wmHafif; if (eski) { const w = Number(eski.w) || 0, ayni = w === ex.weight && Number(eski.r) === r; hap.innerHTML = `Geçen sefer ${sira?.type === 'W' ? '' : `${no + 1}. set `}<b>${tr(w)} kg × ${eski.r}</b>${ayni ? '' : '<span>Kullan</span>'}`; hap.disabled = ayni; hap.onclick = () => { kiloKoy(w); tekrarKoy(eski.r); }; }
    q('.pr-live-slot').innerHTML = hist.bestWeight > 0 && ex.weight > hist.bestWeight ? '<span class="pr-badge">★ Rekor</span>' : '';
    oneriKopegi(q('.kopek-oneri'), { sinyal, son: hist.last?.weight || 0, enIyi: hist.bestWeight, agirlik: ex.weight, gizle: ex.setsDone > 0, adim: adim(), hafif: S.wmHafif }, kiloKoy);
    card.querySelectorAll('[data-adim]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.adim) === adim())));
    q('.wm-skip-btn').textContent = siradaki(i) === -1 ? 'Antrenmanı bitir' : 'Sonraki hareket';
    if (detayDa) detay?.refresh(); ilerlemeYaz();
  }

  /* Mola: bitiş anına göre sayar, uygulama arkada kalsa da doğru yerden sürer */
  const molaYaz = () => { saat.textContent = fmtTime(ex.timeLeft); saat.classList.toggle('running', ex.timerRunning); q('.wm-rest-panel').classList.toggle('acik', ex.timerRunning); dugme.textContent = ex.timerRunning ? 'Durdur' : 'Başlat'; };
  const durdur = () => { clearInterval(sayac); sayac = null; };
  function molaBaslat(sn = ex.restSeconds) {
    durdur(); ex.timerRunning = true; ex.timeLeft = Math.ceil(sn); ex.targetEndTime = Date.now() + sn * 1000; molaKopegi(kopekKutu, ex); molaYaz(); if (card.classList.contains('active')) q('.wm-rest-panel').scrollIntoView({ block: 'nearest' }); // küçük ekranda sayaç aşağıda kalmasın
    sayac = setInterval(() => {
      ex.timeLeft = Math.max(0, Math.ceil((ex.targetEndTime - Date.now()) / 1000));
      if (ex.timeLeft > 0 && ex.timeLeft <= 10 && kopekKutu.dataset.an === 'mola' && ex.restSeconds > 20) molaKopegi(kopekKutu, ex, 'hazirlan');
      if (ex.timeLeft <= 0) {
        durdur(); ex.timerRunning = false; ex.timeLeft = ex.restSeconds; playTimerBeep();
        // Köpek söylüyorsa aynı haberi bildirimle üstüne yazma; kart ekranda değilse bildirim gerekir
        if (!molaKopegi(kopekKutu, ex, 'bas') || !card.classList.contains('active')) showAppToast(`Mola bitti: ${ex.name}`); else kopekKutu.scrollIntoView({ block: 'nearest' });
        sakla(false);
      }
      molaYaz();
    }, 250);
    sakla();
  }
  const molaBitir = () => { durdur(); ex.timerRunning = false; ex.timeLeft = ex.restSeconds; molaSus(kopekKutu); molaYaz(); sakla(); };
  dugme.onclick = () => (ex.timerRunning ? molaBitir() : molaBaslat()); q('.timer-btn.reset').onclick = molaBitir;
  card.querySelectorAll('.timer-adjust').forEach(b => { b.onclick = () => { const kalan = (ex.targetEndTime - Date.now()) / 1000 + Number(b.dataset.seconds); if (kalan <= 0) return molaBitir(); ex.targetEndTime += Number(b.dataset.seconds) * 1000; ex.timeLeft = Math.ceil(kalan); molaYaz(); }; });

  /* Set bitince: süper sette sıradaki eşe molasız geçer, tur bitince ilk eşte mola başlar.
     Hareket bitince tek soru sorulur; mola sonraki harekete taşınır. */
  function setBitti(set) {
    const oto = getAppSettings().autoTimer, g = grup(i);
    molaBitir();
    if (set.type !== 'W' && hist.bestWeight > 0 && Number(set.w) > hist.bestWeight && !ex.rekorGoruldu) { ex.rekorGoruldu = true; rekorAni(ex.name, tr(Number(set.w)), tr(Number(set.w) - hist.bestWeight)); }
    if (set.type === 'W') { if (oto && g.length === 1) molaBaslat(Math.min(60, ex.restSeconds)); return sakla(); }
    if (g.length > 1) {
      const sonra = g.find(k => k > i && eksik(k)), bas = g.find(eksik);
      if (sonra !== undefined) { git(sonra); showAppToast(`Mola yok, sıradaki: ${l[sonra].name}`); return; }
      if (bas !== undefined) { if (bas !== i) git(bas); if (oto) kartlar[bas].molaBaslat(); return; }
    }
    if (eksik(i)) { if (oto) molaBaslat(); return sakla(); }
    setPenceresiniKapat(); if (oto) molaBorcu = Date.now() + ex.restSeconds * 1000;
    const kap = q('.kopek-soru');
    zorlukSorusu(kap, (rir) => { const s = setler(), son = calisma(s).filter(x => x.done).at(-1); if (son) { son.rir = rir; son.rpe = ''; yazSet(s); } ilerle(); });
    kap.scrollIntoView({ block: 'nearest' }); sakla();
  }
  q('.set-btn').onclick = () => {
    const s = setler(), set = s.find(x => !x.done); if (!set) return;
    set.done = true; if (set.type !== 'W') { set.w = ex.weight; set.r = parseInt(tekrar.value, 10) || 0; }
    yazSet(s); setSetsDone(gunId, ex.originalIdx, ex, s.filter(x => x.done).length); tazele(); setBitti(set);
  };
  detay = buildSetDetailsPanel(q('.set-details-panel'), ex, gunId, ex.originalIdx, ex.setsTotal, ex.weight, ex.defaultReps, (s) => {
    const enCok = Math.max(0, ...calisma(s).map(x => parseFloat(x.w) || 0)); if (enCok > 0 && enCok !== ex.weight) { ex.weight = enCok; setWeight(gunId, ex.originalIdx, ex, enCok); }
    tazele(false); sakla();
  }, () => { if (!eksik(i)) setBitti(calisma(setler()).at(-1) || {}); });
  setPenceresi(q('.set-details-panel'), q('.details-toggle-btn')); q('.dots').onclick = () => q('.details-toggle-btn').click();

  /* Daha fazla */
  q('.wm-fazla').addEventListener('toggle', (e) => {
    const kap = q('.hareket-kaslari'), { muscleKey, secondary } = kasBilgisi(ex); if (!e.target.open || !muscleKey) return kap.replaceChildren();
    const p = document.createElement('p'); p.innerHTML = `<b>${MUSCLE_LABELS[muscleKey]}</b>${secondary.length ? `<br>Yardımcı: ${secondary.map(k => MUSCLE_LABELS[k]).filter(Boolean).join(', ')}` : ''}`;
    kap.replaceChildren(kasModeli({ ...Object.fromEntries(secondary.map(k => [k, .3])), [muscleKey]: 1 }, { kucuk: true }), p);
  });
  card.querySelectorAll('[data-adim]').forEach(b => { b.onclick = () => { adimYaz(ex.name, Number(b.dataset.adim)); tazele(); }; });
  q('.warmup-add').onclick = () => {
    if (!ex.weight) return showAppToast('Önce çalışma kilonu gir.');
    const s = setler(), a = adim(); if (s.some(x => x.type === 'W')) return showAppToast('Isınma setlerin zaten ekli.');
    yazSet([...[[.4, 8], [.6, 5], [.8, 3]].map(([o, r]) => ({ w: Math.round(ex.weight * o / a) * a, r, type: 'W', rpe: '', rir: '', done: false })), ...s]); tazele(); sakla(); q('.wm-fazla').open = false; showAppToast('3 ısınma seti eklendi.');
  };
  q('.link-btn').onclick = () => openImageModal(ex.name);
  q('.set-reset').onclick = () => { const s = setler(); s.forEach(x => { x.done = false; }); yazSet(s); setSetsDone(gunId, ex.originalIdx, ex, 0); molaBitir(); tazele(); sakla(); };
  q('.wm-skip-btn').onclick = ilerle; q('.wm-versiyon-btn').onclick = () => versiyonSec(i);
  molaYaz(); return { card, tazele, molaBaslat, durdur };
}

/* ---------- Hareketler arası geçiş ---------- */
// Sıradaki bitmemiş hareket: önce ileriye, sonra atlananlara bakar. Yoksa -1
function siradaki(i) { const l = S.wmState, n = l.length; for (let k = 1; k < n; k++) if (eksik((i + k) % n)) return (i + k) % n; return -1; }
function ilerle() {
  const k = siradaki(S.wmActiveIndex); if (k === -1) return confirmFinishWorkoutMode();
  git(k); const kalan = molaBorcu ? (molaBorcu - Date.now()) / 1000 : 0; molaBorcu = null; if (kalan > 5) kartlar[k].molaBaslat(kalan);
}
function git(k) { const yon = Math.sign(k - S.wmActiveIndex); S.wmActiveIndex = k; goster(yon); sakla(); }
function goster(yon) {
  setPenceresiniKapat(); // kart gizlenirken açık kalan pencere ekranı kilitlerdi
  kartlar.forEach((k, i) => k.card.classList.toggle('active', i === S.wmActiveIndex));
  const { card, tazele } = kartlar[S.wmActiveIndex]; tazele(); alignWMTrack();
  if (yon && !matchMedia('(prefers-reduced-motion: reduce)').matches) card.animate([{ transform: `translateX(${yon * 40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
export function alignWMTrack() { $('wm-carousel-container').scrollTop = 0; }
function ilerlemeYaz() {
  const toplam = S.wmState.reduce((n, x) => n + x.setsTotal, 0), biten = S.wmState.reduce((n, x) => n + Math.min(x.setsDone, x.setsTotal), 0);
  $('wm-progress-fill').style.width = `${toplam ? Math.round(biten / toplam * 100) : 0}%`; $('wm-progress-detail').textContent = `${biten}/${toplam} set`;
}

/* ---------- Bugünkü hareketler: sıralama, ekleme, versiyon değiştirme ---------- */
export function akisiAc() {
  const { govde, kapat } = pencereAc('Bugünkü hareketler', 'akis'), liste = document.createElement('div'), alt = document.createElement('div'); liste.className = 'akis-liste'; alt.className = 'akis-alt'; let degisti = false;
  const dugme = (metin, tik, sinif = 'bugun-ikinci') => { const b = document.createElement('button'); b.type = 'button'; b.className = sinif; b.textContent = metin; b.onclick = tik; return b; };
  const yeniSira = (is) => { const simdiki = S.wmState[S.wmActiveIndex]; S.wmActiveIndex = S.wmState.indexOf(is() || simdiki); degisti = true; kartlariKur(); sakla(); ciz(); };
  function ciz() {
    liste.replaceChildren(...S.wmState.map((ex, i) => {
      const s = document.createElement('div'), b = document.createElement('button'), tamam = !eksik(i); s.className = `akis-satiri${i === S.wmActiveIndex ? ' simdi' : ''}${tamam ? ' tamam' : ''}${bagSinifi(S.wmState, i)}`; b.type = 'button'; b.className = 'git';
      b.innerHTML = `<i aria-hidden="true">${tamam ? '✓' : i + 1}</i><span><b>${escapeHtml(ex.name)}</b><small>${[MUSCLE_LABELS[kasBilgisi(ex).muscleKey], `${ex.setsDone}/${ex.setsTotal} set`, bagSinifi(S.wmState, i) && 'süper set'].filter(Boolean).join(', ')}</small></span>`; b.onclick = () => { kapat(); git(i); }; s.append(b, tutamac(ex.name)); return s;
    }));
    alt.replaceChildren(...[
      degisti && programGunu() && dugme('Bu sırayı programıma da kaydet', () => { siraKaydet(); degisti = false; ciz(); showAppToast('Programının sırası değişti.'); }, 'bugun-basla'),
      !bolgeliMi(S.wmState) && dugme('Aynı bölgeleri yan yana getir', () => yeniSira(() => { S.wmState = bolgeyeGore(S.wmState); return null; })), dugme('Hareket ekle', () => { kapat(); hareketEkle(); })].filter(Boolean));
  }
  // Henüz başlanmamış hareketin önüne çekilen hareket, sıradaki hareket olur
  siralanabilir(liste, (eski, yeni) => yeniSira(() => { const h = S.wmState[eski], a = S.wmState[S.wmActiveIndex]; tasi(S.wmState, eski, yeni); return !a.setsDone && h.setsDone < h.setsTotal && S.wmState.indexOf(h) < S.wmState.indexOf(a) ? h : a; }), govde);
  govde.append(Object.assign(document.createElement('p'), { className: 'akis-not', textContent: 'Sırayı değiştirmek için üç çizgiye basılı tut, satır kalkınca sürükle.' }), liste, alt); ciz();
}
// Programdaki asıl gün; yarım kalan antrenmanda dayObj kopya olduğu için kimlikle aranır
const programGunu = () => S.veri.saved_programs.flatMap(p => p.days || []).find(d => d.id === S.wmCurrentDayObj.id && d.exercises?.every(e => e.id !== undefined));
function siraKaydet() {
  const gun = programGunu(), sira = new Map(S.wmState.map((x, i) => [x.id, i])); let son = -1; const yer = new Map(gun.exercises.map(e => { son = sira.has(e.id) ? sira.get(e.id) : son + .01; return [e, son]; }));
  gun.exercises.sort((a, b) => yer.get(a) - yer.get(b)); gun.exercises.forEach((e, i) => { const k = sira.get(e.id); if (k !== undefined) e.superset = Boolean(S.wmState[k].superset && S.wmState[k + 1]?.id === gun.exercises[i + 1]?.id); }); kaydet();
}
const yeniHareket = (h, ek = {}) => durumKur({ id: GECICI + cpUid(), name: h.name, muscleKey: h.muscleKey, secondaryMuscles: h.secondaryMuscles || [], sets: 3, reps: h.reps || '8-12', rest: '90 sn', start: getExerciseHistoryStats(h.name).last?.weight || 0, ...ek }, S.wmState.length + 1);
function hareketEkle() {
  hareketSec({ baslik: 'Hareket ekle', haric: S.wmState.map(x => x.name), secince: (h) => {
    const bitmis = siradaki(S.wmActiveIndex) === -1 && !eksik(S.wmActiveIndex); S.wmState.push(yeniHareket(h)); if (bitmis) S.wmActiveIndex = S.wmState.length - 1;
    kartlariKur(); sakla(); showAppToast(`${h.name} sona eklendi.`);
  } });
}
function versiyonSec(i) {
  const ex = S.wmState[i], ust = document.createElement('div'), asil = programGunu()?.exercises.find(e => e.id === ex.id); ust.className = 'dolu-ust';
  if (i < S.wmState.length - 1) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bugun-ikinci'; b.textContent = 'Makine dolu, sona at'; ust.append(b);
    b.onclick = () => { pencereKapat(); tasi(S.wmState, i, S.wmState.length - 1); kartlariKur(); sakla(); showAppToast(`${ex.name} sona alındı.`); };
  }
  if (asil) ust.insertAdjacentHTML('beforeend', '<label class="kalici"><input type="checkbox"> Programımda da değişsin</label>');
  hareketSec({ baslik: 'Farklı versiyon seç', kas: kasBilgisi(ex).muscleKey || '', versiyonu: ex.name, haric: S.wmState.map(x => x.name), ust, secince: (h) => {
    const kalici = ust.querySelector('input')?.checked; degistir(i, h);
    if (kalici) { Object.assign(asil, { id: cpUid(), name: h.name, muscleKey: h.muscleKey, secondaryMuscles: h.secondaryMuscles || [], blok: MUSCLE_LABELS[h.muscleKey] || '', start: 0 }); kaydet(); }
  } });
}
// Yapılmış setler eski harekette kalır, yalnız kalan setler yeni harekete geçer
function degistir(i, h) {
  const ex = S.wmState[i], gunId = S.wmCurrentDayObj.id, l = getSetLogs(gunId, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps), biten = l.filter(x => x.done), kalan = l.filter(x => !x.done && x.type !== 'W').length;
  const yeni = yeniHareket(h, { sets: Math.max(1, kalan), reps: ex.defaultReps, rest: ex.rest, superset: ex.superset });
  if (biten.length) { saveSetLogs(gunId, ex.originalIdx, ex, biten); ex.setsTotal = ex.setsDone = biten.length; ex.superset = false; S.wmState.splice(i + 1, 0, yeni); S.wmActiveIndex = i + 1; }
  else { clearSetLogsForExercise(gunId, ex.originalIdx, ex); S.wmState[i] = yeni; }
  kartlariKur(); sakla(); showAppToast(`Bugün yerine: ${h.name}`);
}

/* ---------- Bitirme ---------- */
export function confirmFinishWorkoutMode() {
  const biten = S.wmState.reduce((n, x) => n + x.setsDone, 0), toplam = S.wmState.reduce((n, x) => n + x.setsTotal, 0);
  showConfirmModal(!biten ? 'Henüz set yapmadın. Kaydetmeden çıkılsın mı?' : biten < toplam ? `${toplam} setin ${biten} tanesi bitti. Böyle kaydedilsin mi?` : 'Bütün setler bitti. Kaydedilsin mi?', bitir, 'Antrenmanı Bitir', biten > 0, S.wmSessionNote);
}
function bitir(not = '') {
  const gun = S.wmCurrentDayObj, exercises = S.wmState.map(s => summarizeExerciseForHistory(s.name, getSetLogs(gun.id, s.originalIdx, s, s.setsTotal, s.weight, s.defaultReps), s.weight, s.setsTotal, getExNote(gun.id, s.originalIdx, s))).filter(s => s.sets > 0);
  const an = bitisAni(), entry = exercises.length ? {
    dayLabel: gun.name || gun.title || gun.shortLabel || 'Antrenman', dateStr: gunZamani(an).toLocaleDateString('tr-TR'), exercises, duration: fmtTime(gecenSn()),
    totalVolume: Math.round(exercises.reduce((n, e) => n + (e.volume || 0), 0)), cardio: gun.cardio || null, note: not || '', ...(S.wmHafif ? { hafif: true } : {})
  } : null;
  if (entry && !seansKaydet(entry, an).ok) { S.wmSessionNote = not; return; } // kaydedilemezse ekran açık kalır, setler silinmez
  clearInterval(S.wmGlobalTimerInterval); S.wmGlobalTimerInterval = null; kartlar.forEach(k => k.durdur()); kartlar = []; $('wm-track').replaceChildren();
  if (S.wmHafif) S.wmState.forEach(x => { if (x.asilKilo) setWeight(gun.id, x.originalIdx, x, x.asilKilo); });
  setleriTemizle(gun.id, S.wmState); yarimSeansSil(); kaydet(); if (entry) simdiYedekle();
  $('workout-mode-screen').style.display = 'none'; ekraniBirak();
  if (entry) { showWorkoutCompletionSummary(entry, exercises.filter(e => e.isPR).length, an); return; }
  $('app-screen').style.display = 'block'; showAppToast('Set yapılmadığı için antrenman kaydedilmedi.'); renderView();
}
