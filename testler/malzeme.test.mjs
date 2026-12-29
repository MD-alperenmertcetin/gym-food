import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as M from '../food/malzeme.js';
const oku = (t, o) => M.metniOku(t, o).map((s) => [s.malzeme?.ad ?? `?${s.yazilan}`, s.miktar, s.birim]);
test('kullanıcının yazdığı gibi, noktalamasız ve yanlış harfle', () => {
  const b = [['Yumurta', 2, 'adet'], ['Yulaf', 200, 'g'], ['Süt (tam yağlı)', 200, 'ml']];
  for (const t of ['2 yumurta 200gram yulfaf 200ml süt', '2 yumurta, 200 g yulaf, 200 ml süt', 'iki yumurta\n200 GRAM YULAF\n200 ml sütü', 'yumurta 2 adet, yulaf 200 gr, süt 200 ml', 'yumurta 2 adet yulaf 200 gr süt 200 ml', '2 yumurta + 0,2 kg yulaf ve 0,2 lt süt']) assert.deepEqual(oku(t), b, t);
});
test('ölçüler, kesirler ve sayı sözcükleri', () => {
  assert.deepEqual(oku('1 yemek kaşığı bal, yarım muz, bir buçuk su bardağı süt, 1/2 avokado, 1,5 yk zeytinyağı, 2 dilim tam buğday ekmeği, 1 çay bardağı yoğurt'), [['Bal', 1, 'yk'], ['Muz', 0.5, 'adet'], ['Süt (tam yağlı)', 1.5, 'bardak'], ['Avokado', 0.5, 'adet'], ['Zeytinyağı', 1.5, 'yk'], ['Tam buğday ekmeği', 2, 'dilim'], ['Yoğurt (tam yağlı)', 0.5, 'bardak']]);
});
test('uzun ad kısasına yenilmez; çiğ ve pişmiş ayrılır', () => {
  assert.deepEqual(oku('3 yumurta beyazı, 100 g haşlanmış makarna, 100 g makarna, 1 badem sütü, 150 g ızgara tavuk, 30 g fıstık ezmesi, 2 köy yumurtası').map((x) => x[0]), ['Yumurta beyazı', 'Makarna (haşlanmış)', 'Makarna (çiğ)', 'Badem sütü (şekersiz)', 'Tavuk göğsü (pişmiş)', 'Fıstık ezmesi', 'Yumurta']);
  assert.equal(M.esi(M.malzemeBul('Makarna (çiğ)')).ad, 'Makarna (haşlanmış)');
});
test('bilinmeyen malzeme uydurulmaz, benzeri söylenir', () => {
  assert.deepEqual(oku('30 g protein tozu'), [['?protein tozu', 30, 'g']]); const k = M.metniOku('50 g kaşar peyniri')[0]; assert.equal(k.kesin, false);
  assert.deepEqual(oku('1 ölçek protein tozu', [{ ad: 'Protein tozu', b: [400, 80, 8, 6], tane: 30 }]), [['Protein tozu', 1, 'adet']]); assert.deepEqual(M.metniOku('  , ve '), []); assert.equal(M.metniOku('200').length, 1);
});
test('toplam ve porsiyon', () => {
  const s = M.metniOku('2 yumurta 200 gram yulaf 200 ml süt').map((x) => M.satirKur(x.malzeme, x.miktar, x.birim)), t = M.topla(s); assert.deepEqual(s.map((x) => x.gram), [100, 200, 206]);
  assert.equal(t.kcal, Math.round(143 + 379 * 2 + 60 * 2.06)); assert.equal(M.topla(s, 2).kcal, Math.round((143 + 758 + 123.6) / 2)); assert.equal(M.tabakAdi(s), 'Yumurta, yulaf, süt');
});
test('her malzemenin değerleri tutarlı, takma adlar tek', () => {
  const g = new Map(); for (const m of M.MALZEME) { assert.ok(m.b.length === 4 && m.b.every((x) => x >= 0) && m.b[0] <= 900 && m.b[1] + m.b[2] + m.b[3] <= 101, m.ad); for (const t of m.tk) { assert.ok(!g.has(t), `${t}: ${m.ad} / ${g.get(t)}`); g.set(t, m.ad); assert.equal(M.adBul(t).m.ad, m.ad, t); assert.equal(M.sade(t), t); } }
});
test('dolap öğüne göre değişir; kullanılan öne, konan en öne geçer, gizlenen görünmez', () => {
  const ad = (d, o) => M.dolapIcerigi(d, o).map((x) => x.ad); assert.ok(ad([], 'kahvalti').includes('Yumurta') && !ad([], 'aksam').includes('Yumurta')); assert.equal(ad([], 'ogle').length, 9);
  let d = M.dolabaIsle([], [{ ad: 'Çilek', miktar: 100, birim: 'g' }], 'kahvalti'); assert.equal(ad(d, 'kahvalti')[0], 'Çilek'); assert.ok(!ad(d, 'aksam').includes('Çilek'));
  d = [...d, { ad: 'Kivi', miktar: 1, birim: 'adet', sabit: ['kahvalti'] }, { ad: 'Yumurta', gizli: ['kahvalti'] }]; assert.deepEqual(ad(d, 'kahvalti').slice(0, 2), ['Kivi', 'Çilek']); assert.ok(!ad(d, 'kahvalti').includes('Yumurta'));
});
