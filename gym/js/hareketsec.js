// Hareket seçme penceresi: daha önce yaptıkların üstte, arama, kas süzgeci, kendi hareketini ekleme
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getCustomExercises, getMergedExerciseDB, saveCustomExercises } from './hareketler.js';
import { getAllPRMap } from './istatistik.js';
import { escapeHtml, normalizeExerciseName } from './ortak.js';
import { pencereAc } from './pencere.js';

const sade = normalizeExerciseName;
const gorselAra = (ad) => window.open(`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${ad} exercise form`)}`, '_blank', 'noopener');
/* secince(hareket) her seçimde çağrılır. coklu ise pencere açık kalır.
   ust: listenin üstüne konacak öğe. haric: gösterilmeyecek adlar. */
export function hareketSec({ baslik, kas = '', haric = [], coklu = false, ust = null, secince }) {
  const { d, govde, kapat } = pencereAc(baslik, 'hareket-sec'), gizli = new Set(haric.map(sade)), eklenen = new Set();
  const son = new Map(getAllPRMap().map(h => [sade(h.name), h]));
  const ara = document.createElement('input'), suz = document.createElement('div'), liste = document.createElement('div');
  ara.type = 'search'; ara.placeholder = 'Hareket ara'; ara.setAttribute('aria-label', 'Hareket ara'); ara.autocomplete = 'off'; ara.enterKeyHint = 'search';
  suz.className = 'kas-suz'; liste.className = 'hareket-listesi';
  const secildi = (h) => { secince(h); if (!coklu) return kapat(); eklenen.add(sade(h.name)); d.querySelector('.pencere-kapat').textContent = `Bitti (${eklenen.size})`; ciz(); };
  function ciz() {
    const q = sade(ara.value), hepsi = Object.entries(getMergedExerciseDB()).flatMap(([k, l]) => l.map(h => ({ ...h, muscleKey: k }))).filter(h => !gizli.has(sade(h.name)));
    const uyan = hepsi.filter(h => (!kas || h.muscleKey === kas) && (!q || sade(h.name).includes(q) || sade(MUSCLE_LABELS[h.muscleKey]).includes(q))), puan = (h) => son.get(sade(h.name))?.series.length || (h.isCustom ? .5 : 0);
    uyan.sort((a, b) => puan(b) - puan(a));
    suz.replaceChildren(...[['', 'Hepsi'], ...Object.entries(MUSCLE_LABELS)].map(([k, ad]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; b.setAttribute('aria-pressed', String(k === kas)); b.onclick = () => { kas = k; ciz(); liste.scrollTop = 0; }; return b; }));
    liste.replaceChildren(...uyan.slice(0, 80).map(h => {
      const s = document.createElement('div'), b = document.createElement('button'), g = document.createElement('button'), eski = son.get(sade(h.name)), var_ = eklenen.has(sade(h.name));
      s.className = 'hareket-satiri'; b.type = g.type = 'button'; b.className = 'sec'; g.className = 'gor'; g.textContent = 'Gör'; g.setAttribute('aria-label', `${h.name} görsellerine bak`); g.onclick = () => gorselAra(h.name);
      b.innerHTML = `<b>${escapeHtml(h.name)}</b><small>${var_ ? 'Eklendi' : eski?.last ? `Son ${eski.last.weight.toLocaleString('tr-TR')} kg` : escapeHtml(MUSCLE_LABELS[h.muscleKey])}</small>`; b.classList.toggle('eklendi', var_); b.onclick = () => secildi(h); s.append(b, g); return s;
    }));
    const yazi = ara.value.trim().slice(0, 90);
    if (yazi && !hepsi.some(h => sade(h.name) === q)) {
      const f = document.createElement('div'); f.className = 'kendi-hareketin';
      f.innerHTML = `<p>Listede yok mu? Kasını seç, ekle.</p><select aria-label="Çalıştırdığı kas">${Object.entries(MUSCLE_LABELS).map(([k, ad]) => `<option value="${k}" ${k === (kas || 'gogus') ? 'selected' : ''}>${ad}</option>`).join('')}</select><button type="button">“${escapeHtml(yazi)}” ekle</button>`;
      f.querySelector('button').onclick = () => { const h = { name: yazi, muscleKey: f.querySelector('select').value, reps: '8-12', type: 'izolasyon', secondaryMuscles: [] }; saveCustomExercises([...getCustomExercises(), h]); secildi(h); };
      liste.append(f);
    }
  }
  ara.oninput = ciz; if (ust) govde.append(ust); govde.append(ara, suz, liste); ciz();
}
