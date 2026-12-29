// Ayarlar ekranı
import { getAppSettings, playTimerBeep, saveAppSettings, toggleTheme } from './ayar.js';
import { exportBackupJSON } from './depo.js';
import { exportHistoryCSV } from './csv.js';
import { createPageTopNav } from './gezinti.js';
import { getCoachPreferences, saveCoachPreferences } from './istatistik.js';
import { kopekSecici } from './kopek.js';
import { clearPageIntervals, showAppToast } from './ortak.js';

// --- AYARLAR, TEMA & YEDEKLEME ---
export function renderSettingsSection() {
  clearPageIntervals();
  const main = document.getElementById('main');
  main.innerHTML = '';
  main.appendChild(createPageTopNav('<b>Tema & Ayarlar</b>'));
  const s = getAppSettings();
  const isLight = document.body.classList.contains('light-theme');

  const themeCard = document.createElement('div');
  themeCard.className = 'settings-card';
  themeCard.innerHTML = `
    <div class="analysis-title" style="font-size:19px; margin-bottom:4px;">Renk</div>
    <div class="settings-desc" style="margin-bottom:10px;">Köpeğinin kıyafeti de bu renge uyar.</div>
    <div class="accent-picker">
      <div class="accent-option ${s.accentTheme === 'volt' ? 'active' : ''}" data-accent="volt">
        <span class="accent-swatch" style="background:#c6f432;"></span>
        <span>Neon yeşil</span>
      </div>
      <div class="accent-option ${s.accentTheme === 'ember' ? 'active' : ''}" data-accent="ember">
        <span class="accent-swatch" style="background:#ff6b2c;"></span>
        <span>Turuncu</span>
      </div>
      <div class="accent-option ${s.accentTheme === 'glacier' ? 'active' : ''}" data-accent="glacier">
        <span class="accent-swatch" style="background:#2dd4bf;"></span>
        <span>Turkuaz</span>
      </div>
    </div>
    <div class="settings-row" style="margin-top:12px;">
      <div>
        <div class="settings-title">Açık tema</div>
        <div class="settings-desc">Gündüz için parlak arka plan.</div>
      </div>
      <label class="toggle-switch"><input type="checkbox" id="st-light" ${isLight ? 'checked' : ''}><span class="toggle-slider"></span></label>
    </div>
  `;
  themeCard.querySelectorAll('.accent-option').forEach(opt => {
    opt.onclick = () => {
      saveAppSettings({ accentTheme: opt.dataset.accent });
      showAppToast(`Tema güncellendi: ${opt.textContent.trim()}`);
      renderSettingsSection();
    };
  });
  themeCard.querySelector('#st-light').onchange = () => toggleTheme();
  const kopekKarti = document.createElement('div');
  kopekKarti.className = 'settings-card';
  kopekKarti.innerHTML = '<div class="analysis-title" style="font-size:19px; margin-bottom:10px;">Antrenman arkadaşın</div>';
  kopekKarti.appendChild(kopekSecici(renderSettingsSection));
  const hedef = getCoachPreferences(), hedefKarti = document.createElement('div'), sec = (ad, alan, l) => `<label>${ad}<select data-alan="${alan}">${l.map(([v, m]) => `<option value="${v}" ${String(v) === String(hedef[alan]) ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`;
  hedefKarti.className = 'settings-card hedefler';
  hedefKarti.innerHTML = `<div class="analysis-title" style="font-size:19px; margin-bottom:10px;">Hedefin</div>${sec('Haftada', 'trainingDays', [1, 2, 3, 4, 5, 6, 7].map(n => [n, `${n} gün`]))}${sec('Deneyim', 'level', [['yeni', 'Yeni başladım'], ['orta', '6 aydan uzun'], ['ileri', '2 yıldan uzun']])}${sec('Amaç', 'goal', [['hypertrophy', 'Kas geliştirmek'], ['strength', 'Güçlenmek'], ['general', 'Formda kalmak']])}${sec('Ekipman', 'equipment', [['gym', 'Salon'], ['dumbbell', 'Dambıl, ev'], ['bodyweight', 'Vücut ağırlığı']])}`;
  hedefKarti.onchange = (e) => { const { alan } = e.target.dataset; saveCoachPreferences({ [alan]: alan === 'trainingDays' ? Number(e.target.value) : e.target.value }); showAppToast('Hedefin kaydedildi.'); };
  main.append(kopekKarti, hedefKarti, themeCard);

  const timerCard = document.createElement('div');
  timerCard.className = 'settings-card';
  timerCard.innerHTML = `
    <div class="analysis-title" style="font-size:19px; margin-bottom:4px;">Mola sayacı</div>
    <div class="settings-row">
      <div>
        <div class="settings-title">Set bitince kendisi başlasın</div>
        <div class="settings-desc">Süper sette son hareketten sonra başlar.</div>
      </div>
      <label class="toggle-switch"><input type="checkbox" id="st-autotimer" ${s.autoTimer ? 'checked' : ''}><span class="toggle-slider"></span></label>
    </div>
    <div class="settings-row">
      <div>
        <div class="settings-title">Mola bitince ses</div>
        <div class="settings-desc">iPhone sessizdeyse ya da ekran kilitliyse çalmaz.</div>
      </div>
      <label class="toggle-switch"><input type="checkbox" id="st-sound" ${s.soundEnabled ? 'checked' : ''}><span class="toggle-slider"></span></label>
    </div>
    <div class="settings-row">
      <div>
        <div class="settings-title">Mola bitince titreşim</div>
        <div class="settings-desc">Yalnız Android telefonlarda çalışır.</div>
      </div>
      <label class="toggle-switch"><input type="checkbox" id="st-vibrate" ${s.vibrateEnabled ? 'checked' : ''}><span class="toggle-slider"></span></label>
    </div>
    <button class="backup-btn" style="width:100%; margin-top:8px;" id="st-test-beep">Sesi dene</button>
  `;
  timerCard.querySelector('#st-autotimer').onchange = (e) => saveAppSettings({ autoTimer: e.target.checked });
  timerCard.querySelector('#st-sound').onchange = (e) => saveAppSettings({ soundEnabled: e.target.checked });
  timerCard.querySelector('#st-vibrate').onchange = (e) => saveAppSettings({ vibrateEnabled: e.target.checked });
  timerCard.querySelector('#st-test-beep').onclick = () => { playTimerBeep(); showAppToast('Duyduysan molada da böyle çalar.'); };
  main.appendChild(timerCard);

  const backupCard = document.createElement('div');
  backupCard.className = 'settings-card';
  backupCard.innerHTML = `
    <div class="analysis-title" style="font-size:19px; margin-bottom:4px;">Gym kayıtları</div>
    <div class="settings-desc">Yalnız Gym’i taşır, Trak yedeğini de okur. İkisinin ortak yedeği ana ekranda.</div>
    <div class="backup-btn-grid">
      <button class="backup-btn" id="btn-export-json">Gym yedeği indir</button>
      <button class="backup-btn" id="btn-export-csv">Tablo olarak indir</button>
      <button class="backup-btn" id="btn-import-json" style="grid-column: span 2;">Gym ya da Trak yedeği yükle</button>
    </div>
  `;
  backupCard.querySelector('#btn-export-json').onclick = exportBackupJSON;
  backupCard.querySelector('#btn-export-csv').onclick = exportHistoryCSV;
  backupCard.querySelector('#btn-import-json').onclick = () => document.getElementById('import-json-input').click();
  main.appendChild(backupCard);
}
