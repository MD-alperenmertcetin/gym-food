// Her ekranın kullandığı küçük yardımcılar
import { gunZamani } from '../../ortak/kopru.js';
import { S } from './durum.js';

// XSS Güvenlik Yardımcısı
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Güvenli Storage Yardımcıları
export function safeGetStorage(type, key) {
  try { return (type === 'session' ? window.sessionStorage : window.localStorage).getItem(key); } catch (e) { return null; }
}

export function safeSetStorage(type, key, val) {
  try { (type === 'session' ? window.sessionStorage : window.localStorage).setItem(key, val); } catch (e) {}
}

export function safeRemoveStorage(type, key) {
  try { (type === 'session' ? window.sessionStorage : window.localStorage).removeItem(key); } catch (e) {}
}

// SVG İkonlar
export const PENCIL_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>`;

export function fmt(w) { return Number.isInteger(w) ? w : Number(w).toFixed(1); }

export function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function cpUid() { return 'id' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36); }

export function getLocalDateKey(date = gunZamani()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function normalizeExerciseName(name) {
  return String(name || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}

export function clearPageIntervals() {
  S.pageIntervals.forEach(id => clearInterval(id));
  S.pageIntervals = [];
}

// Uygulama İçi Bildirim & Onay Penceresi
let toastTimer = null;

export function showAppToast(msg) {
  const el = document.getElementById('global-toast');
  if (!el) return;
  el.textContent = msg;
  // Açık bir pencere varken de en üstte görünsün
  if (el.showPopover) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); }
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); }, 2900);
}

let confirmCallback = null;

export function showConfirmModal(message, onConfirm, title = 'Onay', withNote = false, initialNote = '') {
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-text').textContent = message;
  const noteEl = document.getElementById('confirm-modal-note');
  if (withNote) {
    noteEl.style.display = 'block';
    noteEl.value = initialNote || '';
  } else {
    noteEl.style.display = 'none';
    noteEl.value = '';
  }
  confirmCallback = onConfirm;
  const pencere = document.getElementById('confirm-modal');
  pencere.classList.add('active');
  if (!pencere.open) pencere.showModal();
}

export function closeConfirmModal() {
  const pencere = document.getElementById('confirm-modal');
  pencere.classList.remove('active');
  if (pencere.open) pencere.close();
  confirmCallback = null;
}

export function onayla() {
  const cb = confirmCallback, not = document.getElementById('confirm-modal-note').value.trim();
  closeConfirmModal();
  if (cb) cb(not);
}

let currentImgQuery = '';

export function openImageModal(name) {
  currentImgQuery = name;
  document.getElementById('ex-modal-title').textContent = name;
  document.getElementById('ex-modal-iframe').src = "https://www.google.com/search?igu=1&tbm=isch&q=" + encodeURIComponent(name + " exercise form anatomy");
  document.getElementById('ex-modal').classList.add('active');
}

export function closeImageModal() {
  document.getElementById('ex-modal').classList.remove('active');
  document.getElementById('ex-modal-iframe').src = 'about:blank';
}

export function openExternalImg() {
  window.open("https://www.google.com/search?q=" + encodeURIComponent(currentImgQuery + " exercise form anatomy") + "&tbm=isch", '_blank');
}

export function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
