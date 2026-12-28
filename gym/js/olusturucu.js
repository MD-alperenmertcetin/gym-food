// Program oluşturucu ve hazır şablonlar
import { calcDayTime, calcExTime } from './antrenman.js';
import { kaydet, kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { createPageTopNav, renderView } from './gezinti.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getCustomExercises, getMergedExerciseDB, saveCustomExercises } from './hareketler.js';
import { renderAnalysis } from './kasharitasi.js';
import { clearPageIntervals, cpUid, escapeHtml, openImageModal, safeSetStorage, showAppToast, showConfirmModal } from './ortak.js';

export function getProgramList() { return S.veri.saved_programs; }

function getCustomProgram() {
  if (S.veri.custom_program && Array.isArray(S.veri.custom_program.days) && S.veri.custom_program.days.length > 0) {
    return S.veri.custom_program;
  }
  S.veri.custom_program = { name: "", editing_id: null, days: [{ id: cpUid(), name: "Gün 1", exercises: [] }] };
  kaydetSonra();
  return S.veri.custom_program;
}

export function saveCustomProgram(prog, immediate = false) {
  S.veri.custom_program = prog;
  if (immediate) return kaydet();
  kaydetSonra();
}

function buildStarterProgram(name, split, exercises) {
  return {
    id: cpUid(), name,
    days: split.map((dayName, i) => ({
      id: cpUid(), name: dayName, title: dayName, shortLabel: dayName,
      exercises: exercises[i].map(([exerciseName, muscleKey]) => ({
        id: cpUid(), name: exerciseName, muscleKey, sets: 3, reps: '8-12', sr: '3x8-12', rest: '90 sn'
      }))
    }))
  };
}

function installStarterProgram(key) {
  const chest = [['Push-up', 'gogus'], ['Dumbbell Bench Press', 'gogus'], ['Dumbbell Shoulder Press', 'omuz'], ['Goblet Squat', 'quad'], ['Dumbbell Row', 'sirt']];
  const lower = [['Squat', 'quad'], ['Romanian Deadlift', 'hamstring'], ['Leg Press', 'quad'], ['Leg Curl', 'hamstring'], ['Standing Calf Raise', 'baldir']];
  const pull = [['Lat Pulldown', 'sirt'], ['Seated Cable Row', 'sirt'], ['Dumbbell Curl', 'biceps'], ['Face Pull', 'omuz'], ['Back Extension', 'kalca']];
  const homeBodyweight = [['Push-up', 'gogus'], ['Pike Push-up', 'omuz'], ['Inverted Row (Bodyweight)', 'sirt'], ['Reverse Lunge', 'quad'], ['Glute Bridge', 'kalca']];
  const presets = {
    full: buildStarterProgram('Full Body · 3 Gün', ['Gün A', 'Gün B', 'Gün C'], [chest, lower, pull]),
    upperlower: buildStarterProgram('Upper / Lower · 4 Gün', ['Üst A', 'Alt A', 'Üst B', 'Alt B'], [chest, lower, pull, lower]),
    ppl: buildStarterProgram('Push Pull Legs · 6 Gün', ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B'], [chest, pull, lower, chest, pull, lower]),
    home: buildStarterProgram('Evde Vücut Ağırlığı', ['Tüm Vücut A', 'Tüm Vücut B', 'Tüm Vücut C'], [homeBodyweight, homeBodyweight, homeBodyweight])
  };
    S.veri.saved_programs.push(presets[key]);
  kaydetSonra();
  showAppToast(`${presets[key].name} programlara eklendi.`);
  renderView();
}

// --- OLUŞTURUCU & EDİTÖR ---
export function renderBuilder() {
  clearPageIntervals();
  const prevScroll = window.scrollY;
  const main = document.getElementById('main');
  main.innerHTML = '';
  main.appendChild(createPageTopNav('<b>Program Oluşturucu</b>'));

  const prog = getCustomProgram();
  if (S.currentSubDay >= prog.days.length) S.currentSubDay = Math.max(0, prog.days.length - 1);
  const analysisContainer = document.createElement('div');

  const countRow = document.createElement('div');
  countRow.className = 'count-row';
  countRow.innerHTML = `<div class="count-label">Program Gün Sayısı</div><div class="count-stepper"><button class="cs-minus">−</button><div class="count-num">${prog.days.length}</div><button class="cs-plus">+</button></div>`;
  countRow.querySelector('.cs-minus').onclick = () => {
    if (prog.days.length > 1) { prog.days.pop(); saveCustomProgram(prog); S.currentSubDay = Math.min(S.currentSubDay, prog.days.length - 1); renderBuilder(); }
  };
  countRow.querySelector('.cs-plus').onclick = () => {
    if (prog.days.length < 7) { prog.days.push({ id: cpUid(), name: `Gün ${prog.days.length + 1}`, exercises: [] }); saveCustomProgram(prog); S.currentSubDay = prog.days.length - 1; renderBuilder(); }
  };
  main.appendChild(countRow);

  const templates = document.createElement('section');
  templates.className = 'feature-card';
  templates.innerHTML = `<h3>Hazır Program Şablonları</h3><div class="feature-row"><button class="feature-action" data-template="full">Full Body · 3 Gün</button><button class="feature-action" data-template="upperlower">Upper/Lower · 4 Gün</button><button class="feature-action" data-template="ppl">PPL · 6 Gün</button><button class="feature-action" data-template="home">Evde · Vücut Ağırlığı</button></div><div class="feature-muted">Şablon seçimi program listene yeni bir program ekler.</div>`;
  templates.querySelectorAll('[data-template]').forEach(button => {
    button.onclick = () => installStarterProgram(button.dataset.template);
  });
  main.appendChild(templates);

  const stContainer = document.createElement('div');
  stContainer.className = 'sub-tabs-container';
  prog.days.forEach((d, i) => {
    const st = document.createElement('div');
    st.className = 'sub-tab' + (i === S.currentSubDay ? ' active' : '');
    st.textContent = (d.name !== undefined ? d.name : (d.title || d.shortLabel || '')).trim() || `Gün ${i + 1}`;
    st.onclick = () => { S.currentSubDay = i; renderBuilder(); };
    stContainer.appendChild(st);
  });
  main.appendChild(stContainer);

  const day = prog.days[S.currentSubDay];
  if (day) {
    const card = document.createElement('div');
    card.className = 'day-card';
    const head = document.createElement('div');
    head.className = 'day-card-head';
    const dayNameVal = day.name !== undefined ? day.name : (day.title || day.shortLabel || '');
    head.innerHTML = `<input class="day-name-input" placeholder="Gün Adı (Örn: İtiş)" /><div class="day-time-badge" style="font-family:'IBM Plex Mono'; font-weight:700; color:var(--accent); font-size:15px; white-space:nowrap; margin-left:10px;">~${calcDayTime(day)} dk</div>`;
    const dayInput = head.querySelector('.day-name-input');
    dayInput.value = dayNameVal;
    dayInput.oninput = (e) => {
      const val = e.target.value;
      day.name = val; day.title = val; day.shortLabel = val;
      if (stContainer.children[S.currentSubDay]) stContainer.children[S.currentSubDay].textContent = val.trim() || `Gün ${S.currentSubDay + 1}`;
      saveCustomProgram(prog);
    };
    card.appendChild(head);

    const updateTimesUI = () => {
      head.querySelector('.day-time-badge').textContent = `~${calcDayTime(day)} dk`;
      card.querySelectorAll('.ex-time-badge').forEach((el, i) => {
        if (day.exercises[i]) el.textContent = `~${calcExTime(day.exercises[i].sets, day.exercises[i].rest)} dk`;
      });
    };

    day.exercises.forEach((ex, exIdx) => {
      const row = document.createElement('div');
      row.className = 'added-ex-row' + (ex.superset ? ' is-superset' : '');
      let safeRest = String(ex.rest || '90').replace(/sn/gi, '').trim() || '90';
      let safeReps = ex.reps;
      if (safeReps === undefined && ex.sr) { const parts = String(ex.sr).split('x'); safeReps = parts.length > 1 ? parts[1].trim() : ''; }
      if (safeReps === undefined || safeReps === 'undefined') safeReps = '';
      ex.reps = safeReps; ex.rest = safeRest + ' sn';

      const upBtnHtml = exIdx === 0 ? '' : `<button class="move-btn up-btn">↑</button>`;
      const downBtnHtml = exIdx === day.exercises.length - 1 ? '' : `<button class="move-btn down-btn">↓</button>`;
      const secondaryText = (ex.secondaryMuscles && ex.secondaryMuscles.length > 0)
        ? `<span style="color:var(--accent);"> + ${ex.secondaryMuscles.map(m => MUSCLE_LABELS[m] || m).join(', ')}</span>` : '';

      row.innerHTML = `
        <div class="added-ex-top">
          <div>
            <div class="added-ex-name">${escapeHtml(ex.name)}</div>
            <div class="added-ex-muscle">${escapeHtml(MUSCLE_LABELS[ex.muscleKey] || '')}${secondaryText} <span class="ex-time-badge" style="color:var(--accent); font-weight:700; margin-left:6px;">~${calcExTime(ex.sets, ex.rest)} dk</span></div>
          </div>
          <div class="added-ex-actions">${upBtnHtml}${downBtnHtml}<button class="ex-remove">✕</button></div>
        </div>
        <div class="added-ex-controls">
          <label class="muscle-sets-mini">Set <input type="number" min="1" max="10" class="mini-input sets-input" value="${ex.sets}"/></label>
          <label class="muscle-sets-mini">Tekrar <input type="text" class="mini-input reps-input" value="${escapeHtml(safeReps)}"/></label>
          <label class="muscle-sets-mini">Dinl.(sn) <input type="number" class="mini-input rest-input" value="${escapeHtml(safeRest)}"/></label>
          ${exIdx < day.exercises.length - 1 ? `<button class="ss-toggle-btn ${ex.superset ? 'active' : ''}" title="Sonraki hareketle süper set yap">⛓︎ Süper Set</button>` : ''}
          <button class="picker-ex-preview">Görsel</button>
        </div>
      `;
      row.querySelector('.picker-ex-preview').onclick = () => openImageModal(ex.name);
      const ssBtn = row.querySelector('.ss-toggle-btn');
      if (ssBtn) {
        ssBtn.onclick = () => {
          ex.superset = !ex.superset;
          saveCustomProgram(prog);
          renderBuilder();
        };
      }
      row.querySelector('.sets-input').oninput = (e) => {
        ex.sets = parseFloat(e.target.value) || 0;
        saveCustomProgram(prog); renderAnalysis(prog, analysisContainer); updateTimesUI();
      };
      row.querySelector('.reps-input').oninput = (e) => { ex.reps = e.target.value; saveCustomProgram(prog); };
      row.querySelector('.rest-input').oninput = (e) => { ex.rest = e.target.value ? e.target.value + ' sn' : '90 sn'; saveCustomProgram(prog); updateTimesUI(); };
      row.querySelector('.ex-remove').onclick = () => { day.exercises.splice(exIdx, 1); saveCustomProgram(prog); renderBuilder(); };
      const upBtn = row.querySelector('.up-btn');
      if (upBtn) upBtn.onclick = () => { [day.exercises[exIdx], day.exercises[exIdx - 1]] = [day.exercises[exIdx - 1], day.exercises[exIdx]]; saveCustomProgram(prog); renderBuilder(); };
      const downBtn = row.querySelector('.down-btn');
      if (downBtn) downBtn.onclick = () => { [day.exercises[exIdx], day.exercises[exIdx + 1]] = [day.exercises[exIdx + 1], day.exercises[exIdx]]; saveCustomProgram(prog); renderBuilder(); };
      card.appendChild(row);
    });

    const cardioPanel = document.createElement('section');
    cardioPanel.className = 'feature-card';
    const existingCardio = day.cardio || {};
    cardioPanel.innerHTML = `
      <h3>Kardiyo / Mobilite Planı</h3>
      <div class="feature-muted">Bu güne isteğe bağlı bir kardiyo veya mobilite bloğu ekle. Plan antrenman görünümünde ve geçmiş kaydında gösterilir.</div>
      <div class="feature-row">
        <select class="builder-cardio-type">
          ${['Eğimli Yürüyüş', 'Koşu', 'Bisiklet', 'Mobilite'].map(type => `<option ${existingCardio.type === type ? 'selected' : ''}>${type}</option>`).join('')}
        </select>
        <input class="builder-cardio-min" type="number" min="1" step="1" placeholder="Dakika" value="${existingCardio.minutes || ''}">
        <input class="builder-cardio-distance" type="number" min="0" step="0.1" placeholder="Mesafe km" value="${existingCardio.distance || ''}">
        <input class="builder-cardio-speed" type="number" min="0" step="0.1" placeholder="Hız km/sa" value="${existingCardio.speed || ''}">
        <input class="builder-cardio-incline" type="number" min="0" step="0.5" placeholder="Eğim %" value="${existingCardio.incline || ''}">
        <button class="feature-action cardio-plan-save">${day.cardio ? 'Planı Güncelle' : 'Güne Ekle'}</button>
        ${day.cardio ? '<button class="feature-action cardio-plan-remove">Planı Kaldır</button>' : ''}
      </div>
    `;
    cardioPanel.querySelector('.cardio-plan-save').onclick = () => {
      const minutes = parseInt(cardioPanel.querySelector('.builder-cardio-min').value, 10);
      if (!Number.isFinite(minutes) || minutes < 1) {
        showAppToast('Kardiyo veya mobilite için en az 1 dakika girin.');
        return;
      }
      day.cardio = {
        type: cardioPanel.querySelector('.builder-cardio-type').value,
        minutes,
        distance: parseFloat(cardioPanel.querySelector('.builder-cardio-distance').value) || 0,
        speed: parseFloat(cardioPanel.querySelector('.builder-cardio-speed').value) || 0,
        incline: parseFloat(cardioPanel.querySelector('.builder-cardio-incline').value) || 0
      };
      saveCustomProgram(prog);
      showAppToast('Kardiyo / mobilite planı kaydedildi.');
      renderBuilder();
    };
    const removeCardioButton = cardioPanel.querySelector('.cardio-plan-remove');
    if (removeCardioButton) removeCardioButton.onclick = () => {
      delete day.cardio;
      saveCustomProgram(prog);
      renderBuilder();
    };
    card.appendChild(cardioPanel);

    const addBtn = document.createElement('button');
    addBtn.className = 'add-ex-btn';
    addBtn.textContent = S.builderOpenPicker[day.id] ? '− Egzersiz Menüsünü Kapat' : '+ Bu Güne Egzersiz Ekle (Ara / Özel)';
    addBtn.onclick = () => {
      S.builderOpenPicker[day.id] = !S.builderOpenPicker[day.id];
      safeSetStorage('session', 'openPicker', JSON.stringify(S.builderOpenPicker));
      renderBuilder();
    };
    card.appendChild(addBtn);

    if (S.builderOpenPicker[day.id]) {
      const picker = document.createElement('div');
      picker.className = 'picker';
      const searchWrap = document.createElement('div');
      searchWrap.className = 'picker-search-wrap';
      searchWrap.innerHTML = `
        <input type="text" class="picker-search" placeholder="Hareket ara (ör: Bench, Squat, Curl)..." value="${escapeHtml(S.builderSearchQuery)}" />
        <button class="custom-ex-toggle">${S.builderShowCustomForm ? 'Vazgeç' : '+ Özel'}</button>
      `;
      picker.appendChild(searchWrap);

      // Custom Exercise Creator Form
      const customForm = document.createElement('div');
      customForm.className = 'custom-ex-form' + (S.builderShowCustomForm ? ' open' : '');
      customForm.innerHTML = `
        <div style="font-size:12px; font-weight:700; color:var(--accent); margin-bottom:8px; text-transform:uppercase;">Özel Hareket Oluştur</div>
        <div class="metrics-grid">
          <div style="grid-column:span 2;"><label class="field-lbl">Hareket Adı</label><input type="text" id="cx-name" class="field-input text-font" placeholder="Örn: Cable Chest Press (Tek Kol)" /></div>
          <div><label class="field-lbl">Ana Kas Grubu</label>
            <select id="cx-muscle" class="field-input text-font">${Object.keys(MUSCLE_LABELS).map(k => `<option value="${k}">${MUSCLE_LABELS[k]}</option>`).join('')}</select>
          </div>
          <div><label class="field-lbl">Varsayılan Tekrar</label><input type="text" id="cx-reps" class="field-input" value="8-12" /></div>
        </div>
        <button class="auth-btn-primary" id="cx-save-btn" style="padding:10px; font-size:13px;">Kütüphaneye Kaydet & Güne Ekle</button>
      `;
      picker.appendChild(customForm);

      searchWrap.querySelector('.custom-ex-toggle').onclick = () => {
        S.builderShowCustomForm = !S.builderShowCustomForm;
        renderBuilder();
      };
      customForm.querySelector('#cx-save-btn').onclick = () => {
        const name = customForm.querySelector('#cx-name').value.trim();
        const muscleKey = customForm.querySelector('#cx-muscle').value;
        const reps = customForm.querySelector('#cx-reps').value.trim() || '8-12';
        if (!name) { showAppToast('Lütfen hareket adı girin.'); return; }
        const cx = { name, muscleKey, reps, type: 'izolasyon', secondaryMuscles: [] };
        const arr = getCustomExercises();
        arr.push(cx);
        saveCustomExercises(arr);
        day.exercises.push({ id: cpUid(), name, muscleKey, sets: 3, reps, rest: '90 sn', secondaryMuscles: [] });
        saveCustomProgram(prog);
        S.builderShowCustomForm = false;
        showAppToast(`"${name}" eklendi ✓`);
        renderBuilder();
      };

      const listsWrap = document.createElement('div');
      picker.appendChild(listsWrap);

      const renderPickerLists = () => {
        listsWrap.innerHTML = '';
        const mergedDB = getMergedExerciseDB();
        const q = S.builderSearchQuery.trim().toLowerCase();
        const groupKey = `group_${day.id}`;

        Object.keys(mergedDB).forEach(muscleKey => {
          const filtered = q
            ? mergedDB[muscleKey].filter(ex => ex.name.toLowerCase().includes(q) || (MUSCLE_LABELS[muscleKey] || '').toLowerCase().includes(q))
            : mergedDB[muscleKey];
          if (q && filtered.length === 0) return;

          const groupHead = document.createElement('div');
          groupHead.className = 'picker-group-head';
          groupHead.innerHTML = `<span>${MUSCLE_LABELS[muscleKey]}</span><span class="picker-group-count">${filtered.length} hareket</span>`;

          const list = document.createElement('div');
          const isOpen = !!q || S.builderOpenPicker[groupKey] === muscleKey;
          list.className = 'picker-ex-list' + (isOpen ? ' open' : '');

          groupHead.onclick = () => {
            if (q) return;
            const currentlyOpen = list.classList.contains('open');
            listsWrap.querySelectorAll('.picker-ex-list').forEach(el => el.classList.remove('open'));
            if (!currentlyOpen) { list.classList.add('open'); S.builderOpenPicker[groupKey] = muscleKey; }
            else S.builderOpenPicker[groupKey] = null;
            safeSetStorage('session', 'openPicker', JSON.stringify(S.builderOpenPicker));
          };
          listsWrap.appendChild(groupHead);

          filtered.forEach(dbEx => {
            const item = document.createElement('div');
            item.className = 'picker-ex-item';
            item.innerHTML = `<span>${escapeHtml(dbEx.name)}${dbEx.isCustom ? ' <span class="ss-badge" style="background:var(--accent-dim);color:var(--accent);">ÖZEL</span>' : ''}</span><div style="display:flex; gap:8px; align-items:center;"><button class="picker-ex-preview">Görsel</button><span class="picker-ex-reps">${escapeHtml(dbEx.reps)}</span></div>`;
            item.querySelector('.picker-ex-preview').addEventListener('click', (e) => { e.stopPropagation(); openImageModal(dbEx.name); });
            item.addEventListener('click', () => {
              day.exercises.push({
                id: cpUid(), name: dbEx.name, muscleKey, sets: 3, reps: dbEx.reps, rest: dbEx.rest || '90 sn', secondaryMuscles: dbEx.secondaryMuscles || []
              });
              saveCustomProgram(prog);
              showAppToast(`${dbEx.name} eklendi`);
              renderBuilder();
            });
            list.appendChild(item);
          });
          listsWrap.appendChild(list);
        });
        if (q && listsWrap.children.length === 0) {
          listsWrap.innerHTML = `<div style="padding:18px; text-align:center; font-size:12.5px; color:var(--text-dim);">"${escapeHtml(q)}" için sonuç yok. "+ Özel" butonuyla kendin ekleyebilirsin!</div>`;
        }
      };

      const searchInput = searchWrap.querySelector('.picker-search');
      searchInput.addEventListener('input', (e) => {
        S.builderSearchQuery = e.target.value;
        renderPickerLists();
      });
      renderPickerLists();

      const closeBtn = document.createElement('button');
      closeBtn.className = 'picker-close';
      closeBtn.textContent = 'Kapat';
      closeBtn.onclick = () => {
        S.builderOpenPicker[day.id] = false;
        S.builderSearchQuery = '';
        safeSetStorage('session', 'openPicker', JSON.stringify(S.builderOpenPicker));
        renderBuilder();
      };
      picker.appendChild(closeBtn);
      card.appendChild(picker);
    }
    main.appendChild(card);
  }

  main.appendChild(analysisContainer);
  renderAnalysis(prog, analysisContainer);

  const saveRow = document.createElement('div');
  saveRow.className = 'save-name-row';
  const saveBtnText = prog.editing_id ? 'Değişiklikleri Kaydet' : 'Listeme Ekle';
  saveRow.innerHTML = `<input type="text" class="save-name-input" placeholder="Program İsmi (Örn: Push / Pull / Legs)" />`;
  const progNameInput = saveRow.querySelector('.save-name-input');
  progNameInput.value = prog.name || '';
  progNameInput.addEventListener('input', (e) => { prog.name = e.target.value; saveCustomProgram(prog); });

  const btnContainer = document.createElement('div');
  btnContainer.className = 'editor-btn-container';
  const clearBtn = document.createElement('button');
  clearBtn.className = 'clear-draft-btn';
  clearBtn.textContent = 'İptal Et / Sıfırla';
  clearBtn.onclick = () => {
    showConfirmModal('Taslağı silip sıfırdan başlamak istediğinize emin misiniz?', async () => {
      S.veri.custom_program = { name: "", editing_id: null, days: [{ id: cpUid(), name: "Gün 1", exercises: [] }] };
      kaydet();
      S.currentSubDay = 0;
      renderBuilder();
    }, 'Taslağı Sıfırla');
  };
  btnContainer.appendChild(clearBtn);

  const saveBtnNode = document.createElement('button');
  saveBtnNode.className = 'save-name-btn';
  saveBtnNode.textContent = saveBtnText;
  btnContainer.appendChild(saveBtnNode);
  saveRow.appendChild(btnContainer);

  const saveToast2 = document.createElement('div');
  saveToast2.className = 'save-toast';

  saveBtnNode.onclick = async () => {
    const progName = progNameInput.value.trim();
    const hasAny = prog.days.some(d => d.exercises && d.exercises.length > 0);
    if (!progName) { saveToast2.textContent = 'Lütfen programa bir isim verin.'; setTimeout(() => { saveToast2.textContent = ''; }, 2200); return; }
    if (!hasAny) { saveToast2.textContent = 'En az bir güne hareket ekleyin.'; setTimeout(() => { saveToast2.textContent = ''; }, 2200); return; }

    const targetProgId = prog.editing_id || cpUid();
    const newProgram = {
      id: targetProgId,
      name: progName,
      days: prog.days.map((d, dIdx) => {
        const finalDayName = (d.name !== undefined ? d.name : (d.title || d.shortLabel || '')).trim() || `Gün ${dIdx + 1}`;
        return {
          id: d.id || cpUid(), name: finalDayName, shortLabel: finalDayName, title: finalDayName, note: d.note || '', ...(d.cardio ? { cardio: d.cardio } : {}),
          exercises: d.exercises.map(ex => ({
            id: ex.id || cpUid(), blok: MUSCLE_LABELS[ex.muscleKey] || '', name: ex.name,
            sr: ex.reps ? `${ex.sets}x${ex.reps}` : `${ex.sets} Set`,
            sets: ex.sets, reps: ex.reps, muscleKey: ex.muscleKey,
            rest: ex.rest || '90 sn', start: ex.start || 0, superset: !!ex.superset,
            secondaryMuscles: ex.secondaryMuscles || []
          }))
        };
      })
    };

        if (prog.editing_id) {
      const pIndex = S.veri.saved_programs.findIndex(p => p.id === prog.editing_id);
      if (pIndex !== -1) S.veri.saved_programs[pIndex] = newProgram;
      else S.veri.saved_programs.push(newProgram);
    } else S.veri.saved_programs.push(newProgram);

    saveToast2.textContent = 'Kaydediliyor...';
    S.veri.custom_program = { name: "", editing_id: null, days: [{ id: cpUid(), name: "Gün 1", exercises: [] }] };
    kaydet();
    saveToast2.textContent = `"${progName}" kaydedildi ✓`;
    setTimeout(() => {
      S.currentDay = 1; S.selectedProgramId = targetProgId;
      S.currentSubDay = 0; renderView();
    }, 450);
  };
  main.appendChild(saveRow);
  main.appendChild(saveToast2);
  window.scrollTo(0, prevScroll);
}
