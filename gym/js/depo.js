// Verinin tek giriş çıkış noktası. Kayıtlar telefonda durur, hesap ve internet gerekmez.
import { S, oturum } from './durum.js';
import { getBodyMetrics, kilolariFoodaTasi } from './olcum.js';
import { getCustomExercises } from './hareketler.js';
import { cpUid, downloadBlob, getLocalDateKey, normalizeExerciseName, safeGetStorage, safeRemoveStorage, showAppToast } from './ortak.js';
import { temizAgirliklar, temizDurum, temizHareket, temizOlcum, temizProgram, temizSeans } from './temizle.js';
import { GYM_VERI, GYM_GECMIS, antrenmanlariEsitle, antrenmaniSil } from '../../ortak/kopru.js';

const YARIM = 'gym-yarim-v1';
const nesne = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);

function oku(anahtar) {
  const ham = safeGetStorage('local', anahtar);
  if (!ham) return null;
  try { return JSON.parse(ham); } catch (e) {
    console.error(e);
    yaz(`${anahtar}-bozuk-${Date.now()}`, ham); // okunamayan kaydı ezme, kenara koy
    return null;
  }
}
function yaz(anahtar, metin) {
  try { localStorage.setItem(anahtar, metin); return true; } catch (e) { console.error(e); return false; }
}
const olmadi = () => { showAppToast('Kaydedilemedi: telefonun depolama alanı dolu ya da kapalı.'); return { ok: false }; };

export function yukle() {
  const v = nesne(oku(GYM_VERI)) || {}, g = oku(GYM_GECMIS);
  S.veri = {
    weights: nesne(v.weights) || {}, custom_program: nesne(v.custom_program),
    saved_programs: Array.isArray(v.saved_programs) ? v.saved_programs : [], session_state: nesne(v.session_state) || {}
  };
  S.gecmis = Array.isArray(g) ? g.filter(r => r?.workout_data && r.created_at) : [];
  S.surum++;
}

/* ---------- Kaydetme ---------- */
let bekleyen = null;
export function kaydet() {
  clearTimeout(bekleyen); bekleyen = null;
  return yaz(GYM_VERI, JSON.stringify(S.veri)) ? { ok: true } : olmadi();
}
// Set işaretlerken art arda gelen değişiklikleri tek yazmada toplar
export function kaydetSonra() { clearTimeout(bekleyen); bekleyen = setTimeout(kaydet, 250); }
// Uygulama kapanırken ya da arkaya alınırken bekleyen kayıt kaybolmasın
const bosalt = () => { if (bekleyen !== null) kaydet(); };
window.addEventListener('pagehide', bosalt);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') bosalt(); });

function gecmisYaz(yeni) {
  if (!yaz(GYM_GECMIS, JSON.stringify(yeni))) return olmadi();
  S.gecmis = yeni; S.surum++;
  return { ok: true };
}
export function seansKaydet(entry, an = Date.now()) {
  const sonuc = gecmisYaz([{ id: cpUid(), created_at: new Date(an).toISOString(), workout_data: entry }, ...S.gecmis].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
  if (sonuc.ok) antrenmanlariEsitle();
  return sonuc;
}
export const seansGuncelle = (id, workout_data) => gecmisYaz(S.gecmis.map(r => (r.id === id ? { ...r, workout_data } : r)));
export function seansSil(id) {
  const sonuc = gecmisYaz(S.gecmis.filter(r => r.id !== id));
  if (sonuc.ok) antrenmaniSil(id);
  return sonuc;
}

/* ---------- Yarım kalan antrenman ---------- */
export const yarimSeansOku = () => { const y = nesne(oku(YARIM)); return y?.dayObj && Array.isArray(y.state) && y.state.length ? y : null; };
export const yarimSeansYaz = (veri) => yaz(YARIM, JSON.stringify(veri));
export const yarimSeansSil = () => safeRemoveStorage('local', YARIM);

/* ---------- Yedek ---------- */
// Trak Fitness'ın yedek biçimiyle aynıdır: oradan alınan yedek buraya, buradan alınan oraya yüklenebilir
export function exportBackupJSON() {
  const payload = {
    app: 'Trak Fitness', backupVersion: '2.0.0', exportedAt: new Date().toISOString(), ...S.veri,
    custom_exercises: getCustomExercises(), body_metrics: getBodyMetrics(),
    workout_history: S.gecmis.map(({ created_at, workout_data }) => ({ created_at, workout_data }))
  };
  downloadBlob(JSON.stringify(payload, null, 2), `gym-yedek-${getLocalDateKey()}.json`, 'application/json;charset=utf-8');
  showAppToast('Yedek indirildi: programlar, ayarlar, ölçümler ve geçmiş.');
}

const seansAnahtari = (r) => `${new Date(r.created_at).toISOString()}|${r.workout_data.dayLabel}|${r.workout_data.exercises.length}`;
// Yedeği mevcut verinin üstüne yazmaz, birleştirir
export async function importBackupJSON(file) {
  const gelen = JSON.parse(await file.text());
  if (nesne(gelen)?.app !== 'Trak Fitness') throw new Error('Bu dosya Trak ya da Gym yedeği değil.');

  const programlar = [...S.veri.saved_programs], kimlikler = new Set(programlar.map(p => String(p.id))), adlar = new Set(programlar.map(p => normalizeExerciseName(p.name)));
  let yeniProgram = 0;
  (Array.isArray(gelen.saved_programs) ? gelen.saved_programs : []).forEach(ham => {
    const p = temizProgram(ham, { kimlikKoru: true });
    if (!p || kimlikler.has(p.id) || adlar.has(normalizeExerciseName(p.name))) return;
    programlar.push(p); kimlikler.add(p.id); adlar.add(normalizeExerciseName(p.name)); yeniProgram++;
  });

  const durum = { ...oturum() }, yedekDurum = temizDurum(gelen.session_state);
  const listeyeKat = (anahtar, liste, kimligi) => {
    if (!Array.isArray(liste)) return;
    const eldeki = Array.isArray(durum[anahtar]) ? durum[anahtar] : [], gorulen = new Set(eldeki.map(kimligi));
    durum[anahtar] = [...eldeki, ...liste.filter(x => nesne(x) && !gorulen.has(kimligi(x)) && gorulen.add(kimligi(x)))];
  };
  Object.keys(yedekDurum).forEach(k => {
    if (Array.isArray(yedekDurum[k])) listeyeKat(k, yedekDurum[k], k === '__meta_weekly_schedule' ? (x) => Number(x.weekday) : (x) => x?.id || JSON.stringify(x));
    else if (durum[k] === undefined) durum[k] = yedekDurum[k];
    else if (nesne(yedekDurum[k]) && nesne(durum[k])) durum[k] = { ...yedekDurum[k], ...durum[k] };
  });
  const liste = (x, f) => (Array.isArray(x) ? x.map(f).filter(Boolean) : []);
  listeyeKat('__meta_custom_exercises', liste(gelen.custom_exercises, temizHareket), (x) => normalizeExerciseName(x.name));
  listeyeKat('__meta_body_metrics', liste(gelen.body_metrics, temizOlcum), (x) => String(x.id));

  // Taslak yalnız eldeki boşsa yerine geçer; doluysa koç ekranında ayrıca bekler
  const taslak = temizProgram(gelen.custom_program, { kimlikKoru: true }), taslakDolu = (S.veri.custom_program?.days || []).some(d => d.exercises?.length);
  const taslakVar = taslak?.days.some(d => d.exercises.length);
  if (taslakVar && taslakDolu) durum.__meta_imported_draft = taslak;

  const eldekiler = new Set(S.gecmis.map(seansAnahtari));
  const yeniler = (Array.isArray(gelen.workout_history) ? gelen.workout_history : []).map(temizSeans).filter(r => r && !eldekiler.has(seansAnahtari(r)) && eldekiler.add(seansAnahtari(r)));
  const gecmis = gecmisYaz([...S.gecmis, ...yeniler].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
  if (!gecmis.ok) throw new Error('Telefonda yer kalmadı.');

  S.veri = {
    weights: { ...temizAgirliklar(gelen.weights), ...S.veri.weights }, saved_programs: programlar, session_state: durum,
    custom_program: taslakVar && !taslakDolu ? taslak : S.veri.custom_program
  };
  if (!kaydet().ok) throw new Error('Telefonda yer kalmadı.');
  antrenmanlariEsitle(); kilolariFoodaTasi();
  return { yeniProgram, yeniSeans: yeniler.length };
}
