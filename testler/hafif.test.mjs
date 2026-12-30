import test from 'node:test'; import assert from 'node:assert/strict';
const { davetKodu, davetGecerli } = await import('../ortak/suru-baglanti.js'), { temizDurum, temizSeans } = await import('../gym/js/temizle.js');
test('davet kodu mesajın içinden de okunur', () => {
  for (const m of ['ABCD-2345-EFGH-JKLM-NPQR', 'abcd2345efghjklmnpqr', 'Gel! Uygulama: https://x.io/a/ Davet kodu: ABCD-2345-EFGH-JKLM-NPQR Uygulamayı aç', 'Davet kodu: ABCD-2345-EFGH-JKLM-NPQR\nAna ekrandaki']) assert.equal(davetKodu(m), 'ABCD2345EFGHJKLMNPQR', m);
  assert.equal(davetKodu('Davet kodu: ABCD-2345\nAna ekran'), 'ABCD2345'); assert.ok(davetGecerli('ABCD2345')); assert.ok(!davetGecerli(davetKodu('merhaba nasılsın')));
});
test('hafif hafta yedekten geri gelir, bozuk değer atılır', () => {
  assert.deepEqual(temizDurum({ __meta_hafif: { bas: '2026-12-30', bitti: false, sus: 'x' } }).__meta_hafif, { bas: '2026-12-30', bitti: false }); assert.deepEqual(temizDurum({ __meta_hafif: { bas: '<b>' } }).__meta_hafif, {});
  const s = (hafif) => temizSeans({ id: 'a1', created_at: '2026-12-30T10:00:00Z', workout_data: { dayLabel: 'Push', exercises: [], hafif } }).workout_data.hafif; assert.equal(s(true), true); assert.equal(s(undefined), undefined);
});
