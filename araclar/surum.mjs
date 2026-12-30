// Yayınlamadan önce çalıştır: node araclar/surum.mjs
// Dosya listesini ve sürümü sw.js'e yazar. Sürüm içerikten hesaplanır, dosya değişmediyse aynı kalır.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const KLASORLER = ['ana', 'food', 'gym', 'ortak', 'suru'];
const gez = (d) => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.name.startsWith('.') ? [] : x.isDirectory() ? gez(join(d, x.name)) : [join(d, x.name)]));
const dosyalar = [join(kok, 'index.html'), join(kok, 'manifest.webmanifest'), ...KLASORLER.flatMap((k) => gez(join(kok, k)))].filter((f) => !f.endsWith('.txt')).sort();
const kaynak = readFileSync(join(kok, 'araclar/sw-kaynak.js'), 'utf8'), ozet = createHash('sha256').update(kaynak);
for (const f of dosyalar) ozet.update(relative(kok, f)).update(readFileSync(f));
const surum = ozet.digest('hex').slice(0, 10), // Yeni cinslerin görselleri baştan inmez (selam pozu dışında): seçilen köpeğinki ortak/karakter.js ile, ötekiler görüldükçe saklanır
  SONRA = /^gym\/gorsel\/(?!demir|boncuk)[a-z]+-(?!selam\.webp)/, liste = ['./', 'food/', 'gym/', 'suru/', ...dosyalar.map((f) => relative(kok, f)).filter((f) => !SONRA.test(f))];
writeFileSync(join(kok, 'sw.js'), kaynak.replace('__SURUM__', surum).replace('__DOSYALAR__', JSON.stringify(liste, null, 1)));
console.log(`sw.js yazıldı: sürüm ${surum}, ${liste.length} dosya`);
