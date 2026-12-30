/* Sürünün sunucusuyla konuşan tek yer. Buradaki adres ve anahtar herkese açıktır; yetki, telefonda üretilen gizli
   üyelik anahtarındadır. Tablolar dışarıya kapalıdır, yalnız aşağıdaki yedi işlem çağrılabilir (Supabase projesi
   gym-food-suru, kurulumu "suru_kurulumu" adlı migration'da). Üye olmayan telefondan hiçbir istek çıkmaz. */
import * as H from '../food/hesap.js';
import { foodOku, gymOku } from './kopru.js';
import { bildigim, doluMu, gunOzetleri, kendiniKoy, zincirHesapla } from './suru-hesap.js';
const ADRES = 'https://vqyzirewhffayukgsksa.supabase.co/rest/v1/rpc/', ACIK = 'sb_publishable_KShSVPcmABIW8oK-YLUMJQ_t0XCQbNG';
export const SURU = 'gym-food-suru';
const oku = () => { try { const x = JSON.parse(localStorage.getItem(SURU)); return x && typeof x.anahtar === 'string' ? x : null; } catch { return null; } };
const yaz = (x) => { try { localStorage.setItem(SURU, JSON.stringify(x)); return true; } catch (e) { console.error(e); return false; } };
export const uyelik = oku;
const SOZ = { KOD_YOK: 'Bu kodla bir sürü bulamadım. Kodu yeniden kontrol et.', TAKMA_DOLU: 'Sürüde bu adı kullanan biri var, başka bir ad seç.', SURU_DOLU: 'Bu sürü dolu, en çok 12 kişi olabilir.', DOLU: 'Şu an yeni sürü açılamıyor.', GUN: 'Telefonunun tarihi yanlış görünüyor. Ayarlardan düzelt.', KURUCU_DEGIL: 'Bunu yalnız sürüyü kuran yapabilir.', UYE_YOK: 'Bu sürüde artık değilsin.' };

async function cagir(ad, govde, keepalive = false) {
  const kes = new AbortController(), z = setTimeout(() => kes.abort(), 12000); let r;
  try { r = await fetch(ADRES + ad, { method: 'POST', headers: { apikey: ACIK, 'content-type': 'application/json' }, body: JSON.stringify(govde), signal: kes.signal, keepalive, credentials: 'omit', referrerPolicy: 'no-referrer' }); }
  catch { throw Object.assign(new Error('Sürüye ulaşamadım. İnternetini kontrol et.'), { kod: 'AG' }); } finally { clearTimeout(z); }
  const m = await r.text(); let j = null; try { j = m ? JSON.parse(m) : null; } catch { /* gövde yoksa sorun değil */ }
  if (!r.ok) throw Object.assign(new Error(SOZ[j?.message] ?? 'Sürü şu an cevap vermiyor. Biraz sonra yeniden dene.'), { kod: j?.message ?? String(r.status) });
  return j;
}
const benim = (u) => bildigim(gunOzetleri({ food: foodOku(), gecmis: gymOku().gecmis, bugun: H.gunAnahtari() }), u.gonderilen);
const yeniAnahtar = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

export async function suruKur({ ad, takma, avatar }) { const anahtar = yeniAnahtar(); await cagir('suru_kur', { p_ad: ad, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); yaz({ anahtar }); return suruGetir(); }
export async function suruKatil({ kod, takma, avatar }) { const anahtar = yeniAnahtar(); await cagir('suru_katil', { p_kod: kod, p_takma: takma, p_avatar: avatar, p_anahtar: anahtar, p_gun: H.gunAnahtari() }); yaz({ anahtar }); return suruGetir(); }
// Değişen bir şey varsa gönderir. Sayfa kapanırken de çağrıldığı için sessizdir.
export async function suruGonder(kapaniyor = false) {
  const u = oku(); if (!u) return; const g = benim(u), iz = JSON.stringify(g); if (u.iz === iz || !g.length) return;
  await cagir('suru_gonder', { p_anahtar: u.anahtar, p_gunler: g }, kapaniyor); const y = oku(); if (y?.anahtar === u.anahtar) yaz({ ...y, iz, gonderilen: g.filter(doluMu).map((x) => x.gun) });
}
export async function suruGetir() {
  const u = oku(); if (!u) return null;
  try { await suruGonder(); const veri = await cagir('suru_getir', { p_anahtar: u.anahtar }), y = oku(); if (y?.anahtar === u.anahtar) yaz({ ...y, veri, an: Date.now() }); return suruHali(); }
  catch (e) { if (e.kod === 'UYE_YOK') localStorage.removeItem(SURU); throw e; }
}
export async function suruGuncelle(takma, avatar) { await cagir('suru_guncelle', { p_anahtar: oku().anahtar, p_takma: takma, p_avatar: avatar }); return suruGetir(); }
export async function suruCikar(id) { await cagir('suru_cikar', { p_anahtar: oku().anahtar, p_uye: id }); return suruGetir(); }
export async function suruAyril() { try { await cagir('suru_ayril', { p_anahtar: oku().anahtar }); } catch (e) { if (e.kod !== 'UYE_YOK') throw e; } localStorage.removeItem(SURU); }

// Son bilinen durum, kendi telefonumdaki günlerle birlikte. Üye değilse null
export function suruHali() {
  const u = oku(); if (!u?.veri?.uyeler?.length) return null; const veri = kendiniKoy(u.veri, benim(u)), z = zincirHesapla(veri.uyeler, H.gunAnahtari());
  return { ...veri, ...z, an: u.an, benTamam: z.tamam.some((x) => x.id === veri.ben) };
}
/* Üç sayfada da açılışta ve uygulama arkaya alınırken günler gönderilir */
export function suruEsitle(degisti = () => {}) {
  if (!oku()) return; const sessiz = (e) => { if (e.kod !== 'AG') console.error(e.message); };
  const getir = () => suruGetir().then(degisti, (e) => { sessiz(e); if (e.kod === 'UYE_YOK') degisti(null); }); let son = Date.now(); getir();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') suruGonder(true).catch(sessiz); else if (Date.now() - son > 60000) { son = Date.now(); getir(); } });
}
