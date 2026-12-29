/* Hazır programı kurar. Önce günlerin hareket sırası seçilir, sonra setler haftalık hedefe ulaşana kadar dağıtılır.
   Dayanaklar (KAYNAKLAR uygulamada da gösterilir):
   - Kas için haftada kas başına en az 10 set (ACSM 2026). Fazlası da işe yarar ama her ek setin katkısı küçülür (Pelland 2026).
   - Yardımcı kas yarım set sayılır (Pelland 2026). Bir günde bir kasa 11 setten sonrası fark edilmiyor (Remmert 2026).
   - Güç için ağır yük (en çok kaldırılanın %80'i ve üstü), 2-3 set, günün başında, haftada en az 2 kez (ACSM 2026).
   - Kas için mola 60 saniyeden uzun, 90'ın üstü fark etmiyor (Singer 2024).
   - Hareket seçimi: oturarak leg curl, baş üstü triceps, ayakta baldır, leg press yanında leg extension (Maeo, Kinoshita).
   - Çeşit az ve sabit: aynı hareketler her hafta tekrarlanır (Kassiano 2022).
   Seviyeye göre 10, 14 ve 18 set basamakları araştırmada yazmaz; "10'dan başla, alıştıkça artır" yorumudur. */
import { EXERCISE_DB } from './hareket-verisi.js';
import { kasBilgisi } from './hareketler.js';
import { cpUid } from './ortak.js';
import { bolgeyeGore } from './sirala.js';

export const KAYNAKLAR = [
  ['Haftada kas başına en az 10 set kas gelişimini artırıyor. Güç için ağır yük, 2-3 set ve haftada en az 2 gün.', 'ACSM kılavuzu, 2026', '10.1249/MSS.0000000000003897'],
  ['Set arttıkça kazanç da artıyor, ama her ek setin katkısı küçülüyor. Yardımcı kası yarım saymak en iyi uyan yöntem.', 'Pelland, 2026', '10.1007/s40279-025-02344-w'],
  ['Vakti az olana kas başına haftada en az 4 set, bir itiş, bir çekiş ve bir bacak hareketi yetiyor.', 'Iversen, 2021', '10.1007/s40279-021-01490-1'],
  ['Bir günde bir kasa yaklaşık 11 setten sonrası fark edilir bir şey katmıyor.', 'Remmert, 2026', '10.1007/s40279-026-02590-6'],
  ['Kas için seti tükenişe yakın bitirmek işe yarıyor. Güçte belirgin fark yok.', 'Robinson, 2024', '10.1007/s40279-024-02069-2'],
  ['Mola 60 saniyeden uzun olsun, 90 saniyenin üstü kas için fark etmiyor.', 'Singer, 2024', '10.3389/fspor.2024.1429789'],
  ['Hedef set aynıysa tüm vücut ya da bölünmüş program fark etmiyor.', 'Ramos-Campo, 2024', '10.1519/JSC.0000000000004774'],
  ['Zıt kasları süper set yapmak süreyi kısaltıyor, kazancı azaltmıyor.', 'Zhang, 2025', '10.1007/s40279-025-02176-8'],
  ['Baş üstü triceps, kolu yanda tutmaktan daha çok büyütüyor.', 'Maeo, 2023', '10.1080/17461391.2022.2100279'],
  ['Oturarak leg curl, yatarak yapılandan daha etkili.', 'Maeo, 2021', '10.1249/MSS.0000000000002523'],
  ['Baldırda ayakta yapmak oturarak yapmaktan çok daha etkili.', 'Kinoshita, 2023', '10.3389/fphys.2023.1272106'],
  ['Leg press ön bacağın bir parçasını büyütmüyor, onun için leg extension gerekiyor.', 'Kinoshita, 2026', '10.1249/MSS.0000000000003957']
];
const DB = new Map(Object.entries(EXERCISE_DB).flatMap(([muscleKey, l]) => l.map(h => [h.name, { ...h, muscleKey }])));

/* Yuva: hareketin programdaki görevi. Her alet için [yeni başlayan, diğerleri]; tek ad ikisi için de geçerli.
   Aletin karmaşıklığı kazancı değiştirmediği için (ACSM 2026) yeni başlayan öğrenmesi kolay olanla başlar. */
const HAREKET = {
  gym: {
    squat: ['Leg Press', 'Back Squat (High Bar)'], squat2: ['Goblet Squat', 'Leg Press'], ext: ['Leg Extension'], hinge: ['Romanian Deadlift (Dumbbell)', 'Romanian Deadlift (Barbell)'], curl: ['Seated Leg Curl'], thrust: ['Hip Thrust (Machine)', 'Hip Thrust (Barbell)'],
    press: ['Dumbbell Bench Press', 'Barbell Bench Press'], press2: ['Machine Chest Press', 'Incline Dumbbell Press'], fly: ['Pec Deck / Machine Fly'], cekis: ['Lat Pulldown (Wide Grip)'], row: ['Seated Cable Row (Close Grip)'], row2: ['Chest-Supported Dumbbell Row'],
    omuz: ['Machine Shoulder Press', 'Dumbbell Shoulder Press'], yan: ['Lateral Raise (Dumbbell)'], arka: ['Reverse Pec Deck (Machine)'], bi: ['Dumbbell Curl (Alternating)', 'Incline Dumbbell Curl'], bi2: ['Hammer Curl (Dumbbell)'], tri: ['Overhead Triceps Extension (Cable Rope)'], tri2: ['Triceps Pushdown (Rope)'],
    baldir: ['Standing Calf Raise (Machine)'], karin: ['Cable Crunch'], karin2: ['Reverse Crunch', 'Hanging Knee Raise']
  },
  dumbbell: {
    squat: ['Goblet Squat'], squat2: ['Reverse Lunge', 'Bulgarian Split Squat'], ext: ['Step-up'], hinge: ['Romanian Deadlift (Dumbbell)'], curl: ['Single-Leg RDL'], thrust: ['Glute Bridge', 'Single-Leg Hip Thrust'],
    press: ['Dumbbell Bench Press'], press2: ['Push-up', 'Incline Dumbbell Press'], fly: ['Dumbbell Fly'], cekis: ['One-Arm Dumbbell Row'], row: ['Chest-Supported Dumbbell Row'], row2: ['Dumbbell Pullover (Lat Focus)'],
    omuz: ['Dumbbell Shoulder Press'], yan: ['Lateral Raise (Dumbbell)'], arka: ['Rear Delt Fly (Dumbbell)'], bi: ['Dumbbell Curl (Alternating)', 'Incline Dumbbell Curl'], bi2: ['Hammer Curl (Dumbbell)'], tri: ['Overhead Triceps Extension (Dumbbell)'], tri2: ['Skull Crusher (Dumbbell)'],
    baldir: ['Standing Calf Raise (Dumbbell)'], karin: ['Reverse Crunch'], karin2: ['Bicycle Crunch']
  },
  bodyweight: {
    squat: ['Reverse Lunge', 'Bulgarian Split Squat'], squat2: ['Step-up'], ext: ['Walking Lunge'], hinge: ['Single-Leg RDL'], curl: ['Single-Leg RDL'], thrust: ['Glute Bridge', 'Single-Leg Hip Thrust'],
    press: ['Push-up'], press2: ['Push-up', 'Deficit Push-up'], fly: null, cekis: ['Inverted Row (Bodyweight)', 'Pull-up'], row: ['Inverted Row (Bodyweight)'], row2: ['Inverted Row (Bodyweight)', 'Chin-up'],
    omuz: ['Pike Push-up'], yan: null, arka: null, bi: null, bi2: null, tri: ['Bench Dips', 'Diamond Push-up'], tri2: ['Bench Dips'], baldir: ['Single-Leg Calf Raise'], karin: ['Reverse Crunch'], karin2: ['Bicycle Crunch']
  }
};
// Güç yapılan harekete özgüdür; amaç güçse halter hareketleri haftada iki kez tekrarlanır
const GUC = { squat: 'Back Squat (High Bar)', squat2: 'Back Squat (High Bar)', press: 'Barbell Bench Press', press2: 'Barbell Bench Press', omuz: 'Overhead Press (Barbell)', row: 'Barbell Row (Overhand)', hinge: 'Romanian Deadlift (Barbell)' };
const ANA = ['squat', 'squat2', 'press', 'press2', 'omuz', 'row', 'cekis', 'hinge'];

// Sıra önemli: ağır ve çok eklemli olan başta. Sondakiler yer kalmazsa düşer.
const GUNLER = {
  2: [['Tüm Vücut A', 'squat press row curl yan tri karin'], ['Tüm Vücut B', 'hinge press2 cekis squat2 omuz bi baldir']],
  3: [['Tüm Vücut A', 'squat press row curl yan tri baldir'], ['Tüm Vücut B', 'hinge press2 cekis ext bi karin'], ['Tüm Vücut C', 'squat2 press row thrust omuz arka baldir']],
  4: [['Üst A', 'press row omuz cekis yan bi tri'], ['Alt A', 'squat hinge ext curl baldir karin'], ['Üst B', 'press2 cekis fly row arka yan bi2 tri2'], ['Alt B', 'thrust squat2 ext curl baldir karin2']],
  5: [['Push', 'press omuz press2 yan tri'], ['Pull', 'cekis row arka bi bi2'], ['Legs', 'squat hinge ext curl baldir karin'], ['Üst', 'press2 row fly cekis yan bi tri2'], ['Alt', 'thrust squat2 ext curl baldir karin2']],
  6: [['Push A', 'press omuz fly yan tri'], ['Pull A', 'cekis row arka bi'], ['Legs A', 'squat hinge ext curl baldir karin'], ['Push B', 'press2 press fly yan tri2'], ['Pull B', 'row cekis row2 arka bi2'], ['Legs B', 'thrust squat2 ext curl baldir karin2']]
};
// Aletsizde ayrı çekiş günü dolmaz; üst ve alt vücut dönüşümlü gider
const EV4 = [['Üst A', 'press row omuz cekis tri'], ['Alt A', 'squat hinge ext baldir karin'], ['Üst B', 'press2 cekis omuz row2 tri2'], ['Alt B', 'thrust squat2 ext curl baldir karin2']];
const ALETSIZ = { 4: EV4, 5: [...EV4, ['Tüm Vücut', 'squat press row thrust omuz karin']], 6: [...EV4, ['Üst C', 'press cekis omuz row tri'], ['Alt C', 'squat ext curl thrust baldir karin']] };
// Kalça squat, leg press ve RDL'de asıl çalışan kaslardan olduğu hâlde yarım sayılır; ayrı hedefi bu yüzden daha düşük
export const BUYUK_KASLAR = ['gogus', 'sirt', 'quad', 'hamstring', 'omuz'], ORTA = ['biceps', 'triceps', 'kalca'], SEVIYE = { yeni: 0, orta: 1, ileri: 2 };
// [büyük kas, kol, baldır ve karın] haftalık hedef; gün: günün en çok seti; hareket: bir hareketin en çok seti
const HEDEF = {
  hypertrophy: { set: [[10, 8, 6], [14, 11, 8], [18, 14, 10]], gun: [18, 22, 25], hareket: [3, 4, 4] },
  strength: { set: [[10, 6, 5], [12, 8, 6], [14, 9, 6]], gun: [16, 19, 22], hareket: [3, 3, 4] },
  general: { set: [[6, 4, 4], [8, 5, 4], [10, 6, 5]], gun: [13, 15, 18], hareket: [3, 3, 3] }
};
const GUN_SINIRI = 11;
export const haftalikHedef = (kas, amac, seviye) => HEDEF[amac].set[SEVIYE[seviye]][BUYUK_KASLAR.includes(kas) ? 0 : ORTA.includes(kas) ? 1 : 2];
// Yan yana gelince süper set olan zıt çiftler. Salonda yalnız aynı köşede yapılabilenler.
const cift = (a, b, alet) => { const c = [a, b].map(x => x.replace(/\d/, '')).sort().join('+'); return c === 'bi+tri' || (alet === 'gym' ? c === 'curl+ext' : ['press+row', 'cekis+press'].includes(c)); };

function tekrarMola(yuva, h, amac, s, alet) {
  if (amac === 'strength' && ANA.includes(yuva) && alet !== 'bodyweight') { const hafif = /2$/.test(yuva) || ['hinge', 'cekis'].includes(yuva) || alet !== 'gym'; return [hafif ? '6-8' : ['5-8', '4-6', '3-5'][s], 180]; }
  if (h.muscleKey === 'baldir' || h.muscleKey === 'karin') return ['10-15', 60];
  if (alet === 'bodyweight') return [/Pull-up|Chin-up|Pike/.test(h.name) ? '5-12' : '8-20', 90];
  const bilesik = h.type === 'compound'; return [bilesik ? (amac === 'general' || !s ? '8-12' : '6-10') : '10-15', bilesik ? (amac === 'general' ? 90 : 120) : 75];
}
export function programKur({ name, days, goal = 'hypertrophy', equipment = 'gym', level = 'yeni' }) {
  const s = SEVIYE[level] ?? 0, H = HEDEF[goal], tablo = HAREKET[equipment], hedef = (k) => haftalikHedef(k, goal, level), enCok = H.hareket[s] + (!s && goal !== 'general' && (days <= 3 || equipment === 'bodyweight') ? 1 : 0), gunSiniri = H.gun[s] + (days <= 3 ? 4 : 0); // az gün gelen, günde biraz daha çok yapar
  const gunler = ((equipment === 'bodyweight' && ALETSIZ[days]) || GUNLER[days]).map(([ad, l]) => {
    const secili = [];
    for (const yuva of l.split(' ')) { const adlar = goal === 'strength' && equipment === 'gym' && GUC[yuva] ? [GUC[yuva]] : tablo[yuva], h = adlar && DB.get(adlar[Math.min(s ? 1 : 0, adlar.length - 1)]); if (h && !secili.some(x => x.h.name === h.name)) secili.push({ yuva, h, set: goal === 'strength' && ANA.includes(yuva) ? 3 : 2, kas: kasBilgisi(h) }); }
    while (secili.reduce((n, x) => n + x.set, 0) > gunSiniri) secili.pop(); // sığmayan son hareketler düşer
    return { ad, l: secili };
  });
  const pay = (x, k) => (x.kas.muscleKey === k ? 1 : x.kas.secondary.includes(k) ? .5 : 0), gunluk = (g, k) => g.l.reduce((n, x) => n + x.set * pay(x, k), 0), hafta = (k) => gunler.reduce((n, g) => n + gunluk(g, k), 0), top = (g) => g.l.reduce((n, x) => n + x.set, 0);
  // En geride kalan kasa, o kası çalıştıran en az setli harekete birer set ekle
  const kaslar = [...BUYUK_KASLAR, ...ORTA, 'baldir', 'karin'];
  for (let tur = 0; tur < 200; tur++) {
    const acik = kaslar.map(k => [k, 1 - hafta(k) / hedef(k)]).filter(([, a]) => a > .001).sort((a, b) => b[1] - a[1]); let eklendi = false;
    for (const [k] of acik) {
      const aday = gunler.flatMap(g => g.l.filter(x => x.kas.muscleKey === k && x.set < enCok && top(g) < gunSiniri && [k, ...x.kas.secondary].every(m => gunluk(g, m) + pay(x, m) <= GUN_SINIRI)).map(x => [x, x.set * 100 + gunluk(g, k) * 10 + top(g)])).sort((a, b) => a[1] - b[1])[0];
      if (aday) { aday[0].set++; eklendi = true; break; }
    }
    if (!eklendi) break;
  }
  // Aynı bölge peş peşe gelir. Güçte ağır halter hareketleri yine en başta kalır (ACSM 2026: günün başında yapılan daha çok gelişiyor)
  gunler.forEach(g => { const sirala = (l) => bolgeyeGore(l.map(x => ({ ...x.h, x }))).map(h => h.x), agir = goal === 'strength' ? g.l.filter(x => ANA.includes(x.yuva)) : []; g.l = [...sirala(agir), ...sirala(g.l.filter(x => !agir.includes(x)))]; });
  const not = goal === 'strength' ? 'Ana hareketlerde 2-3 tekrar daha yapabilecekken bırak, molayı kısaltma.' : level === 'yeni' ? 'İlk hafta hafif başla. Sonra her seti 2-3 tekrar daha yapabilecekken bitir.' : 'Her seti 1-2 tekrar daha yapabilecekken bitir.';
  return { id: cpUid(), name, createdAt: new Date().toISOString(), days: gunler.map(g => {
    const exercises = g.l.map(({ yuva, h, set }) => { const [reps, mola] = tekrarMola(yuva, h, goal, s, equipment); return { id: cpUid(), name: h.name, muscleKey: h.muscleKey, sets: set, reps, sr: `${set}x${reps}`, rest: `${mola} sn`, start: 0, superset: false, secondaryMuscles: h.secondaryMuscles || [] }; });
    if (goal !== 'strength') for (let i = 0; i < exercises.length - 1; i++) if (cift(g.l[i].yuva, g.l[i + 1].yuva, equipment)) { const n = Math.max(exercises[i].sets, exercises[i + 1].sets); for (const e of [exercises[i], exercises[i + 1]]) { e.sets = n; e.sr = `${n}x${e.reps}`; } exercises[i++].superset = true; }
    return { id: cpUid(), name: g.ad, title: g.ad, shortLabel: g.ad, note: not, exercises };
  }) };
}
