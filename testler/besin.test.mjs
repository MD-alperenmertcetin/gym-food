import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as H from '../food/hesap.js';
const o = (gun, ek = {}) => ({ id: `${gun}${ek.ogun ?? 'ogle'}${ek.ad ?? ''}`, gun, zaman: 1, ad: 'Yemek', kcal: 800, protein: 50, karb: 80, yag: 30, ogun: 'ogle', saat: '13:00', yer: 'ev', ...ek });
const hedef = () => ({ kcal: 2000, protein: 120, karb: 200, yag: 60 }), aralik = { bas: '2026-12-01', bit: '2026-12-31', bugun: '2026-12-28' };
test('makro ortalamasına yalnız bitmiş, iki öğünü yazılmış ve gramları belli günler girer', () => {
  const l = [o('2026-12-20'), o('2026-12-20', { ogun: 'aksam', protein: 70, saat: '19:00' }), o('2026-12-21'), o('2026-12-22'), o('2026-12-22', { ogun: 'aksam', saat: '19:00', protein: null, karb: null, yag: null }), o('2026-12-28'), o('2026-12-28', { ogun: 'aksam', saat: '19:00' })];
  const g = H.makroGunleri({ ogunler: l, hedef, ...aralik }), m = H.makroOrt(g); assert.deepEqual(g.map(x => [x.gun.slice(-2), x.sayilir]), [['20', true], ['21', false], ['22', false], ['28', false]]); assert.deepEqual([m.n, m.protein, m.karb, m.yag, m.eksik, m.hedef.protein], [1, 120, 160, 60, 1, 120]); assert.equal(H.makroOrt([]).n, 0);
});
test('harcama yalnız sipariş ve dışarıyı sayar, tutarı yazılmayanı ortalamaya katmaz', () => {
  const l = [o('2026-12-03', { yer: 'siparis', tutar: 300, ad: 'Pizza' }), o('2026-12-09', { yer: 'disarida', tutar: 500 }), o('2026-12-10', { yer: 'siparis', tutar: null }), o('2026-12-11', { tutar: 900 }), o('2026-11-30', { yer: 'siparis', tutar: 100 }), o('2026-12-15', { yer: 'siparis', tutar: 340, ad: 'pizza' })], h = H.harcamaOzeti(l, '2026-12-01', '2026-12-31');
  assert.deepEqual([h.adet, h.toplam, h.eksik, h.ort], [4, 1140, 1, 380]); assert.deepEqual(H.enCokHarcanan(h.liste)[0], { ad: 'pizza', n: 2, toplam: 640 });
});
test('sipariş ve ev günlerinin kalorisi en az üçer günle karşılaştırılır', () => {
  const g = (n, yer, kcal) => [o(`2026-12-${n}`, { kcal }), o(`2026-12-${n}`, { ogun: 'aksam', saat: '20:00', yer, kcal })], l = ['10', '11', '12'].flatMap(n => g(n, 'siparis', 1200)); assert.equal(H.yerKalorisi(l, '2026-12-01', '2026-12-31', '2026-12-28'), null);
  const y = H.yerKalorisi([...l, ...['13', '14', '15'].flatMap(n => g(n, 'ev', 700))], '2026-12-01', '2026-12-31', '2026-12-28'); assert.deepEqual([y.dis, y.ev, y.disGun, y.evGun], [2400, 1400, 3, 3]);
});
test('Gemini cevabından tutar okunur; eski beşli biçim ve 0 tutar da çalışır', () => {
  const s = H.cevabiOku('...\nKAYIT: Tavuk dürüm | 720 kcal | 38 g protein | 70 g karbonhidrat | 30 g yağ | 245 TL'); assert.deepEqual([s.ad, s.kcal, s.protein, s.karb, s.yag, s.tutar], ['Tavuk dürüm', 720, 38, 70, 30, 245]);
  assert.equal(H.cevabiOku('KAYIT: Yulaf | 400 | 15 | 60 | 9 | 0').tutar, undefined); assert.equal(H.cevabiOku('KAYIT: Yulaf | 400 | 15 | 60 | 9').yag, 9); assert.equal(H.cevabiOku('KAYIT: Menü | 1.100 kcal | 40 g | 120 g | 45 g | 1.250 TL').tutar, 1250);
});
test('kuruşlu ve binlik ayraçlı tutar okunur', () => { assert.deepEqual(['1.234,50', '284,90', '1.250', '12.345.678,9', '1.2.3'].map(H.sayi), [1234.5, 284.9, 1250, 12345678.9, NaN]); });
