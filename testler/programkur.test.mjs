// Hazır programlar 135 seçimin hepsinde kanıta dayalı sınırların içinde kalmalı
import assert from 'node:assert/strict';
import { test } from 'node:test';
const hic = () => ({}), dugum = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : dugum), apply: () => dugum, set: () => true });
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: hic, removeItem: hic }, sessionStorage: { getItem: () => null, setItem: hic, removeItem: hic }, window: globalThis, document: dugum, addEventListener: hic, history: dugum });
const { BUYUK_KASLAR, KAYNAKLAR, programKur } = await import('../gym/js/programkur.js'), { kasSetleri } = await import('../gym/js/kasmodeli.js'), { getExerciseInfo } = await import('../gym/js/hareketler.js');
const HEPSI = ['gym', 'dumbbell', 'bodyweight'].flatMap(equipment => ['hypertrophy', 'strength', 'general'].flatMap(goal => ['yeni', 'orta', 'ileri'].flatMap(level => [2, 3, 4, 5, 6].map(days => ({ equipment, goal, level, days })))));
const set = (l) => kasSetleri(l, e => e.sets), hafta = (p) => set(p.days.flatMap(g => g.exercises)), ad = (o) => Object.values(o).join(' ');
test('her program dolu, tekrarsız, aletine uygun ve günde bir kasa 11 seti aşmıyor', () => {
  for (const o of HEPSI) { const p = programKur({ name: 'x', ...o }); assert.equal(p.days.length, o.days);
    for (const g of p.days) { const l = g.exercises.map(e => e.name), n = g.exercises.reduce((t, e) => t + e.sets, 0);
      assert.ok(l.length >= 4 && l.length <= 8, `${ad(o)} ${g.name}: ${l}`); assert.equal(new Set(l).size, l.length); assert.ok(n >= 8 && n <= 30, `${ad(o)} ${g.name}: ${n} set`); assert.ok(Math.max(...Object.values(set(g.exercises))) <= 11.5, `${ad(o)} ${g.name}`); assert.ok(l.every(a => getExerciseInfo(a).muscleKey), String(l)); assert.equal(g.exercises.at(-1).superset, false);
      if (o.equipment !== 'gym') assert.ok(!l.some(a => /machine|cable|barbell|leg press|pulldown/i.test(a)), String(l)); if (o.equipment === 'bodyweight') assert.ok(!l.some(a => /dumbbell/i.test(a)), String(l)); } }
});
test('kas amacında 3 gün ve üstü salon ve dambıl programları büyük kaslarda 9-10 sete ulaşır, herkes 4 seti geçer', () => {
  for (const o of HEPSI) { const t = hafta(programKur({ name: 'x', ...o })); for (const k of BUYUK_KASLAR) { assert.ok((t[k] || 0) >= 4, `${ad(o)} ${k} ${t[k]}`); if (o.goal === 'hypertrophy' && o.equipment !== 'bodyweight' && o.days >= 3) assert.ok(t[k] >= 9, `${ad(o)} ${k} ${t[k]}`); } }
});
test('güç programında halter hareketleri başta, ağır ve haftada en az iki kez; seviye arttıkça set artar', () => {
  for (const level of ['yeni', 'orta', 'ileri']) for (const days of [2, 3, 4, 5, 6]) { const p = programKur({ name: 'x', days, goal: 'strength', equipment: 'gym', level });
    for (const h of ['Back Squat (High Bar)', 'Barbell Bench Press']) { const g = p.days.filter(d => d.exercises.some(e => e.name === h)); assert.ok(g.length >= 2, `${level} ${days} ${h}`); }
    for (const e of p.days.flatMap(d => d.exercises)) if (/^(Back Squat|Barbell Bench|Barbell Row)/.test(e.name)) assert.ok(Number(e.reps.split('-')[1]) <= 8 && e.rest === '180 sn', e.name + e.reps); }
  const top = (level) => Object.values(hafta(programKur({ name: 'x', days: 4, goal: 'hypertrophy', equipment: 'gym', level }))).reduce((a, b) => a + b, 0); assert.ok(top('yeni') < top('orta') && top('orta') < top('ileri'));
});
test('hareket seçimi araştırmalara uyuyor, kaynakların hepsinde DOI var', () => {
  const l = new Set(HEPSI.filter(o => o.equipment === 'gym').flatMap(o => programKur({ name: 'x', ...o }).days.flatMap(d => d.exercises.map(e => e.name))));
  for (const a of ['Seated Leg Curl', 'Overhead Triceps Extension (Cable Rope)', 'Standing Calf Raise (Machine)', 'Leg Extension']) assert.ok(l.has(a), a); for (const a of ['Lying Leg Curl', 'Seated Calf Raise (Machine)']) assert.ok(!l.has(a), a);
  assert.ok(KAYNAKLAR.length >= 11 && KAYNAKLAR.every(k => /^10\.\d{4,}\//.test(k[2])));
});
