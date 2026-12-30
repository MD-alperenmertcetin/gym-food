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

test('yenen miktar dolaptaki dokunuşu büyütmez; miktarı yalnız kişi değiştirir', () => {
  const bul = (d) => M.dolapIcerigi(d, 'ara').find((x) => x.ad === 'Süzme yoğurt'); let d = []; assert.equal(bul(d).miktar, 150);
  for (let i = 0; i < 3; i++) d = M.dolabaIsle(d, [{ ad: 'Süzme yoğurt', miktar: 300, birim: 'g' }], 'ara'); assert.equal(bul(d).miktar, 150); assert.equal(d[0].n.ara, 3);
  assert.equal(bul([{ ad: 'Süzme yoğurt', miktar: 600, birim: 'g', n: { ara: 2 } }]).miktar, 150); // eski sürümde büyümüş kayıt kendiliğinden düzelir
  assert.equal(bul([{ ad: 'Süzme yoğurt', miktar: 180, birim: 'g', elle: true, n: {} }]).miktar, 180);
});
test('kişinin sırası geçerli; çıkarılan yenince geri gelmez', () => {
  const ad = (d, s) => M.dolapIcerigi(d, 'kahvalti', [], s).map((x) => x.ad), ilk = ad([]), s = M.tasi(ilk, 0, 3); assert.deepEqual(ad([], s), s); assert.equal(s[3], ilk[0]);
  const d = M.dolabaIsle([{ ad: 'Bal', n: {}, gizli: ['kahvalti'] }], [{ ad: 'Bal' }, { ad: 'Çilek' }], 'kahvalti'); assert.ok(!ad(d, s).includes('Bal')); assert.equal(ad(d, s).at(-1), 'Çilek');
});
test('kendi ürünü düzelince tarif ve dolap da düzelir, silinince tarifin sayıları kalır', () => {
  const k = { malzemeler: [{ ad: 'Toz', b: [400, 80, 8, 6], tane: 30 }], dolap: [{ ad: 'Toz', n: {}, sabit: ['ara'] }], dolapSira: { ara: ['Muz', 'Toz'] }, tarifler: [{ id: '1', ad: 'Shake', porsiyon: 1, malzeme: [{ ad: 'Toz', miktar: 2, birim: 'adet', gram: 60, b: [400, 80, 8, 6] }] }] };
  const y = M.urunDegistir(k, 'Toz', { ad: 'Whey', b: [380, 75, 9, 5], tane: 25 }); assert.deepEqual(y.dolapSira.ara, ['Muz', 'Whey']); assert.equal(y.dolap[0].ad, 'Whey'); assert.deepEqual(y.tarifler[0].malzeme[0], { ad: 'Whey', miktar: 2, birim: 'adet', gram: 50, b: [380, 75, 9, 5] });
  const z = M.urunDegistir(k, 'Toz', null); assert.deepEqual([z.malzemeler, z.dolap, z.dolapSira.ara], [[], [], ['Muz']]); assert.equal(z.tarifler[0].malzeme[0].gram, 60);
});
test('miktar: çevirme, adım, hazır tuşlar ve ölçekleme', () => {
  const y = M.malzemeBul('Yumurta'); assert.equal(M.cevir(y, 2, 'adet', 'g'), 100); assert.equal(M.cevir(y, 120, 'g', 'adet'), 2.5); assert.equal(M.adimi(1, 'adet', -1), 0.5); assert.equal(M.adimi(0.5, 'adet', 1), 1); assert.equal(M.adimi(2, 'adet', -1), 1); assert.equal(M.adimi(10, 'g', -1), 10); assert.equal(M.adimi(150, 'g', 1), 160);
  assert.equal(M.hazirMiktar(M.malzemeBul('Zeytinyağı'), 'g')[0], 5); assert.equal(M.hazirMiktar(M.malzemeBul('Tavuk göğsü (çiğ)'), 'g')[0], 50); assert.equal(M.olcekle([{ ad: 'Yumurta', miktar: 2, birim: 'adet', gram: 100, b: y.b }], 0.5)[0].gram, 50);
  assert.ok(M.MALZEME.every((m) => M.BOLUMLER.includes(m.bolum))); assert.equal(M.malzemeBul('Kuru incir').bolum, 'Yağ ve tatlı');
});
test('kişinin düzeni: bozuk ya da eksik kayıt varsayılana döner', async () => {
  const H = await import('../food/hesap.js'); assert.deepEqual(H.duzenOku(undefined), { menu: ['mutfak', 'oruc', 'kilo'], kartlar: H.KARTLAR, gizli: [], su: [200, 500] });
  const y = H.duzenOku({ menu: ['besin', 'besin', 'x', 'kilo'], kartlar: ['su'], gizli: ['ogunler', 'oruc'], su: [330, 9] }); assert.deepEqual(y.menu, ['besin', 'kilo']); assert.equal(y.kartlar[0], 'su'); assert.equal(y.kartlar.length, 6); assert.deepEqual(y.gizli, ['oruc']); assert.deepEqual(y.su, [200, 500]); assert.deepEqual(H.duzenOku({ menu: [] }).menu, []);
});
