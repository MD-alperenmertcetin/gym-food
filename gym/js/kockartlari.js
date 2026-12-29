// Koç ekranındaki kartlar: özet, rapor, rekorlar, hazır oluş, takvim, karşılaştırma
import { kaydet, kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { renderView } from './gezinti.js';
import { escapeHtml, showAppToast } from './ortak.js';

const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function getSchedule() {
  const state = oturum();
  if (!Array.isArray(state.__meta_weekly_schedule)) state.__meta_weekly_schedule = [];
  return state.__meta_weekly_schedule;
}

function saveScheduleItem(weekday, programId, dayId) {
  const schedule = getSchedule().filter(item => Number(item.weekday) !== Number(weekday));
  if (programId && dayId) schedule.push({ weekday: Number(weekday), programId, dayId });
  oturum().__meta_weekly_schedule = schedule;
  kaydetSonra();
}

export function renderScheduleCard(container) {
  const card = document.createElement('details');
  card.className = 'acilir';
  const programs = S.veri.saved_programs;
  const schedule = getSchedule();
  card.innerHTML = `
    <summary>Haftalık takvim${schedule.length ? '' : ': boş'}</summary>
    <div><p class="feature-muted">Bugün ekranı antrenmanını buna göre önerir. Boş bırakırsan sıradaki günü önerir.</p><div class="trak-v2-schedule-list"></div></div>
  `;
  const list = card.querySelector('.trak-v2-schedule-list');
  WEEKDAYS.forEach((weekday, index) => {
    const current = schedule.find(item => Number(item.weekday) === index);
    const row = document.createElement('div');
    row.className = 'trak-v2-week-row';
    row.innerHTML = `<div class="trak-v2-weekday">${weekday}</div><div><select class="trak-v2-input"></select></div>`;
    const select = row.querySelector('select');
    const options = [{ value: '', label: 'Dinlenme' }];
    programs.forEach(program => (program.days || []).forEach((day, dayIndex) => {
      options.push({ value: `${program.id}::${day.id}`, label: `${program.name} · ${day.name || day.title || `Gün ${dayIndex + 1}`}` });
    }));
    select.innerHTML = options.map(o => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join('');
    select.value = current ? `${current.programId}::${current.dayId}` : '';
    select.onchange = () => {
      const [programId, dayId] = select.value.split('::');
      saveScheduleItem(index, programId, dayId);
      showAppToast(`${weekday}: plan güncellendi.`);
    };
    list.appendChild(row);
  });
  if (!programs.length) list.insertAdjacentHTML('beforeend', '<div class="trak-v2-muted" style="margin-top:8px">Önce Antrenman Listelerim bölümünden bir program kaydet.</div>');
  container.appendChild(card);
}

export function renderImportedDraftCard(container) {
  const pending = oturum().__meta_imported_draft;
  if (!pending || !Array.isArray(pending.days)) return;
  const card = document.createElement('section');
  card.className = 'feature-card';
  card.innerHTML = `
    <h3>Yedekten gelen taslak</h3>
    <div class="feature-muted">${escapeHtml(pending.name || 'İsimsiz program')} adlı taslak yedekten alındı. Mevcut taslağını korumak için ayrı bekletiliyor.</div>
    <div class="trak-v2-actions"><button class="feature-action" id="trak-v2-restore-draft">Taslağı editöre yükle</button><button class="feature-action" id="trak-v2-dismiss-draft">Bekleyen taslağı sil</button></div>
  `;
  card.querySelector('#trak-v2-restore-draft').onclick = async () => {
    S.veri.custom_program = pending;
    delete oturum().__meta_imported_draft;
    await kaydet();
    S.currentDay = 3;
    S.currentSubDay = 0;
    renderView();
    showAppToast('Yedekten gelen taslak editöre yüklendi.');
  };
  card.querySelector('#trak-v2-dismiss-draft').onclick = async () => {
    delete oturum().__meta_imported_draft;
    await kaydet();
    renderView();
  };
  container.appendChild(card);
}
