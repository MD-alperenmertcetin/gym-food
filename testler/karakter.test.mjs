import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const K = await import('../ortak/karakter.js'), { SOZ } = await import('../gym/js/sozler.js'), F = await import('../food/sozler.js');
const hepsi = Object.keys(K.KARAKTERLER), secilen = hepsi.filter(K.gecerli), var_ = (u) => existsSync(fileURLToPath(u));

test('seçilebilen her köpeğin bütün pozları ve tema katmanları var', () => {
  for (const k of secilen) for (const p of K.POZLAR) for (const u of [K.gorsel(k, p), K.katman(k, p, 'ember'), K.katman(k, p, 'glacier')]) assert.ok(u === null || var_(u), `${k} ${p} ${u}`);
});
test('her köpek Gym’de ve Food’da her durumda konuşur', () => {
  const orn = { hedef: [3], rekor: ['Bench', '2,5'], bugun: ['Push'], dinlen: ['Pull'], molaArtti: ['2,5'], artir: ['2,5'], azalt: ['2,5'], cokFazla: ['20'], son: [13] }, yorum = { az: [2], ilerleme: ['Squat', '5'], cokArtti: [30, 50], eksikKas: ['Sırt'], seyrek: [2, 4], dusus: ['Bench'] };
  for (const k of hepsi) {
    for (const [a, s] of Object.entries(SOZ[k])) { if (a === 'yorum') { for (const [b, f] of Object.entries(s)) assert.match(f(...(yorum[b] ?? [])), /^(?!.*undefined).{8,}/, `${k} ${b}`); continue; } for (const m of [s].flat()) assert.match(typeof m === 'function' ? m(...orn[a]) : m, /^(?!.*undefined).{6,150}$/, `${k} ${a}`); }
    assert.deepEqual(Object.keys(SOZ[k]).sort(), Object.keys(SOZ.demir).sort()); assert.equal(SOZ[k].mola.length, 3);
    const f = F.sozler(k); assert.deepEqual(Object.keys(f).sort(), Object.keys(F.sozler(null)).sort()); assert.ok(f.istah.length === 2 && f.bitkin.length === 2);
  }
});
test('kimlik kaydından yalnız geçerli olan alınır', () => {
  assert.deepEqual(K.kimlikTemiz({ karakter: '<b>', takma: ' x ', baska: 1 }), {}); assert.deepEqual(K.kimlikTemiz({ karakter: 'pasa', takma: '  Alp  ' }), { karakter: 'pasa', takma: 'Alp' }); assert.deepEqual(K.kimlikTemiz(null), {}); assert.equal(K.kimlikTemiz({ karakter: '__proto__' }).karakter, undefined);
  assert.match(K.gorsel('tanınmayan', 'su'), /food\/gorsel\/k-su\.webp$/);
});
