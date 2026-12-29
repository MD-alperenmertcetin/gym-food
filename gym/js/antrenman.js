// Program günü ekranı, set kayıtları ve ilerleme sinyali
import { kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { calcEstimated1RM, getExerciseHistoryStats, parseRepsNumber } from './istatistik.js';
import { escapeHtml, fmt, showConfirmModal } from './ortak.js';

const SET_TYPES = ['N', 'W', 'D', 'F'];

const SET_TYPE_TITLES = { N: 'Normal', W: 'Isınma', D: 'Drop', F: 'Tükeniş' };

// --- YARDIMCI HESAPLAMALAR ---
export function parseSetsTotal(sr) {
  if (!sr) return 3;
  if (typeof sr === 'number') return sr;
  const m = String(sr).match(/^(\d+)\s*x/i) || String(sr).match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : 3;
}

export function parseRestSeconds(rt) {
  const nums = [];
  let m;
  const re = /(\d+(?:\.\d+)?)\s*(dk|sn)/gi;
  while ((m = re.exec(String(rt || ''))) !== null) {
    nums.push(m[2].toLowerCase() === 'dk' ? parseFloat(m[1]) * 60 : parseFloat(m[1]));
  }
  return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : parseFloat(rt) || 90;
}

export function calcExTime(setsInput, restInput) {
  const sets = parseSetsTotal(setsInput);
  const restSec = parseRestSeconds(restInput || '90 sn');
  return Math.ceil(((sets * 40) + (Math.max(0, sets - 1) * restSec)) / 60);
}

export function calcDayTime(dayObj) {
  let total = parseFloat(dayObj?.cardio?.minutes) || 0;
  if (dayObj && dayObj.exercises) {
    // Süper sette ilk hareketten sonra mola yok; her harekete geçiş ve hazırlık için bir buçuk dakika
    dayObj.exercises.forEach((ex, i) => { total += (ex.superset && dayObj.exercises[i + 1] ? parseSetsTotal(ex.sets || ex.sr) * 40 / 60 : calcExTime(ex.sets || ex.sr, ex.rest)) + 1.5; });
  }
  return Math.round(total);
}

function getExKey(dayId, idx, ex) {
  return (ex && ex.id !== undefined) ? `${dayId}_${ex.id}` : `${dayId}_${idx}`;
}

function getSetsDone(dayId, idx, ex) {
  return S.veri.session_state[getExKey(dayId, idx, ex)] || 0;
}

export function setSetsDone(dayId, idx, ex, value) {
  S.veri.session_state[getExKey(dayId, idx, ex)] = value;
  kaydetSonra();
}

export function getWeight(dayId, idx, ex, fallback) {
  const key = getExKey(dayId, idx, ex);
  if (S.veri.weights && S.veri.weights[key] !== undefined) return S.veri.weights[key];
  return fallback;
}

export function setWeight(dayId, idx, ex, value) {
  const key = getExKey(dayId, idx, ex);
  if (!S.veri.weights) S.veri.weights = {};
  S.veri.weights[key] = value;
  kaydetSonra();
}

// Per-Set Logs & Notes
export function getSetLogs(dayId, idx, ex, setsTotal, defaultWeight, defaultReps) {
  if (!S.veri.session_state.__meta_set_logs) S.veri.session_state.__meta_set_logs = {};
  const key = getExKey(dayId, idx, ex);
  let logs = S.veri.session_state.__meta_set_logs[key];
  if (!Array.isArray(logs) || logs.length === 0) {
    const doneCount = getSetsDone(dayId, idx, ex);
    const repNum = parseRepsNumber(defaultReps);
    logs = Array.from({ length: setsTotal }, (_, i) => ({
      w: defaultWeight,
      r: repNum,
      type: 'N',
      rpe: '',
      rir: '',
      done: i < doneCount
    }));
    S.veri.session_state.__meta_set_logs[key] = logs;
  }
  return logs;
}

export function saveSetLogs(dayId, idx, ex, logs) {
  if (!S.veri.session_state.__meta_set_logs) S.veri.session_state.__meta_set_logs = {};
  S.veri.session_state.__meta_set_logs[getExKey(dayId, idx, ex)] = logs;
  kaydetSonra();
}

export function clearSetLogsForExercise(dayId, idx, ex) {
  const key = getExKey(dayId, idx, ex);
  if (S.veri.session_state.__meta_set_logs) delete S.veri.session_state.__meta_set_logs[key];
  if (S.veri.session_state.__meta_ex_notes) delete S.veri.session_state.__meta_ex_notes[key];
}

export function getExNote(dayId, idx, ex) {
  return S.veri.session_state.__meta_ex_notes?.[getExKey(dayId, idx, ex)] || '';
}

function setExNote(dayId, idx, ex, text) {
  if (!S.veri.session_state.__meta_ex_notes) S.veri.session_state.__meta_ex_notes = {};
  S.veri.session_state.__meta_ex_notes[getExKey(dayId, idx, ex)] = text;
  kaydetSonra();
}

// Setlerden hesaplanan alanlar. Çalışma seti varsa ısınmalar sayılmaz.
export function setOzeti(setler, yedekKilo = 0) {
  const c = setler.filter(s => s.type !== 'W'), l = c.length ? c : setler, n = (x) => parseFloat(x) || 0, ort = (a) => { const v = l.map(s => s[a]).filter(x => x !== '' && x != null && !Number.isNaN(parseFloat(x))).map(Number); return v.length ? Math.round(v.reduce((t, x) => t + x, 0) / v.length * 10) / 10 : null; };
  return {
    sets: setler.length, weight: l.length ? Math.max(...l.map(s => n(s.w))) : yedekKilo, repsAvg: l.length ? Math.round(l.reduce((t, s) => t + n(s.r), 0) / l.length * 10) / 10 : 0,
    est1RM: Math.round(Math.max(0, ...l.map(s => calcEstimated1RM(n(s.w), n(s.r)))) * 10) / 10, volume: Math.round(l.reduce((t, s) => t + n(s.w) * n(s.r), 0)), rpe: ort('rpe'), rir: ort('rir'),
    setDetails: setler.map(s => ({ w: n(s.w), r: n(s.r), type: s.type || 'N', rpe: s.rpe ?? '', rir: s.rir ?? '' }))
  };
}
export const rekorMu = (o, enIyiKilo, enIyi1RM) => o.weight > 0 && ((enIyiKilo > 0 && o.weight > enIyiKilo) || (enIyi1RM > 0 && o.est1RM > enIyi1RM + 0.2));
export function summarizeExerciseForHistory(ad, logs, yedekKilo, setsTotal, not) {
  const o = setOzeti(logs.filter(l => l.done), yedekKilo), h = getExerciseHistoryStats(ad);
  return { name: ad, setsTotal: Math.max(setsTotal, logs.length), note: not || '', isPR: rekorMu(o, h.bestWeight, h.best1RM), ...o };
}

function getExerciseRepRange(exercise) {
  const text = String(exercise.reps || exercise.sr || '');
  const range = text.match(/(?:\d+\s*[x×]\s*)?(\d+)\s*[-–]\s*(\d+)/i);
  if (range) return { min: parseInt(range[1], 10), max: parseInt(range[2], 10) };
  const single = text.match(/(?:\d+\s*[x×]\s*)?(\d+)/i);
  const reps = single ? parseInt(single[1], 10) : 0;
  return { min: reps, max: reps };
}

function getWorkingSetDetails(point) {
  return (point?.setDetails || []).filter(set => set.type !== 'W' && (parseFloat(set.w) || 0) > 0 && (parseFloat(set.r) || 0) > 0);
}

export function getExerciseCoachingSignal(exercise, stats) {
  const repRange = getExerciseRepRange(exercise);
  const plannedSets = parseSetsTotal(exercise.sr || exercise.sets);
  const recent = stats.series.slice(-4);
  const evaluateSession = point => {
    const sets = getWorkingSetDetails(point);
    if (sets.length < plannedSets || !repRange.max) return { point, sets, success: false, enoughData: false, effortKnown: false, highEffort: false };
    const plannedSetsOnly = sets.slice(0, plannedSets);
    const atRangeTop = plannedSetsOnly.every(set => (parseFloat(set.r) || 0) >= repRange.max);
    const success = plannedSetsOnly.every(set => (parseFloat(set.r) || 0) >= repRange.max + 1);
    const effortKnown = point.rpe !== null || point.rir !== null;
    // RPE 8-9 ya da 1-2 tekrar payı normal çalışmadır; yalnız tükeniş aşırı zor sayılır
    const highEffort = (point.rpe !== null && point.rpe > 9) || (point.rir !== null && point.rir < 1);
    const effortAllowsIncrease = !highEffort;
    return { point, sets: plannedSetsOnly, success, atRangeTop, enoughData: true, effortKnown, highEffort, effortAllowsIncrease };
  };
  const sessions = recent.slice(-2).map(evaluateSession);
  const last = sessions[sessions.length - 1] || null;
  if (!last || !last.enoughData || !last.point.weight) return { kind: 'insufficient', repRange, plannedSets, sessions, recent };

  const reliableProgression = sessions.length === 2 &&
    sessions.every(session => session.enoughData && session.success && session.effortAllowsIncrease);
  const recentFailure = last.sets.some(set => (parseFloat(set.r) || 0) < repRange.min);
  const highEffortPattern = sessions.length === 2 && sessions.every(session => session.enoughData && session.highEffort);
  if (recentFailure && highEffortPattern) return { kind: 'reduce', repRange, plannedSets, sessions, recent };
  if (reliableProgression) return { kind: 'increase', repRange, plannedSets, sessions, recent };
  if (last.atRangeTop) return { kind: 'hold', repRange, plannedSets, sessions, recent };

  const recentFour = recent.slice(-4);
  const validRecent = recentFour.filter(point => point.est1RM > 0);
  if (validRecent.length === 4 && Date.now() - validRecent[0].date.getTime() <= 56 * 86400000) {
    const firstAvg = (validRecent[0].est1RM + validRecent[1].est1RM) / 2;
    const lastAvg = (validRecent[2].est1RM + validRecent[3].est1RM) / 2;
    if (firstAvg > 0 && lastAvg / firstAvg <= 1.02 && !highEffortPattern) {
      return { kind: 'plateau', repRange, plannedSets, sessions, recent };
    }
  }
  return { kind: 'observe', repRange, plannedSets, sessions, recent };
}

// Yaklaşık yüzde 2,5, ama takılabilecek en küçük ağırlığın katı
export function getSuggestedLoadIncrement(weight, adim = 2.5) { return Math.max(adim, Math.round(weight * 0.025 / adim) * adim); }

/* Set düzenleme penceresi. <dialog> her şeyin üstünde açılır; kartın içinde kalsaydı iPhone kart sınırında keserdi. */
export function setPenceresi(panel, dugme) {
  dugme.setAttribute('aria-expanded', 'false');
  dugme.onclick = () => { panel.classList.add('open'); panel.tabIndex = -1; panel.showModal(); panel.focus(); dugme.setAttribute('aria-expanded', 'true'); };
  panel.addEventListener('close', () => { panel.classList.remove('open'); dugme.setAttribute('aria-expanded', 'false'); });
  // Pencerenin üstündeki karartılmış alana dokununca kapanır
  panel.addEventListener('click', (e) => { if (e.target === panel && e.clientY < panel.getBoundingClientRect().top) panel.close(); });
}
export const setPenceresiniKapat = () => { const p = document.querySelector('.set-details-panel[open]'); p?.close(); return Boolean(p); };

// --- SET DETAY PANELİ RENDERER ---
export function buildSetDetailsPanel(panel, ex, dayId, idx, setsTotal, defaultWeight, defaultReps, onSyncUI, onSetCompleted) {
  let logs = getSetLogs(dayId, idx, ex, setsTotal, defaultWeight, defaultReps);
  let noteVal = getExNote(dayId, idx, ex);

  const renderRows = () => {
    panel.innerHTML = `
      <div class="set-details-toolbar">
        <div class="set-details-toolbar-copy"><strong>SET DÜZENLEME</strong><span>Kalan: sette yapabileceğin fazladan tekrar</span></div>
        <button type="button" class="set-details-close" aria-label="Set düzenleme panelini kapat">✕ Kapat</button>
      </div>
      <div class="set-detail-head">
        <span></span><span>Set</span><span>Kg</span><span>Tekrar</span><span>Kalan</span><span>Oldu</span>
      </div>
      <div class="sd-rows"></div>
      <div class="set-details-actions">
        <button class="set-mini-action sd-add">+ Set Ekle</button>
      </div>
      <input type="text" class="ex-note-input" placeholder="Hareket notu" value="${escapeHtml(noteVal)}" />
    `;
    const rowsWrap = panel.querySelector('.sd-rows');
    const closeButton = panel.querySelector('.set-details-close');
    closeButton.onclick = () => panel.close();
    logs.forEach((s, si) => {
      const row = document.createElement('div');
      row.className = 'set-detail-row';
      row.innerHTML = `
        <button class="set-delete-btn" type="button" aria-label="${si + 1}. seti sil" title="${si + 1}. seti sil" ${logs.length <= 1 ? 'disabled' : ''}>×</button>
        <button type="button" class="set-type-btn type-${s.type || 'N'}" aria-label="${si + 1}. set: ${SET_TYPE_TITLES[s.type || 'N']}. Türünü değiştir"><small>${si + 1}. set</small>${SET_TYPE_TITLES[s.type || 'N']}</button>
        <input type="number" inputmode="decimal" step="0.5" min="0" class="set-cell-input sd-w" value="${fmt(parseFloat(s.w) || 0)}" />
        <input type="number" inputmode="numeric" min="0" class="set-cell-input sd-r" value="${s.r || 0}" />
        <input type="number" inputmode="decimal" min="0" max="10" step="0.5" class="set-cell-input sd-rir" placeholder="-" value="${s.rir ?? ''}" />
        <button class="set-check-btn ${s.done ? 'done' : ''}">✓</button>
      `;
      row.querySelector('.set-delete-btn').onclick = () => {
        if (logs.length <= 1) return;
        showConfirmModal(`${si + 1}. set silinsin mi?`, () => {
          logs.splice(si, 1);
          saveSetLogs(dayId, idx, ex, logs);
          setSetsDone(dayId, idx, ex, logs.filter(set => set.done).length);
          renderRows();
          onSyncUI(logs);
        }, 'Seti Sil');
      };
      row.querySelector('.set-type-btn').onclick = () => {
        const curIdx = SET_TYPES.indexOf(s.type || 'N');
        s.type = SET_TYPES[(curIdx + 1) % SET_TYPES.length];
        saveSetLogs(dayId, idx, ex, logs);
        renderRows();
        onSyncUI(logs);
      };
      row.querySelector('.sd-w').onchange = (e) => {
        s.w = Math.max(0, parseFloat(e.target.value) || 0);
        saveSetLogs(dayId, idx, ex, logs);
        onSyncUI(logs);
      };
      row.querySelector('.sd-r').onchange = (e) => {
        s.r = Math.max(0, parseInt(e.target.value, 10) || 0);
        saveSetLogs(dayId, idx, ex, logs);
        onSyncUI(logs);
      };
      row.querySelector('.sd-rir').onchange = (e) => {
        s.rir = e.target.value;
        saveSetLogs(dayId, idx, ex, logs);
      };
      row.querySelector('.set-check-btn').onclick = () => {
        const wasDone = s.done;
        s.done = !s.done;
        saveSetLogs(dayId, idx, ex, logs);
        const doneCnt = logs.filter(x => x.done).length;
        setSetsDone(dayId, idx, ex, doneCnt);
        renderRows();
        onSyncUI(logs);
        if (!wasDone && s.done && onSetCompleted) onSetCompleted();
      };
      rowsWrap.appendChild(row);
    });

    panel.querySelector('.sd-add').onclick = () => {
      const last = logs[logs.length - 1] || { w: defaultWeight, r: parseRepsNumber(defaultReps), type: 'N', rpe: '', rir: '', done: false };
      logs.push({ w: last.w, r: last.r, type: 'N', rpe: '', rir: '', done: false });
      saveSetLogs(dayId, idx, ex, logs);
      renderRows();
      onSyncUI(logs);
    };
    panel.querySelector('.ex-note-input').oninput = (e) => {
      noteVal = e.target.value;
      setExNote(dayId, idx, ex, noteVal);
    };
  };
  renderRows();
  return { refresh: () => { logs = getSetLogs(dayId, idx, ex, setsTotal, defaultWeight, defaultReps); renderRows(); } };
}

