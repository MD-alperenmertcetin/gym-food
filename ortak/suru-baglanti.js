/* Sürülerin sunucuyla konuşan kısmı. Bir kişi birkaç sürüde olabilir; her üyeliğin telefonda üretilen ayrı bir gizli
   anahtarı vardır. Telefonda duran: { liste: [{ anahtar, veri, an, iz, gonderilen }], secili }. */
import * as H from '../food/hesap.js';
import { foodOku, gymOku } from './kopru.js';
import { cagir } from './sunucu.js';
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
export function anahtarlariEkle(l) { const x = oku(), var_ = new Set(x.liste.map((u) => u.anahtar)); yaz({ ...x, liste: [...x.liste, ...l.filter((a) => !var_.has(a)).map((anahtar) => ({ anahtar }))] }); } // yedekten dönünce

const benim = (u) => bildigim(gunOzetleri({ food: foodOku(), gecmis: gymOku().gecmis, bugun: H.gunAnahtari() }), u.gonderilen);
const yeniAnahtar = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const yeniUye = (anahtar) => { const x = oku(); yaz({ liste: [...x.liste, { anahtar }], secili: anahtar }); return getir(anahtar); };
const sinir = () => { if (oku().liste.length >= EN_COK_SURU) throw Object.assign(new Error(`En çok ${EN_COK_SURU} sürüde olabilirsin.`), { kod: 'COK' }); };
export async function suruKur({ ad, takma, avatar }) { sinir(); const anahtar = yeniAnahtar(); await cagir('suru_kur', { p_ad: ad, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); return yeniUye(anahtar); }
export async function suruKatil({ kod, takma, avatar }) {
  sinir(); if (oku().liste.some((u) => u.veri?.kod === kod)) throw Object.assign(new Error('Bu sürüdesin zaten.'), { kod: 'ZATEN' });
  const anahtar = yeniAnahtar(); await cagir('suru_katil', { p_kod: kod, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); return yeniUye(anahtar);
}
// Değişen bir şey varsa gönderir. Sayfa kapanırken de çağrıldığı için sessizdir.
async function gonder(u, kapaniyor = false) {
  const g = benim(u), iz = JSON.stringify(g); if (u.iz === iz || !g.length) return;
  await cagir('suru_gonder', { p_anahtar: u.anahtar, p_gunler: g }, { keepalive: kapaniyor }); guncelle(u.anahtar, { iz, gonderilen: g.filter(doluMu).map((x) => x.gun) });
}
async function getir(anahtar) {
  const u = oku().liste.find((x) => x.anahtar === anahtar); if (!u) return null;
  try { await gonder(u); guncelle(anahtar, { veri: await cagir('suru_getir', { p_anahtar: anahtar }), an: Date.now() }); return suruHali(anahtar); }
  catch (e) { if (e.kod === 'UYE_YOK') sil(anahtar); throw e; }
}
export async function suruGuncelle(takma, avatar) { const { anahtar } = seciliUye(); await cagir('suru_guncelle', { p_anahtar: anahtar, p_takma: takma, p_avatar: avatar }); return getir(anahtar); }
export async function suruCikar(id) { const { anahtar } = seciliUye(); await cagir('suru_cikar', { p_anahtar: anahtar, p_uye: id }); return getir(anahtar); }
export async function suruAyril() { const { anahtar } = seciliUye(); try { await cagir('suru_ayril', { p_anahtar: anahtar }); } catch (e) { if (e.kod !== 'UYE_YOK') throw e; } sil(anahtar); }

// Son bilinen durum, kendi telefonumdaki günlerle birlikte. Henüz bilgi gelmediyse null
function hal(u) {
  if (!u?.veri?.uyeler?.length) return null; const veri = kendiniKoy(u.veri, benim(u)), z = zincirHesapla(veri.uyeler, H.gunAnahtari());
  return { ...veri, ...z, anahtar: u.anahtar, an: u.an, benTamam: z.tamam.some((x) => x.id === veri.ben) };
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
