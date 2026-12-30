// Dışarıdan gelen (paylaşım bağlantısı, yedek dosyası) verileri bilinen alanlara indirger. Ekrana ve depoya dokunmaz.
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { cpUid } from './ortak.js';

const nesne = (x) => x && typeof x === 'object' && !Array.isArray(x);
const yazi = (x, boy, bos = '') => (typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, boy) : bos);
const sayi = (x, alt, ust, bos = 0) => { const n = Number.parseFloat(x); return Number.isFinite(n) ? Math.min(ust, Math.max(alt, n)) : bos; };
const kimlik = (x, koru) => (koru && /^[\w-]{1,60}$/.test(String(x ?? '')) ? String(x) : cpUid());

function temizKardiyo(c) {
  if (!nesne(c) || !(Number.parseFloat(c.minutes) > 0)) return null;
  return { type: yazi(c.type, 40, 'Kardiyo'), minutes: sayi(c.minutes, 1, 600), distance: sayi(c.distance, 0, 500), speed: sayi(c.speed, 0, 80), incline: sayi(c.incline, 0, 40) };
}
export function temizProgram(p, { kimlikKoru = false } = {}) {
  if (!nesne(p) || !Array.isArray(p.days) || !p.days.length) return null;
  return {
    id: kimlik(p.id, kimlikKoru), name: yazi(p.name, 80) || 'İsimsiz program',
    ...(kimlikKoru && p.editing_id ? { editing_id: yazi(p.editing_id, 60) } : {}),
    days: p.days.slice(0, 14).filter(nesne).map((d, i) => {
      const ad = yazi(d.name ?? d.title ?? d.shortLabel, 60) || `Gün ${i + 1}`, cardio = temizKardiyo(d.cardio);
      return {
        id: kimlik(d.id, kimlikKoru), name: ad, title: ad, shortLabel: ad, note: yazi(d.note, 500),
        exercises: (Array.isArray(d.exercises) ? d.exercises : []).slice(0, 40).filter(x => nesne(x) && x.name).map((x, k) => {
          const muscleKey = Object.hasOwn(MUSCLE_LABELS, x.muscleKey) ? x.muscleKey : undefined;
          const sets = sayi(x.sets ?? x.sr, 0, 20, 3), reps = yazi(x.reps ?? (String(x.sr ?? '').split('x')[1] || ''), 20).trim();
          return {
            // Eski programlarda kimlik yerine sıra numarası kullanılıyor; ağırlık kayıtları bu anahtarla tutulur
            id: kimlikKoru && x.id === undefined ? String(k) : kimlik(x.id, kimlikKoru),
            name: yazi(x.name, 90), muscleKey, blok: yazi(x.blok, 40), sets, reps, sr: yazi(x.sr, 30) || (reps ? `${sets}x${reps}` : `${sets} Set`),
            rest: yazi(x.rest, 20) || '90 sn', start: sayi(x.start, 0, 1000), superset: Boolean(x.superset),
            secondaryMuscles: (Array.isArray(x.secondaryMuscles) ? x.secondaryMuscles : []).filter(m => Object.hasOwn(MUSCLE_LABELS, m)).slice(0, 6)
          };
        }),
        ...(cardio ? { cardio } : {})
      };
    })
  };
}
const bosOlur = (x, alt, ust) => (x === '' || x == null || !Number.isFinite(Number.parseFloat(x)) ? '' : sayi(x, alt, ust));
const temizSet = (s) => ({ w: sayi(s.w, 0, 2000), r: sayi(s.r, 0, 10000), type: ['N', 'W', 'D', 'F'].includes(s.type) ? s.type : 'N', rpe: bosOlur(s.rpe, 0, 10), rir: bosOlur(s.rir, 0, 10) });
export function temizSeans(r) {
  const w = r?.workout_data, an = new Date(r?.created_at ?? NaN);
  if (!nesne(w) || !Array.isArray(w.exercises) || !Number.isFinite(an.getTime())) return null;
  return {
    id: kimlik(r.id, true), created_at: an.toISOString(),
    workout_data: {
      dayLabel: yazi(w.dayLabel, 80, 'Antrenman'), dateStr: yazi(w.dateStr, 20), duration: /^[\d:]{1,9}$/.test(w.duration) ? w.duration : '',
      totalVolume: sayi(w.totalVolume, 0, 1e6), cardio: temizKardiyo(w.cardio), note: yazi(w.note, 2000), ...(w.hafif ? { hafif: true } : {}),
      exercises: w.exercises.filter(x => nesne(x) && x.name).slice(0, 60).map(x => ({
        name: yazi(x.name, 90), sets: sayi(x.sets, 0, 100), setsTotal: sayi(x.setsTotal, 0, 100), weight: sayi(x.weight, 0, 2000), repsAvg: sayi(x.repsAvg, 0, 1000),
        est1RM: sayi(x.est1RM, 0, 3000), volume: sayi(x.volume, 0, 1e6), rpe: bosOlur(x.rpe, 0, 10) || null, rir: bosOlur(x.rir, 0, 10) === '' ? null : bosOlur(x.rir, 0, 10),
        note: yazi(x.note, 500), isPR: Boolean(x.isPR),
        ...(Array.isArray(x.setDetails) ? { setDetails: x.setDetails.filter(nesne).slice(0, 60).map(temizSet) } : {})
      }))
    }
  };
}

const GUN = /^\d{4}-\d{2}-\d{2}$/;
const esle = (x, f) => (nesne(x) ? Object.fromEntries(Object.entries(x).filter(([k]) => /^[\w-]{1,130}$/.test(k) && k !== '__proto__').slice(0, 5000).map(([k, v]) => [k, f(v)]).filter(([, v]) => v !== undefined)) : undefined);
const dizi = (x, f) => (Array.isArray(x) ? x.filter(nesne).slice(0, 5000).map(f).filter(Boolean) : undefined);
const olcu = (x) => (Number.isFinite(Number.parseFloat(x)) ? sayi(x, 0, 500) : null);
// Ayarlar, set kayıtları, ölçümler... Bilinmeyen alanlar atılır.
export function temizDurum(d) {
  if (!nesne(d)) return {};
  const s = {
    // Tamamlanan set sayıları "günKimliği_hareketKimliği" anahtarıyla doğrudan burada durur
    ...esle(Object.fromEntries(Object.entries(d).filter(([k, v]) => !k.startsWith('__') && typeof v === 'number')), (v) => sayi(v, 0, 100)),
    __meta_settings: nesne(d.__meta_settings) ? { ...(['tatli', 'sert', 'var', 'yok'].includes(d.__meta_settings.karakter) ? { karakter: d.__meta_settings.karakter } : {}), autoTimer: d.__meta_settings.autoTimer !== false, soundEnabled: d.__meta_settings.soundEnabled !== false, vibrateEnabled: d.__meta_settings.vibrateEnabled !== false, accentTheme: ['volt', 'ember', 'glacier'].includes(d.__meta_settings.accentTheme) ? d.__meta_settings.accentTheme : 'volt' } : undefined,
    __meta_set_logs: esle(d.__meta_set_logs, (l) => (Array.isArray(l) ? l.filter(nesne).slice(0, 60).map((x) => ({ ...temizSet(x), done: Boolean(x.done) })) : undefined)),
    __meta_steps: esle(d.__meta_steps, (n) => ([0.5, 1, 2.5, 5].includes(n) ? n : undefined)),
    __meta_ex_notes: esle(d.__meta_ex_notes, (n) => yazi(n, 500)),
    __meta_movement_overrides: esle(d.__meta_movement_overrides, (n) => yazi(n, 20)),
    __meta_coach_preferences: nesne(d.__meta_coach_preferences) ? { goal: yazi(d.__meta_coach_preferences.goal, 20), equipment: yazi(d.__meta_coach_preferences.equipment, 20), level: yazi(d.__meta_coach_preferences.level, 10), trainingDays: sayi(d.__meta_coach_preferences.trainingDays, 1, 7, 4) } : undefined,
    __meta_readiness: esle(d.__meta_readiness, (r) => (nesne(r) && GUN.test(r.date) ? { date: r.date, sleepHours: sayi(r.sleepHours, 0, 24), fatigue: sayi(r.fatigue, 1, 5, 3), soreness: sayi(r.soreness, 1, 5, 3), motivation: sayi(r.motivation, 1, 5, 3) } : undefined)),
    __meta_hafif: nesne(d.__meta_hafif) ? { ...(GUN.test(d.__meta_hafif.bas) ? { bas: d.__meta_hafif.bas, bitti: Boolean(d.__meta_hafif.bitti) } : {}), ...(GUN.test(d.__meta_hafif.sus) ? { sus: d.__meta_hafif.sus } : {}) } : undefined,
    __meta_weekly_schedule: dizi(d.__meta_weekly_schedule, (x) => ({ weekday: sayi(x.weekday, 0, 6), programId: yazi(x.programId, 60), dayId: yazi(x.dayId, 60) })),
    __meta_body_metrics: dizi(d.__meta_body_metrics, temizOlcum), __meta_custom_exercises: dizi(d.__meta_custom_exercises, temizHareket),
    __meta_program_versions: esle(d.__meta_program_versions, (l) => dizi(l, (v) => { const program = temizProgram(v.program, { kimlikKoru: true }); return program && { id: kimlik(v.id, true), label: yazi(v.label, 70), createdAt: yazi(v.createdAt, 30), program }; })),
    __meta_imported_draft: temizProgram(d.__meta_imported_draft, { kimlikKoru: true }) || undefined
  };
  return Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined));
}
export const temizOlcum = (m) => (nesne(m) && GUN.test(m.date) ? { id: kimlik(m.id, true), date: m.date, weight: olcu(m.weight), bodyFat: olcu(m.bodyFat), waist: olcu(m.waist), chest: olcu(m.chest), arm: olcu(m.arm), leg: olcu(m.leg), note: yazi(m.note, 300) } : null);
export const temizHareket = (h) => (nesne(h) && h.name ? { name: yazi(h.name, 90), muscleKey: Object.hasOwn(MUSCLE_LABELS, h.muscleKey) ? h.muscleKey : 'gogus', reps: yazi(h.reps, 20, '8-12'), type: yazi(h.type, 20, 'izolasyon'), secondaryMuscles: (Array.isArray(h.secondaryMuscles) ? h.secondaryMuscles : []).filter((m) => Object.hasOwn(MUSCLE_LABELS, m)) } : null);
export const temizAgirliklar = (w) => esle(w, (v) => sayi(v, 0, 2000)) || {};
