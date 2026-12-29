// Program listesi ve program ekranı
import { calcDayTime, getExNote, getWeight, parseRestSeconds, parseSetsTotal } from './antrenman.js';
import { kaydet } from './depo.js';
import { S } from './durum.js';
import { dayanakBolumu } from './dayanak.js';
import { getExerciseHistoryStats } from './istatistik.js';
import { kasAdlari, kasModeli, kasSetleri, oranla } from './kasmodeli.js';
import { openWorkoutMode } from './odak.js';
import { renderImportedDraftCard, renderScheduleCard } from './kockartlari.js';
import { renderExerciseLibrary, renderVersionManager } from './programaraclari.js';
import { programPaylas } from './paylas.js';
import { createPageTopNav, openSpecificProgram, openWorkoutListsMenu, renderView, sayfayaGit } from './gezinti.js';
import { kurulumKarti } from './kurulum.js';
import { bagSinifi, bolgeliMi, bolgeyeGore } from './sirala.js';
import { getProgramList, taslagiAc, taslakDolu } from './olusturucu.js';
import { pencereAc } from './pencere.js';
import { PENCIL_SVG, clearPageIntervals, escapeHtml, openImageModal, showAppToast, showConfirmModal } from './ortak.js';

// Yarım bir taslak varsa sormadan üstüne yazılmaz
const taslakla = (is) => (taslakDolu() ? showConfirmModal('Kaydetmediğin bir program taslağın var. Silinsin mi?', is, 'Yarım Taslak') : is());
const duzenle = (p) => (S.veri.custom_program?.editing_id === p.id && taslakDolu() ? sayfayaGit(3) : taslakla(() => taslagiAc(p)));

// Listenin altı: yeni program, paylaşım, haftalık takvim ve nadir araçlar
function programAltligi(main) {
  const d = document.createElement('div'), arac = document.createElement('details'), taslak = S.veri.custom_program;
  d.className = 'program-isler'; d.innerHTML = `${taslakDolu() ? `<button type="button" class="genis" data-is2="taslak">Yarım kalan: ${escapeHtml(taslak.name?.trim() || 'yeni program')}</button>` : ''}<button type="button" data-is2="sor">Dört soruda kur</button><button type="button" data-is2="kendim">Kendim kurayım</button><button type="button" class="genis" data-is2="paylas">Paylaş ya da arkadaşından al</button>`;
  d.onclick = (e) => ({ taslak: () => sayfayaGit(3), kendim: () => taslakla(() => taslagiAc()), paylas: () => sayfayaGit(4), sor: () => { const { govde, kapat } = pencereAc('Yeni program', 'kurulum-pencere'), ciz = (p) => { if (p) { kapat(); openSpecificProgram(p.id); } else govde.replaceChildren(kurulumKarti(ciz, true)); }; ciz(); } })[e.target.closest('[data-is2]')?.dataset.is2]?.();
  main.append(d); if (getProgramList().length) renderScheduleCard(main);
  arac.className = 'acilir'; arac.innerHTML = '<summary>Araçlar</summary><div></div>';
  arac.addEventListener('toggle', () => { const ic = arac.lastElementChild; if (arac.open && !ic.childElementCount) [renderImportedDraftCard, renderExerciseLibrary, renderVersionManager].forEach(k => k(ic)); });
  main.append(arac);
}
export function renderWorkoutListsSection() {
  const main = document.getElementById('main');
  main.innerHTML = '';
  const programs = getProgramList();

  if (S.selectedProgramId) {
    const found = programs.find(p => p.id === S.selectedProgramId);
    if (found) { renderProgramView(found); return; }
    S.selectedProgramId = null;
  }

  main.appendChild(createPageTopNav('<b>Programlarım</b>'));


  if (programs.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'hist-empty';
    emptyDiv.innerHTML = `
      <div style="font-family:'Barlow Condensed'; font-size:22px; font-weight:800; color:var(--text); margin-bottom:8px; text-transform:uppercase;">Henüz Programınız Yok</div>
      <div style="margin-bottom:16px;">Dört soruya cevap ver, program ve takvimin hazır olsun.</div>
      <button class="auth-btn-primary" style="max-width:240px; margin:0 auto;">Dört soruda kur</button>
    `;
    emptyDiv.querySelector('button').onclick = () => sayfayaGit(0);
    main.appendChild(emptyDiv);
    programAltligi(main);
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
      duzenle(prog);
    });
    item.addEventListener('click', () => openSpecificProgram(prog.id));
    listStack.appendChild(item);
  });

  main.appendChild(listStack);
  programAltligi(main);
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

  headerDiv.querySelector('#edit-prog-btn').onclick = () => duzenle(program);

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
  if (program.days[S.currentSubDay]) gunEkrani(program.days[S.currentSubDay], main);
  main.append(dayanakBolumu(program));
}

// Günün planı: yalnız bakmak için. Setler antrenman ekranında işaretlenir.
function gunEkrani(day, main) {
  const kart = document.createElement('section'), kas = kasSetleri(day.exercises, ex => parseSetsTotal(ex.sr || ex.sets)), liste = document.createElement('div');
  kart.className = 'kas-karti gun-karti'; kart.innerHTML = `<div class="seans-kaslari"><p>${Object.keys(kas).length ? `<b>${escapeHtml(kasAdlari(kas, 4))}</b><br>` : ''}${day.exercises.length} hareket<br>yaklaşık ${calcDayTime(day)} dakika</p></div>`;
  if (Object.keys(kas).length) kart.firstElementChild.prepend(kasModeli(oranla(kas), { kucuk: true }));
  if (day.exercises.length) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bugun-basla'; b.textContent = 'Bu günü başlat'; b.onclick = () => openWorkoutMode(day); kart.append(b); }
  if (day.note) kart.append(Object.assign(document.createElement('p'), { className: 'not', textContent: day.note }));
  liste.className = 'bolum';
  day.exercises.forEach((ex, i) => {
    const d = document.createElement('details'), kg = getWeight(day.id, i, ex, ex.start || 0), g = getExerciseHistoryStats(ex.name), not = getExNote(day.id, i, ex);
    d.className = `acilir satir${bagSinifi(day.exercises, i)}`;
    d.innerHTML = `<summary><span class="sol"><b>${escapeHtml(ex.name)}</b><small>${escapeHtml(String(ex.sr || `${ex.sets}x${ex.reps || ''}`).replace('x', '×').replace('undefined', ''))}, ${parseRestSeconds(ex.rest)} sn mola${bagSinifi(day.exercises, i) ? ', süper set' : ''}</small></span><span class="sag"><b>${kg ? `${kg.toLocaleString('tr-TR')} kg` : ''}</b></span></summary>
      <div><p>${g.last ? `Geçen sefer <b>${g.last.weight.toLocaleString('tr-TR')} kg × ${g.last.repsAvg.toLocaleString('tr-TR')}</b>. Rekorun <b>${g.bestWeight.toLocaleString('tr-TR')} kg</b>.` : 'Bu hareketi henüz yapmadın.'}</p>${not ? `<p>Notun: ${escapeHtml(not)}</p>` : ''}<button type="button" class="bugun-ikinci">Görsellerde ara</button></div>`;
    d.querySelector('button').onclick = () => openImageModal(ex.name); liste.append(d);
  });
  if (day.cardio) { const c = day.cardio, p = document.createElement('p'); p.className = 'gun-kardiyo'; p.textContent = [c.type || 'Kardiyo', `${c.minutes || 0} dk`, c.distance && `${c.distance} km`, c.speed && `${c.speed} km/sa`, c.incline && `%${c.incline} eğim`].filter(Boolean).join(', '); liste.append(p); }
  if (!bolgeliMi(day.exercises)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bugun-ikinci'; b.textContent = 'Aynı bölgeleri yan yana getir'; b.onclick = () => { day.exercises.forEach((e, i) => { e.id ??= String(i); }); day.exercises = bolgeyeGore(day.exercises); kaydet(); renderView(); showAppToast('Hareketler bölgeye göre sıralandı.'); }; liste.prepend(b); }
  main.append(kart, liste);
}
