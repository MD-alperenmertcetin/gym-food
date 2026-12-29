/* Antrenman arkadaşı: kişinin seçtiği karakterdeki köpek, kayıtlara göre konuşur.
   Sözlerin kuralı: gelmeyeni suçlama, ağrıya ya da yorgunluğa rağmen zorlama. Sert olan da buna uyar. */
import { getSuggestedLoadIncrement } from './antrenman.js';
import { getAppSettings, saveAppSettings } from './ayar.js';
import { S, oturum } from './durum.js';
import { GUN_MS, getCoachPreferences, getExerciseHistoryStats, getScheduledWorkout, haftaBasi } from './istatistik.js';
import { fmt, getLocalDateKey } from './ortak.js';

const tr = (n) => String(fmt(Math.round(n * 10) / 10)).replace('.', ',');
export const KARAKTERLER = {
  tatli: { ad: 'Boncuk', tanim: 'Tatlı, seni yüreklendirir' },
  sert: { ad: 'Demir', tanim: 'Sert, lafı dolandırmaz' }
};
const SOZ = {
  tatli: {
    ilk: 'Tanıştığımıza sevindim! İlk antrenmanını birlikte yapalım mı?', bitti: 'Bugünkü antrenman tamam. Seninle gurur duyuyorum!',
    yorgun: 'Bugün yorgun görünüyorsun. Hafif geçelim ya da dinlenelim, ikisi de olur.', donus: 'Seni özledim! Kısa bir seans bile yeter.',
    hedef: (n) => `Bu hafta ${n} gün geldin, hedefin tamam. Pati çak!`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo kaldı. Hazır hissedersen deneriz.`,
    bugun: (g) => `Bugün ${g} var. Ben ısındım, sen?`, dinlen: (g) => `Bugün dinlen, kasların toparlansın. Sırada ${g} var.`, bos: 'Bugün küçük bir adım atalım mı?',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. Harikasın!`, molaSon: 'Son set kaldı! Hadi bassss, yaparsın!', hazirlan: 'Hazır mısın? Birazdan sıra sende!', bas: 'Hadi bassss!',
    mola: ['Derin nefes al, güzel gidiyorsun.', 'Bir yudum su iç, ben beklerim.', 'Omuzlarını gevşet, birazdan bassss!'],
    ilkKez: 'Bu hareketi ilk kez yapıyoruz. Hafif başla, önce alışalım.', artir: (k) => `İki seanstır tekrarları tamamlıyorsun. ${k} kilo artırmayı deneyelim mi?`,
    ayni: 'Geçen sefer hedefi tutturdun. Bir seans daha aynı kilo, sonra artırırız.', azalt: (k) => `Son iki seans zorlamıştı. ${k} kilo azaltalım, güzelce toparlan.`,
    duraklama: 'Son dört seans aynı yerdeyiz, olur böyle. Bugün dinlenmeleri biraz uzatalım mı?', uygulandi: 'Harika, bunu yapabilirsin! Formunu koru yeter.',
    cokFazla: (k) => `Geçen seferden ${k} kilo fazla. Önce bir ısınma seti yapalım mı?`, rekorAgirlik: 'Bu ağırlık yeni rekorun olur! Hazırsan yanındayım.',
    son: (set) => `${set} set bitti! Şimdi güzelce dinlen, hak ettin.`, sonRekor: 'Rekor kırdın! Kuyruğum duramıyor!'
  },
  sert: {
    ilk: 'Ben Demir. Laf değil set sayarım. İlk antrenmanı seç, başlayalım.', bitti: 'İş bitti. Şimdi ye, uyu, yarın konuşuruz.',
    yorgun: 'Yorgunsun. Akıllı sporcu bugün yükü düşürür. Kahramanlık yok.', donus: 'Halter yerinde duruyor. Hafif başla, ritmi geri al.',
    hedef: (n) => `Haftada ${n} gün. Söz verdin, tuttun. Saygı.`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo var. Formun sağlamsa al onu.`,
    bugun: (g) => `Bugün ${g}. Telefonu bırak, barı tut.`, dinlen: (g) => `Bugün dinlenme. Bu da antrenmanın parçası. Sırada ${g}.`, bos: 'Plan yoksa yap. Varsa uygula.',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. İşte bu.`, molaSon: 'Son set! Bas bas bas!', hazirlan: 'Hazırlan. Bar seni bekliyor.', bas: 'BASSSSS!',
    mola: ['Nefesini topla. Süre bitince basıyoruz.', 'Su iç. Sohbet sonra. Sonra bassss.', 'Form bozulursa ağırlık düşer. Ego yok.'],
    ilkKez: 'Bu hareket yeni. Hafif al, formu öğren. Ağırlık sonra gelir.', artir: (k) => `İki seanstır hepsini bastın. ${k} kilo ekle.`,
    ayni: 'Hedefi tutturdun. Bir seans daha aynı kilo. Sonra artırırız.', azalt: (k) => `Son iki seans fazla geldi. ${k} kilo düş, temiz bas.`,
    duraklama: 'Dört seanstır yerinde sayıyorsun. Dinlenmeyi uzat, formu düzelt.', uygulandi: 'Güzel. Formu koru, bas.',
    cokFazla: (k) => `Geçen seferden ${k} kilo fazla. Isınma seti yapmadan dokunma.`, rekorAgirlik: 'Bu ağırlık rekor olur. Formun sağlamsa BASSSS.',
    son: (set) => `${set} set. Bahane sıfır. Aferin.`, sonRekor: 'BASTIN VE KIRDIN! Eski sen artık ısınma seti.'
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
// [söz, poz]
export function anaSoz(k) {
  const s = SOZ[k], son = S.gecmis[0] && new Date(S.gecmis[0].created_at), bugun = getLocalDateKey(), hazir = oturum().__meta_readiness?.[bugun];
  if (son && getLocalDateKey(son) === bugun) return [s.bitti, 'dinlen'];
  if (hazir && (hazir.fatigue >= 4 || hazir.soreness >= 4)) return [s.yorgun, 'dinlen'];
  if (!son) return [s.ilk, 'selam'];
  const gunler = new Set(S.gecmis.filter((r) => new Date(r.created_at) >= haftaBasi()).map((r) => getLocalDateKey(r.created_at))).size;
  if (gunler >= getCoachPreferences().trainingDays) return [s.hedef(gunler), 'kupa'];
  if (Date.now() - son.getTime() > 6 * GUN_MS) return [s.donus, 'selam'];
  const sira = getScheduledWorkout(), yakin = sira?.offset === 0 && rekoraYakin(sira.day);
  if (yakin) return [s.rekor(...yakin), 'isaret'];
  return !sira ? [s.bos, 'selam'] : sira.offset === 0 ? [s.bugun(sira.day.name), 'pazi'] : [s.dinlen(sira.day.name), 'dinlen'];
}
// Bu kadar büyük artış övülmez, uyarılır
const asiriArtis = (agirlik, son) => agirlik > son + Math.max(10, son * 0.2);
function molaSozu(k, ex) {
  const s = SOZ[k], kalan = ex.setsTotal - ex.setsDone, once = getExerciseHistoryStats(ex.name).last?.weight || 0;
  if (ex.setsDone === 1 && once > 0 && ex.weight > once && !asiriArtis(ex.weight, once)) return s.molaArtti(tr(ex.weight - once));
  return kalan === 1 ? s.molaSon : s.mola[ex.setsDone % s.mola.length];
}

/* Setten önceki öneri. sinyal: antrenman.js'teki ilerleme sinyali. [söz, poz, uygulanacak ağırlık] ya da null */
function oneriSozu(k, { sinyal, son, enIyi, agirlik }) {
  const s = SOZ[k], artis = son ? getSuggestedLoadIncrement(son) : 0;
  if (!son) return [s.ilkKez, 'selam'];
  if (asiriArtis(agirlik, son)) return [s.cokFazla(tr(agirlik - son)), 'isaret'];
  if (enIyi > 0 && agirlik > enIyi && sinyal.kind !== 'increase') return [s.rekorAgirlik, 'pazi'];
  if (sinyal.kind === 'increase') return agirlik > son ? [s.uygulandi, 'pazi'] : [s.artir(tr(artis)), 'isaret', son + artis];
  if (sinyal.kind === 'reduce') return agirlik < son ? [s.uygulandi, 'pazi'] : [s.azalt(tr(artis)), 'dinlen', Math.max(0, son - artis)];
  return { hold: [s.ayni, 'pazi'], plateau: [s.duraklama, 'selam'] }[sinyal.kind] || null;
}

/* ---------- Çizim ---------- */
// Pozlar gym/gorsel içinde. Tema rengini alan yerler (atlet, Boncuk'ta kurdele ve bileklik de) neon yeşil çizildi; öteki temalarda üstlerine o renkteki katman konur.
const DOSYA = { tatli: 'boncuk', sert: 'demir' };
function kopek(k, poz = 'pazi') {
  const kap = document.createElement('span'), yol = `gorsel/${DOSYA[k]}-${poz}`, tema = getAppSettings().accentTheme;
  const resim = (src, sinif) => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; i.className = sinif; return i; };
  kap.className = 'kopek'; kap.setAttribute('aria-hidden', 'true'); kap.append(resim(`${yol}.webp`, 'govde'));
  if (['ember', 'glacier'].includes(tema)) kap.append(resim(`${yol}-${tema}.webp`, 'atlet'));
  return kap;
}
function konusan(k, metin, poz, buyuk) {
  const d = document.createElement('div'), p = document.createElement('p');
  d.className = `kopek-konus${buyuk ? ' kutla' : ''}${poz === 'bas' ? ' bas' : ''}`; p.textContent = metin; d.append(kopek(k, poz), p);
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
  const k = secili(); if (k) return konusan(k, ...anaSoz(k));
  if (getAppSettings().karakter === 'yok') return null;
  const kart = document.createElement('section'), h = document.createElement('h3');
  kart.className = 'feature-card'; h.textContent = 'Antrenman arkadaşını seç'; kart.append(h, kopekSecici(yenile));
  return kart;
}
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
export const molaSus = (kap) => { clearTimeout(kap.zaman); kap.hidden = true; };
export function ozetKopegi(entry, rekor) {
  const k = secili(); if (!k) return null;
  const set = entry.exercises.reduce((n, e) => n + (e.setDetails ? e.setDetails.filter((x) => x.type !== 'W').length : e.sets), 0);
  return konusan(k, rekor > 0 ? SOZ[k].sonRekor : SOZ[k].son(set), rekor > 0 ? 'kupa' : 'dinlen', true);
}
