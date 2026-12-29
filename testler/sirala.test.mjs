import assert from 'node:assert/strict';
import { test } from 'node:test';
const hic = () => ({}), dugum = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : dugum), apply: () => dugum, set: () => true });
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: hic, removeItem: hic }, sessionStorage: { getItem: () => null, setItem: hic, removeItem: hic }, window: globalThis, document: dugum, addEventListener: hic, history: dugum });
const { bolgeyeGore, bolgeliMi, tasi } = await import('../gym/js/sirala.js'), { aile, yakinlik } = await import('../gym/js/versiyon.js'), { EXERCISE_DB } = await import('../gym/js/hareket-verisi.js'), { programKur } = await import('../gym/js/programkur.js');
const h = (name, superset = false) => ({ name, superset }), ad = (l) => l.map(x => x.name).join(' | ');
test('aynı bölge yan yana gelir, süper set bozulmaz, karın sona gider', () => {
  const l = [h('Barbell Bench Press'), h('Cable Crunch'), h('Barbell Curl', true), h('Triceps Pushdown (Rope)'), h('Back Squat (High Bar)'), h('Dumbbell Fly'), h('Hammer Curl (Dumbbell)'), h('Seated Leg Curl')];
  assert.equal(ad(bolgeyeGore(l)), 'Barbell Bench Press | Dumbbell Fly | Barbell Curl | Triceps Pushdown (Rope) | Hammer Curl (Dumbbell) | Back Squat (High Bar) | Seated Leg Curl | Cable Crunch'); assert.equal(bolgeliMi(bolgeyeGore(l)), true); assert.equal(bolgeyeGore(l)[2].superset, true);
});
test('taşınan hareketin ve araya girdiği çiftin süper set bağı kopar', () => {
  const l = [h('a', true), h('b'), h('c')]; tasi(l, 2, 1); assert.deepEqual(l.map(x => [x.name, x.superset]), [['a', false], ['c', false], ['b', false]]);
  const k = [h('a'), h('b', true), h('c'), h('d')]; tasi(k, 0, 3); assert.deepEqual(k.map(x => [x.name, x.superset]), [['b', true], ['c', false], ['d', false], ['a', false]]);
});
test('iki eş kendi arasında yer değiştirince süper set sürer, üçlüde kopar', () => {
  const l = [h('a'), h('b', true), h('c')]; tasi(l, 2, 1); assert.deepEqual(l.map(x => [x.name, x.superset]), [['a', false], ['c', true], ['b', false]]); tasi(l, 1, 2); assert.deepEqual(l.map(x => [x.name, x.superset]), [['a', false], ['b', true], ['c', false]]);
});
test('bench press versiyonlarında dambıl ve makine var, fly yok; her hareketin bir ailesi var', () => {
  const v = (n, kas) => EXERCISE_DB[kas].filter(x => x.name !== n && aile(x.name, kas) === aile(n, kas)).map(x => x.name), b = v('Barbell Bench Press', 'gogus');
  for (const x of ['Dumbbell Bench Press', 'Smith Machine Bench Press', 'Machine Chest Press']) assert.ok(b.includes(x), `${x}: ${b}`); assert.ok(!b.some(x => /fly|crossover|incline/i.test(x)), String(b));
  const yakin = b.sort((x, y) => yakinlik('Barbell Bench Press', y) - yakinlik('Barbell Bench Press', x)); assert.equal(yakin[0], 'Dumbbell Bench Press');
  assert.ok(v('Lat Pulldown (Wide Grip)', 'sirt').includes('Pull-up') && !v('Lat Pulldown (Wide Grip)', 'sirt').some(x => /row|straight/i.test(x))); assert.ok(v('Back Squat (High Bar)', 'quad').includes('Leg Press')); assert.ok(v('Seated Leg Curl', 'hamstring').includes('Lying Leg Curl'));
  for (const [kas, l] of Object.entries(EXERCISE_DB)) for (const x of l) assert.ok(aile(x.name, kas), `${kas} ${x.name}`);
});
test('hazır kas programlarında her gün bölgelere göre sıralı', () => { for (const equipment of ['gym', 'dumbbell', 'bodyweight']) for (const days of [2, 3, 4, 5, 6]) for (const g of programKur({ name: 'x', days, goal: 'hypertrophy', equipment, level: 'orta' }).days) assert.ok(bolgeliMi(g.exercises), `${equipment} ${days} ${g.name}`); });
