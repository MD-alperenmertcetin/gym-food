// Geçmişteki bir antrenmanı düzeltme: set, kilo, tekrar, hareket ekleme ve çıkarma, not
import { rekorMu, setOzeti } from './antrenman.js';
import { seansGuncelle } from './depo.js';
import { S } from './durum.js';
import { hareketSec } from './hareketsec.js';
import { escapeHtml, normalizeExerciseName, showAppToast } from './ortak.js';
import { pencereAc } from './pencere.js';

const sade = normalizeExerciseName;
// Eski kayıtlarda setler tek tek yazılmamış olabilir; ortalamadan kurulur
const setleri = (ex) => (ex.setDetails?.length ? ex.setDetails.map(s => ({ ...s })) : Array.from({ length: Math.max(1, ex.sets || 1) }, () => ({ w: ex.weight || 0, r: Math.round(ex.repsAvg || 0), type: 'N', rpe: '', rir: '' })));
// O günden önceki en iyi kilo ve tahmini güç
export function oncekiEnIyi(ad, tarih) {
  let kg = 0, rm = 0;
  S.gecmis.forEach(r => { if (new Date(r.created_at) < new Date(tarih)) r.workout_data.exercises.forEach(e => { if (sade(e.name) === sade(ad)) { kg = Math.max(kg, e.weight || 0); rm = Math.max(rm, e.est1RM || 0); } }); });
  return [kg, rm];
}
export function seansDuzelt(kayit, bitti) {
  const w = kayit.workout_data, taslak = w.exercises.map(ex => ({ ex, setler: setleri(ex) })), { govde, kapat } = pencereAc(`${w.dayLabel || 'Antrenman'} düzelt`, 'seans-duzelt');
  const liste = document.createElement('div'), ekle = document.createElement('button'), not = document.createElement('textarea'), kaydet = document.createElement('button');
  function ciz() {
    liste.replaceChildren(...taslak.map((t, i) => {
      const k = document.createElement('section'); k.innerHTML = `<div class="duzelt-ust"><b>${escapeHtml(t.ex.name)}</b><button type="button" class="cikar">Çıkar</button></div>`;
      k.querySelector('.cikar').onclick = () => { taslak.splice(i, 1); ciz(); };
      t.setler.forEach((s, j) => {
        const r = document.createElement('div'); r.className = 'duzelt-seti';
        r.innerHTML = `<span>${s.type === 'W' ? 'Isınma' : `${t.setler.slice(0, j + 1).filter(x => x.type !== 'W').length}. set`}</span><label><input type="number" inputmode="decimal" min="0" step="0.25" value="${s.w}" aria-label="Kilo">kg</label><label><input type="number" inputmode="numeric" min="0" value="${s.r}" aria-label="Tekrar">tekrar</label><button type="button" aria-label="Seti sil">×</button>`;
        const [kg, tk] = r.querySelectorAll('input'); kg.onchange = () => { s.w = Math.max(0, parseFloat(kg.value) || 0); }; tk.onchange = () => { s.r = Math.max(0, parseInt(tk.value, 10) || 0); };
        r.querySelector('button').onclick = () => { t.setler.splice(j, 1); if (!t.setler.length) taslak.splice(i, 1); ciz(); }; k.append(r);
      });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'set-ekle'; b.textContent = 'Set ekle'; b.onclick = () => { const son = t.setler.at(-1); t.setler.push({ w: son.w, r: son.r, type: 'N', rpe: '', rir: '' }); ciz(); }; k.append(b); return k;
    }));
  }
  ekle.type = kaydet.type = 'button'; ekle.className = 'bugun-ikinci'; ekle.textContent = 'Hareket ekle';
  ekle.onclick = () => hareketSec({ baslik: 'Hareket ekle', haric: taslak.map(t => t.ex.name), secince: (h) => { taslak.push({ ex: { name: h.name, note: '' }, setler: [{ w: 0, r: 10, type: 'N', rpe: '', rir: '' }] }); ciz(); } });
  not.placeholder = 'Antrenman notu'; not.setAttribute('aria-label', 'Antrenman notu'); not.value = w.note || ''; not.rows = 2;
  kaydet.className = 'bugun-basla'; kaydet.textContent = 'Kaydet';
  kaydet.onclick = () => {
    const exercises = taslak.map(({ ex, setler }) => { const s = setler.filter(x => x.r > 0); if (!s.length) return null; const o = setOzeti(s); return { ...ex, ...o, setsTotal: Math.max(o.sets, ex.setsTotal || 0), isPR: rekorMu(o, ...oncekiEnIyi(ex.name, kayit.created_at)) }; }).filter(Boolean);
    if (!exercises.length) return showAppToast('En az bir set kalmalı. Hepsini silmek için antrenmanı sil.');
    if (!seansGuncelle(kayit.id, { ...w, exercises, note: not.value.trim(), totalVolume: exercises.reduce((n, e) => n + e.volume, 0) }).ok) return;
    kapat(); showAppToast('Antrenman düzeltildi.'); bitti();
  };
  govde.append(liste, ekle, not, kaydet); ciz();
}
