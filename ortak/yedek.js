// İki bölümün tek dosyalık yedeği. Geri yükleme eldekinin yerine geçer.
import * as H from '../food/hesap.js';
import { temizAgirliklar, temizDurum, temizProgram, temizSeans } from '../gym/js/temizle.js';
import { anahtarlariEkle, uyelikler } from './suru-baglanti.js';
import { kimlik, kimlikTemiz, kimlikYaz } from './karakter.js';
import { FOOD, GYM_GECMIS, GYM_VERI, antrenmanlariEsitle, foodOku, gymOku } from './kopru.js';

const TUR = 'gym-food-yedek';
export function yedekHazirla() {
  const { veri, gecmis } = gymOku();
  return { tur: TUR, surum: 1, tarih: new Date().toISOString(), gym: { veri, gecmis }, food: foodOku(), ben: kimlik(), ...(uyelikler().length ? { suru: uyelikler().map(({ anahtar, sir }) => ({ anahtar, sir })) } : {}) }; // telefon değişince aynı sürülerde kalınsın
}
// Okur ve denetler; bozuksa kullanıcıya gösterilecek bir hata fırlatır
export function yedekCoz(metin) {
  let y; try { y = JSON.parse(metin); } catch { throw new Error('Bu dosya bir yedek değil ya da bozulmuş.'); }
  if (y?.app === 'Trak Fitness') throw new Error('Bu bir Trak yedeği. Gym bölümünde Ayarlar’dan yükleyebilirsin.');
  if (y?.surum === 1 && y.profil) throw new Error('Bu bir Kilo Takip yedeği. Food bölümünde Ayarlar’dan yükleyebilirsin.');
  if (y?.tur !== TUR || y.surum !== 1 || (!y.gym && !y.food)) throw new Error('Bu dosya bu uygulamanın yedeği değil.');
  if (y.food && !H.yedekGecerli(y.food)) throw new Error('Yedekteki Food kayıtları bozuk, hiçbir şey değiştirilmedi.');
  const v = y.gym?.veri || {}, gecmis = (Array.isArray(y.gym?.gecmis) ? y.gym.gecmis : []).map(temizSeans).filter(Boolean);
  const veri = { weights: temizAgirliklar(v.weights), custom_program: temizProgram(v.custom_program, { kimlikKoru: true }), saved_programs: (Array.isArray(v.saved_programs) ? v.saved_programs : []).map((p) => temizProgram(p, { kimlikKoru: true })).filter(Boolean), session_state: temizDurum(v.session_state) };
  return { tarih: y.tarih, ben: kimlikTemiz(y.ben), suru: [y.suru].flat().map((u) => (typeof u === 'string' ? { anahtar: u } : u)).filter((u) => typeof u?.anahtar === 'string' && /^[\w-]{40,100}$/.test(u.anahtar)).map((u) => ({ anahtar: u.anahtar, sir: /^[2-9A-HJ-NP-Z]{12}$/.test(u.sir) ? u.sir : undefined })).slice(0, 5), food: y.food || null, gecmis, veri, gymVar: gecmis.length > 0 || veri.saved_programs.length > 0 };
}
// Yedekte olmayan bölüme dokunulmaz. Yarıda kalırsa eski kayıtlar geri konur.
export function yedekUygula({ gymVar, veri, gecmis, food, suru, ben }) {
  const eski = [GYM_VERI, GYM_GECMIS, FOOD].map((k) => [k, localStorage.getItem(k)]);
  try {
    if (gymVar) { localStorage.setItem(GYM_VERI, JSON.stringify(veri)); localStorage.setItem(GYM_GECMIS, JSON.stringify(gecmis)); }
    if (food) localStorage.setItem(FOOD, JSON.stringify(food));
  } catch (e) {
    console.error(e); for (const [k, v] of eski) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    throw new Error('Telefonda yer kalmadı, eski kayıtların duruyor.');
  }
  if (suru?.length) anahtarlariEkle(suru); if (ben) kimlikYaz(ben);
  antrenmanlariEsitle();
}

/* Ayda bir hatırlatma. Kayıtlar yalnız telefonda durduğu için en az iki haftalık kayıt birikince başlar;
   "sonra" denirse bir hafta susar. Son yedekten bu yana geçen günü, hiç alınmadıysa Infinity, gerek yoksa null verir. */
const YEDEK = 'gym-food-yedek-gunu', SUS = 'gym-food-yedek-sus', GUN = 864e5;
const oku = (k) => Number(localStorage.getItem(k)) || 0, koy = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* yer yoksa hatırlatma kaybolur, kayıtlar durur */ } };
export const yedekAlindi = (an = Date.now()) => koy(YEDEK, an);
export const yedekSustur = (an = Date.now()) => koy(SUS, an + 7 * GUN);
export function yedekGerekli(an = Date.now()) {
  if (oku(SUS) > an) return null;
  const { gecmis } = gymOku(), f = foodOku(), ilk = Math.min(...gecmis.map((r) => new Date(r.created_at).getTime()), ...(f?.ogunler || []).map((o) => new Date(`${o.gun}T12:00`).getTime())), son = oku(YEDEK);
  if (!Number.isFinite(ilk) || an - ilk < 14 * GUN) return null;
  return son ? (an - son > 30 * GUN ? Math.floor((an - son) / GUN) : null) : Infinity;
}
