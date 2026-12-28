// Program listesi ve program ekranı
import { renderDaySection } from './antrenman.js';
import { kaydet } from './depo.js';
import { S } from './durum.js';
import { programPaylas } from './paylas.js';
import { createPageTopNav, openSpecificProgram, openWorkoutListsMenu, renderView } from './gezinti.js';
import { getProgramList, saveCustomProgram } from './olusturucu.js';
import { PENCIL_SVG, clearPageIntervals, escapeHtml, showAppToast, showConfirmModal } from './ortak.js';

export function renderWorkoutListsSection() {
  const main = document.getElementById('main');
  main.innerHTML = '';
  const programs = getProgramList();

  if (S.selectedProgramId) {
    const found = programs.find(p => p.id === S.selectedProgramId);
    if (found) { renderProgramView(found); return; }
    S.selectedProgramId = null;
  }

  main.appendChild(createPageTopNav('<b>Antrenman Listelerim</b>'));

  const note = document.createElement('div');
  note.className = 'day-note';
  note.textContent = 'Kayıtlı programlarınız aşağıda sıralanır. Detayları açmak ve antrenmana başlamak için dokunun.';
  main.appendChild(note);

  if (programs.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'hist-empty';
    emptyDiv.innerHTML = `
      <div style="font-family:'Barlow Condensed'; font-size:22px; font-weight:800; color:var(--text); margin-bottom:8px; text-transform:uppercase;">Henüz Programınız Yok</div>
      <div style="margin-bottom:16px;">Kendi programını oluşturabilir ya da arkadaşının gönderdiği programı ekleyebilirsin.</div>
      <button class="auth-btn-primary" style="max-width:240px; margin:0 auto;">+ Yeni Program Oluştur</button>
    `;
    emptyDiv.querySelector('button').onclick = () => { S.currentDay = 3; S.currentSubDay = 0; renderView(); };
    main.appendChild(emptyDiv);
    return;
  }

  const listStack = document.createElement('div');
  listStack.className = 'program-list-stack';

  programs.forEach(prog => {
    const dayCount = prog.days ? prog.days.length : 0;
    let exCount = 0;
    const dayNames = [];
    if (prog.days) {
      prog.days.forEach((d, idx) => {
        exCount += (d.exercises ? d.exercises.length : 0);
        dayNames.push(d.name || d.title || d.shortLabel || `Gün ${idx + 1}`);
      });
    }
    const item = document.createElement('div');
    item.className = 'program-list-item';
    item.innerHTML = `
      <div class="program-list-info">
        <div class="program-list-name">${escapeHtml(prog.name)}</div>
        <div class="program-list-meta">
          <span class="program-badge">${dayCount} Gün</span>
          <span>${exCount} Hareket</span>
          <span style="opacity:0.75;">• ${escapeHtml(dayNames.join(' / '))}</span>
        </div>
      </div>
      <div class="program-list-right">
        <button class="icon-elegance-btn icon-only edit-quick-btn" title="Programı Düzenle">${PENCIL_SVG}</button>
        <div class="menu-card-arrow">→</div>
      </div>
    `;
    item.querySelector('.edit-quick-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      promptEditProgram(prog);
    });
    item.addEventListener('click', () => openSpecificProgram(prog.id));
    listStack.appendChild(item);
  });

  main.appendChild(listStack);
}

function promptEditProgram(program) {
  showConfirmModal(
    "Bu programı düzenlemek için editöre yüklemek istiyor musunuz? (Mevcut taslağın üzerine yazılır)",
    async () => {
      const progClone = JSON.parse(JSON.stringify(program));
      progClone.days.forEach((d, dIdx) => {
        const resolvedName = (d.name !== undefined && d.name !== '') ? d.name : (d.title || d.shortLabel || `Gün ${dIdx + 1}`);
        d.name = resolvedName; d.title = resolvedName; d.shortLabel = resolvedName;
        if (d.exercises) {
          d.exercises.forEach((ex, idx) => { if (ex.id === undefined) ex.id = idx.toString(); });
        }
      });
      S.veri.custom_program = progClone;
      S.veri.custom_program.editing_id = program.id;
      await saveCustomProgram(S.veri.custom_program, true);
      S.currentDay = 3;
      S.currentSubDay = 0;
      renderView();
    },
    "Programı Düzenle"
  );
}

// --- PROGRAM GÖRÜNTÜLEME ---
function renderProgramView(program) {
  clearPageIntervals();
  const main = document.getElementById('main');
  main.innerHTML = '';

  main.appendChild(createPageTopNav(`<b>${escapeHtml(program.name)}</b>`, {
    label: 'Listelerime Dön',
    onClick: () => openWorkoutListsMenu()
  }));

  const headerDiv = document.createElement('div');
  headerDiv.className = 'program-header';
  headerDiv.innerHTML = `
    <div class="program-controls"><button class="btn-share" id="edit-prog-btn">Düzenle</button><button class="btn-share" id="share-prog-btn">Gönder</button><button class="btn-del" id="del-prog-btn">Sil</button></div>
  `;
  main.appendChild(headerDiv);

  headerDiv.querySelector('#edit-prog-btn').onclick = () => promptEditProgram(program);

  headerDiv.querySelector('#share-prog-btn').onclick = () => programPaylas(program);

  headerDiv.querySelector('#del-prog-btn').onclick = () => {
    showConfirmModal(`"${program.name}" programını tamamen silmek istediğinize emin misiniz?`, async () => {
      S.veri.saved_programs = S.veri.saved_programs.filter(p => p.id !== program.id);
      await kaydet();
      S.selectedProgramId = null;
      S.currentDay = 1; S.currentSubDay = 0;
      renderView();
      showAppToast(`"${program.name}" silindi.`);
    }, "Programı Sil");
  };

  if (S.currentSubDay >= program.days.length) S.currentSubDay = 0;
  const stContainer = document.createElement('div');
  stContainer.className = 'sub-tabs-container';
  program.days.forEach((day, i) => {
    const st = document.createElement('div');
    st.className = 'sub-tab' + (i === S.currentSubDay ? ' active' : '');
    st.textContent = day.name || day.title || day.shortLabel || `Gün ${i + 1}`;
    st.onclick = () => { S.currentSubDay = i; renderProgramView(program); };
    stContainer.appendChild(st);
  });
  main.appendChild(stContainer);
  if (program.days[S.currentSubDay]) renderDaySection(program.days[S.currentSubDay], main, false);
}
