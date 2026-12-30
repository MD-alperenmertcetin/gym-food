/* Antrenman arkadaşı: kişinin seçtiği karakterdeki köpek, kayıtlara göre konuşur.
   Sözlerin kuralı: gelmeyeni suçlama, ağrıya ya da yorgunluğa rağmen zorlama. Sert olan da buna uyar. */
import { getSuggestedLoadIncrement } from './antrenman.js';
import { getAppSettings, saveAppSettings } from './ayar.js';
import { kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { GUN_MS, getCoachPreferences, getExerciseHistoryStats, getScheduledWorkout, haftaBasi } from './istatistik.js';
import { fmt, getLocalDateKey } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';
import { gorsel, karakterim, katman, kimlikYaz } from '../../ortak/karakter.js';
import { karakterSecici } from '../../ortak/karakter-secici.js';
import { SOZ } from './sozler.js';

const tr = (n) => String(fmt(Math.round(n * 10) / 10)).replace('.', ',');
const secili = () => (getAppSettings().karakter === 'yok' ? null : karakterim()); // köpek bütün uygulamada ortak, yalnız Gym'de gizlenebilir

/* ---------- Yorgun gün ---------- */
export const yorgunMu = () => { const h = oturum().__meta_readiness?.[getLocalDateKey()]; return Boolean(h && (h.fatigue >= 4 || h.soreness >= 4)); };
export function yorgunYaz(yorgun) {
  const d = (oturum().__meta_readiness ||= {}), g = getLocalDateKey();
  if (yorgun) d[g] = { date: g, fatigue: 4 }; else delete d[g];
  kaydetSonra();
}

/* ---------- Ne diyeceği ---------- */
function rekoraYakin(day) {
  for (const ex of day?.exercises || []) {
    const h = getExerciseHistoryStats(ex.name), fark = h.last ? h.bestWeight - h.last.weight : 0;
    if (fark > 0 && fark <= 5) return [ex.name, tr(fark)];
  }
  return null;
}
// [söz, poz]
export function anaSoz(k, onerilen) {
  const s = SOZ[k], son = S.gecmis[0] && gunZamani(S.gecmis[0].created_at), bugun = getLocalDateKey();
  if (son && getLocalDateKey(son) === bugun) return [s.bitti, 'dinlen'];
  if (yorgunMu()) return [s.yorgun, 'dinlen'];
  if (!son) return [s.ilk, 'selam'];
  const gunler = new Set(S.gecmis.filter((r) => gunZamani(r.created_at) >= haftaBasi()).map((r) => getLocalDateKey(gunZamani(r.created_at)))).size;
  if (gunler >= getCoachPreferences().trainingDays) return [s.hedef(gunler), 'kupa'];
  if (Date.now() - son.getTime() > 6 * GUN_MS) return [s.donus, 'selam'];
  const sira = getScheduledWorkout(), yakin = sira?.offset === 0 && rekoraYakin(sira.day);
  if (yakin) return [s.rekor(...yakin), 'isaret'];
  return !sira ? (onerilen ? [s.bugun(onerilen), 'pazi'] : [s.bos, 'selam']) : sira.offset === 0 ? [s.bugun(sira.day.name), 'pazi'] : [s.dinlen(sira.day.name), 'dinlen'];
}
// Bu kadar büyük artış övülmez, uyarılır
const asiriArtis = (agirlik, son) => agirlik > son + Math.max(10, son * 0.2);
function molaSozu(k, ex) {
  const s = SOZ[k], kalan = ex.setsTotal - ex.setsDone, once = getExerciseHistoryStats(ex.name).last?.weight || 0;
  if (ex.setsDone === 1 && once > 0 && ex.weight > once && !asiriArtis(ex.weight, once)) return s.molaArtti(tr(ex.weight - once));
  return kalan === 1 ? s.molaSon : s.mola[ex.setsDone % s.mola.length];
}

/* Setten önceki öneri. sinyal: antrenman.js'teki ilerleme sinyali. [söz, poz, uygulanacak ağırlık] ya da null */
function oneriSozu(k, { sinyal, son, enIyi, agirlik, adim, hafif: hafta }) {
  const s = SOZ[k], artis = son ? getSuggestedLoadIncrement(son, adim) : 0;
  if (hafta) return [s.hafifHafta, 'dinlen'];
  if (!son) return [s.ilkKez, 'selam'];
  if (yorgunMu()) { const hafif = Math.round(son * .9 / adim) * adim; return agirlik <= hafif ? [s.uygulandi, 'pazi'] : [s.hafifGun, 'dinlen', hafif]; }
  if (asiriArtis(agirlik, son)) return [s.cokFazla(tr(agirlik - son)), 'isaret'];
  if (enIyi > 0 && agirlik > enIyi && sinyal.kind !== 'increase') return [s.rekorAgirlik, 'pazi'];
  if (sinyal.kind === 'increase') return agirlik > son ? [s.uygulandi, 'pazi'] : [s.artir(tr(artis)), 'isaret', son + artis];
  if (sinyal.kind === 'reduce') return agirlik < son ? [s.uygulandi, 'pazi'] : [s.azalt(tr(artis)), 'dinlen', Math.max(0, son - artis)];
  return { hold: [s.ayni, 'pazi'], plateau: [s.duraklama, 'selam'] }[sinyal.kind] || null;
}

/* ---------- Çizim ---------- */
// Pozlar gym/gorsel içinde. Tema rengini alan yerler (atlet, Boncuk'ta kurdele ve bileklik de) neon yeşil çizildi; öteki temalarda üstlerine o renkteki katman konur.
function kopek(k, poz = 'pazi') {
  const kap = document.createElement('span'), ust = katman(k, poz, getAppSettings().accentTheme);
  const resim = (src, sinif) => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; i.className = sinif; return i; };
  kap.className = 'kopek'; kap.setAttribute('aria-hidden', 'true'); kap.append(resim(gorsel(k, poz), 'govde')); if (ust) kap.append(resim(ust, 'atlet'));
  return kap;
}
function konusan(k, metin, poz, buyuk) {
  const d = document.createElement('div'), p = document.createElement('p');
  d.className = `kopek-konus${buyuk ? ' kutla' : ''}${poz === 'bas' ? ' bas' : ''}`; p.textContent = metin; d.append(kopek(k, poz), p);
  return d;
}
export function kopekSecici(bitti) {
  const yok = getAppSettings().karakter === 'yok', d = document.createElement('div'), b = document.createElement('button'); d.className = 'kopek-sec';
  const koy = (ayar) => { saveAppSettings({ karakter: ayar }); bitti(); };
  b.type = 'button'; b.className = 'yok'; b.textContent = yok ? 'Gym’de köpek görünmüyor' : 'Gym’de köpek görünmesin'; b.setAttribute('aria-pressed', String(yok)); b.onclick = () => koy('yok');
  d.append(karakterSecici(yok ? null : karakterim(), (k) => { kimlikYaz({ karakter: k }); koy('var'); }), b); return d;
}
// Gym ana ekranının üstü: seçim yapılmadıysa seçici, yapıldıysa günün sözü
export function anaKopek(yenile, onerilen) {
  const k = secili(); if (k) return konusan(k, ...anaSoz(k, onerilen));
  if (getAppSettings().karakter === 'yok') return null;
  const kart = document.createElement('section'), h = document.createElement('h3');
  kart.className = 'feature-card'; h.textContent = 'Antrenman arkadaşını seç'; kart.append(h, kopekSecici(yenile));
  return kart;
}
// Hafif hafta önerisi. Köpek gizliyse null, çağıran düz yazıyla gösterir
export function hafifKopegi(neden) { const k = secili(); return k ? konusan(k, SOZ[k][neden === 'tuken' ? 'hafifTuken' : 'hafifDurak'], 'dinlen') : null; }
// Mola balonunun üç anı: başında bir söz, son 10 saniyede "hazırlan", süre bitince büyüyen "BASSSSS!"
export function molaKopegi(kap, ex, an = 'mola') {
  const k = secili(); kap.dataset.an = an; clearTimeout(kap.zaman);
  kap.hidden = !k; if (!k) { kap.replaceChildren(); return false; }
  kap.replaceChildren(konusan(k, an === 'mola' ? molaSozu(k, ex) : SOZ[k][an], { mola: 'su', hazirlan: 'isaret', bas: 'bas' }[an]));
  if (an === 'bas') kap.zaman = setTimeout(() => { kap.hidden = true; }, 5000);
  return true;
}
/* Öneriyi kutuya yazar, söyleyecek şey yoksa kutuyu gizler. Köpek seçilmediyse false döner, çağıran düz yazıyla gösterir. */
export function oneriKopegi(kap, bilgi, uygula) {
  const k = secili(), o = k && !bilgi.gizle ? oneriSozu(k, bilgi) : null, anahtar = o ? o[0] : '';
  kap.hidden = !o; if (!o || kap.dataset.soz === anahtar) return Boolean(k);
  const d = konusan(k, o[0], o[1]); kap.dataset.soz = anahtar;
  if (uygula && o[2] !== undefined) { const b = document.createElement('button'); b.type = 'button'; b.className = 'kopek-uygula'; b.textContent = `${tr(o[2])} kg yap`; b.onclick = () => uygula(o[2]); d.querySelector('p').append(b); }
  kap.replaceChildren(d); return true;
}
const ZORLUK = [['Rahattı', 3], ['Tam kararında', 2], ['Zordu', 1], ['Tükendim', 0]]; // kalan tekrar (RIR)
export function zorlukSorusu(kap, cevap) {
  const k = secili(), soru = k ? SOZ[k].zorluk : 'Son set nasıldı?', d = k ? konusan(k, soru, 'selam') : document.createElement('div'), dugmeler = document.createElement('div');
  if (!k) { const p = document.createElement('p'); p.textContent = soru; d.append(p); }
  dugmeler.className = 'zorluk';
  dugmeler.append(...ZORLUK.map(([ad, rir]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; b.onclick = () => { b.classList.add('secildi'); setTimeout(() => cevap(rir), 250); }; return b; }));
  kap.replaceChildren(d, dugmeler); kap.hidden = false;
}
// Gelişim ekranının üstü: en önemli yorum balonda, kalan ikisi altında düz satır
const DUZ_YORUM = { bos: () => 'İlk antrenmanından sonra gidişatın burada görünür.', az: (n) => `Yorum için ${n} antrenman daha gerekiyor.`, ilerleme: (ad, kg) => `${ad} son üç ayda ${kg} kilo arttı.`,
  cokArtti: (a, b) => `Bu hafta ${a} setten ${b} sete çıktın. Dinlenmeye dikkat et.`, eksikKas: (kas) => `${kas} iki haftadır çalışmadı.`, seyrek: (o, h) => `Haftada ortalama ${o} gün geliyorsun, hedefin ${h}.`, dusus: (ad) => `${ad} geriledi. Hafif bir hafta iyi gelebilir.`, iyi: () => 'Her şey yolunda.' };
const YORUM_POZU = { ilerleme: 'kupa', iyi: 'pazi', cokArtti: 'dinlen', dusus: 'dinlen', eksikKas: 'isaret', seyrek: 'selam', az: 'selam', bos: 'selam' };
export function gelisimKopegi(yorumlar) {
  const k = secili(), soz = ([ad, ...x]) => (k ? SOZ[k].yorum : DUZ_YORUM)[ad](...x), d = document.createElement('section'), kalan = yorumlar.slice(k ? 1 : 0, 3);
  if (k) d.append(konusan(k, soz(yorumlar[0]), YORUM_POZU[yorumlar[0][0]]));
  if (kalan.length) { const l = document.createElement('ul'); l.className = 'yorumlar'; l.append(...kalan.map((y) => { const s = document.createElement('li'); s.textContent = soz(y); return s; })); d.append(l); }
  return d;
}
// Rekor kırılan set bitince ekranı kaplayan kısa kutlama. Dokununca ya da kendiliğinden kapanır.
export function rekorAni(ad, kg, fark) {
  document.querySelector('.rekor-ani')?.remove();
  const k = secili(), d = document.createElement('div'), y = document.createElement('div'); d.className = 'rekor-ani'; d.setAttribute('role', 'status');
  for (let i = 0; i < 28; i++) { const p = document.createElement('i'); p.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 70}ms;--x:${((i * 53) % 120) - 60}px;--d:${(i * 97) % 720}deg`; p.className = `r${i % 3}`; d.append(p); }
  if (k) d.append(kopek(k, 'kupa')); y.className = 'yazi'; y.innerHTML = '<strong>REKOR!</strong><b></b><span></span>'; y.querySelector('b').textContent = `${ad} ${kg} kg`; y.querySelector('span').textContent = `Eskisinden ${fark} kg fazla`; d.append(y);
  document.body.append(d); const kapat = () => d.remove(); d.onclick = kapat; setTimeout(kapat, 3200);
}
export const kopekResmi = (poz) => { const k = secili(); return k ? [gorsel(k, poz), katman(k, poz, getAppSettings().accentTheme)].filter(Boolean) : []; };
export const molaSus = (kap) => { clearTimeout(kap.zaman); kap.hidden = true; };
export function ozetKopegi(entry, rekor) {
  const k = secili(); if (!k) return null;
  const set = entry.exercises.reduce((n, e) => n + (e.setDetails ? e.setDetails.filter((x) => x.type !== 'W').length : e.sets), 0);
  return konusan(k, rekor > 0 ? SOZ[k].sonRekor : SOZ[k].son(set), rekor > 0 ? 'kupa' : 'dinlen', true);
}
