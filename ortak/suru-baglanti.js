/* Sürülerin sunucuyla konuşan kısmı. Bir kişi birkaç sürüde olabilir; her üyeliğin telefonda üretilen ayrı bir gizli
   anahtarı vardır. Telefonda duran: { liste: [{ anahtar, sir, veri, an, iz, gonderilen }], secili }.
   sir: davet kodunun sunucuya gitmeyen son 12 harfi, mesajları açar. Sürüyü kuranın telefonunda üretilir. */
import * as H from '../food/hesap.js';
import { foodOku, gymOku } from './kopru.js';
import { cagir } from './sunucu.js';
import { mesajAc, mesajKilitle, yeniSir } from './sifre.js';
import { kimlik } from './karakter.js';
import { bildigim, doluMu, gunOzetleri, kendiniKoy, zincirHesapla } from './suru-hesap.js';
const SURU = 'gym-food-suru'; export const EN_COK_SURU = 5;
const gecerli = (x) => x && typeof x.anahtar === 'string';
function oku() { // tek sürülük eski kayıt da okunur
  try { const x = JSON.parse(localStorage.getItem(SURU)); if (gecerli(x)) return { liste: [x], secili: x.anahtar }; if (Array.isArray(x?.liste)) return { liste: x.liste.filter(gecerli), secili: x.secili }; } catch { /* bozuksa üyelik yok sayılır */ }
  return { liste: [], secili: null };
}
function yaz(x) { try { if (x.liste.length) localStorage.setItem(SURU, JSON.stringify(x)); else localStorage.removeItem(SURU); } catch (e) { console.error(e); } }
const guncelle = (anahtar, ek) => { const x = oku(); yaz({ ...x, liste: x.liste.map((u) => (u.anahtar === anahtar ? { ...u, ...ek } : u)) }); }; // bu arada çıkıldıysa geri eklemez
const sil = (anahtar) => { const x = oku(); yaz({ ...x, liste: x.liste.filter((u) => u.anahtar !== anahtar) }); };
const seciliUye = () => { const x = oku(); return x.liste.find((u) => u.anahtar === x.secili) ?? x.liste[0] ?? null; };
export const uyelikler = () => oku().liste;
export const suruSec = (anahtar) => yaz({ ...oku(), secili: anahtar });
export function anahtarlariEkle(l) { const x = oku(), gelen = new Map(l.map((u) => [u.anahtar, u.sir])), var_ = new Set(x.liste.map((u) => u.anahtar)); yaz({ ...x, liste: [...x.liste.map((u) => ({ ...u, sir: u.sir ?? gelen.get(u.anahtar) })), ...l.filter((u) => !var_.has(u.anahtar))] }); } // yedekten dönünce

const REKOR = 'gym-food-suru-rekor'; export const rekorAdiAcik = () => localStorage.getItem(REKOR) === '1', rekorAdiYaz = (x) => localStorage.setItem(REKOR, x ? '1' : '0');
const benim = (u) => bildigim(gunOzetleri({ food: foodOku(), gecmis: gymOku().gecmis, bugun: H.gunAnahtari(), rekorAdi: rekorAdiAcik() }), u.gonderilen);
// Mesajın tamamı yapıştırılsa da içindeki kodu bulur
export const davetKodu = (metin) => (String(metin).match(/kodu?:\s*((?:[0-9a-z]{4}[-–]?){2,5})/i)?.[1] ?? String(metin)).replace(/[^0-9a-z]/gi, '').toUpperCase(), davetGecerli = (kod) => [8, 20].includes(kod.length);
const yeniAnahtar = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const yeniUye = (anahtar, sir) => { const x = oku(); yaz({ liste: [...x.liste, { anahtar, sir }], secili: anahtar }); return getir(anahtar); };
const sinir = () => { if (oku().liste.length >= EN_COK_SURU) throw Object.assign(new Error(`En çok ${EN_COK_SURU} sürüde olabilirsin.`), { kod: 'COK' }); };
export async function suruKur({ ad, takma, avatar }) { sinir(); const anahtar = yeniAnahtar(); await cagir('suru_kur', { p_ad: ad, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); return yeniUye(anahtar, yeniSir()); }
export async function suruKatil({ kod: tam, takma, avatar }) { // tam: 8 harf sürü kodu + 12 harf sır; eski davetlerde sır yoktur
  const kod = tam.slice(0, 8), sir = tam.length === 20 ? tam.slice(8) : undefined;
  sinir(); if (oku().liste.some((u) => u.veri?.kod === kod)) throw Object.assign(new Error('Bu sürüdesin zaten.'), { kod: 'ZATEN' });
  const anahtar = yeniAnahtar(); await cagir('suru_katil', { p_kod: kod, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); return yeniUye(anahtar, sir);
}
export async function kodYenile() { const { anahtar } = seciliUye(); await cagir('suru_kod_yenile', { p_anahtar: anahtar }); return getir(anahtar); }
export function sirGir(tam) { const u = seciliUye(); if (tam.length !== 20 || tam.slice(0, 8) !== u.veri?.kod) return false; guncelle(u.anahtar, { sir: tam.slice(8) }); return true; }
// Değişen bir şey varsa gönderir. Sayfa kapanırken de çağrıldığı için sessizdir.
async function gonder(u, kapaniyor = false) {
  const g = benim(u), iz = JSON.stringify(g); if (u.iz === iz || !g.length) return;
  await cagir('suru_gonder', { p_anahtar: u.anahtar, p_gunler: g }, { keepalive: kapaniyor }); guncelle(u.anahtar, { iz, gonderilen: g.filter(doluMu).map((x) => x.gun) });
}
async function getir(anahtar) {
  const u = oku().liste.find((x) => x.anahtar === anahtar); if (!u) return null;
  try {
    await gonder(u); const veri = await cagir('suru_getir', { p_anahtar: anahtar }), ben = veri.uyeler.find((x) => x.id === veri.ben), k = kimlik().karakter;
    if (ben && k && ben.avatar !== k) { await cagir('suru_guncelle', { p_anahtar: anahtar, p_takma: ben.takma, p_avatar: k }); ben.avatar = k; } // köpek her yerde aynı
    guncelle(anahtar, { veri, an: Date.now() }); const y = oku().liste.find((x) => x.anahtar === anahtar); if (y && !y.sir && y.veri.uyeler.find((x) => x.id === y.veri.ben)?.kurucu) guncelle(anahtar, { sir: yeniSir() }); return suruHali(anahtar); } // eski sürülerde sırrı kurucu üretir
  catch (e) { if (e.kod === 'UYE_YOK') sil(anahtar); throw e; }
}
export const suruYenile = () => { const u = seciliUye(); return u ? getir(u.anahtar) : null; };
export async function suruGuncelle(takma, avatar) { const { anahtar } = seciliUye(); await cagir('suru_guncelle', { p_anahtar: anahtar, p_takma: takma, p_avatar: avatar }); return getir(anahtar); }
export async function suruCikar(id) { const { anahtar } = seciliUye(); await cagir('suru_cikar', { p_anahtar: anahtar, p_uye: id }); return getir(anahtar); }
export async function suruAyril() { const { anahtar } = seciliUye(); try { await cagir('suru_ayril', { p_anahtar: anahtar }); } catch (e) { if (e.kod !== 'UYE_YOK') throw e; } sil(anahtar); }

// Akış, dürtme ve lig: hep seçili sürü için
const sec = (ad, ek = {}, s) => cagir(ad, { p_anahtar: seciliUye().anahtar, ...ek }, s);
export async function suruAkis(once = null) { const { anahtar, sir } = seciliUye(), l = await cagir('suru_akis', { p_anahtar: anahtar, p_once: once }); if (!once && l.length) guncelle(anahtar, { gorulen: l[0].id });
  return Promise.all(l.map(async (o) => (o.tur === 'mesaj' ? { ...o, metin: sir ? await mesajAc(sir, o.metin) : null } : o))); }
export const suruYaz = async (metin) => sec('suru_yaz', { p_metin: await mesajKilitle(seciliUye().sir, metin) });
export const suruMesajSil = (id) => sec('suru_mesaj_sil', { p_id: id }), suruTepki = (id, tur) => sec('suru_tepki', { p_id: id, p_tur: tur });
export const suruDurt = (uye) => sec('suru_durt', { p_uye: uye }), ligOku = () => sec('suru_lig'), ligAyar = (katil) => sec('suru_lig_ayar', { p_katil: katil });

// Son bilinen durum, kendi telefonumdaki günlerle birlikte. Henüz bilgi gelmediyse null
function hal(u) {
  if (!u?.veri?.uyeler?.length) return null; const veri = kendiniKoy(u.veri, benim(u)), z = zincirHesapla(veri.uyeler, H.gunAnahtari());
  return { ...veri, ...z, anahtar: u.anahtar, sir: u.sir, davet: veri.kod + (u.sir ?? ''), an: u.an, yeni: (veri.akislar ?? []).filter((id) => id > (u.gorulen ?? 0)).length, benTamam: z.tamam.some((x) => x.id === veri.ben) };
}
export const suruHali = (anahtar) => hal(anahtar ? oku().liste.find((u) => u.anahtar === anahtar) : seciliUye());
export const suruHalleri = () => oku().liste.map(hal).filter(Boolean);
/* Her sayfada açılışta ve uygulama arkaya alınırken günler bütün sürülere gönderilir.
   degisti: çıkarıldığım sürülerin adları (yoksa boş dizi) ile çağrılır. */
export function suruEsitle(degisti = () => {}) {
  if (!oku().liste.length) return; const sessiz = (e) => { if (e.kod !== 'AG' && e.kod !== 'UYE_YOK') console.error(e.message); };
  const hepsi = async () => { const cikan = []; await Promise.all(oku().liste.map((u) => getir(u.anahtar).catch((e) => { sessiz(e); if (e.kod === 'UYE_YOK') cikan.push(u.veri?.ad ?? 'Bir sürü'); }))); degisti(cikan); }; let son = Date.now(); hepsi();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') oku().liste.forEach((u) => gonder(u, true).catch(sessiz)); else if (Date.now() - son > 60000) { son = Date.now(); hepsi(); } });
}
