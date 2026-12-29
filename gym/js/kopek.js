/* Antrenman arkadaşı: kişinin seçtiği karakterdeki köpek, kayıtlara göre konuşur.
   Sözlerin kuralı: gelmeyeni suçlama, ağrıya ya da yorgunluğa rağmen zorlama. Sert olan da buna uyar. */
import { getSuggestedLoadIncrement } from './antrenman.js';
import { getAppSettings, saveAppSettings } from './ayar.js';
import { kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { GUN_MS, getCoachPreferences, getExerciseHistoryStats, getScheduledWorkout, haftaBasi } from './istatistik.js';
import { fmt, getLocalDateKey } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';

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
    yorum: { bos: () => 'İlk antrenmanından sonra burada birlikte bakarız.', az: (n) => `${n} antrenman daha, sonra sana gidişatını söyleyebilirim.`,
      ilerleme: (ad, kg) => `${ad} son üç ayda ${kg} kilo arttı. Gözlerim doldu!`, cokArtti: (a, b) => `Bu hafta ${a} setten ${b} sete çıktın. Uykuna ve dinlenmene dikkat edelim.`,
      eksikKas: (kas) => `${kas} iki haftadır hiç çalışmadı. Bir hareket ekleyelim mi?`, seyrek: (o, h) => `Haftada ortalama ${o} gün geliyorsun, hedefin ${h}. İstersen hedefi biraz küçültelim.`,
      dusus: (ad) => `${ad} biraz geriledi, olur böyle. Hafif bir hafta iyi gelebilir.`, iyi: () => 'Her şey yolunda. Böyle devam edelim!' },
    hafifGun: 'Bugün hafif gün. Biraz düşürelim, gelmiş olman yeter.', zorluk: 'Bitirdin, harikasın! Son set nasıldı?', ilkKez: 'Bu hareketi ilk kez yapıyoruz. Hafif başla, önce alışalım.', artir: (k) => `İki seanstır tekrarları tamamlıyorsun. ${k} kilo artırmayı deneyelim mi?`,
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
    yorum: { bos: () => 'Kayıt yok, yorum yok. Önce bir antrenman yap.', az: (n) => `${n} antrenman daha yap, sonra konuşuruz.`,
      ilerleme: (ad, kg) => `${ad}: üç ayda ${kg} kilo artış. Laf yok, sonuç var.`, cokArtti: (a, b) => `Bu hafta ${a} setten ${b} sete fırladın. Uyu ve ye, yoksa boşa gider.`,
      eksikKas: (kas) => `${kas} iki haftadır yok. Programa bir hareket koy.`, seyrek: (o, h) => `Hedef ${h} gün, ortalaman ${o}. Ya hedefi değiştir ya takvimi.`,
      dusus: (ad) => `${ad} geriledi. Bir hafta yükü düşür, sonra yeniden bas.`, iyi: () => 'Düzen oturmuş. Bozma.' },
    hafifGun: 'Yorgunsun, bugün hafif. Yükü düş, formu çalış.', zorluk: 'Bitti. Dürüst ol, son set nasıldı?', ilkKez: 'Bu hareket yeni. Hafif al, formu öğren. Ağırlık sonra gelir.', artir: (k) => `İki seanstır hepsini bastın. ${k} kilo ekle.`,
    ayni: 'Hedefi tutturdun. Bir seans daha aynı kilo. Sonra artırırız.', azalt: (k) => `Son iki seans fazla geldi. ${k} kilo düş, temiz bas.`,
    duraklama: 'Dört seanstır yerinde sayıyorsun. Dinlenmeyi uzat, formu düzelt.', uygulandi: 'Güzel. Formu koru, bas.',
    cokFazla: (k) => `Geçen seferden ${k} kilo fazla. Isınma seti yapmadan dokunma.`, rekorAgirlik: 'Bu ağırlık rekor olur. Formun sağlamsa BASSSS.',
    son: (set) => `${set} set. Bahane sıfır. Aferin.`, sonRekor: 'BASTIN VE KIRDIN! Eski sen artık ısınma seti.'
  }
};
const secili = () => { const k = getAppSettings().karakter; return Object.hasOwn(KARAKTERLER, k) ? k : null; };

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
function oneriSozu(k, { sinyal, son, enIyi, agirlik, adim }) {
  const s = SOZ[k], artis = son ? getSuggestedLoadIncrement(son, adim) : 0;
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
export function anaKopek(yenile, onerilen) {
  const k = secili(); if (k) return konusan(k, ...anaSoz(k, onerilen));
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
export const kopekResmi = (poz) => { const k = secili(), tema = getAppSettings().accentTheme; return k ? [`gorsel/${DOSYA[k]}-${poz}.webp`, ...(['ember', 'glacier'].includes(tema) ? [`gorsel/${DOSYA[k]}-${poz}-${tema}.webp`] : [])] : []; };
export const molaSus = (kap) => { clearTimeout(kap.zaman); kap.hidden = true; };
export function ozetKopegi(entry, rekor) {
  const k = secili(); if (!k) return null;
  const set = entry.exercises.reduce((n, e) => n + (e.setDetails ? e.setDetails.filter((x) => x.type !== 'W').length : e.sets), 0);
  return konusan(k, rekor > 0 ? SOZ[k].sonRekor : SOZ[k].son(set), rekor > 0 ? 'kupa' : 'dinlen', true);
}
