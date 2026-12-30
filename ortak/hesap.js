/* İsteğe bağlı hesap ve otomatik yedek. Telefonda duran: { ad, oturum, kasa, surum, an, iz, kodTamam, cakisma }.
   Yedek kendiliğinden ancak kurtarma kodu saklandıysa ve bu telefonda hangi kaydın kalacağı belliyse gider. */
import { cagir } from './sunucu.js';
import { adDuzelt, iz, kodAnahtari, kodlaSar, sifreAnahtari, sifreyleSar, yedekAc, yedekKilitle, yeniKasa, yeniKod } from './sifre.js';
import { yedekAlindi, yedekCoz, yedekHazirla, yedekUygula } from './yedek.js';
const HESAP = 'gym-food-hesap', ARA = 4 * 36e5;
export const hesap = () => { try { const x = JSON.parse(localStorage.getItem(HESAP)); return x && typeof x.oturum === 'string' ? x : null; } catch { return null; } };
const yaz = (x) => localStorage.setItem(HESAP, JSON.stringify(x)), ekle = (x) => { const h = hesap(); if (h) yaz({ ...h, ...x }); };
const YANLIS = { YANLIS: 'Kullanıcı adı ya da şifre yanlış.', BEKLE: 'Çok fazla yanlış deneme oldu. 15 dakika sonra yeniden dene.' };
const cikti = (e) => { if (e.kod === 'OTURUM_YOK') ekle({ kapali: true }); throw e; };
const icerik = () => { const y = yedekHazirla(); return { metin: JSON.stringify(y), oz: JSON.stringify({ ...y, tarih: 0 }), dolu: Boolean(y.food || y.gym.gecmis.length || y.gym.veri.saved_programs?.length) }; };
export const telefonDolu = () => icerik().dolu;

export async function hesapAc(ad0, sifre) { // kurtarma kodunu döner; kod hiçbir yere yazılmaz
  const ad = adDuzelt(ad0), kasa = yeniKasa(), kod = yeniKod(), [s, k] = await Promise.all([sifreyleSar(kasa, sifre, ad), kodlaSar(kasa, kod, ad)]);
  const r = await cagir('hesap_ac', { p_ad: ad, p_giris: s.giris, p_sarili: s.sarili, p_kur_giris: k.giris, p_kur_sarili: k.sarili }); yaz({ ad, oturum: r.oturum, kasa, surum: 0, kodTamam: false }); return kod;
}
async function gir(ad0, gizli, kurtarma) {
  const ad = adDuzelt(ad0), t = await (kurtarma ? kodAnahtari : sifreAnahtari)(gizli, ad), r = await cagir('hesap_gir', { p_ad: ad, p_anahtar: t.giris, p_kurtarma: kurtarma });
  if (r.hata) throw Object.assign(new Error(kurtarma && r.hata === 'YANLIS' ? 'Kullanıcı adı ya da kurtarma kodu yanlış.' : YANLIS[r.hata]), { kod: r.hata });
  yaz({ ad, oturum: r.oturum, kasa: await t.kasa(r.sarili), surum: r.surum, kodTamam: true, karar: r.surum > 0, sunucuAn: r.an }); return hesap(); // karar: önce hangi kaydın kalacağı seçilsin
}
export const hesapGir = (ad, sifre) => gir(ad, sifre, false), hesapKurtar = (ad, kod) => gir(ad, kod, true);
export async function sifreDegistir(sifre) { const h = hesap(), s = await sifreyleSar(h.kasa, sifre, h.ad); await cagir('hesap_sifre', { p_oturum: h.oturum, p_giris: s.giris, p_sarili: s.sarili }).catch(cikti); }
export async function kodYenile() { const h = hesap(), kod = yeniKod(), k = await kodlaSar(h.kasa, kod, h.ad); await cagir('hesap_kurtarma', { p_oturum: h.oturum, p_kur_giris: k.giris, p_kur_sarili: k.sarili }).catch(cikti); ekle({ kodTamam: false }); return kod; }
export const kodSaklandi = () => ekle({ kodTamam: true });
export async function hesapCik() { const h = hesap(); await cagir('hesap_cik', { p_oturum: h.oturum }).catch(() => {}); localStorage.removeItem(HESAP); } // telefondaki kayıtlar kalır
export async function hesapSil() { await cagir('hesap_sil', { p_oturum: hesap().oturum }).catch(cikti); localStorage.removeItem(HESAP); }

let suren = null;
export function yedekle(zorla = false) { return (suren ??= gonder(zorla).finally(() => { suren = null; })); }
async function gonder(zorla) {
  const h = hesap(), c = icerik(); if (!h || !c.dolu) return h; const veri = await yedekKilitle(h.kasa, c.metin);
  const r = await cagir('yedek_yaz', { p_oturum: h.oturum, p_veri: veri, p_surum: h.surum, p_zorla: zorla }, { sure: 40000 }).catch(cikti);
  if (r.hata) { ekle({ cakisma: r.an, karar: true, sunucuAn: r.an }); return hesap(); }
  ekle({ surum: r.surum, an: Date.now(), iz: await iz(c.oz), cakisma: null, karar: false, acil: false }); yedekAlindi(); return hesap();
}
export async function yedektenDon() {
  const h = hesap(), r = await cagir('yedek_oku', { p_oturum: h.oturum }, { sure: 40000 }).catch(cikti); if (!r) throw new Error('Hesabında henüz yedek yok.');
  let m; try { m = await yedekAc(h.kasa, r.veri); } catch { throw new Error('Yedek açılamadı. Telefonundaki kayıtlar değişmedi.'); }
  yedekUygula(yedekCoz(m)); ekle({ surum: r.surum, an: new Date(r.an).getTime(), iz: await iz(icerik().oz), cakisma: null, karar: false }); yedekAlindi();
}
// Açılışta ve öne gelince: bir şey değiştiyse ve son yedek 4 saatten eskiyse sessizce gönderir
async function bak(degisti = () => {}) {
    const h = hesap(); if (!h || !h.kodTamam || h.karar || h.kapali || (!h.acil && Date.now() - (h.an || 0) < ARA)) return;
    try { if (h.iz && h.iz === await iz(icerik().oz)) return void (h.acil && ekle({ acil: false })); await yedekle(); degisti(); } catch (e) { if (e.kod !== 'AG') console.error(e.message); if (e.kod === 'OTURUM_YOK') degisti(); }
}
export function otomatikYedek(degisti = () => {}) {
  setTimeout(() => bak(degisti), 2500); window.addEventListener('online', () => bak(degisti)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') bak(degisti); });
}
// Antrenman bitince beklemeden yedekler. İnternet yoksa işaret kalır, bağlanınca ya da sonraki açılışta gider
export function simdiYedekle() { if (hesap()) { ekle({ acil: true }); bak(); } }
