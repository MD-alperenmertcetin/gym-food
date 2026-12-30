/* Hafif hafta: haftalarca yüklendikten sonra yedi gün daha az set ve biraz daha hafif kilo. Yalnız önerilir, kişi başlatır.
   Dayanak: sporcular ortalama 5-6 haftada bir, takılınca ya da yorulunca yapıyor; günleri koruyup set ve kiloyu düşürüyorlar (Rogerson 2024).
   Bir haftayı tümden bırakmak kası etkilemedi ama gücü biraz geriletti (Coleman 2024), az setle sürdürmek geriletmedi (Pancar 2026). */
import { kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { GUN_MS, getAllPRMap } from './istatistik.js';
import { getLocalDateKey } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';

const SURE = 7, HAFTA = 4, ARA = 35, SUS = 14;
const gunFarki = (gun) => (gun ? Math.round((gunZamani().setHours(0, 0, 0, 0) - new Date(`${gun}T00:00:00`).getTime()) / GUN_MS) : Infinity);
const hali = () => oturum().__meta_hafif || {}, yaz = (x) => { oturum().__meta_hafif = { ...hali(), ...x }; kaydetSonra(); };

export function hafifKalan() { const { bas, bitti } = hali(), g = gunFarki(bas); return bas && !bitti && g >= 0 && g < SURE ? SURE - g : 0; } // kaç gün kaldı, sürmüyorsa 0
export const hafifBasla = () => yaz({ bas: getLocalDateKey(), bitti: false }), hafifBitir = () => yaz({ bitti: true }), hafifSonra = () => yaz({ sus: getLocalDateKey() });

// Dört hafta üst üste haftada en az iki gün çalışılmış mı?
function duzenliMi() {
  const simdi = Date.now();
  return Array.from({ length: HAFTA }, (_, k) => new Set(S.gecmis.filter((r) => { const g = (simdi - new Date(r.created_at)) / GUN_MS; return g >= k * 7 && g < (k + 1) * 7; }).map((r) => getLocalDateKey(gunZamani(r.created_at)))).size).every((n) => n >= 2);
}
// 'durak': hareketlerin çoğu bir aydır ilerlemiyor. 'tuken': son setler hep tükenişte bitiyor. Gerek yoksa null
export function hafifNeden() {
  if (hafifKalan() || gunFarki(hali().bas) < ARA || gunFarki(hali().sus) < SUS || !duzenliMi()) return null;
  const simdi = Date.now(), l = getAllPRMap().map((h) => h.series.filter((p) => p.est1RM > 0 && simdi - p.date <= ARA * GUN_MS)).filter((s) => s.length >= 4 && simdi - s.at(-1).date <= 14 * GUN_MS), ort = (a, b) => (a.est1RM + b.est1RM) / 2;
  const duran = l.filter((s) => ort(s.at(-1), s.at(-2)) <= ort(s[0], s[1])).length; if (duran >= 3 && duran >= l.length / 2) return 'durak';
  const zor = getAllPRMap().flatMap((h) => h.series.filter((p) => simdi - p.date <= 14 * GUN_MS && (p.rir !== null || p.rpe !== null))), tuken = zor.filter((p) => (p.rir !== null && p.rir < 1) || (p.rpe !== null && p.rpe > 9)).length;
  return tuken >= 5 && tuken >= zor.length * 0.6 ? 'tuken' : null;
}
export const hafifSet = (n) => Math.max(1, Math.round(n * 0.6)), hafifKilo = (kg, adim) => Math.round((kg * 0.9) / adim) * adim;
