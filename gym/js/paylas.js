/* Program paylaşımı sunucusuz çalışır: program sıkıştırılıp bağlantının # kısmına yazılır.
   # sonrası sunucuya gönderilmez, programı yalnız bağlantıyı alan kişi görür. */
import { S } from './durum.js';
import { calcDayTime } from './antrenman.js';
import { kaydet } from './depo.js';
import { createPageTopNav, openSpecificProgram } from './gezinti.js';
import { getProgramList } from './olusturucu.js';
import { escapeHtml, showAppToast, showConfirmModal } from './ortak.js';
import { temizProgram } from './temizle.js';

const EN_BUYUK = 200000; // açılmış hâlde bayt; bozuk ya da kötü niyetli bağlantı telefonu kilitlemesin
async function sikistir(metin) {
  const akis = new Blob([metin]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const b = new Uint8Array(await new Response(akis).arrayBuffer());
  return btoa(Array.from(b, (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function ac(kod) {
  const b = Uint8Array.from(atob(kod.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const okuyucu = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parca = []; let boy = 0;
  for (;;) {
    const { done, value } = await okuyucu.read(); if (done) break;
    boy += value.length; if (boy > EN_BUYUK) { okuyucu.cancel(); throw new Error('çok büyük'); }
    parca.push(value);
  }
  return new Blob(parca).text();
}
export async function programBaglantisi(program) {
  const p = temizProgram(program);
  // Kimlikler alan tarafta yeniden üretilir; bağlantıyı kısa tutmak için gönderilmez
  const yalin = { name: p.name, days: p.days.map((d) => ({ name: d.name, note: d.note || undefined, cardio: d.cardio, exercises: d.exercises.map((e) => ({ name: e.name, muscleKey: e.muscleKey, sets: e.sets, reps: e.reps, rest: e.rest, superset: e.superset || undefined, secondaryMuscles: e.secondaryMuscles.length ? e.secondaryMuscles : undefined })) })) };
  return `${location.origin}${location.pathname}#program=${await sikistir(JSON.stringify(yalin))}`;
}
export async function programCoz(metin) {
  const kod = String(metin).match(/(?:program=|^\s*)([\w-]{20,})\s*$/)?.[1];
  if (!kod) return null;
  try { return temizProgram(JSON.parse(await ac(kod))); } catch { return null; }
}

export async function programPaylas(program) {
  let url;
  try { url = await programBaglantisi(program); } catch (e) { console.error(e); showAppToast('Bu tarayıcı program paylaşamıyor. Tarayıcını güncelle.'); return; }
  if (navigator.share) {
    try { await navigator.share({ title: program.name, text: `${program.name} programımı dene:`, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); showAppToast('Bağlantı kopyalandı. Arkadaşına gönderebilirsin.'); }
  catch { showAppToast('Bağlantı kopyalanamadı.'); }
}
function programEkle(program) {
  const hareket = program.days.reduce((n, d) => n + d.exercises.length, 0);
  showConfirmModal(`"${program.name}" · ${program.days.length} gün, ${hareket} hareket. Listene eklensin mi?`, () => {
    S.veri.saved_programs.push(program);
    if (!kaydet().ok) { S.veri.saved_programs.pop(); return; }
    openSpecificProgram(program.id);
    showAppToast('Program listene eklendi.');
  }, 'Gelen Program');
}
// Uygulama bir paylaşım bağlantısıyla açıldıysa
export async function gelenProgram() {
  if (!location.hash.startsWith('#program=')) return;
  const p = await programCoz(location.hash.slice(1));
  history.replaceState(history.state, '', location.pathname);
  if (p) programEkle(p); else showAppToast('Paylaşılan program okunamadı. Bağlantı eksik kopyalanmış olabilir.');
}

export function renderSharing() {
  const main = document.getElementById('main'), programs = getProgramList();
  main.innerHTML = '';
  main.appendChild(createPageTopNav('<b>Program Paylaş</b>'));
  const al = document.createElement('section');
  al.className = 'feature-card';
  al.innerHTML = `
    <h3>Arkadaşından program al</h3>
    <div class="trak-v2-muted">Sana gönderilen bağlantıyı buraya yapıştır.</div>
    <div class="feature-row"><input id="paylas-al" type="text" class="trak-v2-input" placeholder="Bağlantıyı yapıştır" autocomplete="off" aria-label="Program bağlantısı"><button class="feature-action" id="paylas-ekle">Programı aç</button></div>`;
  const kutu = al.querySelector('#paylas-al');
  al.querySelector('#paylas-ekle').onclick = async () => {
    const p = await programCoz(kutu.value);
    if (!p) { showAppToast('Bu bağlantıda program bulunamadı.'); return; }
    kutu.value = ''; programEkle(p);
  };
  main.appendChild(al);
  const ver = document.createElement('section');
  ver.className = 'feature-card';
  ver.innerHTML = `<h3>Programını gönder</h3><div class="trak-v2-muted">Bağlantıyı alan kişi programı kendi listesine ekler. Ağırlıkların ve geçmişin gönderilmez.</div>
    ${programs.length ? '' : '<div class="hist-empty">Göndermek için önce bir program oluştur.</div>'}`;
  programs.forEach((p) => {
    const satir = document.createElement('div');
    satir.className = 'trak-v2-week-row'; satir.style.gridTemplateColumns = 'minmax(0,1fr) auto';
    satir.innerHTML = `<div><div style="font-size:13px;font-weight:700">${escapeHtml(p.name)}</div><div class="trak-v2-muted">${p.days.length} gün · günde ~${Math.round(p.days.reduce((n, d) => n + calcDayTime(d), 0) / p.days.length)} dk</div></div><button class="feature-action">Gönder</button>`;
    satir.querySelector('button').onclick = () => programPaylas(p);
    ver.appendChild(satir);
  });
  main.appendChild(ver);
}
