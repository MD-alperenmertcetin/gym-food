// Koç ekranındaki kartlar: özet, rapor, rekorlar, hazır oluş, takvim, karşılaştırma
import { kaydet, kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { renderView } from './gezinti.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getExerciseInfo } from './hareketler.js';
import { escapeHtml, showAppToast } from './ortak.js';

const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function plannedSetCount(exercise) {
  const raw = exercise?.sr || exercise?.sets || 3;
  const match = String(raw).match(/^\s*(\d+)/);
  return Math.max(1, Number.parseInt(match?.[1] || raw, 10) || 3);
}

function muscleLabel(key) {
  return (MUSCLE_LABELS[key]) || key || 'Bilinmeyen';
}

function getSchedule() {
  const state = oturum();
  if (!Array.isArray(state.__meta_weekly_schedule)) state.__meta_weekly_schedule = [];
  return state.__meta_weekly_schedule;
}

function saveScheduleItem(weekday, programId, dayId) {
  const schedule = getSchedule().filter(item => Number(item.weekday) !== Number(weekday));
  if (programId && dayId) schedule.push({ weekday: Number(weekday), programId, dayId });
  oturum().__meta_weekly_schedule = schedule;
  kaydetSonra();
}

export function renderScheduleCard(container) {
  const card = document.createElement('details');
  card.className = 'acilir';
  const programs = S.veri.saved_programs;
  const schedule = getSchedule();
  card.innerHTML = `
    <summary>Haftalık takvim${schedule.length ? '' : ': boş'}</summary>
    <div><p class="feature-muted">Bugün ekranı antrenmanını buna göre önerir. Boş bırakırsan sıradaki günü önerir.</p><div class="trak-v2-schedule-list"></div></div>
  `;
  const list = card.querySelector('.trak-v2-schedule-list');
  WEEKDAYS.forEach((weekday, index) => {
    const current = schedule.find(item => Number(item.weekday) === index);
    const row = document.createElement('div');
    row.className = 'trak-v2-week-row';
    row.innerHTML = `<div class="trak-v2-weekday">${weekday}</div><div><select class="trak-v2-input"></select></div>`;
    const select = row.querySelector('select');
    const options = [{ value: '', label: 'Dinlenme' }];
    programs.forEach(program => (program.days || []).forEach((day, dayIndex) => {
      options.push({ value: `${program.id}::${day.id}`, label: `${program.name} · ${day.name || day.title || `Gün ${dayIndex + 1}`}` });
    }));
    select.innerHTML = options.map(o => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join('');
    select.value = current ? `${current.programId}::${current.dayId}` : '';
    select.onchange = () => {
      const [programId, dayId] = select.value.split('::');
      saveScheduleItem(index, programId, dayId);
      showAppToast(`${weekday}: plan güncellendi.`);
    };
    list.appendChild(row);
  });
  if (!programs.length) list.insertAdjacentHTML('beforeend', '<div class="trak-v2-muted" style="margin-top:8px">Önce Antrenman Listelerim bölümünden bir program kaydet.</div>');
  container.appendChild(card);
}

function programMuscleBreakdown(program) {
  const totals = {};
  (program?.days || []).forEach(day => (day.exercises || []).forEach(ex => {
    const sets = Number(ex.sets) || plannedSetCount(ex);
    const info = getExerciseInfo(ex.name);
    const primary = ex.muscleKey || info.muscleKey;
    if (primary) totals[primary] = (totals[primary] || 0) + sets;
    (ex.secondaryMuscles || info.secondaryMuscles || []).forEach(m => { totals[m] = (totals[m] || 0) + sets * 0.5; });
  }));
  return totals;
}

export function renderProgramCompareCard(container) {
  const programs = S.veri.saved_programs;
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `<h3>Program karşılaştırma</h3><div class="feature-muted">Programların planlanan kas grubu set katkılarını karşılaştır. Bu, gerçek antrenman hacmi değil, program taslağındaki planlanan hacimdir.</div>`;
  if (programs.length < 2) {
    card.insertAdjacentHTML('beforeend', '<div class="trak-v2-muted" style="margin-top:10px">Karşılaştırma için en az iki kayıtlı program gerekli.</div>');
    container.appendChild(card);
    return;
  }
  const selects = document.createElement('div');
  selects.className = 'trak-v2-form-grid';
  selects.innerHTML = `<label class="trak-v2-field">Program A<select class="trak-v2-input" id="trak-v2-program-a"></select></label><label class="trak-v2-field">Program B<select class="trak-v2-input" id="trak-v2-program-b"></select></label>`;
  card.appendChild(selects);
  [selects.querySelector('#trak-v2-program-a'), selects.querySelector('#trak-v2-program-b')].forEach((select, idx) => {
    select.innerHTML = programs.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('');
    select.value = programs[Math.min(idx, programs.length - 1)].id;
  });
  const result = document.createElement('div');
  result.className = 'trak-v2-card';
  card.appendChild(result);
  const update = () => {
    const a = programs.find(p => String(p.id) === selects.querySelector('#trak-v2-program-a').value) || programs[0];
    const b = programs.find(p => String(p.id) === selects.querySelector('#trak-v2-program-b').value) || programs[1];
    const av = programMuscleBreakdown(a);
    const bv = programMuscleBreakdown(b);
    const keys = [...new Set([...Object.keys(av), ...Object.keys(bv)])];
    result.innerHTML = `<div class="trak-v2-card-title">${escapeHtml(a.name)} ↔︎ ${escapeHtml(b.name)}</div>` + keys.map(key => {
      const x = Math.round((av[key] || 0) * 10) / 10;
      const y = Math.round((bv[key] || 0) * 10) / 10;
      return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 48px 48px;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:11px"><span>${escapeHtml(muscleLabel(key))}</span><b style="text-align:right;color:var(--accent)">${x}</b><b style="text-align:right;color:var(--sky)">${y}</b></div>`;
    }).join('');
    result.insertAdjacentHTML('beforeend', '<div class="trak-v2-muted" style="margin-top:7px">Sütunlar sırasıyla A ve B programlarının haftalık plan set katkısını gösterir. Yardımcı kaslar 0,5 katsayısıyla sayılır.</div>');
  };
  selects.querySelectorAll('select').forEach(select => select.onchange = update);
  update();
  container.appendChild(card);
}

export function renderImportedDraftCard(container) {
  const pending = oturum().__meta_imported_draft;
  if (!pending || !Array.isArray(pending.days)) return;
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Yedekten gelen taslak</h3>
    <div class="feature-muted">${escapeHtml(pending.name || 'İsimsiz program')} adlı taslak yedekten alındı. Mevcut taslağını korumak için ayrı bekletiliyor.</div>
    <div class="trak-v2-actions"><button class="feature-action" id="trak-v2-restore-draft">Taslağı editöre yükle</button><button class="feature-action" id="trak-v2-dismiss-draft">Bekleyen taslağı sil</button></div>
  `;
  card.querySelector('#trak-v2-restore-draft').onclick = async () => {
    S.veri.custom_program = pending;
    delete oturum().__meta_imported_draft;
    await kaydet();
    S.currentDay = 3;
    S.currentSubDay = 0;
    renderView();
    showAppToast('Yedekten gelen taslak editöre yüklendi.');
  };
  card.querySelector('#trak-v2-dismiss-draft').onclick = async () => {
    delete oturum().__meta_imported_draft;
    await kaydet();
    renderView();
  };
  container.appendChild(card);
}
