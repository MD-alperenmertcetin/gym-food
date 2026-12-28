// Koç ekranındaki kartlar: özet, rapor, rekorlar, hazır oluş, takvim, karşılaştırma
import { kaydet, kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { renderView } from './gezinti.js';
import { buildLineChartSVG } from './grafik.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getExerciseInfo } from './hareketler.js';
import { GUN_MS, aggregateMuscleVolume, aggregateWeeklyWorkouts, calismaSeti, getDashboardStats, hareketHacmi } from './istatistik.js';
import { renderCoachingSection } from './koc.js';
import { escapeHtml, getLocalDateKey, normalizeExerciseName, showAppToast } from './ortak.js';

const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function plannedSetCount(exercise) {
  const raw = exercise?.sr || exercise?.sets || 3;
  const match = String(raw).match(/^\s*(\d+)/);
  return Math.max(1, Number.parseInt(match?.[1] || raw, 10) || 3);
}

function muscleLabel(key) {
  return (MUSCLE_LABELS[key]) || key || 'Bilinmeyen';
}

function getTodayReadiness() {
  const all = oturum().__meta_readiness || {};
  return all[getLocalDateKey(new Date())] || null;
}

function saveReadiness(record) {
  const state = oturum();
  state.__meta_readiness ||= {};
  state.__meta_readiness[getLocalDateKey(new Date())] = {
    date: getLocalDateKey(new Date()),
    sleepHours: Math.max(0, Math.min(24, Number(record.sleepHours) || 0)),
    fatigue: Math.max(1, Math.min(5, Number(record.fatigue) || 3)),
    soreness: Math.max(1, Math.min(5, Number(record.soreness) || 3)),
    motivation: Math.max(1, Math.min(5, Number(record.motivation) || 3)),
    updatedAt: new Date().toISOString()
  };
  kaydetSonra();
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

function makeField(label, id, options, selected) {
  return `<label class="trak-v2-field">${escapeHtml(label)}<select class="trak-v2-input" id="${id}">${options.map(o => `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(selected) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}</select></label>`;
}

export function renderReadinessCard(container) {
  const saved = getTodayReadiness() || { sleepHours: 7.5, fatigue: 3, soreness: 2, motivation: 3 };
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Günlük hazır oluş kaydı</h3>
    <div class="feature-muted">Uyku, yorgunluk, kas ağrısı ve motivasyonunu kaydet. Bu bilgiler tanı veya doğrudan toparlanma ölçümü değildir; antrenman verilerinin yorumlanmasına yardımcı olur.</div>
    <div class="trak-v2-form-grid">
      ${makeField('Uyku süresi', 'trak-v2-sleep', [
        {value:'4',label:'4 saat veya az'},{value:'5',label:'5 saat'},{value:'6',label:'6 saat'},
        {value:'7',label:'7 saat'},{value:'8',label:'8 saat'},{value:'9',label:'9 saat'},{value:'10',label:'10+ saat'}
      ], Math.min(10, Math.max(4, Math.round(saved.sleepHours || 7))))}
      ${makeField('Yorgunluk · 1 iyi / 5 yüksek', 'trak-v2-fatigue', [1,2,3,4,5].map(n => ({value:n,label:`${n}/5`})), saved.fatigue)}
      ${makeField('Kas ağrısı · 1 yok / 5 yüksek', 'trak-v2-soreness', [1,2,3,4,5].map(n => ({value:n,label:`${n}/5`})), saved.soreness)}
      ${makeField('Motivasyon · 1 düşük / 5 yüksek', 'trak-v2-motivation', [1,2,3,4,5].map(n => ({value:n,label:`${n}/5`})), saved.motivation)}
    </div>
    <div class="trak-v2-actions"><button class="feature-action" id="trak-v2-save-readiness">Bugünkü kaydı sakla</button></div>
  `;
  card.querySelector('#trak-v2-save-readiness').onclick = () => {
    saveReadiness({
      sleepHours: Number(card.querySelector('#trak-v2-sleep').value),
      fatigue: Number(card.querySelector('#trak-v2-fatigue').value),
      soreness: Number(card.querySelector('#trak-v2-soreness').value),
      motivation: Number(card.querySelector('#trak-v2-motivation').value)
    });
    showAppToast('Günlük hazır oluş kaydı saklandı.');
    renderCoachingSection();
  };
  container.appendChild(card);
}

export function renderScheduleCard(container) {
  const card = document.createElement('section');
  card.className = 'feature-card';
  const programs = S.veri.saved_programs;
  const schedule = getSchedule();
  card.innerHTML = `
    <h3>Haftalık antrenman planı</h3>
    <div class="feature-muted">Kayıtlı program günlerini haftanın günlerine ata. Bu takvim planlamadır; antrenmanı otomatik başlatmaz veya programını değiştirmez.</div>
    <div class="trak-v2-schedule-list"></div>
  `;
  const list = card.querySelector('.trak-v2-schedule-list');
  WEEKDAYS.forEach((weekday, index) => {
    const current = schedule.find(item => Number(item.weekday) === index);
    const row = document.createElement('div');
    row.className = 'trak-v2-week-row';
    row.innerHTML = `<div class="trak-v2-weekday">${weekday}</div><div><select class="trak-v2-input"></select></div>`;
    const select = row.querySelector('select');
    const options = [{ value: '', label: 'Dinlenme / Plan yok' }];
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

function buildRepPRs(limit = 12) {
  const movements = new Map();
  S.gecmis.forEach(row => {
    const entry = row.workout_data || {};
    (entry.exercises || []).forEach(ex => {
      const name = String(ex.name || '').trim();
      if (!name) return;
      const key = normalizeExerciseName(name);
      const sets = Array.isArray(ex.setDetails) && ex.setDetails.length
        ? ex.setDetails.filter(set => set && set.type !== 'W' && Number(set.w) > 0 && Number(set.r) > 0)
        : [];
      if (!sets.length) return;
      if (!movements.has(key)) movements.set(key, { name, reps: new Map() });
      const movement = movements.get(key);
      sets.forEach(set => {
        const reps = Math.round(Number(set.r));
        const weight = Number(set.w);
        if (!Number.isFinite(reps) || reps < 1 || !Number.isFinite(weight) || weight <= 0) return;
        const prev = movement.reps.get(reps);
        if (!prev || weight > prev.weight) {
          movement.reps.set(reps, { weight, date: row.created_at });
        }
      });
    });
  });
  const rows = [];
  movements.forEach(movement => movement.reps.forEach((record, reps) => {
    rows.push({ name: movement.name, reps, ...record });
  }));
  return rows.sort((a, b) => b.weight - a.weight).slice(0, limit);
}

export function renderRepPRCard(container) {
  const prs = buildRepPRs(15);
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `<h3>Tekrar bazlı kişisel rekorlar</h3><div class="feature-muted">Geçmişte tamamlanmış çalışma setlerinde, her tekrar sayısı için kaydedilen en yüksek ağırlık. Isınma setleri dahil edilmez.</div>`;
  if (!prs.length) {
    card.insertAdjacentHTML('beforeend', '<div class="trak-v2-muted" style="margin-top:10px">Tekrar bazlı rekor oluşturmak için set detaylarında ağırlık ve tekrar kaydı bulunan antrenmanlar gerekli.</div>');
  } else {
    prs.forEach(pr => {
      const row = document.createElement('div');
      row.className = 'trak-v2-week-row';
      row.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      row.innerHTML = `<div><div style="font-size:12px;font-weight:700">${escapeHtml(pr.name)}</div><div class="trak-v2-muted">${new Date(pr.date).toLocaleDateString('tr-TR')}</div></div><div style="text-align:right;color:var(--accent);font:700 12px 'IBM Plex Mono'">${pr.weight} kg × ${pr.reps}</div>`;
      card.appendChild(row);
    });
  }
  container.appendChild(card);
}

export function renderWeeklyReportCard(container) {
  const currentStart = Date.now() - 7 * GUN_MS;
  const previousStart = Date.now() - 14 * GUN_MS;
  const report = { current: { sessions: 0, sets: 0, volume: 0 }, previous: { sessions: 0, sets: 0, volume: 0 } };
  S.gecmis.forEach(row => {
    const time = new Date(row.created_at).getTime();
    const bucket = time >= currentStart ? report.current : time >= previousStart ? report.previous : null;
    if (!bucket) return;
    bucket.sessions++;
    bucket.volume += Number(row.workout_data?.totalVolume) || (row.workout_data?.exercises || []).reduce((sum, ex) => sum + hareketHacmi(ex), 0);
    (row.workout_data?.exercises || []).forEach(ex => { bucket.sets += calismaSeti(ex); });
  });
  const delta = (a, b) => b > 0 ? `${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)}%` : (a > 0 ? 'Yeni kayıt' : '—');
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Haftalık rapor</h3>
    <div class="feature-muted">Son 7 gün ile önceki 7 günlük dönemin karşılaştırması. Eksik tonaj kayıtları toplam hacmi olduğundan düşük gösterebilir.</div>
    <div class="trak-v2-grid">
      <div class="trak-v2-stat"><small>Antrenman</small><strong>${report.current.sessions}</strong><span class="trak-v2-muted">${delta(report.current.sessions, report.previous.sessions)} önceki döneme göre</span></div>
      <div class="trak-v2-stat"><small>Çalışma seti</small><strong>${report.current.sets}</strong><span class="trak-v2-muted">${delta(report.current.sets, report.previous.sets)} önceki döneme göre</span></div>
      <div class="trak-v2-stat"><small>Tonaj</small><strong>${Math.round(report.current.volume).toLocaleString('tr-TR')}</strong><span class="trak-v2-muted">kg · ${delta(report.current.volume, report.previous.volume)}</span></div>
      <div class="trak-v2-stat"><small>Önceki 7 gün</small><strong>${report.previous.sessions}</strong><span class="trak-v2-muted">seans</span></div>
    </div>`;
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

export function renderCoachSummary(container) {
  const stats = getDashboardStats();
  const volume7 = aggregateMuscleVolume(7);
  const weeks = aggregateWeeklyWorkouts(28);
  const avgWeeklySessions = weeks.length ? (weeks.reduce((sum, w) => sum + w.sessions, 0) / weeks.length).toFixed(1) : '—';
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Performans özeti</h3>
    <div class="trak-v2-grid">
      <div class="trak-v2-stat"><small>Bu hafta</small><strong>${stats.weekWorkouts || 0}</strong><span class="trak-v2-muted">seans</span></div>
      <div class="trak-v2-stat"><small>Toplam seans</small><strong>${stats.totalWorkouts || 0}</strong><span class="trak-v2-muted">kayıtlı</span></div>
      <div class="trak-v2-stat"><small>Toplam tonaj</small><strong>${Math.round(stats.totalTonnage || 0).toLocaleString('tr-TR')}</strong><span class="trak-v2-muted">kg</span></div>
      <div class="trak-v2-stat"><small>Ort. haftalık seans</small><strong>${avgWeeklySessions}</strong><span class="trak-v2-muted">son 4 haftalık kayıt</span></div>
    </div>
    <div class="trak-v2-muted">Kas katkısı: ana kas 1,0; veri tabanında tanımlanan yardımcı kas 0,5 set katsayısıyla hesaplanır. Bu değerler yaklaşık program analizi içindir.</div>
  `;
  const labels = Object.entries(MUSCLE_LABELS);
  if (labels.length) {
    const rows = labels.map(([key, label]) => ({ key, label, sets: volume7.sets[key] || 0, frequency: volume7.frequency[key] || 0 }))
      .sort((a, b) => b.sets - a.sets);
    const detail = document.createElement('div');
    detail.className = 'trak-v2-card';
    detail.innerHTML = `<div class="trak-v2-card-title">Son 7 gün · kas grubu katkısı</div>` + rows.map(item => `
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 48px 62px;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:11px;align-items:center">
        <span>${escapeHtml(item.label)}</span><b style="text-align:right;color:var(--accent);font-family:'IBM Plex Mono'">${item.sets.toFixed(1)}</b><span class="trak-v2-muted" style="text-align:right">${item.frequency} gün</span>
      </div>`).join('');
    card.appendChild(detail);
  }
  if (weeks.length) {
    const chart = document.createElement('div');
    chart.className = 'trak-v2-chart';
    chart.innerHTML = `<div class="trak-v2-card-title" style="margin:2px 4px 8px">Haftalık seans sayısı · son 4 hafta</div>`;
    {
      chart.insertAdjacentHTML('beforeend', buildLineChartSVG(weeks.map(w => ({ label: w.label, val: w.sessions })), 'var(--accent)'));
    }
    card.appendChild(chart);
  }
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
    renderCoachingSection();
  };
  container.appendChild(card);
}
