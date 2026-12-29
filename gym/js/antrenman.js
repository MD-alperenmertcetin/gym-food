// Program günü ekranı, set kayıtları ve ilerleme sinyali
import { oneriKopegi } from './kopek.js';
import { getAppSettings, playTimerBeep } from './ayar.js';
import { kaydet, kaydetSonra, seansKaydet } from './depo.js';
import { S } from './durum.js';
import { renderView } from './gezinti.js';
import { EXERCISE_DB } from './hareket-verisi.js';
import { getExerciseMuscleKey } from './hareketler.js';
import { calcEstimated1RM, getExerciseHistoryStats, parseRepsNumber } from './istatistik.js';
import { openWorkoutMode } from './odak.js';
import { escapeHtml, fmt, fmtTime, openImageModal, showAppToast, showConfirmModal } from './ortak.js';

export const STEP = 2.5;

const SET_TYPES = ['N', 'W', 'D', 'F'];

const SET_TYPE_TITLES = { N: 'Normal Set', W: 'Isınma Seti', D: 'Drop Set', F: 'Tükeniş (Failure)' };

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
    dayObj.exercises.forEach(ex => { total += calcExTime(ex.sets || ex.sr, ex.rest); });
  }
  return total;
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

export function summarizeExerciseForHistory(exName, logs, fallbackWeight, setsTotal, noteText) {
  const doneSets = logs.filter(l => l.done);
  const workingDone = doneSets.filter(l => l.type !== 'W');
  const activeSets = workingDone.length > 0 ? workingDone : doneSets;

  let maxWeight = fallbackWeight;
  let max1RM = 0;
  let totalVolume = 0;
  let repsSum = 0;
  let rpeSum = 0, rpeCnt = 0, rirSum = 0, rirCnt = 0;

  activeSets.forEach(s => {
    const sw = parseFloat(s.w) || 0;
    const sr = parseFloat(s.r) || 0;
    if (sw > maxWeight) maxWeight = sw;
    const rm = calcEstimated1RM(sw, sr);
    if (rm > max1RM) max1RM = rm;
    totalVolume += sw * sr;
    repsSum += sr;
    if (s.rpe !== '' && !isNaN(parseFloat(s.rpe))) { rpeSum += parseFloat(s.rpe); rpeCnt++; }
    if (s.rir !== '' && !isNaN(parseFloat(s.rir))) { rirSum += parseFloat(s.rir); rirCnt++; }
  });

  const hist = getExerciseHistoryStats(exName);
  const isPR = maxWeight > 0 && (
    (hist.bestWeight > 0 && maxWeight > hist.bestWeight) ||
    (hist.best1RM > 0 && max1RM > hist.best1RM + 0.2)
  );

  return {
    name: exName,
    sets: doneSets.length,
    setsTotal: Math.max(setsTotal, logs.length),
    weight: maxWeight,
    repsAvg: activeSets.length ? Math.round((repsSum / activeSets.length) * 10) / 10 : 10,
    est1RM: Math.round(max1RM * 10) / 10,
    volume: Math.round(totalVolume),
    rpe: rpeCnt > 0 ? Math.round((rpeSum / rpeCnt) * 10) / 10 : null,
    rir: rirCnt > 0 ? Math.round((rirSum / rirCnt) * 10) / 10 : null,
    note: noteText || '',
    isPR,
    setDetails: doneSets.map(s => ({ w: parseFloat(s.w) || 0, r: parseFloat(s.r) || 0, type: s.type || 'N', rpe: s.rpe ?? '', rir: s.rir ?? '' }))
  };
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
    const highEffort = (point.rpe !== null && point.rpe >= 9) || (point.rir !== null && point.rir <= 1);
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

export function getSuggestedLoadIncrement(weight) {
  const percentageStep = Math.round(weight * 0.025 * 2) / 2;
  return Math.round(Math.max(0.5, percentageStep) * 10) / 10;
}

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
        <div class="set-details-toolbar-copy"><strong>SET DÜZENLEME</strong><span>Yük · tekrar · set tipi · RPE / RIR</span></div>
        <button type="button" class="set-details-close" aria-label="Set düzenleme panelini kapat">✕ Kapat</button>
      </div>
      <div class="set-detail-head">
        <span></span><span>#</span><span>Tip</span><span>Kg</span><span>Tekrar</span><span>RPE</span><span>RIR</span><span>Oldu</span>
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
        <span class="set-num-lbl">${si + 1}</span>
        <button class="set-type-btn type-${s.type || 'N'}" title="${SET_TYPE_TITLES[s.type || 'N']}">${s.type || 'N'}</button>
        <input type="number" inputmode="decimal" step="0.5" min="0" class="set-cell-input sd-w" value="${fmt(parseFloat(s.w) || 0)}" />
        <input type="number" inputmode="numeric" min="0" class="set-cell-input sd-r" value="${s.r || 0}" />
        <input type="number" inputmode="decimal" min="1" max="10" step="0.5" class="set-cell-input sd-rpe" placeholder="-" value="${s.rpe ?? ''}" />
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
      row.querySelector('.sd-rpe').onchange = (e) => {
        s.rpe = e.target.value;
        saveSetLogs(dayId, idx, ex, logs);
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

export function bindExerciseTools(card, ex, day, idx, getWeightValue, onWarmup, onSwap) {
  let currentName = ex.name;
  card.querySelector('.warmup-add').onclick = () => {
    const target = Math.max(0, parseFloat(getWeightValue()) || 0);
    if (!target) { showAppToast('Önce hedef çalışma ağırlığını girin.'); return; }
    const logs = getSetLogs(day.id, idx, ex, parseSetsTotal(ex.sr || ex.sets), target, ex.reps || '10');
    const working = logs.filter(set => set.type !== 'W');
    const warmups = [[0.4, 8], [0.6, 5], [0.8, 3]].map(([percent, reps]) => ({
      w: Math.round(target * percent / 2.5) * 2.5, r: reps, type: 'W', rpe: '', done: false
    }));
    saveSetLogs(day.id, idx, ex, [...warmups, ...working]);
    onWarmup();
    showAppToast('3 ısınma seti eklendi.');
  };
  card.querySelector('.exercise-swap').onclick = () => {
    const muscle = getExerciseMuscleKey(ex);
    const options = muscle ? (EXERCISE_DB[muscle] || []).filter(item => item.name !== currentName) : [];
    if (!options.length) { showAppToast('Bu hareket için aynı kas grubunda alternatif bulunamadı.'); return; }
    const alternative = options[Math.floor(Math.random() * options.length)];
    currentName = alternative.name;
    const nameElement = card.querySelector('.ex-name');
    if (nameElement.firstChild?.nodeType === Node.TEXT_NODE) nameElement.firstChild.nodeValue = alternative.name;
    card.querySelector('.link-btn').onclick = () => openImageModal(currentName);
    if (onSwap) onSwap(currentName, muscle);
    showAppToast(`Bu seans için alternatif: ${alternative.name}`);
  };
}

export function renderDaySection(day, main, isReadOnly) {
  if (!isReadOnly && day.exercises && day.exercises.length > 0) {
    const startBtn = document.createElement('button');
    startBtn.className = 'start-workout-btn';
    startBtn.innerHTML = '▶︎ Odaklı Antrenmanı Başlat';
    startBtn.onclick = () => openWorkoutMode(day);
    main.appendChild(startBtn);
  }

  const dayLabelStr = day.name || day.title || day.shortLabel || 'Antrenman';
  const dayTitleDiv = document.createElement('div');
  dayTitleDiv.className = 'day-section-title';
  dayTitleDiv.innerHTML = `<span>${escapeHtml(dayLabelStr)}</span> <span style="font-size:13.5px; color:var(--accent); font-family:'IBM Plex Mono'; font-weight:700;">~${calcDayTime(day)} dk</span>`;
  main.appendChild(dayTitleDiv);

  if (day.note) {
    const noteEl = document.createElement('div');
    noteEl.className = 'day-note';
    noteEl.textContent = day.note;
    main.appendChild(noteEl);
  }

  const dayState = [];
  let lastBlok = null;

  for (let idx = 0; idx < day.exercises.length; idx++) {
    const ex = day.exercises[idx];
    const prevEx = day.exercises[idx - 1];
    const nextEx = day.exercises[idx + 1];

    if (ex.blok && ex.blok !== lastBlok && !prevEx?.superset) {
      const label = document.createElement('div');
      label.className = 'block-label';
      label.textContent = ex.blok;
      main.appendChild(label);
      lastBlok = ex.blok;
    }

    const inSuperset = !!ex.superset || !!prevEx?.superset;

    const card = document.createElement('div');
    card.className = 'card' + (inSuperset ? ' superset' : '') + (inSuperset && !ex.superset ? ' superset-end' : '');

    const weight = getWeight(day.id, idx, ex, ex.start || 0);
    const exMin = calcExTime(ex.sets || ex.sr, ex.rest);
    const restValueForDisplay = String(ex.rest || '90 sn').toLowerCase().includes('sn') ? ex.rest : ex.rest + ' sn';
    let displaySr = ex.sr || (ex.sets + 'x' + (ex.reps || ''));
    if (displaySr && displaySr.includes('undefined')) displaySr = displaySr.replace('undefined', '');

    if (isReadOnly) {
      card.innerHTML = `
        <div class="row-top"><div class="ex-name">${escapeHtml(ex.name)}${inSuperset ? `<span class="ss-badge">SÜPER SET</span>` : ''}</div><button class="link-btn">Görsel</button></div>
        <div class="meta">
          <div class="meta-item">Hedef: <b>${escapeHtml(displaySr)}</b></div>
          <div class="meta-item">Dinlenme: <b>${escapeHtml(restValueForDisplay)}</b></div>
          <div class="meta-item">Süre: <b>~${exMin} dk</b></div>
        </div>
      `;
      card.querySelector('.link-btn').onclick = () => openImageModal(ex.name);
      main.appendChild(card);
      if (ex.superset && nextEx) {
        const conn = document.createElement('div');
        conn.className = 'ss-connector';
        conn.textContent = '⛓︎ Süper Set Bağlantısı (Dinlenmeden Geç)';
        main.appendChild(conn);
      }
      continue;
    }

    const hist = getExerciseHistoryStats(ex.name);
    const signal = getExerciseCoachingSignal(ex, hist);
    let coachingHtml = '';
    if (signal.kind === 'increase') {
      const increment = getSuggestedLoadIncrement(hist.last.weight);
      coachingHtml = `<div class="feature-muted" style="color:var(--accent);margin:7px 0">↑ İki ardışık seansta hedef tekrarlar tamamlandı. Sonraki seansta yaklaşık +${increment} kg deneyebilirsin.</div>`;
    } else if (signal.kind === 'hold') {
      coachingHtml = `<div class="feature-muted" style="color:var(--amber);margin:7px 0">Son seans hedefi karşıladı; yük artırmadan önce aynı kiloda bir seans daha doğrula.</div>`;
    } else if (signal.kind === 'reduce') {
      coachingHtml = `<div class="feature-muted" style="color:var(--amber);margin:7px 0">Yüksek eforla hedef tekrarların altına düştün; toparlanmayı değerlendir, gerekirse küçük bir yük azaltımı dene.</div>`;
    } else if (signal.kind === 'plateau') {
      coachingHtml = `<div class="feature-muted" style="color:var(--amber);margin:7px 0">Son 4 seansta tahmini 1RM eğilimi yavaş. Kayıtları, tekniği ve dinlenmeyi gözden geçir.</div>`;
    }
    const lastHintHtml = (hist.last
      ? `<div class="last-session-pill" title="Dokunarak son ağırlığı uygula">Son: <b>${fmt(hist.last.weight)} kg</b> · ${hist.last.sets} set · ~${hist.last.repsAvg} tek · 1RM ~${fmt(hist.last.est1RM)} kg</div>`
      : '') + (coachingHtml && `<div class="kopek-oneri">${coachingHtml}</div>`);

    const setsTotal = parseSetsTotal(ex.sr || ex.sets);
    const defaultReps = ex.reps || (ex.sr && String(ex.sr).includes('x') ? String(ex.sr).split('x')[1] : '10');

    card.innerHTML = `
      <div class="row-top">
        <div class="ex-name">${escapeHtml(ex.name)}${inSuperset ? `<span class="ss-badge">SS</span>` : ''}<span class="pr-live-slot"></span></div>
        <button class="link-btn">Görsel</button>
      </div>
      <div class="meta">
        <div class="meta-item">Hedef: <b>${escapeHtml(displaySr)}</b></div>
        <div class="meta-item">Dinlenme: <b>${escapeHtml(restValueForDisplay)}</b></div>
        <div class="meta-item">Süre: <b>~${exMin} dk</b></div>
      </div>
      ${lastHintHtml}
      <div class="feature-row">
        <button class="feature-action warmup-add">Isınma Seti Ekle</button>
        <button class="feature-action exercise-swap">Makine Dolu · Alternatif</button>
      </div>
      <div class="stepper">
        <button class="minus">−</button>
        <div class="weight-display"><input type="number" inputmode="decimal" class="wnum-input" value="${fmt(weight)}" step="0.5" min="0"/><span class="weight-unit">kg</span></div>
        <button class="plus">+</button>
      </div>
      <div class="sets-row"><button class="set-btn"><span class="dots"></span><span class="set-label"></span></button><button class="set-reset">↺</button></div>
      <button class="details-toggle-btn">Set detayları · RPE / RIR / Not</button>
      <dialog class="set-details-panel" aria-label="Set düzenleme"></dialog>
      <div class="timer-label-row">
        <span>Dinlenme Sayacı</span>
        <span style="color:var(--accent); font-family:'IBM Plex Mono'; font-size:11px;">${getAppSettings().autoTimer ? 'OTO-BAŞLA AÇIK' : 'MANUEL'}</span>
      </div>
      <div class="timer-row"><button class="timer-btn timer-adjust" data-seconds="-15">−15</button><div class="timer-display">00:00</div><button class="timer-btn start">Başlat</button><button class="timer-btn reset">↺</button><button class="timer-btn timer-adjust" data-seconds="15">+15</button></div>
    `;
    card.querySelector('.link-btn').onclick = () => openImageModal(ex.name);
    const oneri = card.querySelector('.kopek-oneri');
    if (oneri && hist.last) oneriKopegi(oneri, { sinyal: signal, son: hist.last.weight, enIyi: hist.bestWeight, agirlik: hist.last.weight });
    let sessionExerciseName = ex.name;

    const wInput = card.querySelector('.wnum-input');
    const prSlot = card.querySelector('.pr-live-slot');
    let current = weight;

    const checkLivePR = (wVal) => {
      const isPR = hist.bestWeight > 0 && wVal > hist.bestWeight;
      prSlot.innerHTML = isPR ? `<span class="pr-badge">★ YENİ PR</span>` : '';
    };
    checkLivePR(current);

    let setDetailsCtrl = null;
    const updateWeightUI = (newVal) => {
      current = Math.max(0, parseFloat(newVal) || 0);
      wInput.value = fmt(current);
      setWeight(day.id, idx, ex, current);
      checkLivePR(current);
      const logs = getSetLogs(day.id, idx, ex, setsTotal, current, defaultReps);
      logs.forEach(l => { if (!l.done) l.w = current; });
      saveSetLogs(day.id, idx, ex, logs);
      if (setDetailsCtrl) setDetailsCtrl.refresh();
    };

    const lastPill = card.querySelector('.last-session-pill');
    if (lastPill && hist.last) {
      lastPill.onclick = () => {
        updateWeightUI(hist.last.weight);
        showAppToast(`Son ağırlık uygulandı: ${fmt(hist.last.weight)} kg`);
      };
    }

    card.querySelector('.minus').onclick = () => updateWeightUI(current - STEP);
    card.querySelector('.plus').onclick = () => updateWeightUI(current + STEP);
    wInput.addEventListener('change', (e) => updateWeightUI(e.target.value));
    wInput.addEventListener('focus', (e) => e.target.select());

    let setsDone = getSetsDone(day.id, idx, ex);
    const setBtn = card.querySelector('.set-btn');
    const dotsEl = card.querySelector('.dots');
    const setLabelEl = card.querySelector('.set-label');

    function renderSets(totalOverride = null) {
      const tCount = totalOverride || getSetLogs(day.id, idx, ex, setsTotal, current, defaultReps).length;
      dotsEl.innerHTML = '';
      for (let i = 0; i < Math.min(tCount, 12); i++) {
        const d = document.createElement('span');
        d.className = 'set-dot' + (i < setsDone ? ' filled' : '');
        dotsEl.appendChild(d);
      }
      const complete = setsDone >= tCount;
      setLabelEl.textContent = complete ? 'Tamam ✓' : `Set ${setsDone}/${tCount}`;
      setBtn.classList.toggle('complete', complete);
    }
    renderSets();

    // Rest Timer
    const restSeconds = parseRestSeconds(ex.rest);
    let timeLeft = restSeconds;
    let timerInterval = null;
    let running = false;
    const timerDisplay = card.querySelector('.timer-display');
    const timerStartBtn = card.querySelector('.timer-btn.start');
    let timerTargetEndTime = 0;

    function renderTimer() {
      timerDisplay.textContent = fmtTime(timeLeft);
      timerDisplay.classList.toggle('running', running);
      timerDisplay.classList.toggle('done', timeLeft <= 0);
    }
    function startTimer(resetFirst = false) {
      if (timerInterval) clearInterval(timerInterval);
      if (resetFirst || timeLeft <= 0) timeLeft = restSeconds;
      running = true;
      timerStartBtn.textContent = 'Durdur';
      timerStartBtn.className = 'timer-btn pause';
      timerTargetEndTime = Date.now() + (timeLeft * 1000);
      timerInterval = setInterval(() => {
        timeLeft = Math.max(0, Math.ceil((timerTargetEndTime - Date.now()) / 1000));
        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          running = false;
          timerStartBtn.textContent = 'Başlat';
          timerStartBtn.className = 'timer-btn start';
          playTimerBeep();
          showAppToast(`Dinlenme bitti: ${ex.name}`);
        }
        renderTimer();
      }, 250);
      S.pageIntervals.push(timerInterval);
      renderTimer();
    }
    renderTimer();
    card.querySelectorAll('.timer-adjust').forEach(button => button.onclick = () => {
      timeLeft = Math.max(0, timeLeft + parseInt(button.dataset.seconds, 10));
      if (running) timerTargetEndTime = Date.now() + timeLeft * 1000;
      renderTimer();
    });

    timerStartBtn.onclick = () => {
      if (!running) startTimer(false);
      else {
        running = false;
        clearInterval(timerInterval);
        timerStartBtn.textContent = 'Devam';
        timerStartBtn.className = 'timer-btn start';
        renderTimer();
      }
    };
    card.querySelector('.timer-btn.reset').onclick = () => {
      running = false;
      clearInterval(timerInterval);
      timeLeft = restSeconds;
      timerStartBtn.textContent = 'Başlat';
      timerStartBtn.className = 'timer-btn start';
      renderTimer();
    };

    const panel = card.querySelector('.set-details-panel');
    const toggleBtn = card.querySelector('.details-toggle-btn');
    setDetailsCtrl = buildSetDetailsPanel(
      panel, ex, day.id, idx, setsTotal, current, defaultReps,
      (logs) => {
        setsDone = logs.filter(l => l.done).length;
        const maxW = Math.max(...logs.map(l => parseFloat(l.w) || 0), 0);
        if (maxW > 0 && maxW !== current) { current = maxW; wInput.value = fmt(current); setWeight(day.id, idx, ex, current); }
        checkLivePR(current);
        renderSets(logs.length);
      },
      () => { if (getAppSettings().autoTimer) startTimer(true); }
    );
    bindExerciseTools(card, ex, day, idx, () => current, () => {
      const logs = getSetLogs(day.id, idx, ex, setsTotal, current, defaultReps);
      setsDone = logs.filter(log => log.done).length;
      setSetsDone(day.id, idx, ex, setsDone);
      renderSets(logs.length);
      setDetailsCtrl.refresh();
    }, name => { sessionExerciseName = name; });
    setPenceresi(panel, toggleBtn);

    setBtn.onclick = () => {
      const logs = getSetLogs(day.id, idx, ex, setsTotal, current, defaultReps);
      const tCount = logs.length;
      if (setsDone >= tCount) {
        setsDone = 0;
        logs.forEach(l => l.done = false);
      } else {
        logs[setsDone].done = true;
        logs[setsDone].w = current;
        setsDone++;
        if (getAppSettings().autoTimer && setsDone < tCount) startTimer(true);
        else if (getAppSettings().autoTimer && setsDone === tCount && !ex.superset) startTimer(true);
      }
      saveSetLogs(day.id, idx, ex, logs);
      setSetsDone(day.id, idx, ex, setsDone);
      renderSets(tCount);
      setDetailsCtrl.refresh();
    };
    card.querySelector('.set-reset').onclick = () => {
      const logs = getSetLogs(day.id, idx, ex, setsTotal, current, defaultReps);
      setsDone = 0;
      logs.forEach(l => l.done = false);
      saveSetLogs(day.id, idx, ex, logs);
      setSetsDone(day.id, idx, ex, 0);
      renderSets(logs.length);
      setDetailsCtrl.refresh();
    };

    dayState.push({
      ex, idx, getName: () => sessionExerciseName, setsTotal, defaultReps,
      getWeight: () => current
    });

    main.appendChild(card);

    if (ex.superset && nextEx) {
      const conn = document.createElement('div');
      conn.className = 'ss-connector';
      conn.textContent = '⛓︎ Süper Set — Dinlenmeden sıradaki harekete geç';
      main.appendChild(conn);
    }
  }

  if (day.cardio) {
    const cardioCard = document.createElement('section');
    cardioCard.className = 'feature-card';
    const cardio = day.cardio;
    cardioCard.innerHTML = `
      <h3>Kardiyo / Mobilite Bloğu</h3>
      <div class="feature-row">
        <span class="program-badge">${escapeHtml(cardio.type || 'Kardiyo')}</span>
        <span class="program-badge">${parseFloat(cardio.minutes) || 0} dk</span>
        ${cardio.distance ? `<span class="program-badge">${parseFloat(cardio.distance)} km</span>` : ''}
        ${cardio.speed ? `<span class="program-badge">${parseFloat(cardio.speed)} km/sa</span>` : ''}
        ${cardio.incline ? `<span class="program-badge">%${parseFloat(cardio.incline)} eğim</span>` : ''}
      </div>
    `;
    main.appendChild(cardioCard);
  }

  if (isReadOnly) return;

  const sessionStartedAt = Date.now();
  const sessionNote = document.createElement('textarea');
  sessionNote.className = 'session-note-box';
  sessionNote.placeholder = 'Bugünkü antrenman notunuz (enerji, uyku, ağrı vb.)...';
  main.appendChild(sessionNote);

  const saveBtn = document.createElement('button');
  saveBtn.className = 'save-btn';
  saveBtn.textContent = `Antrenmanı Bitir & Kaydet`;
  const toast = document.createElement('div');
  toast.className = 'save-toast';

  saveBtn.onclick = () => {
    const doneExercises = dayState.map(s => {
      const logs = getSetLogs(day.id, s.idx, s.ex, s.setsTotal, s.getWeight(), s.defaultReps);
      return summarizeExerciseForHistory(s.getName(), logs, s.getWeight(), s.setsTotal, getExNote(day.id, s.idx, s.ex));
    }).filter(s => s.sets > 0);

    if (doneExercises.length === 0) {
      toast.textContent = 'Yapılmamış antrenman kaydedilmedi.';
      setTimeout(() => { toast.textContent = ''; }, 2500);
      return;
    }

    showConfirmModal(
      `${doneExercises.length} hareket tamamlandı. Antrenmanı kaydedip kapatmak istiyor musunuz?`,
      () => {
        saveBtn.disabled = true;
        saveBtn.textContent = "Kaydediliyor...";
        const totalVolume = doneExercises.reduce((sum, e) => sum + (e.volume || 0), 0);
        const now = new Date();
        const entry = {
          dayLabel: day.name || day.title || day.shortLabel,
          dateStr: now.toLocaleDateString('tr-TR'),
          totalVolume: Math.round(totalVolume),
          duration: fmtTime(Math.floor((Date.now() - sessionStartedAt) / 1000)),
          cardio: day.cardio || null,
          note: sessionNote.value.trim(),
          exercises: doneExercises
        };
        if (!seansKaydet(entry).ok) { saveBtn.disabled = false; saveBtn.textContent = 'Antrenmanı Bitir & Kaydet'; return; }
        for (let idx = 0; idx < day.exercises.length; idx++) {
          setSetsDone(day.id, idx, day.exercises[idx], 0);
          clearSetLogsForExercise(day.id, idx, day.exercises[idx]);
        }
        kaydet();
        const prCount = doneExercises.filter(e => e.isPR).length;
        showAppToast(prCount > 0 ? `Kaydedildi! ${prCount} yeni PR kırdın ★` : 'Antrenman kaydedildi ✓');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Antrenmanı Bitir & Kaydet';
        renderView();
      },
      'Antrenmanı Kaydet'
    );
  };
  main.appendChild(saveBtn);
  main.appendChild(toast);
}
