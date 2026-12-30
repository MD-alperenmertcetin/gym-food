/* Hesabın şifrelemesi. Şifre ve kurtarma kodu telefondan çıkmaz.
   - Şifre PBKDF2 ile ağırlaştırılır, sonuçtan HKDF ile iki ayrı anahtar çıkar: giriş (sunucuya gider) ve sargı (kasayı açar, gitmez).
     Birinden öbürü bulunamaz. Kurtarma kodu zaten 100 bit rastgele olduğu için ağırlaştırılmaz.
   - Kayıtlar rastgele bir kasa anahtarıyla şifrelenir. Kasa anahtarı iki kez sarılır: şifreyle ve kurtarma koduyla.
     Şifre değişince yalnız sargı yenilenir, eski yedekler açılmaya devam eder. */
const TUR = 600000, yaz = new TextEncoder(), oku = new TextDecoder(), rastgele = (n) => crypto.getRandomValues(new Uint8Array(n));
export const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
export const b64ten = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const url64 = (b) => b64(b).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''), urlden = (s) => b64ten(s.replaceAll('-', '+').replaceAll('_', '/'));
export const adDuzelt = (ad) => String(ad).trim().toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const adGecerli = (ad) => /^[a-z0-9_]{3,20}$/.test(ad);
export function sifreHatasi(s, ad = '') {
  if (s.length < 10) return 'Şifren en az 10 karakter olsun.'; const k = s.toLocaleLowerCase('tr');
  if (new Set(k).size < 5 || /^(0?123456789\d*|qwertyuiop.*|(.{1,4})\2+)$/.test(k) || (ad && k.replace(/[\d\W_]/g, '') === ad.replace(/[\d_]/g, ''))) return 'Bu şifre kolay tahmin edilir. Birkaç kelimeyi yan yana yaz, hem uzun hem akılda kalır.';
  return '';
}
async function turet(gizli, ad, amac) {
  const tuz = await crypto.subtle.digest('SHA-256', yaz.encode(`gym-food/v1/${amac}/${ad}`)); let ham = yaz.encode(gizli.normalize('NFC'));
  if (amac === 'sifre') ham = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: TUR }, await crypto.subtle.importKey('raw', ham, 'PBKDF2', false, ['deriveBits']), 256);
  const k = await crypto.subtle.importKey('raw', ham, 'HKDF', false, ['deriveBits']), cikar = async (ne) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: tuz, info: yaz.encode(ne) }, k, 256));
  return { giris: url64(await cikar('giris')), sargi: await cikar('sargi') };
}
const aes = (h) => crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function kilitle(anahtar, veri, amac) { const iv = rastgele(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: yaz.encode(amac) }, await aes(anahtar), veri)), s = new Uint8Array(12 + c.length); s.set(iv); s.set(c, 12); return s; }
const ac = async (anahtar, s, amac) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.subarray(0, 12), additionalData: yaz.encode(amac) }, await aes(anahtar), s.subarray(12)));

// Okunurken karışan harfler yok; 20 harf 100 bit eder
const HARF = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const yeniKod = () => [...rastgele(20)].map((b) => HARF[b % 32]).join('').replace(/(.{5})(?=.)/g, '$1-');
export const kodDuzelt = (k) => String(k).toUpperCase().replace(/[^0-9A-Z]/g, '');
/* Sürü mesajları: davet kodunun son 12 harfi (sır) sunucuya hiç gitmez. Mesaj anahtarı ondan türetilir, sunucu yalnız şifreli yazıyı görür. */
export const yeniSir = () => [...rastgele(12)].map((b) => HARF[b % 32]).join('');
const mesajAnahtarlari = new Map();
const mesajAnahtari = (sir) => { if (!mesajAnahtarlari.has(sir)) mesajAnahtarlari.set(sir, turet(sir, 'mesaj', 'sifre').then((t) => t.sargi)); return mesajAnahtarlari.get(sir); };
export const mesajKilitle = async (sir, metin) => `s1:${url64(await kilitle(await mesajAnahtari(sir), yaz.encode(metin), 'suru-mesaj'))}`;
export async function mesajAc(sir, s) { try { return oku.decode(await ac(await mesajAnahtari(sir), urlden(String(s).slice(3)), 'suru-mesaj')); } catch { return null; } } // sır yanlışsa null
export const yeniKasa = () => url64(rastgele(32));
export async function sifreyleSar(kasa, sifre, ad) { const t = await turet(sifre, ad, 'sifre'); return { giris: t.giris, sarili: url64(await kilitle(t.sargi, urlden(kasa), 'kasa-sifre')) }; }
export async function kodlaSar(kasa, kod, ad) { const t = await turet(kodDuzelt(kod), ad, 'kurtarma'); return { giris: t.giris, sarili: url64(await kilitle(t.sargi, urlden(kasa), 'kasa-kurtarma')) }; }
export async function sifreAnahtari(sifre, ad) { const t = await turet(sifre, ad, 'sifre'); return { giris: t.giris, kasa: async (s) => url64(await ac(t.sargi, urlden(s), 'kasa-sifre')) }; }
export async function kodAnahtari(kod, ad) { const t = await turet(kodDuzelt(kod), ad, 'kurtarma'); return { giris: t.giris, kasa: async (s) => url64(await ac(t.sargi, urlden(s), 'kasa-kurtarma')) }; }

const akis = async (b, a) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(a)).arrayBuffer());
export async function yedekKilitle(kasa, metin) { // ilk bayt: 1 sıkıştırılmış, 0 düz (eski iPhone'larda sıkıştırma yok)
  let b = yaz.encode(metin), z = 0; if (globalThis.CompressionStream) { b = await akis(b, new CompressionStream('gzip')); z = 1; }
  const p = new Uint8Array(b.length + 1); p[0] = z; p.set(b, 1); return b64(await kilitle(urlden(kasa), p, 'yedek'));
}
export async function yedekAc(kasa, s) {
  const p = await ac(urlden(kasa), b64ten(s), 'yedek'), b = p.subarray(1); if (!p[0]) return oku.decode(b);
  if (!globalThis.DecompressionStream) throw new Error('Bu yedeği açmak için telefonunun yazılımını güncelle.'); return oku.decode(await akis(b, new DecompressionStream('gzip')));
}
export const iz = async (m) => url64(new Uint8Array(await crypto.subtle.digest('SHA-256', yaz.encode(m)))).slice(0, 22);
