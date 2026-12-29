import assert from 'node:assert/strict';
import { test } from 'node:test';

// Ekran modülleri yüklenirken tarayıcı ister; burada yalnız hesaplar denenir
const hic = () => ({}), dugum = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : dugum), apply: () => dugum, set: () => true });
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: hic, removeItem: hic }, sessionStorage: { getItem: () => null, setItem: hic, removeItem: hic }, document: { getElementById: () => dugum, addEventListener: hic, querySelector: () => null }, window: { addEventListener: hic, matchMedia: () => ({ matches: false }) }, history: {} });
const { S } = await import('../gym/js/durum.js'), I = await import('../gym/js/istatistik.js');
const seans = (gun, exercises) => ({ id: `${gun}`, created_at: new Date(Date.now() - gun * 864e5).toISOString(), workout_data: { exercises } });
const kur = (liste) => { S.gecmis = liste; S.surum++; };

test('ısınma setleri sayılmaz, vücut ağırlığı setleri sayılır', () => {
  assert.equal(I.calismaSeti({ setDetails: [{ w: 20, r: 8, type: 'W' }, { w: 60, r: 8, type: 'N' }, { w: 0, r: 12, type: 'N' }] }), 2);
  assert.equal(I.calismaSeti({ setDetails: [{ w: 0, r: 0, type: 'N' }] }), 0); assert.equal(I.calismaSeti({ sets: '3' }), 3);
  assert.equal(I.hareketHacmi({ setDetails: [{ w: 20, r: 8, type: 'W' }, { w: 60, r: 10, type: 'N' }] }), 600);
});
test('1RM Epley ile, rekorlar en iyi seansa göre', () => {
  assert.equal(I.calcEstimated1RM(100, 1), 100); assert.equal(Math.round(I.calcEstimated1RM(100, 10)), 133);
  kur([seans(1, [{ name: 'Barbell Squat', sets: 1, setDetails: [{ w: 100, r: 5, type: 'N' }] }]), seans(8, [{ name: 'barbell  squat', sets: 1, setDetails: [{ w: 110, r: 1, type: 'N' }] }])]);
  const k = I.getExerciseHistoryStats('Barbell Squat'); assert.deepEqual([k.series.length, k.bestWeight, k.best1RM, k.last.weight], [2, 110, 116.7, 100]);
  assert.equal(I.getAllPRMap().length, 1); assert.equal(I.getExerciseHistoryStats('yok').last, null);
});
test('kas hacminde ana kas 1, yardımcı kas yarım sayılır', () => {
  kur([seans(1, [{ name: 'Barbell Bench Press', sets: 4, setDetails: Array(4).fill({ w: 60, r: 8, type: 'N' }) }])]);
  const v = I.aggregateMuscleVolume(7); assert.deepEqual([v.sets.gogus, v.sets.triceps, v.frequency.gogus], [4, 2, 1]);
});
test('önbellek geçmiş değişince yenilenir, haftalık seri boş haftada kopar', () => {
  kur([seans(0, [{ name: 'A', weight: 10, sets: 1 }]), seans(7, [{ name: 'A', weight: 10, sets: 1 }]), seans(28, [{ name: 'A', weight: 10, sets: 1 }])]);
  assert.equal(I.getExerciseHistoryStats('A').series.length, 3); assert.equal(I.getDashboardStats().streakWeeks, 2);
  kur([]); assert.equal(I.getExerciseHistoryStats('A').series.length, 0);
});
test('ilk kurulumun takvimi sıradaki antrenman gününden başlar', async () => {
  const { takvimKur } = await import('../gym/js/kurulum.js'), p = { id: 'p', days: ['a', 'b', 'c'].map(id => ({ id })) };
  assert.deepEqual(takvimKur(p, 1).map(x => [x.weekday, x.dayId]), [[2, 'a'], [4, 'b'], [0, 'c']]);
  assert.deepEqual(takvimKur(p, 6).map(x => x.weekday), [0, 2, 4]);
});
test('model ve kas listesi aynı seti gösterir', async () => {
  const { kasSetleri } = await import('../gym/js/kasmodeli.js'), l = [{ name: 'Lat Pulldown', setDetails: [{ w: 50, r: 10, type: 'N' }, { w: 50, r: 10, type: 'N' }] }];
  kur([seans(1, l)]); assert.deepEqual(kasSetleri(l, I.calismaSeti), I.aggregateMuscleVolume(7).sets);
});
test('otomatik program her seçimde dolu, tekrarsız ve aletine uygun', async () => {
  const { buildAdaptiveProgram } = await import('../gym/js/programaraclari.js');
  for (const equipment of ['gym', 'dumbbell', 'bodyweight']) for (const days of [2, 3, 4, 5, 6]) for (const goal of ['hypertrophy', 'strength', 'general']) {
    const p = buildAdaptiveProgram({ name: 'x', days, goal, equipment, focus: '' }); assert.equal(p.days.length, days);
    for (const g of p.days) { const ad = g.exercises.map(e => e.name); assert.ok(ad.length >= 3, `${equipment} ${days} ${g.name}: ${ad}`); assert.equal(new Set(ad).size, ad.length); if (equipment !== 'gym') assert.ok(!ad.some(a => /barbell bench|machine|cable|weighted/i.test(a)), String(ad)); }
  }
});
