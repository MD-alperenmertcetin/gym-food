// Gym bölümünün girişi
import { S } from './durum.js';
import { applySavedTheme, toggleTheme } from './ayar.js';
import { importBackupJSON, yarimSeansOku, yukle } from './depo.js';
import { antrenmanAcik, goHomeMenu, openSettingsMenu, renderView, sayfayaGit, sonYereDon } from './gezinti.js';
import { adjustWMTimer, alignWMTrack, confirmFinishWorkoutMode, discardActiveWorkout, resumeActiveWorkout, toggleWakeLock } from './odak.js';
import { closeConfirmModal, closeImageModal, onayla, openExternalImg, safeGetStorage, showAppToast, showConfirmModal } from './ortak.js';
import { gelenProgram } from './paylas.js';
import '../../ortak/cevrimdisi.js';
import { FOOD, GYM_GECMIS, GYM_VERI, antrenmanlariEsitle } from '../../ortak/kopru.js';

const ISLER = {
  ana: goHomeMenu, ayarlar: openSettingsMenu, tema: toggleTheme, ekran: toggleWakeLock, bitir: confirmFinishWorkoutMode,
  'sure-eksi': () => adjustWMTimer(-15), 'sure-arti': () => adjustWMTimer(15),
  'gorsel-kapat': closeImageModal, 'gorsel-ac': openExternalImg, 'yarim-sil': discardActiveWorkout, 'yarim-surdur': resumeActiveWorkout, vazgec: closeConfirmModal
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-is]'); if (el) ISLER[el.dataset.is]?.(); });
document.getElementById('gym-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-ekran]'); if (b) sayfayaGit(Number(b.dataset.ekran)); });
document.getElementById('confirm-modal-ok').addEventListener('click', onayla);
document.getElementById('confirm-modal').addEventListener('cancel', (e) => { e.preventDefault(); closeConfirmModal(); });

// Sayı kutusuna dokununca eski değer seçilir, silmeden üstüne yazılır
document.addEventListener('focusin', (e) => { if (e.target.matches('.set-cell-input, .wnum-input, .mini-input')) requestAnimationFrame(() => e.target.select()); });

const dosya = document.getElementById('import-json-input');
dosya.addEventListener('change', () => {
  const f = dosya.files?.[0]; if (!f) return;
  showConfirmModal('Yedek eldeki kayıtlarla birleştirilecek, var olanlar silinmez. Devam edilsin mi?', async () => {
    try {
      const s = await importBackupJSON(f);
      renderView(); showAppToast(`Yedek yüklendi: ${s.yeniProgram} yeni program, ${s.yeniSeans} antrenman.`);
    } catch (e) { console.error(e); showAppToast(e instanceof SyntaxError ? 'Bu dosya bir yedek değil ya da bozulmuş.' : `Yedek yüklenemedi: ${e.message}`); }
  }, 'Yedeği İçe Aktar');
  dosya.value = '';
});

let boyutZ;
window.addEventListener('resize', () => { if (antrenmanAcik()) { clearTimeout(boyutZ); boyutZ = setTimeout(alignWMTrack, 100); } });
// Başka sekmede ya da Food'da değişen veriyi al. Antrenman sürerken ekrana dokunma.
const tazele = () => { if (!antrenmanAcik()) { yukle(); renderView(); } };
window.addEventListener('storage', (e) => { if ([GYM_VERI, GYM_GECMIS, FOOD].includes(e.key)) tazele(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) tazele(); });
window.addEventListener('hashchange', gelenProgram);

yukle();
applySavedTheme();
antrenmanlariEsitle();
try { S.builderOpenPicker = JSON.parse(safeGetStorage('session', 'openPicker')) || {}; } catch { /* açık menü yok */ }
sonYereDon();
renderView();
if (yarimSeansOku()) document.getElementById('recovery-modal').classList.add('active');
gelenProgram();
navigator.storage?.persist?.().catch(() => {});
