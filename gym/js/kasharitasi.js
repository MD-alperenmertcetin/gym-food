// Kas haritası ve kas başına set dağılımı
import { S } from './durum.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { getExerciseMuscleKey, getMergedExerciseDB } from './hareketler.js';
import { escapeHtml } from './ortak.js';

// --- AKILLI HACİM ANALİZİ (LEGEND + TIKLANABİLİR KAS GRUPLARI) ---
export function renderAnalysis(prog, container) {
  container.className = 'analysis-section';
  const ana_totals = {};
  const yard_totals = {};
  const contributors = {};
  Object.keys(MUSCLE_LABELS).forEach(k => { ana_totals[k] = 0; yard_totals[k] = 0; contributors[k] = []; });

  const mergedDB = getMergedExerciseDB();
  prog.days.forEach(d => {
    if (!d.exercises) return;
    const dLabel = d.name || d.title || d.shortLabel || 'Gün';
    d.exercises.forEach(ex => {
      let sets = ex.sets;
      if (sets === undefined && ex.sr) { const m = String(ex.sr).match(/^(\d+)/); if (m) sets = parseInt(m[1], 10); }
      sets = parseFloat(sets) || 0;

      let mk = ex.muscleKey;
      if (!mk) {
        for (const k in mergedDB) {
          if (mergedDB[k].find(dbEx => dbEx.name === ex.name)) { mk = k; break; }
        }
      }
      if (mk && ana_totals[mk] !== undefined) {
        ana_totals[mk] += sets;
        contributors[mk].push({ name: ex.name, day: dLabel, sets, role: 'Ana' });
      }
      const secList = (ex.secondaryMuscles && ex.secondaryMuscles.length > 0)
        ? ex.secondaryMuscles
        : (mk ? (mergedDB[mk]?.find(e => e.name === ex.name)?.secondaryMuscles || []) : []);
      secList.forEach(smk => {
        if (yard_totals[smk] !== undefined) {
          yard_totals[smk] += sets * 0.5;
          contributors[smk].push({ name: ex.name, day: dLabel, sets: sets * 0.5, role: 'Yardımcı' });
        }
      });
    });
  });
  if (S.selectedAnalysisMode === 'recovery') {
    Object.keys(MUSCLE_LABELS).forEach(k => { ana_totals[k] = 0; yard_totals[k] = 0; contributors[k] = []; });
    const cutoff = Date.now() - 72 * 60 * 60 * 1000;
    S.gecmis.forEach(row => {
      if (new Date(row.created_at).getTime() < cutoff) return;
      (row.workout_data?.exercises || []).forEach(ex => {
        const key = getExerciseMuscleKey(ex);
        if (!key) return;
        const sets = Array.isArray(ex.setDetails) && ex.setDetails.length
          ? ex.setDetails.filter(set => set.type !== 'W').length
          : (parseInt(ex.sets, 10) || 0);
        ana_totals[key] += sets;
        contributors[key].push({ name: ex.name, day: new Date(row.created_at).toLocaleDateString('tr-TR'), sets, role: 'Son 72 saat' });
      });
    });
  }

  const getColor = (mk) => {
    const s = (ana_totals[mk] || 0) + (yard_totals[mk] || 0);
    if (S.selectedAnalysisMode === 'recovery') return s >= 8 ? 'var(--warn)' : s >= 4 ? 'var(--amber)' : 'var(--status-ok)';
    if (s <= 0) return 'var(--status-zero)';
    if (s < 10) return 'var(--status-low)';
    if (s <= 20) return 'var(--status-ok)';
    return 'var(--status-high)';
  };
  const getTextColor = (mk) => ((ana_totals[mk] || 0) + (yard_totals[mk] || 0)) <= 0 ? 'var(--text-dim)' : getColor(mk);
  const getStatusLabel = (s) => S.selectedAnalysisMode === 'recovery'
    ? (s >= 8 ? 'Yüksek kayıtlı yük' : s >= 4 ? 'Orta kayıtlı yük' : 'Düşük kayıtlı yük')
    : s <= 0 ? 'Çalışılmıyor' : (s < 10 ? 'Düşük Hacim' : (s <= 20 ? 'Orta katkı (10–20 set)' : 'Yüksek Hacim'));

  const makeLabel = (x, y, align, key) => {
    const totalSets = (ana_totals[key] || 0) + (yard_totals[key] || 0);
    const color = getTextColor(key);
    const anchor = align === 'left' ? 'end' : 'start';
    const setStr = totalSets > 0 ? `${Math.round(totalSets * 10) / 10} set` : '0 set';
    return `
      <text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" data-muscle="${key}">
        <tspan x="${x}" dy="0" class="svg-text-title">${MUSCLE_LABELS[key]}</tspan>
        <tspan x="${x}" dy="17" class="svg-text-body">${setStr}</tspan>
      </text>`;
  };

  container.innerHTML = `
    <div class="analysis-title">Kas Haritası</div>
    <div class="feature-row" style="margin-bottom:8px"><button class="feature-action analysis-mode-btn" data-mode="volume">Hacim</button><button class="feature-action analysis-mode-btn" data-mode="recovery">Toparlanma · 72 sa</button></div>
    <div class="volume-legend">
      ${S.selectedAnalysisMode === 'recovery'
        ? '<span class="legend-item"><span class="legend-swatch" style="background:var(--status-ok);"></span>Az kayıt</span><span class="legend-item"><span class="legend-swatch" style="background:var(--amber);"></span>Orta kayıt</span><span class="legend-item"><span class="legend-swatch" style="background:var(--warn);"></span>Çok kayıt</span>'
        : '<span class="legend-item"><span class="legend-swatch" style="background:var(--status-zero);"></span>0 Set</span><span class="legend-item"><span class="legend-swatch" style="background:var(--status-low);"></span>&lt;10 Düşük</span><span class="legend-item"><span class="legend-swatch" style="background:var(--status-ok);"></span>10–20 set</span><span class="legend-item"><span class="legend-swatch" style="background:var(--status-high);"></span>&gt;20 Yüksek</span>'}
    </div>
    ${S.selectedAnalysisMode === 'recovery' ? '<div class="feature-muted">Renkler son 72 saatteki kayıtlı set sayısını gösterir; fizyolojik toparlanma düzeyi değildir.</div>' : ''}
    <div class="svg-container">
      <div class="svg-box">
        <div class="anatomy-label-title">ÖN ANATOMİ</div>
        <svg viewBox="-25 0 450 385" width="100%">
          <circle cx="200" cy="25" r="20" class="human-base"/>
          <path d="M 190 40 L 210 40 Q 215 50 215 60 L 185 60 Q 185 50 190 40 Z" class="human-base"/>
          <path data-muscle="gogus" d="M 198 60 L 165 60 Q 145 75 165 105 Q 185 110 198 105 Z" fill="${getColor('gogus')}" class="human-shape"/>
          <path data-muscle="gogus" d="M 202 60 L 235 60 Q 255 75 235 105 Q 215 110 202 105 Z" fill="${getColor('gogus')}" class="human-shape"/>
          <rect data-muscle="karin" x="174" y="112" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <rect data-muscle="karin" x="202" y="112" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <rect data-muscle="karin" x="174" y="133" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <rect data-muscle="karin" x="202" y="133" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <rect data-muscle="karin" x="174" y="154" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <rect data-muscle="karin" x="202" y="154" width="24" height="18" rx="5" fill="${getColor('karin')}" class="human-shape"/>
          <path data-muscle="karin" d="M 171 112 L 155 120 Q 145 145 171 172 Z" fill="${getColor('karin')}" class="human-shape"/>
          <path data-muscle="karin" d="M 229 112 L 245 120 Q 255 145 229 172 Z" fill="${getColor('karin')}" class="human-shape"/>
          <path data-muscle="omuz" d="M 160 60 Q 115 50 125 105 Q 135 120 145 110 Q 155 85 162 60 Z" fill="${getColor('omuz')}" class="human-shape"/>
          <path data-muscle="omuz" d="M 240 60 Q 285 50 275 105 Q 265 120 255 110 Q 245 85 238 60 Z" fill="${getColor('omuz')}" class="human-shape"/>
          <path data-muscle="biceps" d="M 142 112 Q 115 115 120 160 Q 135 165 145 155 Q 150 135 145 112 Z" fill="${getColor('biceps')}" class="human-shape"/>
          <path data-muscle="biceps" d="M 258 112 Q 285 115 280 160 Q 265 165 255 155 Q 250 135 255 112 Z" fill="${getColor('biceps')}" class="human-shape"/>
          <path data-muscle="onkol" d="M 142 165 Q 105 175 115 220 Q 130 220 138 200 Q 145 180 142 165 Z" fill="${getColor('onkol')}" class="human-shape"/>
          <path data-muscle="onkol" d="M 258 165 Q 295 175 285 220 Q 270 220 262 200 Q 255 180 258 165 Z" fill="${getColor('onkol')}" class="human-shape"/>
          <path data-muscle="quad" d="M 198 175 L 174 175 Q 160 185 198 185 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path data-muscle="quad" d="M 202 175 L 226 175 Q 240 185 202 185 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path data-muscle="quad" d="M 165 188 Q 140 230 155 280 Q 165 285 170 230 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path data-muscle="quad" d="M 175 188 Q 170 230 172 280 Q 190 285 198 225 L 198 188 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path data-muscle="quad" d="M 235 188 Q 260 230 245 280 Q 235 285 230 230 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path data-muscle="quad" d="M 225 188 Q 230 230 228 280 Q 210 285 202 225 L 202 188 Z" fill="${getColor('quad')}" class="human-shape"/>
          <path d="M 172 285 Q 150 330 160 375 L 182 375 Q 190 330 185 288 Z" class="human-base"/>
          <path d="M 228 285 Q 250 330 240 375 L 218 375 Q 210 330 215 288 Z" class="human-base"/>
          <path d="M 175 80 L 85 80" class="svg-line"/>${makeLabel(75, 75, 'left', 'gogus')}
          <path d="M 175 140 L 85 140" class="svg-line"/>${makeLabel(75, 135, 'left', 'karin')}
          <path d="M 120 185 L 85 185" class="svg-line"/>${makeLabel(75, 180, 'left', 'onkol')}
          <path d="M 165 250 L 85 250" class="svg-line"/>${makeLabel(75, 245, 'left', 'quad')}
          <path d="M 255 80 L 315 80" class="svg-line"/>${makeLabel(325, 75, 'right', 'omuz')}
          <path d="M 265 140 L 315 140" class="svg-line"/>${makeLabel(325, 135, 'right', 'biceps')}
        </svg>
      </div>
      <div class="svg-box">
        <div class="anatomy-label-title">ARKA ANATOMİ</div>
        <svg viewBox="-25 0 450 385" width="100%">
          <circle cx="200" cy="25" r="20" class="human-base"/>
          <path d="M 190 40 L 210 40 Q 215 50 215 60 L 185 60 Q 185 50 190 40 Z" class="human-base"/>
          <path data-muscle="sirt" d="M 198 45 L 175 60 Q 185 85 198 110 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="sirt" d="M 202 45 L 225 60 Q 215 85 202 110 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="sirt" d="M 198 115 L 170 65 Q 130 85 140 125 Q 155 165 178 185 L 198 150 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="sirt" d="M 202 115 L 230 65 Q 270 85 260 125 Q 245 165 222 185 L 202 150 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="sirt" d="M 198 155 L 165 175 Q 180 185 198 185 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="sirt" d="M 202 155 L 235 175 Q 220 185 202 185 Z" fill="${getColor('sirt')}" class="human-shape"/>
          <path data-muscle="omuz" d="M 160 60 Q 115 50 125 105 Q 135 120 145 110 Q 155 85 162 60 Z" fill="${getColor('omuz')}" class="human-shape"/>
          <path data-muscle="omuz" d="M 240 60 Q 285 50 275 105 Q 265 120 255 110 Q 245 85 238 60 Z" fill="${getColor('omuz')}" class="human-shape"/>
          <path data-muscle="triceps" d="M 142 112 Q 115 115 120 160 Q 135 165 145 155 Q 150 135 145 112 Z" fill="${getColor('triceps')}" class="human-shape"/>
          <path data-muscle="triceps" d="M 258 112 Q 285 115 280 160 Q 265 165 255 155 Q 250 135 255 112 Z" fill="${getColor('triceps')}" class="human-shape"/>
          <path data-muscle="onkol" d="M 142 165 Q 105 175 115 220 Q 130 220 138 200 Q 145 180 142 165 Z" fill="${getColor('onkol')}" class="human-shape"/>
          <path data-muscle="onkol" d="M 258 165 Q 295 175 285 220 Q 270 220 262 200 Q 255 180 258 165 Z" fill="${getColor('onkol')}" class="human-shape"/>
          <path data-muscle="kalca" d="M 198 180 L 170 180 Q 140 190 155 230 Q 175 240 198 230 Z" fill="${getColor('kalca')}" class="human-shape"/>
          <path data-muscle="kalca" d="M 202 180 L 230 180 Q 260 190 245 230 Q 225 240 202 230 Z" fill="${getColor('kalca')}" class="human-shape"/>
          <path data-muscle="hamstring" d="M 165 235 Q 145 260 155 305 Q 165 300 172 265 Z" fill="${getColor('hamstring')}" class="human-shape"/>
          <path data-muscle="hamstring" d="M 175 232 Q 170 265 160 305 Q 175 310 185 305 Q 198 260 195 225 Z" fill="${getColor('hamstring')}" class="human-shape"/>
          <path data-muscle="hamstring" d="M 225 232 Q 230 265 240 305 Q 225 310 215 305 Q 202 260 205 225 Z" fill="${getColor('hamstring')}" class="human-shape"/>
          <path data-muscle="hamstring" d="M 235 235 Q 255 260 245 305 Q 235 300 228 265 Z" fill="${getColor('hamstring')}" class="human-shape"/>
          <path data-muscle="baldir" d="M 160 310 Q 145 335 162 375 L 180 375 Q 192 340 185 310 Z" fill="${getColor('baldir')}" class="human-shape"/>
          <path data-muscle="baldir" d="M 240 310 Q 255 335 238 375 L 220 375 Q 208 340 215 310 Z" fill="${getColor('baldir')}" class="human-shape"/>
          <path d="M 160 100 L 85 100" class="svg-line"/>${makeLabel(75, 95, 'left', 'sirt')}
          <path d="M 165 210 L 85 210" class="svg-line"/>${makeLabel(75, 205, 'left', 'kalca')}
          <path d="M 165 270 L 85 270" class="svg-line"/>${makeLabel(75, 265, 'left', 'hamstring')}
          <path d="M 255 80 L 315 80" class="svg-line"/>${makeLabel(325, 75, 'right', 'omuz')}
          <path d="M 265 140 L 315 140" class="svg-line"/>${makeLabel(325, 135, 'right', 'triceps')}
          <path d="M 225 340 L 315 340" class="svg-line"/>${makeLabel(325, 335, 'right', 'baldir')}
        </svg>
      </div>
    </div>
    <div style="font-size:11px; color:var(--text-dim); margin-bottom:6px; font-weight:600;">Detay görmek için bir kas grubuna dokunun:</div>
    <div class="muscle-chips">
      ${Object.keys(MUSCLE_LABELS).map(k => {
        const tot = Math.round(((ana_totals[k] || 0) + (yard_totals[k] || 0)) * 10) / 10;
        return `<button class="muscle-chip ${S.selectedMuscleBreakdown === k ? 'active' : ''}" data-muscle="${k}">${MUSCLE_LABELS[k]} · ${tot}</button>`;
      }).join('')}
    </div>
    <div class="muscle-breakdown-box" id="mb-box"></div>
  `;

  const mbBox = container.querySelector('#mb-box');
  container.querySelectorAll('.analysis-mode-btn').forEach(button => {
    button.classList.toggle('active', button.dataset.mode === S.selectedAnalysisMode);
    button.onclick = () => { S.selectedAnalysisMode = button.dataset.mode; renderAnalysis(prog, container); };
  });
  const showBreakdown = (mk) => {
    S.selectedMuscleBreakdown = mk;
    container.querySelectorAll('.muscle-chip').forEach(ch => ch.classList.toggle('active', ch.dataset.muscle === mk));
    if (!mk) { mbBox.classList.remove('open'); return; }
    const total = Math.round(((ana_totals[mk] || 0) + (yard_totals[mk] || 0)) * 10) / 10;
    const list = contributors[mk] || [];
    mbBox.innerHTML = `
      <div class="mb-head">
        <span class="mb-title" style="color:${getTextColor(mk)}">${MUSCLE_LABELS[mk]} — ${total} Set</span>
        <span style="font-size:11px; font-family:'IBM Plex Mono'; font-weight:700; color:${getTextColor(mk)};">${getStatusLabel(total)}</span>
      </div>
      ${list.length === 0
        ? `<div style="font-size:12px; color:var(--text-dim);">Bu kas grubunu çalıştıran hareket eklenmemiş.</div>`
        : list.map(item => `
          <div class="mb-row">
            <span>${escapeHtml(item.name)} <span style="color:var(--text-dim); font-size:11px;">(${escapeHtml(item.day)})</span></span>
            <span class="mb-tag ${item.role === 'Yardımcı' ? 'sec' : ''}">${item.role} · +${Math.round(item.sets * 10) / 10}</span>
          </div>
        `).join('')}
    `;
    mbBox.classList.add('open');
  };

  container.querySelectorAll('[data-muscle]').forEach(el => {
    el.addEventListener('click', () => {
      const mk = el.getAttribute('data-muscle');
      showBreakdown(S.selectedMuscleBreakdown === mk ? null : mk);
    });
  });
  if (S.selectedMuscleBreakdown) showBreakdown(S.selectedMuscleBreakdown);
}

export function buildTrainingHistoryProgram(days) {
  const cutoff = Date.now() - days * 86400000;
  const exercises = [];
  S.gecmis.forEach(row => {
    if (new Date(row.created_at).getTime() < cutoff) return;
    (row.workout_data?.exercises || []).forEach(ex => {
      const muscleKey = getExerciseMuscleKey(ex);
      if (!muscleKey) return;
      const sets = Array.isArray(ex.setDetails) && ex.setDetails.length
        ? ex.setDetails.filter(set => set && set.type !== 'W' && Number(set.w) > 0 && Number(set.r) > 0).length
        : (parseInt(ex.sets, 10) || 0);
      if (sets > 0) exercises.push({ name: ex.name, muscleKey, sets });
    });
  });
  return { days: [{ name: 'Son 7 gün · tamamlanan çalışma setleri', exercises }] };
}
