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
  return dizin;
}
const BILINMEYEN = { muscleKey: null, secondaryMuscles: [], type: '' };
export function getExerciseInfo(name) { return hareketDizini().get(normalizeExerciseName(name)) || BILINMEYEN; }
export function kasBilgisi(ex) {
  const bilgi = getExerciseInfo(ex?.name);
  return {
    muscleKey: MUSCLE_LABELS[ex?.muscleKey] ? ex.muscleKey : bilgi.muscleKey,
    secondary: ex?.secondaryMuscles?.length ? ex.secondaryMuscles : bilgi.secondaryMuscles,
    type: ex?.type || bilgi.type
  };
}
export function getExerciseMuscleKey(ex) { return kasBilgisi(ex).muscleKey; }
