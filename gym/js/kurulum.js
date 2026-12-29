// Hazır program: dört soru, sonra program ve haftalık takvim hazır
import { kaydet } from './depo.js';
import { S, oturum } from './durum.js';
import { getCoachPreferences, saveCoachPreferences } from './istatistik.js';
import { showAppToast, showConfirmModal } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';
import { programKur } from './programkur.js';

const SORULAR = [
  ['trainingDays', 'Haftada kaç gün?', [[2, '2 gün'], [3, '3 gün'], [4, '4 gün'], [5, '5 gün'], [6, '6 gün']]],
  ['equipment', 'Nerede çalışıyorsun?', [['gym', 'Salonda'], ['dumbbell', 'Evde, dambılla'], ['bodyweight', 'Evde, aletsiz']]],
  ['level', 'Ne kadardır düzenli ağırlık çalışıyorsun?', [['yeni', 'Yeni başlıyorum'], ['orta', '6 aydan uzun süredir'], ['ileri', '2 yıldan uzun süredir']]],
  ['goal', 'Neyi istiyorsun?', [['hypertrophy', 'Kas geliştirmek'], ['strength', 'Güçlenmek'], ['general', 'Formda kalmak']]]
];
const GUNLER = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
let adim = 0, cevap = {};

// Programın ilk günü, sıradaki antrenman gününe denk gelir (0 pazartesi)
export function takvimKur(program, bugun = (gunZamani().getDay() + 6) % 7) {
  const g = GUNLER[program.days.length], bas = Math.max(0, g.findIndex(x => x >= bugun));
  return program.days.map((d, i) => ({ weekday: g[(bas + i) % g.length], programId: program.id, dayId: d.id }));
}
function bitir() {
  const p = programKur({ name: `${cevap.trainingDays} günlük ${{ hypertrophy: 'kas', strength: 'güç', general: 'form' }[cevap.goal]} programım`, days: cevap.trainingDays, goal: cevap.goal, equipment: cevap.equipment, level: cevap.level });
  saveCoachPreferences({ ...getCoachPreferences(), ...cevap });
  const takvimVar = oturum().__meta_weekly_schedule?.length, takvimiKoy = () => { oturum().__meta_weekly_schedule = takvimKur(p); return kaydet(); };
  S.veri.saved_programs.push(p); adim = 0; cevap = {}; if (takvimVar) kaydet(); else takvimiKoy();
  showAppToast('Programın hazır. Kiloları ilk antrenmanda gir.');
  if (takvimVar) showConfirmModal('Haftalık takvimin de bu programa göre değişsin mi?', takvimiKoy, 'Takvim');
  return p;
}
export function kurulumKarti(yenile, pencerede = false) {
  const kart = document.createElement('section'), [alan, soru, l] = SORULAR[adim];
  kart.className = 'bugun-kart kurulum';
  kart.innerHTML = `<small>${pencerede ? 'Soru' : 'İlk programını kur ·'} ${adim + 1}/${SORULAR.length}</small><h2>${soru}</h2><div class="cevaplar">${l.map(([v, ad]) => `<button type="button" data-v="${v}">${ad}</button>`).join('')}</div>${adim ? '<button type="button" class="yorgun" data-geri>Geri</button>' : pencerede ? '' : '<div class="kurulum-diger"><button type="button" data-git="3">Kendim kurayım</button><button type="button" data-git="4">Arkadaşımdan alayım</button></div>'}`;
  kart.addEventListener('click', (e) => {
    const b = e.target.closest('button'); let p; if (!b || b.dataset.git) return;
    if ('geri' in b.dataset) adim--; else { cevap[alan] = alan === 'trainingDays' ? Number(b.dataset.v) : b.dataset.v; if (adim < SORULAR.length - 1) adim++; else p = bitir(); }
    yenile(p);
  });
  return kart;
}
