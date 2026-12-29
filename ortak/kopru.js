/* Gym ile Food arasındaki tek bağ. İki bölüm birbirinin verisine yalnız buradan dokunur.
   Food'un kayıt biçimi ve kuralları food/hesap.js'te; oraya geçersiz bir şey yazılırsa Food kaydı açamaz,
   bu yüzden her yazmadan önce aynı denetimden geçirilir. */
import * as H from '../food/hesap.js';

export const GYM_VERI = 'gym-veri-v1', GYM_GECMIS = 'gym-gecmis-v1', FOOD = 'kilo-takip-v1';
const KOPRU = 'ortak-kopru-v1';

const oku = (anahtar) => { try { return JSON.parse(localStorage.getItem(anahtar)); } catch { return null; } };
const yaz = (anahtar, veri) => { try { localStorage.setItem(anahtar, JSON.stringify(veri)); return true; } catch (e) { console.error(e); return false; } };

// Food kurulmadıysa ya da kaydı bozuksa null
export function foodOku() { const d = oku(FOOD); return d && H.yedekGecerli(d) ? d : null; }
const foodYaz = (d) => H.yedekGecerli(d) && yaz(FOOD, d);
export const foodAdi = () => foodOku()?.profil.isim || '';
const foodBaslangici = (d) => d.hedefler.map((h) => h.gun).sort()[0];

/* ---------- Antrenman: Gym'den Food'un egzersiz listesine ---------- */
// "58:12" ya da "01:05:30" biçimindeki süreyi dakikaya çevirir
export function saatDakika(sure) {
  const p = String(sure || '').split(':').map(Number);
  if (p.length < 2 || p.some((n) => !Number.isFinite(n))) return 0;
  return (p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60);
}
/* Süre her zaman güvenilir değil: seans sonradan topluca işaretlenmiş (çok kısa) ya da açık unutulmuş (çok uzun) olabilir.
   O zaman set başına 2,2 dakikadan (40 sn çalışma + 90 sn dinlenme) tahmin edilir. */
export function antrenmanDakikasi(seans) {
  const w = seans.workout_data, set = (w.exercises || []).reduce((n, e) => n + (Number(e.sets) || 0), 0), dk = saatDakika(w.duration);
  return Math.max(1, Math.round(dk >= set && dk <= 240 ? dk : set * 2.2));
}
const egzersizKimligi = (id) => `gym-${id}`.slice(0, 60);

/* Food'un kullanılmaya başlandığı günden sonraki antrenmanları bir kez ekler.
   Eklenenler not edilir ki Food'da silinen antrenman geri gelmesin. */
export function antrenmanlariEsitle() {
  const d = foodOku(), gecmis = oku(GYM_GECMIS);
  if (!d || !Array.isArray(gecmis)) return 0;
  const islenen = new Set(oku(KOPRU)?.islenen), bas = foodBaslangici(d), var_ = new Set((d.egzersiz || []).map((e) => e.id));
  const yeni = gecmis.filter((s) => s?.id && s.workout_data && !islenen.has(s.id) && !var_.has(egzersizKimligi(s.id)) && H.gunAnahtari(new Date(s.created_at)) >= bas);
  if (!yeni.length) return 0;
  const kilo = Object.keys(d.kilo).length ? H.kiloEgilimi(d.kilo).at(-1).ortalama : d.profil.kilo;
  d.egzersiz = [...(d.egzersiz || []), ...yeni.map((s) => {
    const dk = antrenmanDakikasi(s), an = new Date(s.created_at);
    return { id: egzersizKimligi(s.id), gun: H.gunAnahtari(an), zaman: an.getTime(), tur: 'agirlik', dk, kcal: H.egzersizKalorisi('agirlik', dk, kilo) };
  })];
  if (!foodYaz(d)) return 0;
  const kalan = new Set(gecmis.map((s) => s.id));
  yaz(KOPRU, { islenen: [...islenen, ...yeni.map((s) => s.id)].filter((id) => kalan.has(id)) });
  return yeni.length;
}
export function antrenmaniSil(id) {
  const d = foodOku(); if (!d?.egzersiz?.some((e) => e.id === egzersizKimligi(id))) return;
  d.egzersiz = d.egzersiz.filter((e) => e.id !== egzersizKimligi(id)); foodYaz(d);
}

/* İki bölümde de gün saat 04.00'te başlar: gece 01.00'de biten antrenman ve yenen yemek önceki güne yazılır.
   gunZamani bir anı, takvim günü doğru çıkacak şekilde kaydırır; yalnız gün ve hafta bulmak içindir, saat göstermek için değil. */
export const gunZamani = (an = Date.now()) => new Date(new Date(an).getTime() - H.GUN_BASI_SAATI * 36e5);
export const bugun = () => H.gunAnahtari();

/* ---------- Kilo: Food kuruluysa tek doğru kayıt oradaki ---------- */
export function foodKilolari() { const d = foodOku(); return d ? { bas: foodBaslangici(d), kilo: d.kilo } : null; }
export function kiloYaz(gun, kg) {
  const d = foodOku(); if (!d || !(kg >= 35 && kg <= 300) || gun < foodBaslangici(d) || gun > H.gunAnahtari()) return false;
  d.kilo[gun] = Math.round(kg * 10) / 10; return foodYaz(d);
}
export function kiloSil(gun) { const d = foodOku(); if (!d || !(gun in d.kilo)) return false; delete d.kilo[gun]; return foodYaz(d); }

/* ---------- Ana ekran özeti ---------- */
export function gymOku() {
  const v = oku(GYM_VERI), g = oku(GYM_GECMIS);
  return { veri: v && typeof v === 'object' ? v : { saved_programs: [], session_state: {} }, gecmis: Array.isArray(g) ? g.filter((s) => s?.workout_data) : [] };
}
// Bugünden başlayarak haftalık plandaki ilk program günü. offset 0 bugün demek
export function siradakiAntrenman(veri) {
  const plan = veri.session_state?.__meta_weekly_schedule;
  if (!Array.isArray(plan)) return null;
  const bugunNo = (gunZamani().getDay() + 6) % 7;
  for (let offset = 0; offset < 7; offset++) {
    const weekday = (bugunNo + offset) % 7, item = plan.find((x) => Number(x.weekday) === weekday);
    const program = item && (veri.saved_programs || []).find((p) => String(p.id) === String(item.programId)), day = program?.days?.find((d) => String(d.id) === String(item.dayId));
    if (day) return { program, day, offset, weekday };
  }
  return null;
}
// Food'un bugünkü durumu: hedefler ve yenenler
export function foodBugun() {
  const d = foodOku(); if (!d) return null;
  const g = H.gunAnahtari(), h = d.hedefler.filter((x) => x.gun <= g).at(-1) ?? d.hedefler[0], o = d.ogunler.filter((x) => x.gun === g), topla = (a) => o.reduce((t, x) => t + (x[a] || 0), 0);
  return { isim: d.profil.isim || '', yakilan: H.egzersizOzeti(d.egzersiz || [], g, g).kcal, kcal: topla('kcal'), hedef: h.kcal, protein: topla('protein'), proteinHedef: h.protein, karb: topla('karb'), karbHedef: H.makrolar(h).karb, yag: topla('yag'), yagHedef: H.makrolar(h).yag, su: d.su[g] || 0, suHedef: h.su + H.egzersizSuyu(H.egzersizOzeti(d.egzersiz || [], g, g).dk) };
}
