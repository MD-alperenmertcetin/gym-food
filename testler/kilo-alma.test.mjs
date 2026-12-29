import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as H from '../food/hesap.js';
const p = (ek) => ({ ad: 'a', isim: 'b', cinsiyet: 'erkek', yas: 28, boy: 178, kilo: 70, hedefKilo: 76, hareket: 'orta', hiz: 0.25, ...ek });
test('kilo alırken kalori harcamanın üstünde, verirken altında, korurken eşit', () => {
  const al = H.hedefHesapla(p()), ver = H.hedefHesapla(p({ kilo: 84, hiz: 0.5 })), koru = H.hedefHesapla(p({ hedefKilo: 70 }));
  assert.ok(Math.abs(al.kcal - al.harcama - 275) <= 10, `${al.kcal - al.harcama}`); assert.ok(Math.abs(ver.kcal - ver.harcama + 550) <= 10); assert.equal(koru.kcal, koru.harcama); assert.equal(koru.hafta, null);
  assert.ok(al.hafta >= 24 && al.hafta <= 40, `${al.hafta}`); assert.equal(H.proteinHedefi(p({ hareket: 'az' })), 110);
});
test('amaç değişince eski hız yeni amaca uyar, aşırı hedef reddedilir', () => {
  assert.equal(H.uygunHiz(p({ hiz: 0.75 })), 0.25); assert.equal(H.uygunHiz(p({ kilo: 90, hiz: 0.4 })), 0.5); assert.equal(H.profilHatasi(p()), null); assert.equal(H.profilHatasi(p({ hedefKilo: 100 })).alan, 'hedefKilo'); assert.equal(H.profilHatasi(p({ kilo: 100, hedefKilo: 100 })), null);
});
test('kilo alma taşları artışla açılır, öneri doğru yöne gider', () => {
  const kilo = {}, kcal = {}, bugun = '2026-12-28'; for (let i = 21; i >= 1; i--) { const g = H.gunKaydir(bugun, -i); kcal[g] = 2700; if (i % 3 === 0) kilo[g] = 70; }
  const o = H.hedefOnerisi({ gunlukKcal: kcal, kilolar: kilo, profil: p(), hedefKcal: 2700, sonAyar: '2026-11-01', bugun }); assert.equal(o.durum, 'oneri'); assert.ok(o.yeni > 2700, JSON.stringify(o));
  const k = { '2026-11-01': 70, '2026-12-24': 71.4, '2026-12-26': 71.4, '2026-12-28': 71.4 }, t = H.kiloTaslari(k, 76); assert.equal(t.find(x => x.id === 'kg1').tamam, true); assert.equal(t.at(-1).tamam, false);
  assert.equal(H.kiloTaslari({ '2026-11-01': 70, '2026-12-26': 68, '2026-12-27': 68, '2026-12-28': 68 }, 76).some(x => x.tamam), false);
});
