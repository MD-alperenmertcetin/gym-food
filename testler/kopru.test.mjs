// node --test testler/
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const depo = new Map();
globalThis.localStorage = { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)), removeItem: (k) => depo.delete(k) };
const H = await import('../food/hesap.js'), K = await import('../ortak/kopru.js'), T = await import('../gym/js/temizle.js'), Y = await import('../ortak/yedek.js');

const oku = (k) => JSON.parse(depo.get(k)), yaz = (k, v) => depo.set(k, JSON.stringify(v)), g = H.gunAnahtari();
const food = (ek = {}) => { const p = { ad: 'Fındık', isim: 'Ali', cinsiyet: 'erkek', yas: 28, boy: 178, kilo: 80, hedefKilo: 76, hareket: 'orta', hiz: 0.5 }, h = H.hedefHesapla(p); return { surum: 1, profil: p, hedefler: [{ gun: H.gunKaydir(g, -5), kcal: h.kcal, su: h.su, protein: h.protein }], ogunler: [], egzersiz: [], su: {}, kilo: { [H.gunKaydir(g, -5)]: 80 }, plan: null, ayar: {}, oduller: {}, taki: {}, ozetGoruldu: null, yedekGunu: null, hesapSurumu: 2, ...ek }; };
const seans = (id, gunOnce = 0, duration = '01:00:00', set = 15) => ({ id, created_at: new Date(Date.now() - gunOnce * 864e5).toISOString(), workout_data: { dayLabel: 'Push', duration, totalVolume: 5000, exercises: [{ name: 'Barbell Bench Press', sets: set, weight: 60, setDetails: [{ w: 60, r: 8, type: 'N' }] }] } });
beforeEach(() => depo.clear());

test('antrenman Food egzersiz listesine bir kez eklenir', () => {
  yaz(K.FOOD, food()); yaz(K.GYM_GECMIS, [seans('a')]);
  assert.equal(K.antrenmanlariEsitle(), 1); assert.equal(K.antrenmanlariEsitle(), 0);
  const [e] = oku(K.FOOD).egzersiz;
  assert.deepEqual([e.id, e.tur, e.dk, e.kcal, e.gun], ['gym-a', 'agirlik', 60, H.egzersizKalorisi('agirlik', 60, 80), g]);
  assert.ok(H.yedekGecerli(oku(K.FOOD)));
});
test('Food\'da silinen antrenman geri gelmez, Gym\'de silinen Food\'dan da silinir', () => {
  yaz(K.FOOD, food()); yaz(K.GYM_GECMIS, [seans('a'), seans('b')]); K.antrenmanlariEsitle();
  yaz(K.FOOD, { ...oku(K.FOOD), egzersiz: oku(K.FOOD).egzersiz.filter((e) => e.id !== 'gym-a') });
  assert.equal(K.antrenmanlariEsitle(), 0);
  K.antrenmaniSil('b'); assert.equal(oku(K.FOOD).egzersiz.length, 0);
});
test('Food\'dan önceki antrenmanlar eklenmez, Food kurulu değilse hiçbir şey yazılmaz', () => {
  yaz(K.GYM_GECMIS, [seans('a'), seans('eski', 30)]);
  assert.equal(K.antrenmanlariEsitle(), 0); assert.equal(depo.has(K.FOOD), false);
  yaz(K.FOOD, food()); assert.equal(K.antrenmanlariEsitle(), 1);
});
test('güvenilmez süre set sayısından tahmin edilir', () => {
  assert.equal(K.antrenmanDakikasi(seans('a', 0, '58:12')), 58);
  assert.equal(K.antrenmanDakikasi(seans('a', 0, '00:20')), 33); // sonradan topluca işaretlenmiş
  assert.equal(K.antrenmanDakikasi(seans('a', 0, '11:40:00')), 33); // açık unutulmuş
});
test('kilo Food kurallarına uyarsa yazılır', () => {
  assert.equal(K.kiloYaz(g, 80), false); yaz(K.FOOD, food());
  assert.equal(K.kiloYaz(g, 79.44), true); assert.equal(oku(K.FOOD).kilo[g], 79.4);
  assert.equal(K.kiloYaz(g, 20), false); assert.equal(K.kiloYaz(H.gunKaydir(g, 1), 80), false); assert.equal(K.kiloYaz(H.gunKaydir(g, -30), 80), false);
  assert.equal(K.kiloSil(g), true); assert.equal(oku(K.FOOD).kilo[g], undefined);
});
test('bozuk Food kaydına dokunulmaz', () => {
  depo.set(K.FOOD, '{"surum":1,"profil":{}}'); yaz(K.GYM_GECMIS, [seans('a')]);
  K.antrenmanlariEsitle(); K.kiloYaz(g, 80); assert.equal(depo.get(K.FOOD), '{"surum":1,"profil":{}}');
});
test('temizProgram zararlı ve bilinmeyen alanları atar', () => {
  const p = T.temizProgram({ id: '"><img>', name: 'A'.repeat(200), kotu: 1, days: [{ name: 'G', cardio: { type: 'Koşu', minutes: '20' }, exercises: [{ name: 'X', sets: '4"><script>', reps: '8-12', muscleKey: 'yok', secondaryMuscles: ['sirt', '__proto__'] }, { sets: 3 }] }] });
  assert.match(p.id, /^[\w-]+$/); assert.equal(p.name.length, 80); assert.equal('kotu' in p, false);
  assert.deepEqual([p.days[0].cardio.minutes, p.days[0].exercises.length, p.days[0].exercises[0].sets, p.days[0].exercises[0].muscleKey], [20, 1, 4, undefined]);
  assert.deepEqual(p.days[0].exercises[0].secondaryMuscles, ['sirt']);
  assert.equal(T.temizProgram({ days: [] }), null); assert.equal(T.temizProgram(null), null);
});
test('ortak yedek gidip gelince aynı kalır, bozuğu reddeder', () => {
  const program = T.temizProgram({ id: 'p1', name: 'PPL', days: [{ id: 'd1', name: 'Push', exercises: [{ id: 'a', name: 'Bench', sets: 3, reps: '8' }] }] }, { kimlikKoru: true });
  yaz(K.FOOD, food()); yaz(K.GYM_GECMIS, [T.temizSeans(seans('a'))]);
  yaz(K.GYM_VERI, { weights: { d1_a: 60 }, custom_program: null, saved_programs: [program], session_state: { d1_a: 2, __meta_weekly_schedule: [{ weekday: 0, programId: 'p1', dayId: 'd1' }] } }); K.antrenmanlariEsitle();
  const once = [K.GYM_VERI, K.GYM_GECMIS, K.FOOD].map(oku), metin = JSON.stringify(Y.yedekHazirla());
  yaz(K.GYM_GECMIS, []); depo.delete(K.FOOD); Y.yedekUygula(Y.yedekCoz(metin));
  assert.deepEqual([K.GYM_VERI, K.GYM_GECMIS, K.FOOD].map(oku), once);
  assert.throws(() => Y.yedekCoz('x'), /yedek değil/); assert.throws(() => Y.yedekCoz('{"app":"Trak Fitness"}'), /Trak/);
  assert.throws(() => Y.yedekCoz(JSON.stringify({ ...JSON.parse(metin), food: { surum: 1 } })), /bozuk/);
});
test('köpek seçimi yedekten geri gelir, bilinmeyen karakter atılır', () => {
  assert.equal(T.temizDurum({ __meta_settings: { karakter: 'sert' } }).__meta_settings.karakter, 'sert');
  assert.equal('karakter' in T.temizDurum({ __meta_settings: { karakter: '<b>' } }).__meta_settings, false);
});
