// Özel hareketler ve hareketten kasa eşleştirme
import { S } from './durum.js';
import { kaydetSonra } from './depo.js';
import { EXERCISE_DB, MUSCLE_LABELS } from './hareket-verisi.js';
import { normalizeExerciseName } from './ortak.js';

export function getCustomExercises() { return S.veri.session_state.__meta_custom_exercises || []; }
export function saveCustomExercises(arr) {
  S.veri.session_state.__meta_custom_exercises = arr;
  dizin = null;
  kaydetSonra();
}
export function getMergedExerciseDB() {
  const merged = {};
  Object.keys(EXERCISE_DB).forEach(k => { merged[k] = [...EXERCISE_DB[k]]; });
  getCustomExercises().forEach(cx => {
    const mk = cx.muscleKey && merged[cx.muscleKey] ? cx.muscleKey : 'gogus';
    merged[mk].unshift({ ...cx, isCustom: true });
  });
  return merged;
}

// Addan kasa dizini bir kez kurulur; özel hareket eklenince ya da veri yeniden yüklenince tazelenir
let dizin = null, dizinKaynagi = null, dizinBoyu = -1;
function hareketDizini() {
  const ozel = getCustomExercises();
  if (dizin && dizinKaynagi === ozel && dizinBoyu === ozel.length) return dizin;
  dizin = new Map(); dizinKaynagi = ozel; dizinBoyu = ozel.length;
  for (const [muscleKey, liste] of Object.entries(getMergedExerciseDB())) {
    for (const h of liste) {
      const ad = normalizeExerciseName(h.name);
      if (!dizin.has(ad)) dizin.set(ad, { muscleKey, secondaryMuscles: h.secondaryMuscles || [], type: h.type || '' });
    }
  }
  // "Lat Pulldown (Wide Grip)" yalın "Lat Pulldown" adıyla da bulunsun
  for (const [muscleKey, liste] of Object.entries(EXERCISE_DB)) for (const h of liste) {
    const ad = normalizeExerciseName(h.name.replace(/\(.*?\)/g, ''));
    if (!dizin.has(ad)) dizin.set(ad, { muscleKey, secondaryMuscles: h.secondaryMuscles || [], type: h.type || '' });
  }
  return dizin;
}
// Veritabanında olmayan adlar için son çare; sıra önemli (leg curl arka bacaktır, biceps değil)
const ADDAN_KAS = [
  ['hamstring', /legcurl|hamstring|romanian|rdl|stiffleg|goodmorning|nordic|arkabacak/], ['triceps', /triceps|pushdown|skullcrush|closegripbench|arkakol/],
  ['kalca', /hipthrust|glute|abduct|kalca/], ['karin', /crunch|plank|situp|legraise|kneeraise|abwheel|mekik|karin/], ['onkol', /wrist|forearm|reversecurl|onkol/], ['baldir', /calf|baldir/],
  ['omuz', /shoulder|overheadpress|militarypress|lateralraise|frontraise|reardelt|reversefly|facepull|uprightrow|arnold|omuz/], ['biceps', /curl|biceps|pazu/],
  ['gogus', /bench|chest|pushup|sinav|fly|dips|pecdeck|gogus/], ['quad', /squat|legpress|legextension|lunge|stepup|onbacak/], ['sirt', /row|pulldown|pullup|chinup|deadlift|barfiks|sirt/]
];
const BILINMEYEN = { muscleKey: null, secondaryMuscles: [], type: '' };
export function getExerciseInfo(name) {
  const ad = normalizeExerciseName(name), bulunan = hareketDizini().get(ad); if (bulunan) return bulunan;
  for (const p of S.veri.saved_programs || []) for (const g of p.days || []) for (const e of g.exercises || []) if (MUSCLE_LABELS[e.muscleKey] && normalizeExerciseName(e.name) === ad) return { muscleKey: e.muscleKey, secondaryMuscles: e.secondaryMuscles || [], type: e.type || '' };
  const kas = ADDAN_KAS.find(([, re]) => re.test(ad))?.[0];
  return kas ? { muscleKey: kas, secondaryMuscles: [], type: '' } : BILINMEYEN;
}
export function kasBilgisi(ex) {
  const bilgi = getExerciseInfo(ex?.name);
  return {
    muscleKey: MUSCLE_LABELS[ex?.muscleKey] ? ex.muscleKey : bilgi.muscleKey,
    secondary: ex?.secondaryMuscles?.length ? ex.secondaryMuscles : bilgi.secondaryMuscles,
    type: ex?.type || bilgi.type
  };
}
export function getExerciseMuscleKey(ex) { return kasBilgisi(ex).muscleKey; }

/* + ve − düğmesinin kaç kilo oynattığı. Dambıl ve küçük kaslarda 1, barda 2,5; hareket başına değiştirilebilir. */
export const ADIMLAR = [0.5, 1, 2.5, 5];
export function kiloAdimi(ad) {
  const s = S.veri.session_state.__meta_steps?.[normalizeExerciseName(ad)]; if (ADIMLAR.includes(s)) return s;
  return /dumbbell|dambil/.test(normalizeExerciseName(ad)) || ['biceps', 'triceps', 'onkol'].includes(getExerciseInfo(ad).muscleKey) || /raise|fly|facepull/.test(normalizeExerciseName(ad)) ? 1 : 2.5;
}
export function adimYaz(ad, adim) { (S.veri.session_state.__meta_steps ||= {})[normalizeExerciseName(ad)] = adim; kaydetSonra(); }
