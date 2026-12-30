import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as S from '../ortak/sifre.js';
test('şifre ve kurtarma kodu aynı kasayı açar; yanlış şifre açmaz, giriş anahtarı kasayı ele vermez', async () => {
  const kasa = S.yeniKasa(), kod = S.yeniKod(), a = await S.sifreyleSar(kasa, 'mavi köpek koşar', 'ali'), k = await S.kodlaSar(kasa, kod, 'ali'); assert.match(kod, /^([2-9A-HJ-NP-Z]{5}-){3}[2-9A-HJ-NP-Z]{5}$/);
  const g = await S.sifreAnahtari('mavi köpek koşar', 'ali'); assert.equal(g.giris, a.giris); assert.equal(await g.kasa(a.sarili), kasa); assert.match(a.giris, /^[\w-]{43}$/); assert.ok(a.sarili.length >= 40 && a.sarili.length <= 200);
  assert.equal(await (await S.kodAnahtari(kod.toLowerCase().replaceAll('-', ' '), 'ali')).kasa(k.sarili), kasa); await assert.rejects((async () => (await S.sifreAnahtari('mavi köpek koşmaz', 'ali')).kasa(a.sarili))()); await assert.rejects(g.kasa(k.sarili));
  assert.notEqual((await S.sifreAnahtari('mavi köpek koşar', 'veli')).giris, a.giris);
});
test('yedek yalnız doğru kasayla açılır, içeriği görünmez, bozulan yedek reddedilir', async () => { const k = S.yeniKasa(), m = JSON.stringify({ kilo: 78, ad: 'Öğün ığüşçö 🐾' }).repeat(500), s = await S.yedekKilitle(k, m); assert.equal(await S.yedekAc(k, s), m); assert.ok(s.length < m.length / 4 && !atob(s).includes('kilo')); await assert.rejects(S.yedekAc(S.yeniKasa(), s)); const b = S.b64ten(s); b[40] ^= 1; await assert.rejects(S.yedekAc(k, S.b64(b))); assert.notEqual(await S.yedekKilitle(k, m), s); });
test('zayıf şifreler ve ad kuralları', () => { for (const z of ['kisa', '1234567890', 'aaaaaaaaaaaa', 'abababababab', 'qwertyuiop12', 'alperen12345']) assert.ok(S.sifreHatasi(z, 'alperen'), z); for (const i of ['mavi köpek koşar', 'Halter-Muz-42!']) assert.equal(S.sifreHatasi(i, 'alperen'), ''); assert.equal(S.adDuzelt(' IŞIK_Ömer '), 'isik_omer'); assert.ok(S.adGecerli('isik_omer') && !S.adGecerli('a b') && !S.adGecerli('ab')); });
