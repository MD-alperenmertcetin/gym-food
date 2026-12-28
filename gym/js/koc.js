// Akıllı Koç ekranı: kartlar tek geçişte, ekranda görünecekleri sırayla kurulur
import { renderActivityPanel, renderCoachPanel, renderMovementPanel, buildMuscleMapPanel } from './analiz.js';
import { createPageTopNav, renderView } from './gezinti.js';
import { getCoachPreferences, saveCoachPreferences } from './istatistik.js';
import { renderCoachSummary, renderImportedDraftCard, renderProgramCompareCard, renderReadinessCard, renderRepPRCard, renderScheduleCard, renderWeeklyReportCard } from './kockartlari.js';
import { buildCoachOverview } from './kocozeti.js';
import { renderAdaptiveBuilder, renderExerciseLibrary, renderVersionManager } from './programaraclari.js';

const secenek = (degerler, secili) => degerler.map(([v, ad]) => `<option value="${v}" ${String(v) === String(secili) ? 'selected' : ''}>${ad}</option>`).join('');
function tercihKarti() {
  const p = getCoachPreferences(), card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Koç tercihleri</h3>
    <div class="feature-row coach-preferences">
      <label class="feature-muted">Hedef<select class="coach-pref" data-pref="goal">${secenek([['hypertrophy', 'Kas gelişimi'], ['strength', 'Güç'], ['general', 'Genel kondisyon']], p.goal)}</select></label>
      <label class="feature-muted">Ekipman<select class="coach-pref" data-pref="equipment">${secenek([['gym', 'Salon'], ['dumbbell', 'Dambıl / ev'], ['bodyweight', 'Vücut ağırlığı']], p.equipment)}</select></label>
      <label class="feature-muted">Haftalık gün<select class="coach-pref" data-pref="trainingDays">${secenek([1, 2, 3, 4, 5, 6, 7].map(n => [n, `${n} gün`]), p.trainingDays)}</select></label>
    </div>`;
  card.querySelectorAll('.coach-pref').forEach(select => {
    select.onchange = () => { saveCoachPreferences({ [select.dataset.pref]: select.dataset.pref === 'trainingDays' ? Number(select.value) : select.value }); renderView(); };
  });
  return card;
}
function panel(id, ciz) {
  const el = document.createElement('section');
  el.className = 'feature-card tf3-panel'; el.id = id;
  ciz(el);
  return el;
}

export function renderCoachingSection() {
  const main = document.getElementById('main');
  main.innerHTML = '';
  main.append(createPageTopNav('<b>Akıllı Koç & Aktivite</b>'), tercihKarti());
  [renderImportedDraftCard, renderCoachSummary, renderWeeklyReportCard, renderRepPRCard, renderReadinessCard, renderScheduleCard, renderProgramCompareCard].forEach(kart => kart(main));
  const koc = panel('tf3-coach-panel', renderCoachPanel);
  koc.querySelector('.tf4-coach-hero').insertAdjacentElement('afterend', buildCoachOverview());
  main.append(koc, buildMuscleMapPanel(), panel('tf3-activity-panel', renderActivityPanel), panel('tf3-movement-panel', renderMovementPanel));
  const araclar = document.createElement('div');
  araclar.id = 'trak-advanced-modules';
  [renderAdaptiveBuilder, renderExerciseLibrary, renderVersionManager].forEach(kart => kart(araclar));
  main.appendChild(araclar);
}
