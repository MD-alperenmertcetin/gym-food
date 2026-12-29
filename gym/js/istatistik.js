// Geçmişten hesaplanan her şey. Aynı hesap başka dosyada tekrar yazılmaz.
import { kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { getExerciseInfo } from './hareketler.js';
import { escapeHtml, getLocalDateKey, normalizeExerciseName } from './ortak.js';
import { foodAdi, siradakiAntrenman } from '../../ortak/kopru.js';

export const GUN_MS = 86400000;
export const sayiYaz = (n, digits = 0) => Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const tarihOku = (value) => { const d = new Date(value || 0); return Number.isFinite(d.getTime()) ? d : null; };
export const gecmisListesi = () => S.gecmis;
export const exList = (row) => (Array.isArray(row?.workout_data?.exercises) ? row.workout_data.exercises : []);

/* ---------- Set ve hacim ---------- */
// Isınma dışındaki, tekrarı yazılmış setler. Vücut ağırlığı hareketlerinde kilo 0 olabilir, o setler de sayılır.
export function calismaSeti(ex) {
  if (Array.isArray(ex?.setDetails) && ex.setDetails.length) return ex.setDetails.filter(s => s && s.type !== 'W' && Number(s.r) > 0).length;
  return Math.max(0, Number.parseInt(ex?.sets, 10) || 0);
}
export function hareketHacmi(ex) {
  if (Array.isArray(ex?.setDetails) && ex.setDetails.length) {
    const toplam = ex.setDetails.filter(s => s && s.type !== 'W').reduce((n, s) => n + (Number(s.w) || 0) * (Number(s.r) || 0), 0);
    if (toplam > 0) return toplam;
  }
  if (Number(ex?.volume) > 0) return Number(ex.volume);
  return (Number(ex?.weight) || 0) * calismaSeti(ex) * (Number(ex?.repsAvg) || 10);
}
export function rowMetrics(row) {
  const exercises = exList(row), kayitli = Number(row?.workout_data?.totalVolume) || 0;
  return { sessions: 1, sets: exercises.reduce((n, ex) => n + calismaSeti(ex), 0), volume: kayitli > 0 ? kayitli : exercises.reduce((n, ex) => n + hareketHacmi(ex), 0) };
}
export function recentRows(days) {
  const cutoff = Date.now() - days * GUN_MS;
  return S.gecmis.map(row => ({ row, date: tarihOku(row.created_at) })).filter(x => x.date && x.date.getTime() >= cutoff).sort((a, b) => a.date - b.date);
}

/* ---------- 1RM ve hareket geçmişi ---------- */
export function calcEstimated1RM(weight, reps) {
  const w = parseFloat(weight) || 0, r = parseFloat(reps) || 1;
  if (w <= 0) return 0;
  return r <= 1 ? w : w * (1 + Math.min(r, 30) / 30); // Epley
}
export function parseRepsNumber(repsStr) {
  if (!repsStr) return 10;
  const m = String(repsStr).match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) return Math.round((parseInt(m[1], 10) + parseInt(m[2], 10)) / 2);
  const s = String(repsStr).match(/(\d+)/);
  return s ? parseInt(s[1], 10) : 10;
}
function averageLoggedValue(sets, key) {
  const calisma = sets.filter(set => set.type !== 'W');
  const values = (calisma.length ? calisma : sets).map(set => parseFloat(set[key])).filter(Number.isFinite);
  return values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length * 10) / 10 : null;
}
function seansNoktasi(row, ex) {
  const w = parseFloat(ex.weight) || 0, sets = parseInt(ex.sets, 10) || 1, ayrinti = Array.isArray(ex.setDetails) ? ex.setDetails : [];
  let repsAvg = parseFloat(ex.repsAvg) || 0, weight = w, est1RM = 0, volume = 0;
  if (ayrinti.length) {
    const calisma = ayrinti.filter(sd => sd.type !== 'W');
    if (!calisma.length) return null;
    let tekrar = 0;
    calisma.forEach(sd => {
      const sw = parseFloat(sd.w) || 0, sr = parseFloat(sd.r) || 0;
      volume += sw * sr; tekrar += sr;
      weight = Math.max(weight, sw); est1RM = Math.max(est1RM, calcEstimated1RM(sw, sr));
    });
    repsAvg = Math.round((tekrar / calisma.length) * 10) / 10;
  } else {
    repsAvg ||= 10;
    volume = w * sets * repsAvg;
    est1RM = parseFloat(ex.est1RM) || calcEstimated1RM(w, repsAvg);
  }
  const date = new Date(row.created_at);
  return {
    date, dateLabel: date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
    weight, est1RM: Math.round(est1RM * 10) / 10, ham1RM: est1RM, volume: Math.round(volume), hamHacim: volume, sets, repsAvg, note: ex.note || '',
    rpe: parseFloat(ex.rpe) || (ayrinti.length ? averageLoggedValue(ayrinti, 'rpe') : null),
    rir: ayrinti.length ? averageLoggedValue(ayrinti, 'rir') : null, setDetails: ayrinti
  };
}
// Bütün hareketlerin geçmişi tek geçişte çıkarılır, geçmiş değişene kadar saklanır
let onbellek = null, onbellekSurumu = -1;
function hareketGecmisi() {
  if (onbellek && onbellekSurumu === S.surum) return onbellek;
  onbellek = new Map(); onbellekSurumu = S.surum;
  for (let i = S.gecmis.length - 1; i >= 0; i--) {
    const row = S.gecmis[i], gorulen = new Set();
    for (const ex of exList(row)) {
      const ad = normalizeExerciseName(ex.name);
      if (!ex.name || gorulen.has(ad)) continue; // aynı seansta iki kez yazılan hareketin ilki alınır
      gorulen.add(ad);
      if (!onbellek.has(ad)) onbellek.set(ad, { name: ex.name, last: null, bestWeight: 0, best1RM: 0, bestVolume: 0, series: [] });
      const kayit = onbellek.get(ad), nokta = seansNoktasi(row, ex);
      kayit.name = ex.name;
      if (!nokta) continue;
      kayit.series.push(nokta); kayit.last = nokta;
      kayit.bestWeight = Math.max(kayit.bestWeight, nokta.weight);
      kayit.best1RM = Math.max(kayit.best1RM, nokta.ham1RM);
      kayit.bestVolume = Math.max(kayit.bestVolume, nokta.hamHacim);
    }
  }
  for (const k of onbellek.values()) { k.best1RM = Math.round(k.best1RM * 10) / 10; k.bestVolume = Math.round(k.bestVolume); }
  return onbellek;
}
const BOS = { last: null, bestWeight: 0, best1RM: 0, bestVolume: 0, series: [] };
export function getExerciseHistoryStats(exName) { return hareketGecmisi().get(normalizeExerciseName(exName)) || BOS; }
export function getAllPRMap() { return [...hareketGecmisi().values()].filter(k => k.bestWeight > 0).sort((a, b) => b.best1RM - a.best1RM || b.last.date - a.last.date); }

/* ---------- Haftalar ---------- */
export function haftaBasi(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
export function getDashboardStats() {
  const startOfWeek = haftaBasi(), weekDaysActive = Array(7).fill(false), haftalar = new Set();
  let weekWorkouts = 0, totalTonnage = 0;
  S.gecmis.forEach(row => {
    const d = new Date(row.created_at);
    if (d >= startOfWeek) { weekWorkouts++; weekDaysActive[(d.getDay() + 6) % 7] = true; }
    haftalar.add(getLocalDateKey(haftaBasi(d)));
    totalTonnage += rowMetrics(row).volume;
  });
  // Haftalık seri: bu hafta henüz antrenman yoksa geçen haftadan geriye sayılır
  let streakWeeks = 0;
  const cursor = new Date(startOfWeek);
  if (!haftalar.has(getLocalDateKey(cursor))) cursor.setDate(cursor.getDate() - 7);
  while (haftalar.has(getLocalDateKey(cursor))) { streakWeeks++; cursor.setDate(cursor.getDate() - 7); }
  return { weekWorkouts, weekDaysActive, todayIdx: (new Date().getDay() + 6) % 7, streakWeeks, totalWorkouts: S.gecmis.length, totalTonnage: Math.round(totalTonnage) };
}
export function aggregateWeeklyWorkouts(days = 28) {
  const weeks = new Map();
  recentRows(days).forEach(({ row, date }) => {
    const key = getLocalDateKey(haftaBasi(date)), item = weeks.get(key) || { sessions: 0, volume: 0, sets: 0 }, m = rowMetrics(row);
    item.sessions++; item.volume += m.volume; item.sets += m.sets;
    weeks.set(key, item);
  });
  return [...weeks.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([key, item]) => ({
    key, label: new Date(key + 'T12:00:00').toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }), ...item, volume: Math.round(item.volume)
  }));
}

/* Kas başına set: ana kas 1, veritabanındaki yardımcı kas 0,5 sayılır.
   Bu bir yaklaşıklıktır, ekranda da böyle söylenir. */
export function aggregateMuscleVolume(days = 7) {
  const sets = {}, gunler = {};
  const ekle = (kas, n, gun) => { sets[kas] = (sets[kas] || 0) + n; (gunler[kas] ||= new Set()).add(gun); };
  recentRows(days).forEach(({ row, date }) => exList(row).forEach(ex => {
    const n = calismaSeti(ex), bilgi = getExerciseInfo(ex.name), gun = getLocalDateKey(date);
    if (!n || !bilgi.muscleKey) return;
    ekle(bilgi.muscleKey, n, gun);
    bilgi.secondaryMuscles.forEach(kas => ekle(kas, n * 0.5, gun));
  }));
  return { sets, frequency: Object.fromEntries(Object.entries(gunler).map(([k, v]) => [k, v.size])), days };
}

/* ---------- Koç tercihleri, takvim, ad ---------- */
export function getCoachPreferences() {
  const stored = oturum().__meta_coach_preferences || {};
  return {
    goal: ['hypertrophy', 'strength', 'general'].includes(stored.goal) ? stored.goal : 'hypertrophy',
    equipment: ['gym', 'dumbbell', 'bodyweight'].includes(stored.equipment) ? stored.equipment : 'gym',
    trainingDays: Math.min(7, Math.max(1, parseInt(stored.trainingDays, 10) || 4))
  };
}
export function saveCoachPreferences(next) {
  oturum().__meta_coach_preferences = { ...getCoachPreferences(), ...next };
  kaydetSonra();
}
export const getScheduledWorkout = () => siradakiAntrenman(S.veri);
// Food bölümündeki ad varsa onunla seslenir
export const gorunenAd = () => escapeHtml((foodAdi() || 'SPORCU').trim().split(/\s+/)[0].toLocaleUpperCase('tr-TR'));
