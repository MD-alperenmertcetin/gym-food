// Vücut ölçümleri
import { kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { bugun, foodKilolari, kiloSil, kiloYaz } from '../../ortak/kopru.js';
import { createPageTopNav } from './gezinti.js';
import { buildLineChartSVG } from './grafik.js';
import { cpUid, escapeHtml, showAppToast, showConfirmModal } from './ortak.js';

// --- VÜCUT ÖLÇÜMLERİ & KİLO TAKİBİ ---
export function getBodyMetrics() {
  return S.veri.session_state.__meta_body_metrics || [];
}

function saveBodyMetrics(arr) {
  S.veri.session_state.__meta_body_metrics = arr;
  kaydetSonra();
}

/* Kilo Food ile ortaktır: Food'un kullanılmaya başlandığı günden sonra doğru kayıt Food'dakidir.
   Food'da girilen tartımlar burada da görünür (food: true), burada girilen kilo Food'a da yazılır. */
const OLCULER = ['weight', 'bodyFat', 'waist', 'chest', 'arm', 'leg'];
const ortakKilo = (food, m) => food && m.weight != null && m.weight >= 35 && m.weight <= 300 && m.date >= food.bas;
function olcumListesi() {
  const food = foodKilolari(), liste = getBodyMetrics().map(m => (ortakKilo(food, m) ? { ...m, weight: food.kilo[m.date] ?? null } : { ...m }));
  if (food) Object.entries(food.kilo).forEach(([date, weight]) => {
    if (!liste.some(m => m.date === date && m.weight != null)) liste.push({ id: `food-${date}`, date, weight, bodyFat: null, waist: null, chest: null, arm: null, leg: null, note: '', food: true });
  });
  return liste.filter(m => OLCULER.some(k => m[k] != null)).sort((a, b) => (a.date < b.date ? 1 : -1));
}
// Yedekten gelen tartımları Food'a da ekler; Food'da o günün kaydı varsa ona dokunmaz
export function kilolariFoodaTasi() {
  const food = foodKilolari();
  getBodyMetrics().forEach(m => { if (ortakKilo(food, m) && food.kilo[m.date] === undefined) kiloYaz(m.date, m.weight); });
}

export function renderBodyMetrics() {
  const main = document.getElementById('main');
  main.innerHTML = '';
  main.appendChild(createPageTopNav('<b>Vücut Ölçümleri</b>'));

  const metrics = olcumListesi();
  const metricDefs = [
    { key: 'weight', label: 'Kilo', unit: 'kg', color: 'var(--accent)' },
    { key: 'bodyFat', label: 'Yağ %', unit: '%', color: 'var(--amber)' },
    { key: 'waist', label: 'Bel', unit: 'cm', color: 'var(--sky)' },
    { key: 'chest', label: 'Göğüs', unit: 'cm', color: 'var(--accent)' },
    { key: 'arm', label: 'Kol', unit: 'cm', color: 'var(--amber)' },
    { key: 'leg', label: 'Bacak', unit: 'cm', color: 'var(--sky)' }
  ];

  const todayStr = bugun();
  const formCard = document.createElement('div');
  formCard.className = 'metric-card';
  formCard.innerHTML = `
    <div class="analysis-title" style="font-size:19px; margin-bottom:10px;">Yeni Ölçüm Ekle</div>
    <div style="margin-bottom:8px;">
      <label class="field-lbl">Tarih</label>
      <input type="date" id="bm-date" class="field-input" value="${todayStr}" max="${todayStr}" />
    </div>
    <div class="metrics-grid">
      <div><label class="field-lbl">Kilo (kg)</label><input type="number" step="0.1" id="bm-weight" class="field-input" placeholder="78.5" /></div>
      <div><label class="field-lbl">Yağ Oranı (%)</label><input type="number" step="0.1" id="bm-fat" class="field-input" placeholder="14.2" /></div>
      <div><label class="field-lbl">Bel (cm)</label><input type="number" step="0.5" id="bm-waist" class="field-input" placeholder="82" /></div>
      <div><label class="field-lbl">Göğüs (cm)</label><input type="number" step="0.5" id="bm-chest" class="field-input" placeholder="102" /></div>
      <div><label class="field-lbl">Kol (cm)</label><input type="number" step="0.5" id="bm-arm" class="field-input" placeholder="38" /></div>
      <div><label class="field-lbl">Bacak (cm)</label><input type="number" step="0.5" id="bm-leg" class="field-input" placeholder="58" /></div>
    </div>
    <label class="field-lbl">Not (opsiyonel)</label>
    <input type="text" id="bm-note" class="field-input text-font" placeholder="Sabah aç karnına ölçüm..." style="margin-bottom:12px;" />
    <button class="auth-btn-primary" id="bm-save-btn">Ölçümü Kaydet</button>
  `;
  main.appendChild(formCard);

  formCard.querySelector('#bm-save-btn').onclick = () => {
    const entry = {
      id: cpUid(),
      date: formCard.querySelector('#bm-date').value || todayStr,
      weight: parseFloat(formCard.querySelector('#bm-weight').value) || null,
      bodyFat: parseFloat(formCard.querySelector('#bm-fat').value) || null,
      waist: parseFloat(formCard.querySelector('#bm-waist').value) || null,
      chest: parseFloat(formCard.querySelector('#bm-chest').value) || null,
      arm: parseFloat(formCard.querySelector('#bm-arm').value) || null,
      leg: parseFloat(formCard.querySelector('#bm-leg').value) || null,
      note: formCard.querySelector('#bm-note').value.trim()
    };
    const hasValue = [entry.weight, entry.bodyFat, entry.waist, entry.chest, entry.arm, entry.leg].some(v => v !== null);
    if (entry.date > todayStr) { showAppToast('Bugün ya da geçmiş bir gün seç.'); return; }
    if (!hasValue) { showAppToast('En az bir ölçüm değeri girin.'); return; }
    const arr = getBodyMetrics();
    arr.push(entry);
    saveBodyMetrics(arr);
    const foodda = entry.weight !== null && kiloYaz(entry.date, entry.weight);
    showAppToast(foodda ? 'Ölçüm kaydedildi, kilon Food bölümüne de yazıldı ✓' : 'Ölçüm kaydedildi ✓');
    renderBodyMetrics();
  };

  if (metrics.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'hist-empty';
    empty.textContent = 'Henüz kayıtlı vücut ölçümü bulunmuyor.';
    main.appendChild(empty);
    return;
  }

  // Trend Chart
  const activeDef = metricDefs.find(m => m.key === S.selectedBodyMetricKey) || metricDefs[0];
  const points = metrics.slice().reverse()
    .filter(m => m[activeDef.key] !== null && m[activeDef.key] !== undefined)
    .map(m => ({
      label: new Date(m.date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
      val: m[activeDef.key]
    }));

  const chartCard = document.createElement('div');
  chartCard.className = 'chart-card';
  const latest = points.length ? points[points.length - 1].val : null;
  const first = points.length ? points[0].val : null;
  const diff = (latest !== null && first !== null && points.length > 1) ? (Math.round((latest - first) * 10) / 10) : null;
  chartCard.innerHTML = `
    <div class="metric-pills">
      ${metricDefs.map(d => `<button class="metric-pill ${d.key === S.selectedBodyMetricKey ? 'active' : ''}" data-bk="${d.key}">${d.label}</button>`).join('')}
    </div>
    ${points.length > 0 ? `
      <div class="kpi-row">
        <div class="kpi-box"><div class="kpi-val">${latest} ${activeDef.unit}</div><div class="kpi-lbl">Son Değer</div></div>
        <div class="kpi-box"><div class="kpi-val">${first} ${activeDef.unit}</div><div class="kpi-lbl">Başlangıç</div></div>
        <div class="kpi-box"><div class="kpi-val">${diff === null ? '—' : `${diff > 0 ? '+' : ''}${diff} ${activeDef.unit}`}</div><div class="kpi-lbl">Değişim</div></div>
      </div>
      <div class="chart-wrap">${buildLineChartSVG(points, activeDef.color)}</div>
    ` : `<div style="text-align:center; font-size:12.5px; color:var(--text-dim); padding:18px;">Bu metrik için henüz veri yok.</div>`}
  `;
  chartCard.querySelectorAll('.metric-pill').forEach(btn => {
    btn.onclick = () => { S.selectedBodyMetricKey = btn.dataset.bk; renderBodyMetrics(); };
  });
  main.appendChild(chartCard);

  // History List
  metrics.forEach(m => {
    const chips = [];
    if (m.weight !== null) chips.push(`Kilo: <b>${m.weight} kg</b>`);
    if (m.bodyFat !== null) chips.push(`Yağ: <b>%${m.bodyFat}</b>`);
    if (m.waist !== null) chips.push(`Bel: <b>${m.waist} cm</b>`);
    if (m.chest !== null) chips.push(`Göğüs: <b>${m.chest} cm</b>`);
    if (m.arm !== null) chips.push(`Kol: <b>${m.arm} cm</b>`);
    if (m.leg !== null) chips.push(`Bacak: <b>${m.leg} cm</b>`);

    const row = document.createElement('div');
    row.className = 'hist-card';
    row.innerHTML = `
      <div class="hist-head" style="margin-bottom:6px; padding-bottom:6px;">
        <div class="hist-day" style="font-size:17px;">${escapeHtml(new Date(m.date).toLocaleDateString('tr-TR'))}</div>
        <button class="hist-del">Sil ✕</button>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px 14px; font-family:'IBM Plex Mono'; font-size:12px; color:var(--text-dim);">${chips.join('')}</div>
      ${m.food ? '<div class="hist-session-note" style="margin-top:8px;">Food bölümünde girildi</div>' : ''}${m.note ? `<div class="hist-session-note" style="margin-top:8px;">${escapeHtml(m.note)}</div>` : ''}
    `;
    row.querySelector('.hist-del').onclick = () => {
      showConfirmModal(m.weight !== null && foodKilolari()?.kilo[m.date] !== undefined ? 'Bu ölçüm silinsin mi? Kilon Food bölümünden de silinir.' : 'Bu ölçüm silinsin mi?', () => {
        const kalan = getBodyMetrics().filter(x => x.id !== m.id);
        if (m.weight !== null && !kalan.some(x => x.date === m.date && x.weight !== null)) kiloSil(m.date);
        saveBodyMetrics(kalan);
        renderBodyMetrics();
      }, 'Ölçümü Sil');
    };
    main.appendChild(row);
  });
}
