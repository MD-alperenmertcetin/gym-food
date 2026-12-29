/* Antrenman arkadaşı: kişinin seçtiği karakterdeki köpek, kayıtlara göre konuşur.
   Sözlerin kuralı: gelmeyeni suçlama, ağrıya ya da yorgunluğa rağmen zorlama. Sert olan da buna uyar. */
import { getAppSettings, saveAppSettings } from './ayar.js';
import { S, oturum } from './durum.js';
import { GUN_MS, getCoachPreferences, getExerciseHistoryStats, getScheduledWorkout, haftaBasi } from './istatistik.js';
import { fmt, getLocalDateKey } from './ortak.js';

const tr = (n) => String(fmt(Math.round(n * 10) / 10)).replace('.', ',');
export const KARAKTERLER = {
  tatli: { ad: 'Boncuk', tanim: 'Tatlı, seni yüreklendirir', taki: 'kurdele' },
  sert: { ad: 'Demir', tanim: 'Sert, lafı dolandırmaz', taki: 'gozluk' }
};
const SOZ = {
  tatli: {
    ilk: 'Tanıştığımıza sevindim! İlk antrenmanını birlikte yapalım mı?', bitti: 'Bugünkü antrenman tamam. Seninle gurur duyuyorum!',
    yorgun: 'Bugün yorgun görünüyorsun. Hafif geçelim ya da dinlenelim, ikisi de olur.', donus: 'Seni özledim! Kısa bir seans bile yeter.',
    hedef: (n) => `Bu hafta ${n} gün geldin, hedefin tamam. Pati çak!`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo kaldı. Hazır hissedersen deneriz.`,
    bugun: (g) => `Bugün ${g} var. Ben ısındım, sen?`, dinlen: (g) => `Bugün dinlen, kasların toparlansın. Sırada ${g} var.`, bos: 'Bugün küçük bir adım atalım mı?',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. Harikasın!`, molaSon: 'Bu harekette son set kaldı. Güzel bitirelim!',
    mola: ['Derin nefes al, güzel gidiyorsun.', 'Bir yudum su iç, ben beklerim.', 'Omuzlarını gevşet, birazdan devam.'],
    son: (set) => `${set} set bitti! Şimdi güzelce dinlen, hak ettin.`, sonRekor: 'Rekor kırdın! Kuyruğum duramıyor!'
  },
  sert: {
    ilk: 'Ben Demir. Laf değil set sayarım. İlk antrenmanı seç, başlayalım.', bitti: 'İş bitti. Şimdi ye, uyu, yarın konuşuruz.',
    yorgun: 'Yorgunsun. Akıllı sporcu bugün yükü düşürür. Kahramanlık yok.', donus: 'Halter yerinde duruyor. Hafif başla, ritmi geri al.',
    hedef: (n) => `Haftada ${n} gün. Söz verdin, tuttun. Saygı.`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo var. Formun sağlamsa al onu.`,
    bugun: (g) => `Bugün ${g}. Telefonu bırak, barı tut.`, dinlen: (g) => `Bugün dinlenme. Bu da antrenmanın parçası. Sırada ${g}.`, bos: 'Plan yoksa yap. Varsa uygula.',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. İşte bu.`, molaSon: 'Son set. Temiz form, tam tekrar.',
    mola: ['Nefesini topla. Süre bitince bardasın.', 'Su iç. Sohbet sonra.', 'Form bozulursa ağırlık düşer. Ego yok.'],
    son: (set) => `${set} set. Bahane sıfır. Aferin.`, sonRekor: 'Yeni rekor. Eski sen artık ısınma seti.'
  }
};
const secili = () => { const k = getAppSettings().karakter; return Object.hasOwn(KARAKTERLER, k) ? k : null; };

/* ---------- Ne diyeceği ---------- */
function rekoraYakin(day) {
  for (const ex of day?.exercises || []) {
    const h = getExerciseHistoryStats(ex.name), fark = h.last ? h.bestWeight - h.last.weight : 0;
    if (fark > 0 && fark <= 5) return [ex.name, tr(fark)];
  }
  return null;
}
export function anaSoz(k) {
  const s = SOZ[k], son = S.gecmis[0] && new Date(S.gecmis[0].created_at), bugun = getLocalDateKey(), hazir = oturum().__meta_readiness?.[bugun];
  if (son && getLocalDateKey(son) === bugun) return s.bitti;
  if (hazir && (hazir.fatigue >= 4 || hazir.soreness >= 4)) return s.yorgun;
  if (!son) return s.ilk;
  const gunler = new Set(S.gecmis.filter((r) => new Date(r.created_at) >= haftaBasi()).map((r) => getLocalDateKey(r.created_at))).size;
  if (gunler >= getCoachPreferences().trainingDays) return s.hedef(gunler);
  if (Date.now() - son.getTime() > 6 * GUN_MS) return s.donus;
  const sira = getScheduledWorkout(), yakin = sira?.offset === 0 && rekoraYakin(sira.day);
  if (yakin) return s.rekor(...yakin);
  return !sira ? s.bos : sira.offset === 0 ? s.bugun(sira.day.name) : s.dinlen(sira.day.name);
}
function molaSozu(k, ex) {
  const s = SOZ[k], kalan = ex.setsTotal - ex.setsDone, once = getExerciseHistoryStats(ex.name).last?.weight || 0;
  if (ex.setsDone === 1 && once > 0 && ex.weight > once) return s.molaArtti(tr(ex.weight - once));
  return kalan === 1 ? s.molaSon : s.mola[ex.setsDone % s.mola.length];
}

/* ---------- Çizim ---------- */
const POZ = { otur: 'k-otur', kutla: 'k-madalya' };
function kopek(k, poz = 'otur') {
  const kap = document.createElement('span'), resim = (src, sinif) => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; i.className = sinif; return i; };
  kap.className = `kopek ${poz} ${k}`; kap.setAttribute('aria-hidden', 'true');
  kap.append(resim(`../food/gorsel/${POZ[poz]}.webp`, 'govde'), resim(`gorsel/${KARAKTERLER[k].taki}.svg`, 'taki'));
  return kap;
}
function konusan(k, metin, poz) {
  const d = document.createElement('div'), p = document.createElement('p');
  d.className = `kopek-konus ${poz || 'otur'}`; p.textContent = metin; d.append(kopek(k, poz), p);
  return d;
}
export function kopekSecici(bitti) {
  const d = document.createElement('div'); d.className = 'kopek-sec';
  const dugme = (k, ad, tanim) => {
    const b = document.createElement('button'), a = document.createElement('b'), t = document.createElement('small');
    b.type = 'button'; a.textContent = ad; t.textContent = tanim; b.setAttribute('aria-pressed', String(getAppSettings().karakter === k));
    if (k !== 'yok') b.append(kopek(k)); else b.className = 'yok';
    b.append(a, t); b.onclick = () => { saveAppSettings({ karakter: k }); bitti(k); };
    return b;
  };
  d.append(...Object.entries(KARAKTERLER).map(([k, v]) => dugme(k, v.ad, v.tanim)), dugme('yok', 'Köpek olmasın', 'Ayarlar’dan geri açabilirsin'));
  return d;
}
// Gym ana ekranının üstü: seçim yapılmadıysa seçici, yapıldıysa günün sözü
export function anaKopek(yenile) {
  const k = secili(); if (k) return konusan(k, anaSoz(k));
  if (getAppSettings().karakter === 'yok') return null;
  const kart = document.createElement('section'), h = document.createElement('h3');
  kart.className = 'feature-card'; h.textContent = 'Antrenman arkadaşını seç'; kart.append(h, kopekSecici(yenile));
  return kart;
}
export function molaKopegi(kap, ex) { const k = secili(); kap.replaceChildren(...(k ? [konusan(k, molaSozu(k, ex))] : [])); }
export function ozetKopegi(entry, rekor) {
  const k = secili(); if (!k) return null;
  const set = entry.exercises.reduce((n, e) => n + (e.setDetails ? e.setDetails.filter((x) => x.type !== 'W').length : e.sets), 0);
  return konusan(k, rekor > 0 ? SOZ[k].sonRekor : SOZ[k].son(set), 'kutla');
}
