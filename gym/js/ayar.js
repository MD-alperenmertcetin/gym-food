// Ayarlar, tema, sayaç sesi
import { kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { safeGetStorage, safeSetStorage, showAppToast } from './ortak.js';

// --- UYGULAMA AYARLARI (session_state.__meta_settings içinde güvenli saklanır) ---
export function getAppSettings() {
  const def = {
    autoTimer: true,
    soundEnabled: true,
    vibrateEnabled: true,
    accentTheme: safeGetStorage('local', 'trakAccent') || 'volt'
  };
  const stored = S.veri.session_state && S.veri.session_state.__meta_settings;
  return { ...def, ...(stored || {}) };
}

export function saveAppSettings(next) {
  S.veri.session_state.__meta_settings = { ...getAppSettings(), ...next };
  if (next.accentTheme) {
    safeSetStorage('local', 'trakAccent', next.accentTheme);
    applyAccent(next.accentTheme);
  }
  kaydetSonra();
}

// Tema Yönetimi
function applyAccent(accent) {
  const valid = ['volt', 'ember', 'glacier'].includes(accent) ? accent : 'volt';
  document.documentElement.setAttribute('data-accent', valid);
  document.body.setAttribute('data-accent', valid);
}

const GUNES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>';
const AY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.7 8.7 0 0 1 9.8 3.5 8.8 8.8 0 1 0 20.5 14.2Z"></path></svg>';
function syncMobileThemeBar(isLight) {
  const bgHex = isLight ? '#f2f4f7' : '#090a0d';
  document.documentElement.classList.toggle('light-theme', isLight);
  document.body.classList.toggle('light-theme', isLight);
  document.documentElement.style.backgroundColor = bgHex;
  document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme) metaTheme.setAttribute('content', bgHex);
  const metaScheme = document.getElementById('meta-color-scheme');
  if (metaScheme) metaScheme.setAttribute('content', isLight ? 'light' : 'dark');
  const metaApple = document.getElementById('meta-apple-status');
  if (metaApple) metaApple.setAttribute('content', isLight ? 'default' : 'black-translucent');
  const dugme = document.getElementById('theme-toggle-btn');
  dugme.innerHTML = isLight ? AY : GUNES;
  dugme.title = isLight ? 'Koyu temaya geç' : 'Açık temaya geç';
  dugme.setAttribute('aria-label', dugme.title);
  dugme.setAttribute('aria-pressed', String(isLight));
  const anahtar = document.getElementById('st-light');
  if (anahtar) anahtar.checked = isLight;
}

export function applySavedTheme() {
  syncMobileThemeBar(safeGetStorage('local', 'trakTheme') === 'light');
  applyAccent(safeGetStorage('local', 'trakAccent') || 'volt');
}

export function toggleTheme() {
  const isLight = !document.body.classList.contains('light-theme');
  syncMobileThemeBar(isLight);
  safeSetStorage('local', 'trakTheme', isLight ? 'light' : 'dark');
  showAppToast(isLight ? 'Açık tema aktif (Alabaster)' : 'Koyu tema aktif (Carbon)');
}

// --- SES & TİTREŞİM BİLDİRİMİ (WEB AUDIO API) ---
let audioCtx = null;

export function playTimerBeep() {
  const s = getAppSettings();
  if (s.vibrateEnabled && navigator.vibrate) {
    try { navigator.vibrate([220, 100, 220, 100, 320]); } catch (e) {}
  }
  if (!s.soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [880, 1100, 1320].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.001, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.13);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.14);
    });
  } catch (e) {}
}
