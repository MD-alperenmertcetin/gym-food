// Ekranlar arası geçiş, telefonun geri tuşu
import { S } from './durum.js';
import { clearPageIntervals, closeConfirmModal, closeImageModal, escapeHtml, safeGetStorage, safeSetStorage } from './ortak.js';
import { renderHomeMenu } from './ana.js';
import { setPenceresiniKapat } from './antrenman.js';
import { renderSettingsSection } from './ayarekrani.js';
import { renderGelisim } from './gelisim.js';
import { renderWorkoutListsSection } from './listeler.js';
import { confirmFinishWorkoutMode } from './odak.js';
import { renderBodyMetrics } from './olcum.js';
import { renderBuilder } from './olusturucu.js';
import { ozetiKapat } from './ozet.js';
import { renderSharing } from './paylas.js';
import { pencereKapat } from './pencere.js';

const EKRANLAR = [renderHomeMenu, renderWorkoutListsSection, renderGelisim, renderBuilder, renderSharing, renderBodyMetrics, renderSettingsSection];
const UST = { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 0 }; // geri düğmesinin gittiği ekran; alt menüde de o yanar
let sonYer = null, geriden = false;

export function renderView() {
  clearPageIntervals();
  if (!EKRANLAR[S.currentDay]) S.currentDay = 0;
  const yer = { ekran: S.currentDay, program: S.currentDay === 1 ? S.selectedProgramId : null }, anahtar = JSON.stringify(yer), y = window.scrollY;
  if (anahtar !== sonYer) {
    if (sonYer === null) history.replaceState(yer, ''); else if (!geriden) history.pushState(yer, '');
    safeSetStorage('session', 'gym-yer', anahtar);
  }
  EKRANLAR[S.currentDay]();
  window.scrollTo(0, anahtar === sonYer ? y : 0);
  sonYer = anahtar; geriden = false;
  document.querySelectorAll('#gym-menu [data-ekran]').forEach(b => { if (Number(b.dataset.ekran) === ([3, 4, 5].includes(S.currentDay) ? UST[S.currentDay] : S.currentDay)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
export function sayfayaGit(ekran, { program = null } = {}) {
  S.currentDay = ekran; S.currentSubDay = 0; S.selectedProgramId = program;
  renderView();
}
export const goHomeMenu = () => sayfayaGit(0);
export const openWorkoutListsMenu = () => sayfayaGit(1);
export const openSettingsMenu = () => sayfayaGit(6);
export const openSpecificProgram = (id) => sayfayaGit(1, { program: id });

export function sonYereDon() {
  let yer = null;
  try { yer = JSON.parse(safeGetStorage('session', 'gym-yer')); } catch { /* kayıt yoksa ana ekran */ }
  S.currentDay = Number.isInteger(yer?.ekran) ? yer.ekran : 0;
  S.selectedProgramId = yer?.program || null;
}

/* Geri tuşu: önce açık pencereyi kapatır, antrenman sürüyorsa çıkmadan önce sorar, sonra önceki ekrana döner */
const acik = (id) => document.getElementById(id)?.classList.contains('active');
export const antrenmanAcik = () => document.getElementById('workout-mode-screen').style.display === 'flex';
window.addEventListener('popstate', (e) => {
  const simdi = () => history.pushState(JSON.parse(sonYer), '');
  if (acik('ex-modal')) { closeImageModal(); simdi(); return; }
  if (acik('confirm-modal')) { closeConfirmModal(); simdi(); return; }
  if (pencereKapat() || setPenceresiniKapat()) { simdi(); return; }
  if (antrenmanAcik()) { simdi(); confirmFinishWorkoutMode(); return; }
  if (ozetiKapat()) { simdi(); return; }
  if (!e.state || !Number.isInteger(e.state.ekran)) return;
  geriden = true; S.currentDay = e.state.ekran; S.selectedProgramId = e.state.program; S.currentSubDay = 0;
  renderView();
});

// Ekran başlığı: solda tek geri düğmesi, yanında ekranın adı
const GERI_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
export function createPageTopNav(sectionHtml, geri = { label: 'Geri dön', onClick: () => sayfayaGit(UST[S.currentDay] ?? 0) }) {
  const nav = document.createElement('div');
  nav.className = 'page-top-nav';
  nav.innerHTML = `<button type="button" class="icon-elegance-btn icon-only" aria-label="${escapeHtml(geri.label)}">${GERI_SVG}</button><div class="page-breadcrumb">${sectionHtml}</div>`;
  nav.querySelector('button').onclick = geri.onClick;
  return nav;
}
