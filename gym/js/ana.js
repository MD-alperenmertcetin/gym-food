// Bugün: tek soru, "şimdi ne yapacağım?"
import { calcDayTime, parseSetsTotal } from './antrenman.js';
import { aylikOzet, yeniOzet } from './aylik.js';
import { S } from './durum.js';
import { sayfayaGit } from './gezinti.js';
import { hafifBasla, hafifBitir, hafifKalan, hafifNeden, hafifSonra } from './hafif.js';
import { getCoachPreferences, getDashboardStats, getScheduledWorkout, tarihOku } from './istatistik.js';
import { kasModeli, kasSetleri, oranla } from './kasmodeli.js';
import { anaKopek, hafifKopegi, yorgunMu, yorgunYaz } from './kopek.js';
import { kurulumKarti } from './kurulum.js';
import { openWorkoutMode } from './odak.js';
import { getProgramList } from './olusturucu.js';
import { escapeHtml, getLocalDateKey } from './ortak.js';
import { foodBugun, gunZamani } from '../../ortak/kopru.js';
import { suruHalleri } from '../../ortak/suru-baglanti.js';
import { ozetle } from '../../ortak/suru-hesap.js';

const HAFTA = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const gunAdi = (d, i) => d.name || d.title || d.shortLabel || `Gün ${i + 1}`;
let secilen = null; // kullanıcı başka bir gün seçtiyse "program::gün"

const butunGunler = () => getProgramList().flatMap(program => (program.days || []).map((day, i) => ({ program, day, ad: gunAdi(day, i), anahtar: `${program.id}::${day.id}` }))).filter(g => g.day.exercises?.length);
/* Takvimde bugün varsa o gün. Yoksa sıradaki: en son yapılan günün programdaki bir sonrası. */
function onerilenGun(gunler) {
  const plan = getScheduledWorkout();
  if (plan?.offset === 0) return gunler.find(g => g.day.id === plan.day.id && g.program.id === plan.program.id) || null;
  for (const r of S.gecmis.slice(0, 30)) {
    const i = gunler.findIndex(g => g.ad === r.workout_data.dayLabel);
    if (i < 0) continue;
    const ayni = gunler.filter(g => g.program.id === gunler[i].program.id);
    return ayni[(ayni.indexOf(gunler[i]) + 1) % ayni.length];
  }
  return gunler[0] || null;
}
function neZaman(tarih) {
  const gun = Math.round((gunZamani().setHours(0, 0, 0, 0) - gunZamani(tarih).setHours(0, 0, 0, 0)) / 86400000);
  return gun <= 0 ? 'bugün' : gun === 1 ? 'dün' : gun < 7 ? `${gun} gün önce` : gunZamani(tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

function antrenmanKarti(gunler) {
  const g = gunler.find(x => x.anahtar === secilen) || onerilenGun(gunler), kart = document.createElement('section'), plan = getScheduledWorkout();
  kart.className = 'bugun-kart';
  if (!g) return kurulumKarti(() => renderHomeMenu());
  const yapildi = S.gecmis[0] && getLocalDateKey(gunZamani(S.gecmis[0].created_at)) === getLocalDateKey(), planli = plan?.offset === 0 && plan.day.id === g.day.id, l = g.day.exercises;
  kart.innerHTML = `
    <small>${hafifKalan() ? 'Hafif hafta' : planli ? 'Bugünün planı' : yapildi ? 'Bir sonraki' : 'Sıradaki'} · ${escapeHtml(g.program.name)}</small>
    <h2>${escapeHtml(g.ad)}</h2>
    <p>${l.length} hareket, ${hafifKalan() ? 'az set, düşük kilo' : `yaklaşık ${calcDayTime(g.day)} dakika`}</p>
    <div class="gun-ozeti"><ol>${l.slice(0, 6).map(e => `<li>${escapeHtml(e.name)}</li>`).join('')}${l.length > 6 ? `<li class="fazla">ve ${l.length - 6} hareket daha</li>` : ''}</ol></div>
    <button type="button" class="${yapildi ? 'bugun-ikinci' : 'bugun-basla'}" id="bugun-basla">${yapildi ? 'Yine de başla' : 'Başla'}</button>`;
  const kas = kasSetleri(l, ex => parseSetsTotal(ex.sr || ex.sets)); if (Object.keys(kas).length) kart.querySelector('.gun-ozeti').append(kasModeli(oranla(kas), { kucuk: true }));
  kart.querySelector('#bugun-basla').onclick = () => { secilen = null; openWorkoutMode(g.day); };
  if (!yapildi && !hafifKalan()) {
    const b = document.createElement('button'), y = yorgunMu(); b.type = 'button'; b.className = 'yorgun'; b.textContent = y ? 'Hafif gün seçili, vazgeç' : 'Bugün yorgunum, hafif geçelim'; b.onclick = () => { yorgunYaz(!y); renderHomeMenu(); }; kart.appendChild(b);
  }
  if (gunler.length > 1) {
    const sec = document.createElement('label'), coklu = new Set(gunler.map(x => x.program.id)).size > 1;
    sec.className = 'bugun-sec';
    sec.innerHTML = `Başka gün <select aria-label="Başka bir gün seç">${gunler.map(x => `<option value="${escapeHtml(x.anahtar)}" ${x === g ? 'selected' : ''}>${escapeHtml(coklu ? `${x.ad} · ${x.program.name}` : x.ad)}</option>`).join('')}</select>`;
    sec.querySelector('select').onchange = (e) => { secilen = e.target.value; renderHomeMenu(); };
    kart.appendChild(sec);
  }
  return kart;
}
// Haftalarca yüklenince önerilir; başlatılırsa yedi gün sürer
function hafifKarti(neden) {
  const kalan = hafifKalan(); if (!neden && !kalan) return null;
  const k = document.createElement('section'), dugme = (ad, sinif, is) => { const b = document.createElement('button'); b.type = 'button'; b.className = sinif; b.textContent = ad; b.onclick = () => { is(); renderHomeMenu(); }; return b; }; k.className = 'bugun-kart hafif-kart';
  if (kalan) { k.innerHTML = `<h3>Hafif hafta, ${kalan === 1 ? 'son gün' : `${kalan} gün kaldı`}</h3><p>Setler azaldı, kilolar yaklaşık yüzde 10 düştü. Bitince eski kilolarına dönersin.</p>`; k.append(dugme('Hafif haftayı bitir', 'yorgun', hafifBitir)); return k; }
  k.innerHTML = '<h3>Hafif hafta zamanı olabilir</h3><p>Yedi gün aynı günlerde gelirsin; setler azalır, kilolar yaklaşık yüzde 10 düşer. Programın değişmez.</p>';
  k.append(dugme('Bu haftayı hafif geç', 'bugun-basla', hafifBasla), dugme('Şimdi değil', 'yorgun', hafifSonra));
  k.insertAdjacentHTML('beforeend', '<details><summary>Neden?</summary><p>Hafif hafta kası fazladan büyütmez, birikmiş yorgunluğu atmak içindir. Sporcular ortalama 5-6 haftada bir yapıyor (<a href="https://doi.org/10.1186/s40798-024-00691-y" target="_blank" rel="noopener noreferrer">Rogerson 2024</a>). Bir haftayı tümden bırakmak gücü biraz geriletmiş (<a href="https://doi.org/10.7717/peerj.16777" target="_blank" rel="noopener noreferrer">Coleman 2024</a>), az setle sürdürmek geriletmemiş (<a href="https://doi.org/10.1038/s41598-026-40612-5" target="_blank" rel="noopener noreferrer">Pancar 2026</a>). Ağrın varsa bunu beklemeden dinlen.</p></details>');
  return k;
}
function ozetKarti() { // yeni ayın ilk haftasında
  const ay = yeniOzet(); if (!ay) return null; const b = document.createElement('button'); b.type = 'button'; b.className = 'kardiyo-kart'; b.innerHTML = `<span><b>${ay} özetin hazır</b><small>Bak ve arkadaşlarına gönder</small></span><i aria-hidden="true">›</i>`; b.onclick = () => { aylikOzet(-1); b.remove(); }; return b;
}
function haftaKarti() {
  const s = getDashboardStats(), hedef = getCoachPreferences().trainingDays, gun = s.weekDaysActive.filter(Boolean).length, son = S.gecmis[0], kart = document.createElement('section');
  kart.className = 'bugun-hafta';
  kart.innerHTML = `
    <div class="ust"><b>Bu hafta ${gun}/${hedef} gün</b>${s.streakWeeks > 1 ? `<span>${s.streakWeeks} haftadır aralıksız</span>` : ''}</div>
    <div class="gunler" role="img" aria-label="Bu hafta ${gun} gün antrenman">${HAFTA.map((h, i) => `<span class="${s.weekDaysActive[i] ? 'dolu' : ''}${i === s.todayIdx ? ' simdi' : ''}"><i></i>${h}</span>`).join('')}</div>
    ${son ? `<button type="button" data-git="2">Son antrenman: <b>${escapeHtml(son.workout_data.dayLabel || 'Antrenman')}</b>, ${neZaman(tarihOku(son.created_at))}</button>` : ''}`;
  return kart;
}

// Koşu, yüzme, boks gibi ağırlık dışı sporlar Food'un egzersiz listesinde tutulur; yakılan kalori ikisinin toplamıdır
function kardiyoKarti() {
  const f = foodBugun(), a = document.createElement('a'); a.className = 'kardiyo-kart'; a.href = '../food/#egzersiz';
  a.innerHTML = `<span><b>${f?.yakilan ? `Bugün ${f.yakilan.toLocaleString('tr-TR')} kalori yaktın` : 'Kardiyo ve diğerleri'}</b><small>${f ? 'Koşu, yüzme, boks, fonksiyonel ekle' : 'Food’u kur, yaktığın kaloriyi hesaplayayım'}</small></span><i aria-hidden="true">+</i>`;
  return a;
}

function suruKarti() { // yalnız sürüsü olana
  const o = ozetle(suruHalleri()); if (!o) return null; const a = document.createElement('a'); a.className = 'kardiyo-kart'; a.href = '../suru/';
  a.innerHTML = `<span><b>${escapeHtml(o.baslik)}</b><small>${escapeHtml(o.kart)}</small></span><i aria-hidden="true">›</i>`; return a;
}

export function renderHomeMenu() {
  const main = document.getElementById('main'), sayfa = document.createElement('div'), gunler = butunGunler(), neden = hafifNeden(), kopek = (neden && hafifKopegi(neden)) || anaKopek(renderHomeMenu, onerilenGun(gunler)?.ad);
  sayfa.className = 'bugun';
  sayfa.append(...[kopek, hafifKarti(neden), antrenmanKarti(gunler), ozetKarti(), kardiyoKarti(), suruKarti(), haftaKarti()].filter(Boolean));
  sayfa.addEventListener('click', (e) => { const b = e.target.closest('[data-git]'); if (!b) return; if (b.dataset.git === '2') S.historySubTab = 'gecmis'; sayfayaGit(Number(b.dataset.git)); });
  main.replaceChildren(sayfa);
}
