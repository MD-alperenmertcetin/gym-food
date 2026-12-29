// Program oluşturma ve düzenleme. Hareketler tek satır, ayarı dokununca açılır.
import { calcDayTime, parseRestSeconds, parseSetsTotal } from './antrenman.js';
import { kaydet, kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { createPageTopNav, sayfayaGit } from './gezinti.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { hareketSec } from './hareketsec.js';
import { programAnalizi } from './kasmodeli.js';
import { bagSinifi, bolgeliMi, bolgeyeGore, siralanabilir, tasi, tutamac } from './sirala.js';
import { cpUid, escapeHtml, showAppToast, showConfirmModal } from './ortak.js';

export const getProgramList = () => S.veri.saved_programs;
const bosTaslak = () => ({ name: '', editing_id: null, days: [{ id: cpUid(), name: 'Gün 1', exercises: [] }] });
export const taslakDolu = () => (S.veri.custom_program?.days || []).some(d => d.exercises?.length);
export function taslagiAc(program) { // düzenlenecek programın kopyası; verilmezse boş taslak
  S.veri.custom_program = program ? { ...structuredClone(program), editing_id: program.id } : bosTaslak(); acikHareket = null; kaydet(); sayfayaGit(3);
}
const gunAdi = (d, i) => String(d.name ?? d.title ?? d.shortLabel ?? '').trim() || `Gün ${i + 1}`;
let acikHareket = null;

function dugme(metin, sinif, tik, etiket) { const b = document.createElement('button'); b.type = 'button'; b.className = sinif; b.textContent = metin; b.onclick = tik; if (etiket) b.setAttribute('aria-label', etiket); return b; }
function sayac(ad, deger, yazi, degisti) { // − değer +
  const d = document.createElement('div'), o = document.createElement('output'); d.className = 'sayac'; const yaz = () => { o.textContent = yazi(deger); };
  const oyna = (y) => { deger = degisti(y); yaz(); }; yaz();
  d.append(Object.assign(document.createElement('span'), { textContent: ad }), dugme('−', '', () => oyna(-1), `${ad} azalt`), o, dugme('+', '', () => oyna(1), `${ad} artır`)); return d;
}
export function renderBuilder() {
  const main = document.getElementById('main'), y = window.scrollY, p = S.veri.custom_program?.days?.length ? S.veri.custom_program : (S.veri.custom_program = bosTaslak());
  S.currentSubDay = Math.min(S.currentSubDay, p.days.length - 1);
  const gun = p.days[S.currentSubDay], sakla = () => { S.veri.custom_program = p; kaydetSonra(); }, yenile = () => { sakla(); renderBuilder(); }, analiz = document.createElement('section');
  const ad = document.createElement('input'), sekme = document.createElement('div'), kart = document.createElement('section'), liste = document.createElement('div');
  ad.className = 'save-name-input'; ad.placeholder = 'Programın adı'; ad.setAttribute('aria-label', 'Programın adı'); ad.maxLength = 60; ad.value = p.name || ''; ad.oninput = () => { p.name = ad.value; sakla(); };

  sekme.className = 'gun-sekmeleri';
  sekme.append(...p.days.map((d, i) => { const b = dugme(gunAdi(d, i), 'gun-sekmesi', () => { S.currentSubDay = i; acikHareket = null; renderBuilder(); }); b.setAttribute('aria-pressed', String(i === S.currentSubDay)); return b; }));
  if (p.days.length < 7) sekme.append(dugme('+ Gün', 'gun-sekmesi yeni', () => { p.days.push({ id: cpUid(), name: `Gün ${p.days.length + 1}`, exercises: [] }); S.currentSubDay = p.days.length - 1; yenile(); }));

  const gunUst = document.createElement('div'), gunGiris = document.createElement('input'), sure = document.createElement('small'), sureYaz = () => { sure.textContent = gun.exercises.length ? `${gun.exercises.length} hareket, yaklaşık ${calcDayTime(gun)} dakika` : 'Bu güne henüz hareket eklemedin.'; };
  gunUst.className = 'gun-ust'; gunGiris.className = 'day-name-input'; gunGiris.value = gunAdi(gun, S.currentSubDay); gunGiris.maxLength = 40; gunGiris.setAttribute('aria-label', 'Günün adı');
  gunGiris.oninput = () => { gun.name = gun.title = gun.shortLabel = gunGiris.value; sekme.children[S.currentSubDay].textContent = gunAdi(gun, S.currentSubDay); sakla(); };
  gunUst.append(gunGiris); if (p.days.length > 1) gunUst.append(dugme('Günü sil', 'gun-sil', () => { const sil = () => { p.days.splice(S.currentSubDay, 1); yenile(); }; if (gun.exercises.length) showConfirmModal(`${gunAdi(gun, S.currentSubDay)} silinsin mi?`, sil, 'Günü Sil'); else sil(); }));
  sureYaz();

  liste.className = 'bolum';
  liste.append(...gun.exercises.map((ex, i) => {
    ex.sets = parseSetsTotal(ex.sets ?? ex.sr); ex.reps = String(ex.reps ?? String(ex.sr || '').split('x')[1] ?? '').replace('undefined', '').trim() || '8-12'; ex.id ??= cpUid(); let mola = parseRestSeconds(ex.rest); ex.rest = `${mola} sn`;
    const d = document.createElement('details'), ozet = document.createElement('summary'), ic = document.createElement('div'), son = i === gun.exercises.length - 1, cizgi = tutamac(ex.name);
    const ozetYaz = () => { ozet.innerHTML = `<span class="sol"><b>${escapeHtml(ex.name)}</b><small>${ex.sets}×${escapeHtml(ex.reps)}, ${mola} sn mola${bagSinifi(gun.exercises, i) ? ', süper set' : ''}</small></span>`; ozet.append(cizgi); sureYaz(); }, degis = () => { ozetYaz(); sakla(); };
    const tekrar = document.createElement('label'), g = document.createElement('input'), isler = document.createElement('div');
    d.className = `acilir satir hareket-ayari${bagSinifi(gun.exercises, i)}`; d.open = acikHareket === ex.id; d.ontoggle = () => { if (d.open) acikHareket = ex.id; else if (acikHareket === ex.id) acikHareket = null; };
    g.className = 'reps-input'; g.value = ex.reps; g.maxLength = 12; g.oninput = () => { ex.reps = g.value.trim() || '8-12'; degis(); }; tekrar.className = 'sayac'; tekrar.append(Object.assign(document.createElement('span'), { textContent: 'Tekrar' }), g);
    isler.className = 'hareket-isleri';
    
    if (!son) { const b = dugme('Sonrakiyle süper set', 'genis', () => { ex.superset = !ex.superset; b.setAttribute('aria-pressed', String(ex.superset)); yenile(); }); b.setAttribute('aria-pressed', String(Boolean(ex.superset))); isler.append(b); }
    isler.append(dugme('Çıkar', 'sil', () => { gun.exercises.splice(i, 1); if (gun.exercises[i - 1] && i === gun.exercises.length) gun.exercises[i - 1].superset = false; yenile(); }));
    ic.append(sayac('Set', ex.sets, (n) => n, (k) => { ex.sets = Math.min(10, Math.max(1, ex.sets + k)); degis(); programAnalizi(p, analiz); return ex.sets; }), tekrar, sayac('Mola', mola, (n) => `${n} sn`, (k) => { mola = Math.min(600, Math.max(0, mola + k * 15)); ex.rest = `${mola} sn`; degis(); return mola; }), isler);
    ozetYaz(); d.append(ozet, ic); return d;
  }));

  siralanabilir(liste, (eski, yeni) => { tasi(gun.exercises, eski, yeni); acikHareket = null; yenile(); });
  const bolge = !bolgeliMi(gun.exercises) && dugme('Aynı bölgeleri yan yana getir', 'bugun-ikinci', () => { gun.exercises = bolgeyeGore(gun.exercises); yenile(); });
  const ekle = dugme('Hareket ekle', 'bugun-ikinci', () => hareketSec({ baslik: 'Hareket ekle', coklu: true, haric: gun.exercises.map(e => e.name), secince: (h) => { gun.exercises.push({ id: cpUid(), name: h.name, muscleKey: h.muscleKey, sets: 3, reps: h.reps || '8-12', rest: '90 sn', secondaryMuscles: h.secondaryMuscles || [] }); yenile(); } }));
  kart.className = 'gun-duzenle'; kart.append(...[gunUst, sure, liste, bolge, ekle, kardiyo(gun, yenile)].filter(Boolean));

  const hata = document.createElement('p'), kaydetB = dugme(p.editing_id ? 'Değişiklikleri kaydet' : 'Programı kaydet', 'bugun-basla save-name-btn', () => {
    if (!p.name?.trim()) { hata.textContent = 'Programa bir ad ver.'; ad.focus(); return; } if (!taslakDolu()) { hata.textContent = 'En az bir güne hareket ekle.'; return; }
    const yeni = programYap(p), i = S.veri.saved_programs.findIndex(x => x.id === yeni.id); if (i < 0) S.veri.saved_programs.push(yeni); else S.veri.saved_programs[i] = yeni;
    S.veri.custom_program = bosTaslak(); if (!kaydet().ok) return; showAppToast(`${yeni.name} kaydedildi.`); sayfayaGit(1, { program: yeni.id });
  });
  hata.className = 'hata'; hata.setAttribute('role', 'alert');
  const sil = dugme(p.editing_id ? 'Vazgeç' : 'Taslağı sil', 'yorgun', () => showConfirmModal(p.editing_id ? 'Yaptığın değişiklikler silinsin mi? Programın eski hâliyle kalır.' : 'Bu taslak silinsin mi?', () => { S.veri.custom_program = bosTaslak(); kaydet(); sayfayaGit(1); }, p.editing_id ? 'Değişiklikleri Sil' : 'Taslağı Sil'));
  main.replaceChildren(createPageTopNav(`<b>${p.editing_id ? 'Programı düzenle' : 'Yeni program'}</b>`), ad, sekme, kart); if (taslakDolu()) { programAnalizi(p, analiz); main.append(analiz); }
  const alt = document.createElement('div'); alt.className = 'olustur-alt'; alt.append(hata, kaydetB); if (taslakDolu() || p.editing_id) alt.append(sil); main.append(alt); window.scrollTo(0, y);
}
const KARDIYO = ['Eğimli Yürüyüş', 'Koşu', 'Bisiklet', 'Mobilite'];
function kardiyo(gun, yenile) {
  const d = document.createElement('details'), c = gun.cardio || {}; d.className = 'acilir';
  d.innerHTML = `<summary>Kardiyo${gun.cardio ? `: ${escapeHtml(c.type)}, ${c.minutes} dk` : ''}</summary><div class="kardiyo-form"><select aria-label="Tür">${KARDIYO.map(t => `<option ${c.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select>${[['minutes', 'Dakika', 1], ['distance', 'Mesafe (km)', .1], ['speed', 'Hız (km/sa)', .1], ['incline', 'Eğim (%)', .5]].map(([k, ad, a]) => `<label>${ad}<input type="number" inputmode="decimal" min="0" step="${a}" name="${k}" value="${c[k] || ''}"></label>`).join('')}<button type="button" class="bugun-ikinci cardio-plan-save">${gun.cardio ? 'Güncelle' : 'Güne ekle'}</button>${gun.cardio ? '<button type="button" class="yorgun">Kaldır</button>' : ''}</div>`;
  d.querySelector('.cardio-plan-save').onclick = () => { const v = (k) => parseFloat(d.querySelector(`[name=${k}]`).value) || 0; if (v('minutes') < 1) return showAppToast('Dakikayı yaz.'); gun.cardio = { type: d.querySelector('select').value, minutes: Math.round(v('minutes')), distance: v('distance'), speed: v('speed'), incline: v('incline') }; yenile(); };
  const kaldir = d.querySelector('.yorgun'); if (kaldir) kaldir.onclick = () => { delete gun.cardio; yenile(); }; return d;
}
function programYap(p) {
  return { id: p.editing_id || cpUid(), name: p.name.trim(), days: p.days.map((d, i) => { const ad = gunAdi(d, i); return {
    id: d.id || cpUid(), name: ad, shortLabel: ad, title: ad, note: d.note || '', ...(d.cardio ? { cardio: d.cardio } : {}),
    exercises: d.exercises.map((e, k) => ({ id: e.id ?? cpUid(), blok: MUSCLE_LABELS[e.muscleKey] || '', name: e.name, sr: `${e.sets ?? 3}x${e.reps || '8-12'}`, sets: e.sets ?? 3, reps: e.reps || '8-12', muscleKey: e.muscleKey, rest: e.rest || '90 sn', start: e.start || 0, superset: Boolean(e.superset) && k < d.exercises.length - 1, secondaryMuscles: e.secondaryMuscles || [] }))
  }; }) };
}
