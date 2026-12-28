// Antrenman geçmişi, gelişim grafikleri, rekorlar
import { S } from './durum.js';
import { seansSil } from './depo.js';
import { createPageTopNav } from './gezinti.js';
import { buildLineChartSVG } from './grafik.js';
import { getAllPRMap, getExerciseHistoryStats } from './istatistik.js';
import { clearPageIntervals, downloadBlob, escapeHtml, fmt, showAppToast, showConfirmModal } from './ortak.js';

function deleteHistory(id) {
  showConfirmModal('Bu antrenmanı geçmişinden silmek istediğine emin misin? Food\'daki egzersiz kaydı da silinir.', () => {
    if (seansSil(id).ok) renderHistorySection();
  }, 'Kaydı Sil');
}

// --- GEÇMİŞ & GELİŞİM GRAFİKLERİ ---
export function renderHistorySection() {
  clearPageIntervals();
  const main = document.getElementById('main');
  main.innerHTML = '';
  main.appendChild(createPageTopNav('<b>Geçmiş & Gelişim</b>'));

  const subTabs = document.createElement('div');
  subTabs.className = 'sub-tabs-container';
  [
    { id: 'list', label: 'Antrenman Geçmişi' },
    { id: 'charts', label: 'Gelişim Grafikleri & PR' }
  ].forEach(t => {
    const el = document.createElement('div');
    el.className = 'sub-tab' + (S.historySubTab === t.id ? ' active' : '');
    el.textContent = t.label;
    el.onclick = () => { S.historySubTab = t.id; renderHistorySection(); };
    subTabs.appendChild(el);
  });
  main.appendChild(subTabs);

  if (S.historySubTab === 'charts') {
    renderProgressCharts(main);
    return;
  }

  if (!S.gecmis || S.gecmis.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'hist-empty';
    emptyEl.textContent = 'Henüz tamamlanmış antrenman bulunmuyor.';
    main.appendChild(emptyEl);
    return;
  }

  S.gecmis.forEach(row => {
    const entry = row.workout_data;
    if (!entry || !entry.exercises) return;
    const dt = new Date(row.created_at);
    const dateStr = dt.toLocaleDateString('tr-TR') + " " + dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const hasAnyPR = entry.exercises.some(e => e.isPR);
    const chips = [];
    if (entry.duration) chips.push(`<span class="hist-chip">${escapeHtml(entry.duration)}</span>`);
    if (entry.totalVolume) chips.push(`<span class="hist-chip">${Math.round(entry.totalVolume).toLocaleString('tr-TR')} kg hacim</span>`);
    if (hasAnyPR) chips.push(`<span class="hist-chip pr">★ PR</span>`);

    const card = document.createElement('div');
    card.className = 'hist-card';
    card.innerHTML = `
      <div class="hist-head">
        <div>
          <div class="hist-day">${escapeHtml((entry.dayLabel || 'Antrenman').split('—')[0].trim())}</div>
          <div class="hist-datetime">${escapeHtml(dateStr)}</div>
          ${chips.length ? `<div class="hist-meta-chips">${chips.join('')}</div>` : ''}
        </div>
        <button class="hist-del">Sil ✕</button>
      </div>
      ${entry.exercises.map(ex => {
        const subParts = [];
        if (Array.isArray(ex.setDetails) && ex.setDetails.length > 0) {
          subParts.push(ex.setDetails.map(sd => `${sd.type && sd.type !== 'N' ? sd.type + ':' : ''}${fmt(sd.w)}×${sd.r}`).join(' · '));
        }
        if (ex.est1RM) subParts.push(`1RM ~${fmt(ex.est1RM)} kg`);
        if (ex.rpe) subParts.push(`RPE ${ex.rpe}`);
        if (ex.rir !== null && ex.rir !== undefined) subParts.push(`RIR ${ex.rir}`);
        if (ex.note) subParts.push(`"${escapeHtml(ex.note)}"`);
        return `
          <div class="hist-ex-row">
            <div class="hist-ex-top">
              <span class="hist-ex-name">${escapeHtml(ex.name)}${ex.isPR ? '<span class="pr-badge">★ PR</span>' : ''}</span>
              <span class="hist-ex-stats">${ex.sets}/${ex.setsTotal} SET | ${fmt(ex.weight)} KG</span>
            </div>
            ${subParts.length ? `<div class="hist-ex-sub">${subParts.join(' · ')}</div>` : ''}
          </div>
        `;
      }).join('')}
      ${entry.note ? `<div class="hist-session-note">📝 ${escapeHtml(entry.note)}</div>` : ''}
    `;
    card.querySelector('.hist-del').onclick = () => deleteHistory(row.id);
    main.appendChild(card);
  });
}

function renderProgressCharts(container) {
  const prs = getAllPRMap();
  if (prs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'hist-empty';
    empty.textContent = 'Grafiklerin oluşması için en az 1 antrenman kaydedin.';
    container.appendChild(empty);
    return;
  }

  if (!S.selectedChartExercise || !prs.find(p => p.name === S.selectedChartExercise)) {
    S.selectedChartExercise = prs[0].name;
  }

  const card = document.createElement('div');
  card.className = 'chart-card';
  const stats = getExerciseHistoryStats(S.selectedChartExercise);
  const series = stats.series;
  const metricPoints = series.map(p => ({
    label: p.dateLabel,
    val: S.selectedChartMetric === '1rm' ? p.est1RM : (S.selectedChartMetric === 'volume' ? p.volume : p.weight),
    raw: p
  }));
  const unit = 'kg';
  const firstVal = metricPoints.length ? metricPoints[0].val : 0;
  const lastVal = metricPoints.length ? metricPoints[metricPoints.length - 1].val : 0;
  const bestVal = metricPoints.length ? Math.max(...metricPoints.map(p => p.val)) : 0;
  const pct = firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 1000) / 10 : 0;
  const pctStr = metricPoints.length < 2 ? '—' : `${pct > 0 ? '+' : ''}${pct}%`;

  card.innerHTML = `
    <label class="field-lbl">Hareket Seçin</label>
    <select class="chart-select" id="chart-ex-select">
      ${prs.map(p => `<option value="${escapeHtml(p.name)}" ${p.name === S.selectedChartExercise ? 'selected' : ''}>${escapeHtml(p.name)} (${p.series.length} kayıt)</option>`).join('')}
    </select>
    <div class="metric-pills">
      <button class="metric-pill ${S.selectedChartMetric === 'weight' ? 'active' : ''}" data-m="weight">Ağırlık (kg)</button>
      <button class="metric-pill ${S.selectedChartMetric === '1rm' ? 'active' : ''}" data-m="1rm">Tahmini 1RM</button>
      <button class="metric-pill ${S.selectedChartMetric === 'volume' ? 'active' : ''}" data-m="volume">Seans Hacmi</button>
    </div>
    <div class="kpi-row">
      <div class="kpi-box"><div class="kpi-val">${fmt(bestVal)} ${unit}</div><div class="kpi-lbl">En İyi (PR)</div></div>
      <div class="kpi-box"><div class="kpi-val">${fmt(lastVal)} ${unit}</div><div class="kpi-lbl">Son Kayıt</div></div>
      <div class="kpi-box"><div class="kpi-val">${pctStr}</div><div class="kpi-lbl">Gelişim</div></div>
    </div>
    <div class="chart-wrap">
      ${buildLineChartSVG(metricPoints, S.selectedChartMetric === '1rm' ? 'var(--amber)' : (S.selectedChartMetric === 'volume' ? 'var(--sky)' : 'var(--accent)'))}
    </div>
    <div class="chart-tooltip" id="chart-tooltip">Noktalara dokunarak seans detayını görebilirsiniz.</div>
  `;
  container.appendChild(card);

  card.querySelector('#chart-ex-select').addEventListener('change', (e) => {
    S.selectedChartExercise = e.target.value;
    renderHistorySection();
  });
  card.querySelectorAll('.metric-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      S.selectedChartMetric = btn.dataset.m;
      renderHistorySection();
    });
  });
  card.querySelectorAll('circle[data-idx]').forEach(dot => {
    dot.addEventListener('click', () => {
      const p = metricPoints[parseInt(dot.dataset.idx, 10)];
      if (!p) return;
      const tip = card.querySelector('#chart-tooltip');
      tip.innerHTML = `${escapeHtml(p.label)} · <b>${fmt(p.val)} kg</b> (${p.raw.sets} set · ~${p.raw.repsAvg} tek)`;
    });
  });

  // PR List
  const prCard = document.createElement('div');
  prCard.className = 'chart-card';
  prCard.innerHTML = `
    <div class="analysis-title" style="font-size:19px; margin-bottom:6px;">Kişisel Rekorlarım (PR)</div>
    <div style="font-size:11.5px; color:var(--text-dim); margin-bottom:10px;">Epley formülüyle tahmini 1RM değerine göre sıralanır.</div>
    ${prs.slice(0, 15).map(p => `
      <div class="pr-list-row">
        <span class="pr-ex-name">${escapeHtml(p.name)}</span>
        <span class="pr-ex-vals">1RM ~${fmt(p.best1RM)} kg<span>Max: ${fmt(p.bestWeight)} kg · ${escapeHtml(p.last?.dateLabel || '')}</span></span>
      </div>
    `).join('')}
  `;
  container.appendChild(prCard);
}

export function exportHistoryCSV() {
  const rows = [['Tarih', 'Antrenman', 'Süre', 'Hareket', 'Set', 'Ağırlık (kg)', 'Ort. Tekrar', 'Tahmini 1RM', 'Hacim (kg)', 'RPE', 'RIR', 'Not']];
  S.gecmis.forEach(r => {
    const e = r.workout_data;
    if (!e || !Array.isArray(e.exercises)) return;
    const dStr = new Date(r.created_at).toLocaleString('tr-TR');
    e.exercises.forEach(ex => {
      rows.push([
        dStr, e.dayLabel || '', e.duration || '', ex.name || '',
        `${ex.sets || 0}/${ex.setsTotal || 0}`, ex.weight || 0, ex.repsAvg || '', ex.est1RM || '', ex.volume || '', ex.rpe || '', ex.rir ?? '', ex.note || ''
      ]);
    });
  });
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadBlob('\uFEFF' + csv, `trak-fitness-gecmis-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
  showAppToast('CSV dosyası indirildi ✓');
}
