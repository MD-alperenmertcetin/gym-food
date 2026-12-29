// Vücut ölçümleri
import { kaydetSonra } from './depo.js';
import { S } from './durum.js';
import { bugun, foodKilolari, kiloSil, kiloYaz } from '../../ortak/kopru.js';
import { createPageTopNav } from './gezinti.js';
import { cizgiGrafik } from './grafik.js';
import { cpUid, escapeHtml, showAppToast, showConfirmModal } from './ortak.js';

// --- VÜCUT ÖLÇÜMLERİ & KİLO TAKİBİ ---
export function getBodyMetrics() {
  return S.veri.session_state.__meta_body_metrics || [];
}

function saveBodyMetrics(arr) {
  S.veri.session_state.__meta_body_metrics = arr;
  kaydetSonra();
}

/* Kilo Food ile ortaktır: Food'un kullanılmaya başlandığı günden sonra doğru kayıt Food'dakidir.
   Food'da girilen tartımlar burada da görünür (food: true), burada girilen kilo Food'a da yazılır. */
const OLCULER = ['weight', 'bodyFat', 'waist', 'chest', 'arm', 'leg'];
const ortakKilo = (food, m) => food && m.weight != null && m.weight >= 35 && m.weight <= 300 && m.date >= food.bas;
function olcumListesi() {
  const food = foodKilolari(), liste = getBodyMetrics().map(m => (ortakKilo(food, m) ? { ...m, weight: food.kilo[m.date] ?? null } : { ...m }));
  if (food) Object.entries(food.kilo).forEach(([date, weight]) => {
    if (!liste.some(m => m.date === date && m.weight != null)) liste.push({ id: `food-${date}`, date, weight, bodyFat: null, waist: null, chest: null, arm: null, leg: null, note: '', food: true });
  });
  return liste.filter(m => OLCULER.some(k => m[k] != null)).sort((a, b) => (a.date < b.date ? 1 : -1));
}
// Yedekten gelen tartımları Food'a da ekler; Food'da o günün kaydı varsa ona dokunmaz
export function kilolariFoodaTasi() {
  const food = foodKilolari();
  getBodyMetrics().forEach(m => { if (ortakKilo(food, m) && food.kilo[m.date] === undefined) kiloYaz(m.date, m.weight); });
}

const ALAN = { weight: ['Kilo', 'kg'], bodyFat: ['Yağ', '%'], waist: ['Bel', 'cm'], chest: ['Göğüs', 'cm'], arm: ['Kol', 'cm'], leg: ['Bacak', 'cm'] };
const tr = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 }), yaz = (k, n) => (k === 'bodyFat' ? `%${tr(n)}` : `${tr(n)} ${ALAN[k][1]}`);
export function renderBodyMetrics() {
  const main = document.getElementById('main'), l = olcumListesi(), form = document.createElement('section'), son = (k) => l.find(m => m[k] != null)?.[k], b = bugun();
  form.className = 'kas-karti olcum-form';
  const kutu = (k) => `<label>${ALAN[k][0]} (${ALAN[k][1]})<input type="number" inputmode="decimal" min="0" step="0.1" id="bm-${k}" placeholder="${son(k) ? tr(son(k)) : ''}"></label>`;
  form.innerHTML = `${kutu('weight')}<details><summary>Başka ölçü, tarih ya da not</summary><div>${OLCULER.slice(1).map(kutu).join('')}<label>Tarih<input type="date" id="bm-date" value="${b}" max="${b}"></label><label class="genis">Not<input type="text" id="bm-note" maxlength="200"></label></div></details><button type="button" class="bugun-basla" id="bm-save-btn">Kaydet</button>`;
  form.querySelector('#bm-save-btn').onclick = () => {
    const al = (x) => form.querySelector(`#bm-${x}`).value, m = { id: cpUid(), date: al('date') || b, note: al('note').trim(), ...Object.fromEntries(OLCULER.map(k => [k, parseFloat(al(k)) || null])) };
    if (m.date > b) return showAppToast('Bugünü ya da geçmiş bir günü seç.'); if (!OLCULER.some(k => m[k] !== null)) return showAppToast('En az bir ölçü yaz.');
    saveBodyMetrics([...getBodyMetrics(), m]); showAppToast(m.weight !== null && kiloYaz(m.date, m.weight) ? 'Kaydedildi, Food’a da yazıldı.' : 'Kaydedildi.'); renderBodyMetrics();
  };
  main.replaceChildren(createPageTopNav('<b>Kilo ve ölçüler</b>'), form); if (!l.length) return;

  const dolu = OLCULER.filter(k => l.some(m => m[k] != null)), kart = document.createElement('section'); if (!dolu.includes(S.selectedBodyMetricKey)) S.selectedBodyMetricKey = dolu[0];
  const k = S.selectedBodyMetricKey, n = l.filter(m => m[k] != null).reverse().map(m => ({ label: new Date(m.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), uzun: new Date(m.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), val: m[k] })), fark = n.at(-1).val - n[0].val;
  kart.className = 'kas-karti';
  if (dolu.length > 1) { const s = document.createElement('div'); s.className = 'kas-suz'; s.append(...dolu.map(x => { const d = document.createElement('button'); d.type = 'button'; d.textContent = ALAN[x][0]; d.setAttribute('aria-pressed', String(x === k)); d.onclick = () => { S.selectedBodyMetricKey = x; renderBodyMetrics(); }; return d; })); kart.append(s); }
  kart.append(cizgiGrafik(n.slice(-30), ALAN[k][1])); if (n.length > 1) kart.append(Object.assign(document.createElement('p'), { className: 'not', textContent: Math.abs(fark) < .05 ? 'İlk ölçümle aynı.' : `İlk ölçümden bu yana ${tr(Math.abs(fark))} ${ALAN[k][1]} ${fark > 0 ? 'arttı' : 'azaldı'}.` }));
  const liste = document.createElement('div'); liste.className = 'bolum';
  liste.append(...l.slice(0, 60).map(m => {
    const d = document.createElement('details'), ilk = OLCULER.find(x => m[x] != null); d.className = 'acilir satir';
    d.innerHTML = `<summary><span class="sol"><b>${new Date(m.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</b>${m.food ? '<small>Food’da girildi</small>' : ''}</span><span class="sag"><b>${yaz(ilk, m[ilk])}</b></span></summary><div>${OLCULER.filter(x => m[x] != null).length > 1 ? `<p>${OLCULER.filter(x => m[x] != null).map(x => `${ALAN[x][0]} <b>${yaz(x, m[x])}</b>`).join(', ')}</p>` : ''}${m.note ? `<p>${escapeHtml(m.note)}</p>` : ''}<button type="button" class="hist-del">Sil</button></div>`;
    d.querySelector('.hist-del').onclick = () => showConfirmModal(m.weight !== null && foodKilolari()?.kilo[m.date] !== undefined ? 'Bu ölçüm silinsin mi? Kilon Food bölümünden de silinir.' : 'Bu ölçüm silinsin mi?', () => {
      const kalan = getBodyMetrics().filter(x => x.id !== m.id); if (m.weight !== null && !kalan.some(x => x.date === m.date && x.weight !== null)) kiloSil(m.date); saveBodyMetrics(kalan); renderBodyMetrics();
    }, 'Ölçümü Sil'); return d;
  }));
  main.append(kart, liste);
}
