/* Sürü bildirimleri (Web Push). iPhone yalnız ana ekrana eklenmiş uygulamada izin verir (iOS 16.4 ve sonrası).
   Abonelik cihazındır: sunucuda bildirim adresi ve tercihler durur, sürüden çıkınca bağı silinir. */
import { cagir } from './sunucu.js';
import { uyelikler } from './suru-baglanti.js';
const YER = 'gym-food-bildirim';
export const TERCIH = { durt: 'Biri beni dürtünce', aksam: 'Akşam 20.30’da günüm eksikse', mesaj: 'Sürüde mesaj yazılınca', antrenman: 'Biri antrenmanını bitirince' };
const ILK = { durt: true, aksam: true, mesaj: true, antrenman: false };
const oku = () => { try { return JSON.parse(localStorage.getItem(YER)) || {}; } catch { return {}; } }, yaz = (x) => { try { localStorage.setItem(YER, JSON.stringify(x)); } catch { /* yer yoksa tercih hatırlanmaz */ } };
export const tercihler = () => ({ ...ILK, ...oku().tercih });
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent), simgeden = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// 'acik' | 'kapali' | 'yasak' (telefon ayarından kapatılmış) | 'simge' (önce ana ekrana eklenmeli) | 'yok' (bu tarayıcı desteklemiyor)
export function bildirimHali() {
  if (iPhone && !simgeden()) return 'simge'; if (!('Notification' in window) || !('PushManager' in window) || !navigator.serviceWorker) return 'yok';
  return Notification.permission === 'denied' ? 'yasak' : Notification.permission === 'granted' && oku().acik ? 'acik' : 'kapali';
}
let anahtar = null; export const hazirlan = async () => (anahtar ??= await cagir('bildirim_anahtari', {}).catch(() => null)); // izin penceresi dokunuştan hemen sonra açılmalı, anahtar önceden alınır
const coz = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const enCok = (ms, is) => Promise.race([is, new Promise((_, r) => setTimeout(() => r(new Error('Telefonunun bildirim servisi cevap vermedi. Biraz sonra yeniden dene.')), ms))]);
async function kaydet(abone, tercih) { const j = abone.toJSON(), k = uyelikler().map((u) => u.anahtar); await cagir('bildirim_ac', { p_anahtarlar: k, p_uc: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_tercih: tercih }); yaz({ acik: true, tercih, an: Date.now(), iz: k.join() }); return j.endpoint; }
export async function bildirimAc(tercih = tercihler()) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('İzin verilmedi. İstersen telefonunun ayarlarından açabilirsin.');
  const k = await hazirlan(); if (!k) throw new Error('Sunucuya ulaşamadım. İnternetini kontrol et.');
  const abone = await enCok(20000, (async () => { const kayit = await navigator.serviceWorker.ready; return await kayit.pushManager.getSubscription() ?? kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: coz(k) }); })());
  const uc = await kaydet(abone, tercih); await cagir('bildirim_dene', { p_anahtar: uyelikler()[0].anahtar, p_uc: uc });
}
const abonelik = () => enCok(8000, navigator.serviceWorker.ready.then((k) => k.pushManager.getSubscription()));
export async function tercihYaz(tercih) { const a = await abonelik(); if (!a) throw new Error('Bildirim kapanmış, yeniden aç.'); await kaydet(a, tercih); }
export async function bildirimKapat() { const a = await abonelik(); if (a) { await cagir('bildirim_kapat', { p_uc: a.endpoint }); await a.unsubscribe(); } yaz({ ...oku(), acik: false }); }
// Açılışta: sürüler değiştiyse ya da bir hafta geçtiyse aboneliği tazeler; telefon aboneliği sildiyse kapalı gösterir
export async function bildirimEsitle() {
  const o = oku(); if (!o.acik || bildirimHali() !== 'acik' || !uyelikler().length) return; const k = uyelikler().map((u) => u.anahtar).join(); if (o.iz === k && Date.now() - o.an < 7 * 864e5) return;
  try { const a = await abonelik(); if (a) await kaydet(a, tercihler()); else yaz({ ...o, acik: false }); } catch (e) { if (e.kod !== 'AG') console.error(e.message); }
}
