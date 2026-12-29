// Odaklı antrenman modu
import { S } from './durum.js';
import { STEP, bindExerciseTools, buildSetDetailsPanel, clearSetLogsForExercise, getExNote, getExerciseCoachingSignal, getSetLogs, getWeight, parseRestSeconds, parseSetsTotal, saveSetLogs, setPenceresi, setPenceresiniKapat, setSetsDone, setWeight, summarizeExerciseForHistory } from './antrenman.js';
import { getAppSettings, playTimerBeep } from './ayar.js';
import { kaydet, seansKaydet, yarimSeansOku, yarimSeansSil, yarimSeansYaz } from './depo.js';
import { antrenmanAcik, renderView } from './gezinti.js';
import { getExerciseHistoryStats } from './istatistik.js';
import { molaKopegi, molaSus, oneriKopegi } from './kopek.js';
import { clearPageIntervals, escapeHtml, fmt, fmtTime, openImageModal, showAppToast, showConfirmModal } from './ortak.js';
import { showWorkoutCompletionSummary } from './ozet.js';

// Kart geçiş animasyonunun durumu
const gecis = { animasyonlar: [], kopya: null, sira: 0, kuruldu: false, onceki: 0 };

export async function toggleWakeLock() {
  const button = document.getElementById('wm-wake-lock');
  const paintState = (active) => {
    if (!button) return;
    button.innerHTML = '<span class="wm-wake-icon" aria-hidden="true">◉</span><span class="wm-wake-label">Ekranı açık tut</span>';
    button.classList.toggle('is-active', !!active);
    button.setAttribute('aria-pressed', String(!!active));
    button.setAttribute('aria-label', active ? 'Ekran açık tutma etkin. Kapat' : 'Ekranı açık tut');
    button.title = active ? 'Ekran açık tutma etkin' : 'Ekranı açık tut';
  };
  if (S.wakeLockSentinel) {
    try { await S.wakeLockSentinel.release(); } catch (e) {}
    S.wakeLockSentinel = null;
    paintState(false);
    return;
  }
  if (!navigator.wakeLock?.request) {
    paintState(false);
    showAppToast('Ekran kilidi bu tarayıcıda desteklenmiyor.');
    return;
  }
  try {
    const sentinel = await navigator.wakeLock.request('screen');
    S.wakeLockSentinel = sentinel;
    paintState(true);
    sentinel.addEventListener('release', () => {
      if (S.wakeLockSentinel === sentinel) S.wakeLockSentinel = null;
      if (button && button.isConnected) paintState(false);
    }, { once: true });
  } catch (e) {
    paintState(false);
    showAppToast(`Ekran kilidi açılamadı: ${e.message || 'izin verilmedi'}`);
  }
}

export function adjustWMTimer(delta) {
  const ex = S.wmState.find(item => item.timerRunning) || S.wmState[S.wmActiveIndex];
  if (!ex) return;
  ex.timeLeft = Math.max(0, ex.timeLeft + delta);
  if (ex.timerRunning) ex.targetEndTime = Date.now() + ex.timeLeft * 1000;
  const cardIndex = S.wmState.indexOf(ex);
  const card = document.getElementById(`wm-card-${cardIndex}`);
  const display = card?.querySelector('.timer-display');
  if (display) display.textContent = fmtTime(ex.timeLeft);
  updateWMMiniTimer();
  saveActiveWorkoutState();
}

function updateWMMiniTimer() {
  const active = S.wmState.find(item => item.timerRunning) || S.wmState[S.wmActiveIndex];
  const mini = document.querySelector('#wm-mini-timer strong');
  const label = document.querySelector('#wm-mini-timer span');
  if (!active || !mini) return;
  mini.textContent = active.timerRunning ? fmtTime(active.timeLeft) : 'Hazır';
  if (label) label.textContent = active.name;
}

function saveActiveWorkoutState() {
  if (!antrenmanAcik()) return;
  yarimSeansYaz({
    dayObj: S.wmCurrentDayObj, activeIndex: S.wmActiveIndex, state: S.wmState.map(s => ({ ...s, timerInterval: null })),
    startTime: S.wmGlobalStartTime, sessionNote: S.wmSessionNote
  });
}

// Antrenman ekranını açar, toplam süreyi işletmeye başlar
function ekraniAc() {
  const gun = S.wmCurrentDayObj;
  document.getElementById('wm-session-title').textContent = gun.name || gun.title || gun.shortLabel || 'Antrenman';
  document.getElementById('wm-session-subtitle').textContent = `${S.wmState.length} hareket · Her set otomatik kaydedilir`;
  document.getElementById('app-screen').style.display = 'none';
  document.getElementById('workout-mode-screen').style.display = 'flex';
  const saat = document.getElementById('wm-global-timer'), yaz = () => { saat.textContent = fmtTime(Math.floor((Date.now() - S.wmGlobalStartTime) / 1000)); };
  clearInterval(S.wmGlobalTimerInterval);
  S.wmGlobalTimerInterval = setInterval(yaz, 1000);
  yaz();
  buildWMCarousel();
  history.pushState(history.state, ''); // geri tuşu antrenmandan çıkarmadan önce sorsun
}

export function resumeActiveWorkout() {
  document.getElementById('recovery-modal').classList.remove('active');
  const saved = yarimSeansOku();
  if (!saved) { renderView(); return; }
  S.wmCurrentDayObj = saved.dayObj;
  S.wmActiveIndex = Math.min(saved.activeIndex || 0, saved.state.length - 1);
  S.wmGlobalStartTime = saved.startTime || Date.now();
  S.wmSessionNote = saved.sessionNote || '';
  S.wmState = saved.state.map(ex => ({ ...ex, timerRunning: false, timerInterval: null, timeLeft: ex.restSeconds }));
  ekraniAc();
}

function setleriTemizle(dayId, state) {
  state.forEach(ex => {
    setSetsDone(dayId, ex.originalIdx, ex, 0);
    clearSetLogsForExercise(dayId, ex.originalIdx, ex);
  });
}
export function discardActiveWorkout() {
  document.getElementById('recovery-modal').classList.remove('active');
  const saved = yarimSeansOku();
  if (saved) setleriTemizle(saved.dayObj.id, saved.state);
  yarimSeansSil();
  renderView();
}

export function openWorkoutMode(dayObj) {
  clearPageIntervals();
  S.wmCurrentDayObj = dayObj;
  S.wmActiveIndex = 0;
  S.wmSessionNote = '';

  S.wmState = dayObj.exercises.map((ex, idx) => {
    const setsTotal = parseSetsTotal(ex.sr || ex.sets);
    const defaultReps = ex.reps || (ex.sr && String(ex.sr).includes('x') ? String(ex.sr).split('x')[1] : '10');
    const w = getWeight(dayObj.id, idx, ex, ex.start || 0);
    const logs = getSetLogs(dayObj.id, idx, ex, setsTotal, w, defaultReps);
    return {
      id: ex.id,
      originalIdx: idx,
      name: ex.name,
      sr: ex.sr || (ex.sets + 'x' + defaultReps),
      defaultReps,
      rest: ex.rest || '90 sn',
      superset: !!ex.superset,
      setsTotal: logs.length,
      setsDone: logs.filter(l => l.done).length,
      weight: w,
      restSeconds: parseRestSeconds(ex.rest),
      timeLeft: parseRestSeconds(ex.rest),
      timerRunning: false,
      timerInterval: null,
      targetEndTime: 0
    };
  });

  S.wmGlobalStartTime = Date.now();
  ekraniAc();
  saveActiveWorkoutState();
}

function buildWMCarousel() {
  const container = document.getElementById('wm-track');
  // A new workout starts with no previous visual card or pending slide.
  (gecis.animasyonlar || []).forEach(animation => { try { animation.cancel(); } catch (_) {} });
  gecis.animasyonlar = [];
  if (gecis.kopya && gecis.kopya.parentNode) gecis.kopya.remove();
  gecis.kopya = null;
  gecis.kuruldu = false;
  gecis.onceki = S.wmActiveIndex;
  container.innerHTML = '';

  S.wmState.forEach((ex, i) => {
    const card = document.createElement('div');
    const prevSS = i > 0 && S.wmState[i - 1].superset;
    card.className = 'wm-card' + (ex.superset || prevSS ? ' superset' : '');
    card.id = 'wm-card-' + i;
    const restValueForDisplay = String(ex.rest).toLowerCase().includes('sn') ? ex.rest : ex.rest + ' sn';
    const hist = getExerciseHistoryStats(ex.name);
    let displaySr = ex.sr;
    if (displaySr && displaySr.includes('undefined')) displaySr = displaySr.replace('undefined', '');

    card.innerHTML = `
      <button class="wm-prev-btn">↑ Önceki harekete dön</button>
      <div class="wm-card-overline">
        <span>HAREKET ${String(i + 1).padStart(2, '0')} <i>/</i> ${String(S.wmState.length).padStart(2, '0')}</span>
        <span class="wm-card-live"><i></i> AKTİF HAREKET</span>
      </div>
      <div class="wm-exercise-heading">
        <div class="wm-exercise-title-wrap">
          <div class="wm-exercise-kicker">ŞİMDİ SIRA SENDE</div>
          <div class="ex-name">${escapeHtml(ex.name)}${(ex.superset || prevSS) ? `<span class="ss-badge">SÜPER SET</span>` : ''}<span class="pr-live-slot"></span></div>
          <div class="wm-exercise-meta">
            <span><small>HEDEF</small><b>${escapeHtml(displaySr)}</b></span>
            <span><small>DİNLENME</small><b>${escapeHtml(restValueForDisplay)}</b></span>
          </div>
        </div>
        <button class="link-btn wm-demo-btn"><span class="wm-demo-icon">▶︎</span> Hareketi gör</button>
      </div>

      <div class="kopek-oneri" aria-live="polite" hidden></div>
      ${hist.last ? `<button class="last-session-pill wm-last-session"><span class="wm-last-icon">↗︎</span><span><small>ÖNCEKİ ANTRENMAN</small><b>${fmt(hist.last.weight)} kg <i>·</i> ${hist.last.sets} set <i>·</i> ~${hist.last.repsAvg} tekrar</b></span><em>Bu ağırlığı kullan</em></button>` : `<div class="wm-history-empty"><span>↗︎</span> Bu hareket için henüz önceki kayıt bulunmuyor.</div>`}

      <div class="wm-controls-grid">
        <section class="wm-control-panel wm-load-panel">
          <div class="wm-panel-heading"><div><span>01 / LOAD</span><strong>Çalışma ağırlığı</strong></div><span class="wm-unit-pill">KG</span></div>
          <div class="wm-load-display">
            <button class="minus" aria-label="Ağırlığı azalt">−</button>
            <div class="wm-load-value"><input type="number" inputmode="decimal" class="wnum-input" value="${fmt(ex.weight)}" step="0.5" min="0"/><span>KG</span></div>
            <button class="plus" aria-label="Ağırlığı artır">+</button>
          </div>
          <div class="wm-load-hint">Kullandığın çalışma ağırlığını ayarla.</div>
          <div class="wm-set-tracker">
            <div class="wm-set-tracker-head"><div><span>02 / SET TRACKER</span><strong class="wm-set-count">Set 0/${ex.setsTotal}</strong></div><div class="dots"></div></div>
            <button class="set-btn"><span class="wm-set-check">✓</span><span class="set-label">Set 0/${ex.setsTotal}</span></button>
            <button class="set-reset"><span>↺</span> Setleri sıfırla</button>
          </div>
        </section>

        <section class="wm-control-panel wm-rest-panel">
          <div class="wm-panel-heading"><div><span>03 / RECOVERY</span><strong>Dinlenme sayacı</strong></div><span class="wm-live-pill">LIVE</span></div>
          <div class="wm-rest-clock"><div class="timer-display">${fmtTime(ex.restSeconds)}</div><span>SONRAKİ SETE KADAR</span></div>
          <div class="timer-row">
            <button class="timer-btn timer-adjust" data-seconds="-15">−15</button>
            <button class="timer-btn start">Başlat</button>
            <button class="timer-btn reset" aria-label="Sayacı sıfırla">↺</button>
            <button class="timer-btn timer-adjust" data-seconds="15">+15</button>
          </div>
          <div class="kopek-mola" aria-live="polite" hidden></div>
        </section>
      </div>

      <div class="wm-card-tools">
        <div class="wm-tools-label">HAREKET ARAÇLARI</div>
        <div class="feature-row">
          <button class="feature-action warmup-add"><span>＋</span> Isınma seti ekle</button>
          <button class="feature-action exercise-swap"><span>⇄</span> Alternatif hareket</button>
        </div>
      </div>
      <button class="details-toggle-btn">＋ Set detayları · RPE / RIR / Not</button>
      <dialog class="set-details-panel" aria-label="Set düzenleme"></dialog>
      <div class="wm-card-navigation">
        <button class="wm-skip-btn">Sonraki harekete geç <span>↓</span></button>
      </div>
    `;
    card.querySelector('.link-btn').onclick = () => openImageModal(ex.name);

    const prSlot = card.querySelector('.pr-live-slot');
    // İlk set yapılınca söz molaya geçer, öneri kalkar
    const sinyal = getExerciseCoachingSignal({ sr: ex.sr, reps: ex.defaultReps }, hist);
    const oneriYaz = () => oneriKopegi(card.querySelector('.kopek-oneri'), { sinyal, son: hist.last?.weight || 0, enIyi: hist.bestWeight, agirlik: ex.weight, gizle: ex.setsDone > 0 }, (kg) => updateWeight(kg));
    const checkPR = () => {
      prSlot.innerHTML = (hist.bestWeight > 0 && ex.weight > hist.bestWeight) ? `<span class="pr-badge">★ PR</span>` : '';
      oneriYaz();
    };

    const wInput = card.querySelector('.wnum-input');
    let detailsCtrl = null;
    const updateWeight = (newVal) => {
      ex.weight = Math.max(0, parseFloat(newVal) || 0);
      wInput.value = fmt(ex.weight);
      setWeight(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.weight);
      const logs = getSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps);
      logs.forEach(l => { if (!l.done) l.w = ex.weight; });
      saveSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, logs);
      if (detailsCtrl) detailsCtrl.refresh();
      checkPR();
      saveActiveWorkoutState();
    };
    checkPR();
    const lastPill = card.querySelector('.last-session-pill');
    if (lastPill && hist.last) lastPill.onclick = () => updateWeight(hist.last.weight);
    card.querySelector('.minus').onclick = () => updateWeight(ex.weight - STEP);
    card.querySelector('.plus').onclick = () => updateWeight(ex.weight + STEP);
    wInput.addEventListener('change', (e) => updateWeight(e.target.value));

    const setBtn = card.querySelector('.set-btn');
    const dotsEl = card.querySelector('.dots');
    const setLabelEl = card.querySelector('.set-label');
    const setCountEl = card.querySelector('.wm-set-count');

    const renderWMSetUI = () => {
      dotsEl.innerHTML = '';
      for (let j = 0; j < Math.min(ex.setsTotal, 12); j++) {
        const d = document.createElement('span');
        d.className = 'set-dot' + (j < ex.setsDone ? ' filled' : '');
        d.style.width = '11px'; d.style.height = '11px';
        dotsEl.appendChild(d);
      }
      const complete = ex.setsDone >= ex.setsTotal;
      setLabelEl.textContent = complete ? 'Tamamlandı ✓' : `Set ${ex.setsDone}/${ex.setsTotal}`;
      if (setCountEl) setCountEl.textContent = complete ? 'Tüm setler tamamlandı' : `Set ${ex.setsDone}/${ex.setsTotal}`;
      setBtn.classList.toggle('complete', complete);
      oneriYaz();
    };
    renderWMSetUI();

    const timerDisplay = card.querySelector('.timer-display');
    const timerStartBtn = card.querySelector('.timer-btn.start');
    const renderWMTimer = () => {
      timerDisplay.textContent = fmtTime(ex.timeLeft);
      timerDisplay.classList.toggle('running', ex.timerRunning);
      timerDisplay.classList.toggle('done', ex.timeLeft <= 0);
      updateWMMiniTimer();
    };
    const startWMTimer = (resetFirst = false) => {
      if (ex.timerInterval) clearInterval(ex.timerInterval);
      if (resetFirst || ex.timeLeft <= 0) ex.timeLeft = ex.restSeconds;
      ex.timerRunning = true;
      molaKopegi(card.querySelector('.kopek-mola'), ex);
      timerStartBtn.textContent = 'Durdur';
      timerStartBtn.className = 'timer-btn pause';
      ex.targetEndTime = Date.now() + (ex.timeLeft * 1000);
      ex.timerInterval = setInterval(() => {
        ex.timeLeft = Math.max(0, Math.ceil((ex.targetEndTime - Date.now()) / 1000));
        const balon = card.querySelector('.kopek-mola');
        if (ex.timeLeft > 0 && ex.timeLeft <= 10 && balon.dataset.an === 'mola' && ex.restSeconds > 20) molaKopegi(balon, ex, 'hazirlan');
        if (ex.timeLeft <= 0) {
          clearInterval(ex.timerInterval);
          ex.timerRunning = false;
          timerStartBtn.textContent = 'Başlat';
          timerStartBtn.className = 'timer-btn start';
          playTimerBeep();
          // Köpek söylüyorsa aynı haberi bildirimle üstüne yazma; kart ekranda değilse bildirim gerekir
          if (!molaKopegi(balon, ex, 'bas') || !card.classList.contains('active')) showAppToast(`Dinlenme bitti: ${ex.name}`);
          else balon.scrollIntoView({ block: 'nearest' });
        }
        renderWMTimer();
      }, 250);
      renderWMTimer();
    };
    renderWMTimer();
    card.querySelectorAll('.timer-adjust').forEach(button => button.onclick = () => adjustWMTimer(parseInt(button.dataset.seconds, 10)));

    const advanceAfterComplete = () => {
      setTimeout(() => {
        if (S.wmActiveIndex < S.wmState.length - 1) {
          S.wmActiveIndex++;
          updateWMCarouselClasses();
          saveActiveWorkoutState();
        } else {
          confirmFinishWorkoutMode();
        }
      }, 650);
    };

    const panel = card.querySelector('.set-details-panel');
    const toggleBtn = card.querySelector('.details-toggle-btn');
    detailsCtrl = buildSetDetailsPanel(
      panel, ex, S.wmCurrentDayObj.id, ex.originalIdx, ex.setsTotal, ex.weight, ex.defaultReps,
      (logs) => {
        ex.setsTotal = logs.length;
        ex.setsDone = logs.filter(l => l.done).length;
        const maxW = Math.max(...logs.map(l => parseFloat(l.w) || 0), 0);
        if (maxW > 0 && maxW !== ex.weight) { ex.weight = maxW; wInput.value = fmt(ex.weight); setWeight(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.weight); checkPR(); }
        renderWMSetUI();
        updateWMProgress();
        saveActiveWorkoutState();
      },
      () => {
        if (ex.setsDone >= ex.setsTotal) advanceAfterComplete();
        else if (getAppSettings().autoTimer && !ex.superset) startWMTimer(true);
      }
    );
    bindExerciseTools(card, ex, S.wmCurrentDayObj, ex.originalIdx, () => ex.weight, () => {
      const logs = getSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps);
      ex.setsTotal = logs.length;
      ex.setsDone = logs.filter(log => log.done).length;
      setSetsDone(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsDone);
      renderWMSetUI();
      detailsCtrl.refresh();
      updateWMProgress();
      saveActiveWorkoutState();
    }, name => {
      ex.name = name;
      saveActiveWorkoutState();
    });
    setPenceresi(panel, toggleBtn);

    setBtn.onclick = () => {
      const logs = getSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps);
      if (ex.setsDone >= logs.length) return;
      logs[ex.setsDone].done = true;
      logs[ex.setsDone].w = ex.weight;
      ex.setsDone++;
      ex.setsTotal = logs.length;
      saveSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, logs);
      setSetsDone(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsDone);
      renderWMSetUI();
      detailsCtrl.refresh();
      updateWMProgress();
      saveActiveWorkoutState();

      if (ex.setsDone >= ex.setsTotal) {
        advanceAfterComplete();
      } else if (getAppSettings().autoTimer && !ex.superset) {
        startWMTimer(true);
      }
    };

    card.querySelector('.set-reset').onclick = () => {
      const logs = getSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, ex.setsTotal, ex.weight, ex.defaultReps);
      logs.forEach(l => l.done = false);
      ex.setsDone = 0;
      saveSetLogs(S.wmCurrentDayObj.id, ex.originalIdx, ex, logs);
      setSetsDone(S.wmCurrentDayObj.id, ex.originalIdx, ex, 0);
      renderWMSetUI();
      detailsCtrl.refresh();
      updateWMProgress();
      saveActiveWorkoutState();
    };
    card.querySelector('.wm-prev-btn').onclick = () => {
      if (S.wmActiveIndex > 0) { S.wmActiveIndex--; updateWMCarouselClasses(); saveActiveWorkoutState(); }
    };
    card.querySelector('.wm-skip-btn').onclick = () => {
      if (S.wmActiveIndex < S.wmState.length - 1) { S.wmActiveIndex++; updateWMCarouselClasses(); saveActiveWorkoutState(); }
      else confirmFinishWorkoutMode();
    };

    timerStartBtn.onclick = () => {
      if (!ex.timerRunning) startWMTimer(false);
      else {
        ex.timerRunning = false;
      molaSus(card.querySelector('.kopek-mola'));
        clearInterval(ex.timerInterval);
        timerStartBtn.textContent = 'Devam';
        timerStartBtn.className = 'timer-btn start';
        renderWMTimer();
      }
    };
    card.querySelector('.timer-btn.reset').onclick = () => {
      ex.timerRunning = false;
      molaSus(card.querySelector('.kopek-mola'));
      clearInterval(ex.timerInterval);
      ex.timeLeft = ex.restSeconds;
      timerStartBtn.textContent = 'Başlat';
      timerStartBtn.className = 'timer-btn start';
      renderWMTimer();
    };
    container.appendChild(card);
  });

  updateWMCarouselClasses();
}

// Kart değişince ya da ekran dönünce yeni kart en baştan görünsün
export function alignWMTrack() { document.getElementById('wm-carousel-container').scrollTop = 0; }

function renderWMQueue() {
  const queue = document.getElementById('wm-queue');
  if (!queue) return;
  queue.innerHTML = S.wmState.map((ex, i) => {
    const done = Math.min(ex.setsDone || 0, ex.setsTotal || 0);
    const complete = ex.setsTotal > 0 && done >= ex.setsTotal;
    return `<button type="button" class="wm-queue-item ${i === S.wmActiveIndex ? 'is-active' : ''} ${complete ? 'is-complete' : ''}" data-wm-index="${i}">
      <span class="wm-queue-index">${complete ? '✓' : String(i + 1).padStart(2, '0')}</span>
      <span class="wm-queue-copy"><b>${escapeHtml(ex.name)}</b><small>${done}/${ex.setsTotal} set tamamlandı</small></span>
      <span class="wm-queue-state">${complete ? 'TAMAM' : (i === S.wmActiveIndex ? 'ŞİMDİ' : 'BEKLİYOR')}</span>
    </button>`;
  }).join('');
  queue.querySelectorAll('[data-wm-index]').forEach(button => {
    button.addEventListener('click', () => {
      const nextIndex = Number(button.dataset.wmIndex);
      if (!Number.isInteger(nextIndex) || nextIndex < 0 || nextIndex >= S.wmState.length) return;
      S.wmActiveIndex = nextIndex;
      updateWMCarouselClasses();
      saveActiveWorkoutState();
    });
  });
}

function updateWMCarouselClasses() {
  setPenceresiniKapat(); // kart gizlenirken açık kalan pencere ekranı kilitlerdi
  const previousIndex = Number.isInteger(gecis.onceki)
    ? gecis.onceki
    : S.wmActiveIndex;
  const currentIndex = S.wmActiveIndex;
  const shouldAnimate = !!gecis.kuruldu && previousIndex !== currentIndex;
  const direction = currentIndex > previousIndex ? 'forward' : 'backward';
  const carousel = document.getElementById('wm-carousel-container');
  const previousCard = shouldAnimate ? document.getElementById('wm-card-' + previousIndex) : null;
  const activeCard = document.getElementById('wm-card-' + currentIndex);

  // Cancel an interrupted transition cleanly before starting another one.
  const oldAnimations = gecis.animasyonlar || [];
  oldAnimations.forEach(animation => {
    try { animation.cancel(); } catch (_) {}
  });
  gecis.animasyonlar = [];
  if (gecis.kopya && gecis.kopya.parentNode) {
    gecis.kopya.remove();
  }
  gecis.kopya = null;

  // Preserve a visual copy of the outgoing card. The real card can then become
  // hidden immediately while both cards slide vertically in the same viewport.
  let outgoingClone = null;
  if (shouldAnimate && previousCard && activeCard && carousel) {
    const rect = previousCard.getBoundingClientRect();
    const hostRect = carousel.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      outgoingClone = previousCard.cloneNode(true);
      outgoingClone.removeAttribute('id');
      outgoingClone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      outgoingClone.className = 'wm-card wm-slide-ghost' + (previousCard.classList.contains('superset') ? ' superset' : '');
      outgoingClone.setAttribute('aria-hidden', 'true');
      outgoingClone.style.setProperty('position', 'absolute', 'important');
      outgoingClone.style.setProperty('display', 'flex', 'important');
      outgoingClone.style.setProperty('top', `${rect.top - hostRect.top + carousel.scrollTop}px`, 'important');
      outgoingClone.style.setProperty('left', `${rect.left - hostRect.left + carousel.scrollLeft}px`, 'important');
      outgoingClone.style.setProperty('width', `${rect.width}px`, 'important');
      outgoingClone.style.setProperty('height', `${rect.height}px`, 'important');
      outgoingClone.style.setProperty('max-height', `${rect.height}px`, 'important');
      outgoingClone.style.setProperty('max-width', 'none', 'important');
      outgoingClone.style.setProperty('margin', '0', 'important');
      outgoingClone.style.setProperty('z-index', '40', 'important');
      outgoingClone.style.setProperty('pointer-events', 'none', 'important');
      outgoingClone.style.setProperty('overflow', 'hidden', 'important');
      outgoingClone.style.setProperty('transform', 'translate3d(0,0,0)');
      carousel.appendChild(outgoingClone);
      gecis.kopya = outgoingClone;
    }
  }

  S.wmState.forEach((ex, i) => {
    const card = document.getElementById('wm-card-' + i);
    if (!card) return;
    const prevSS = i > 0 && S.wmState[i - 1].superset;
    card.className = 'wm-card' + (ex.superset || prevSS ? ' superset' : '');
    const prevBtn = card.querySelector('.wm-prev-btn');
    if (i === currentIndex) {
      card.classList.add('active');
      if (i > 0 && prevBtn) prevBtn.classList.add('show');
      else if (prevBtn) prevBtn.classList.remove('show');
    } else if (i < currentIndex) {
      card.classList.add('prev');
      if (prevBtn) prevBtn.classList.remove('show');
    } else {
      card.classList.add('next');
      if (prevBtn) prevBtn.classList.remove('show');
    }
  });

  // Use the Web Animations API for deterministic, interruptible slide motion.
  // Unlike animationend + class toggling, it cannot leave stale CSS classes behind.
  if (shouldAnimate && activeCard && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const enterFrom = direction === 'forward' ? '100%' : '-100%';
    const exitTo = direction === 'forward' ? '-100%' : '100%';
    const timing = {
      duration: 420,
      easing: 'cubic-bezier(0.22, 0.68, 0, 1)',
      fill: 'none'
    };
    const animations = [];
    try {
      animations.push(activeCard.animate([
        { transform: `translate3d(0, ${enterFrom}, 0)` },
        { transform: 'translate3d(0, 0, 0)' }
      ], timing));
      if (outgoingClone) {
        animations.push(outgoingClone.animate([
          { transform: 'translate3d(0, 0, 0)' },
          { transform: `translate3d(0, ${exitTo}, 0)` }
        ], timing));
      }
      gecis.animasyonlar = animations;
      const transitionToken = (gecis.sira || 0) + 1;
      gecis.sira = transitionToken;
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (gecis.sira !== transitionToken) return;
        if (gecis.kopya && gecis.kopya.parentNode) {
          gecis.kopya.remove();
        }
        gecis.kopya = null;
        gecis.animasyonlar = [];
      });
    } catch (_) {
      // Fallback is a short opacity/vertical nudge for browsers without WAAPI.
      activeCard.classList.remove('wm-enter-forward', 'wm-enter-backward');
      void activeCard.offsetWidth;
      activeCard.classList.add(direction === 'forward' ? 'wm-enter-forward' : 'wm-enter-backward');
      window.setTimeout(() => activeCard.classList.remove('wm-enter-forward', 'wm-enter-backward'), 420);
      if (outgoingClone && outgoingClone.parentNode) outgoingClone.remove();
      gecis.kopya = null;
    }
  } else if (shouldAnimate && activeCard && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Keep a restrained transition for users who request reduced motion.
    try {
      const animation = activeCard.animate(
        [{ opacity: .72, transform: 'translate3d(0, 14px, 0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
        { duration: 170, easing: 'ease-out' }
      );
      gecis.animasyonlar = [animation];
      animation.finished.finally(() => {
        if (outgoingClone && outgoingClone.parentNode) outgoingClone.remove();
        if (gecis.kopya === outgoingClone) gecis.kopya = null;
        gecis.animasyonlar = [];
      }).catch(() => {});
    } catch (_) {
      if (outgoingClone && outgoingClone.parentNode) outgoingClone.remove();
      gecis.kopya = null;
    }
  } else if (outgoingClone && outgoingClone.parentNode) {
    outgoingClone.remove();
    gecis.kopya = null;
  }

  gecis.onceki = currentIndex;
  gecis.kuruldu = true;
  updateWMProgress();
  updateWMMiniTimer();
  requestAnimationFrame(alignWMTrack);
}

function updateWMProgress() {
  const totalSets = S.wmState.reduce((sum, ex) => sum + Math.max(0, Number(ex.setsTotal) || 0), 0);
  const doneSets = S.wmState.reduce((sum, ex) => sum + Math.min(Math.max(0, Number(ex.setsDone) || 0), Math.max(0, Number(ex.setsTotal) || 0)), 0);
  const perc = totalSets > 0 ? Math.min(100, Math.round((doneSets / totalSets) * 100)) : 0;
  const fill = document.getElementById('wm-progress-fill');
  const text = document.getElementById('wm-progress-text');
  const detail = document.getElementById('wm-progress-detail');
  if (fill) fill.style.width = perc + '%';
  if (text) text.textContent = `Tamamlanan setler · %${perc}`;
  if (detail) detail.textContent = `${doneSets} / ${totalSets} SET`;
  const summary = document.getElementById('wm-queue-summary');
  if (summary) summary.textContent = `${doneSets} / ${totalSets}`;
  renderWMQueue();
}

export function confirmFinishWorkoutMode() {
  const doneCount = S.wmState.filter(s => s.setsDone > 0).length;
  const msg = doneCount > 0
    ? `${doneCount} hareket yapıldı. Antrenmanı bitirip kaydetmek istiyor musunuz?`
    : 'Henüz hiç set tamamlanmadı. Kaydetmeden çıkmak istiyor musunuz?';
  showConfirmModal(msg, (noteVal) => finishWorkoutMode(noteVal), 'Antrenmanı Bitir', doneCount > 0, S.wmSessionNote);
}

async function finishWorkoutMode(sessionNoteText = '') {
  const gun = S.wmCurrentDayObj;
  const doneExercises = S.wmState.map(s => {
    const logs = getSetLogs(gun.id, s.originalIdx, s, s.setsTotal, s.weight, s.defaultReps);
    return summarizeExerciseForHistory(s.name, logs, s.weight, s.setsTotal, getExNote(gun.id, s.originalIdx, s));
  }).filter(s => s.sets > 0);

  const entry = doneExercises.length ? {
    dayLabel: gun.name || gun.title || gun.shortLabel || 'Antrenman', dateStr: new Date().toLocaleDateString('tr-TR'), exercises: doneExercises,
    duration: fmtTime(Math.floor((Date.now() - S.wmGlobalStartTime) / 1000)),
    totalVolume: Math.round(doneExercises.reduce((sum, e) => sum + (e.volume || 0), 0)), cardio: gun.cardio || null, note: sessionNoteText || ''
  } : null;
  // Kaydedilemezse ekran açık kalır, setler silinmez
  if (entry && !seansKaydet(entry).ok) { S.wmSessionNote = sessionNoteText; return; }

  clearInterval(S.wmGlobalTimerInterval); S.wmGlobalTimerInterval = null;
  S.wmState.forEach(ex => clearInterval(ex.timerInterval));
  if (S.wakeLockSentinel) { try { await S.wakeLockSentinel.release(); } catch { /* zaten bırakılmış */ } S.wakeLockSentinel = null; }
  setleriTemizle(gun.id, S.wmState);
  yarimSeansSil();
  kaydet();
  document.getElementById('workout-mode-screen').style.display = 'none';
  if (entry) { showWorkoutCompletionSummary(entry, doneExercises.filter(e => e.isPR).length); return; }
  document.getElementById('app-screen').style.display = 'block';
  showAppToast('Tamamlanmış set olmadığı için antrenman kaydedilmedi.');
  renderView();
}
