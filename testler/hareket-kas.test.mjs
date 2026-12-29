// Yalın ya da elle yazılmış hareket adları doğru kasa sayılmalı
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, getElementById: () => null, documentElement: { dataset: {}, style: {} } };
const { getExerciseInfo } = await import('../gym/js/hareketler.js');
test('hareket adından kas bulunur', () => {
  for (const [ad, kas] of [['Lat Pulldown', 'sirt'], ['Barbell Row', 'sirt'], ['Barbell Squat', 'quad'], ['Seated Leg Curl', 'hamstring'], ['Leg Curl', 'hamstring'], ['Barbell Curl', 'biceps'], ['Narrow Grip Bench', 'gogus'], ['Göğüs Press', 'gogus'], ['Şınav', 'gogus'], ['Reverse Fly', 'omuz'], ['Romanian Deadlift', 'hamstring'], ['Leg Raise', 'karin'], ['Zıplama', null]]) assert.equal(getExerciseInfo(ad).muscleKey, kas, ad);
});
