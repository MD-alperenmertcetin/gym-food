// Ana ekran: Gym ve Food'a giriş, ikisinin bugünkü durumu, ortak yedek
import '../ortak/cevrimdisi.js';
import { antrenmanlariEsitle, foodBugun, gunZamani, gymOku, siradakiAntrenman } from '../ortak/kopru.js';
import { yedekAlindi, yedekCoz, yedekGerekli, yedekHazirla, yedekSustur, yedekUygula } from '../ortak/yedek.js';

import { durum, hesapKur } from './hesap.js';
import { suruEsitle, suruHali, uyelik } from '../ortak/suru-baglanti.js';
import { adlar } from '../ortak/suru-hesap.js';

const $ = (s) => document.getElementById(s), tr = (n, k = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: k });
const HAFTA = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const gunMetni = (t) => t.toDateString();

function gymCiz() {
  const { veri, gecmis } = gymOku(), simdi = gunZamani(), sira = siradakiAntrenman(veri), bugunku = gecmis.find((s) => gunMetni(gunZamani(s.created_at)) === gunMetni(simdi));
  const pazartesi = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() - ((simdi.getDay() + 6) % 7)), dolu = Array(7).fill(false);
  gecmis.forEach((s) => { const t = gunZamani(s.created_at); if (t >= pazartesi) dolu[(t.getDay() + 6) % 7] = true; });
  const adet = dolu.filter(Boolean).length, gunAdi = (n) => (n === 1 ? 'Yarın' : `${n} gün sonra`);
  const [baslik, alt] = bugunku ? ['Bugünkü antrenman tamam', bugunku.workout_data.dayLabel]
    : sira?.offset === 0 ? [`Bugün ${sira.day.name}`, `${sira.day.exercises?.length || 0} hareket`]
    : sira ? ['Bugün dinlenme', `${gunAdi(sira.offset)}: ${sira.day.name}`]
    : veri.saved_programs?.length ? ['Antrenmana başla', `${veri.saved_programs.length} programın hazır`] : ['İlk programını oluştur', ''];
  $('gym-baslik').textContent = baslik; const yakilan = foodBugun()?.yakilan; $('gym-alt').textContent = [alt, yakilan && `${tr(yakilan)} kalori yaktın`].filter(Boolean).join(', ');
  $('gym-hafta').replaceChildren(...dolu.map((d, i) => {
    const gun = document.createElement('span'), e = document.createElement('i');
    e.className = `${d ? 'dolu' : ''}${i === (simdi.getDay() + 6) % 7 ? ' bugun' : ''}`; gun.append(e, HAFTA[i]); return gun;
  }));
  $('gym-hafta').setAttribute('aria-label', `Bu hafta ${adet} gün antrenman`);
}
function olcek(ad, sinif, deger, hedef, yazi) {
  const s = document.createElement('span'), i = document.createElement('i'), ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), r = document.createElementNS(ns, 'rect');
  r.setAttribute('width', `${Math.min(100, (deger / hedef) * 100)}%`); r.setAttribute('height', '100%'); r.setAttribute('rx', '4.5'); r.setAttribute('class', sinif); svg.setAttribute('aria-hidden', 'true'); svg.append(r); i.append(svg); s.append(`${ad} ${yazi}`, i);
  return s;
}
function foodCiz() {
  const f = foodBugun(); $('food-olcek').hidden = !f;
  if (!f) { $('food-baslik').textContent = 'Hedefini belirle'; $('food-alt').textContent = 'Birkaç soruda hazır'; return; }
  const kalan = f.hedef - f.kcal;
  $('food-baslik').textContent = kalan >= 0 ? `${tr(kalan)} kalori kaldı` : `${tr(-kalan)} kalori fazla`;
  $('food-alt').textContent = f.kcal ? `Bugün ${tr(f.kcal)} yedin` : 'Bugün henüz öğün yok';
  $('food-olcek').replaceChildren(olcek('Protein', 'protein', f.protein, f.proteinHedef, `${tr(f.protein)}/${tr(f.proteinHedef)} g`), olcek('Karb.', 'karb', f.karb, f.karbHedef, `${tr(f.karb)}/${tr(f.karbHedef)} g`), olcek('Yağ', 'yag', f.yag, f.yagHedef, `${tr(f.yag)}/${tr(f.yagHedef)} g`), olcek('Su', 'su', f.su, f.suHedef, `${tr(f.su / 1000, 1)}/${tr(f.suHedef / 1000, 1)} L`));
}
function hatirlat() { const g = yedekGerekli(); $('hatirlat').hidden = g === null; if (g !== null) $('hatirlat-yazi').textContent = Number.isFinite(g) ? `${g} gündür yedek almadın` : 'Kayıtlarını yedekle'; }
function suruCiz() {
  const s = suruHali(); if (!s) { $('suru-baslik').textContent = uyelik() ? 'Sürün' : 'Sürü kur'; $('suru-alt').textContent = uyelik() ? 'Zincire bak' : 'Arkadaşlarınla zinciri birlikte tut'; return; }
  const l = s.bekleyen.map((u) => (u.id === s.ben ? 'sen' : u.takma)); $('suru-baslik').textContent = `${tr(s.zincir)} günlük zincir`;
  $('suru-alt').textContent = l.length > 2 ? `Bugün ${l.length} kişi bekleniyor` : l.length ? `Bugün beklenen: ${adlar(l)}` : s.tamam.length ? 'Bugün herkes tamam' : 'Bugün ilk sen ol';
}
const ciz = () => { antrenmanlariEsitle(); gymCiz(); foodCiz(); hatirlat(); suruCiz(); };

/* ---------- Yedek ---------- */
const ILK = $('yedek-yazi').textContent; let bekleyen = null;
function adim(yazi, onay) { $('yedek-yazi').textContent = yazi; $('yedek-ilk').hidden = onay; $('yedek-onay').hidden = !onay; }
$('hatirlat-sonra').onclick = () => { yedekSustur(); hatirlat(); };
$('hatirlat-ac').onclick = () => $('yedek-ac').click();
$('yedek-ac').onclick = () => { bekleyen = null; adim(ILK, false); $('dosya-bolum').open = false; durum(); $('yedek').showModal(); };
$('yedek-kapat').onclick = () => $('yedek').close(); $('onay-hayir').onclick = () => adim(ILK, false);
$('yedek-al').onclick = async () => {
  const t = new Date(), iki = (n) => String(n).padStart(2, '0'), dosya = new File([JSON.stringify(yedekHazirla())], `gym-food-yedek-${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}.json`, { type: 'application/json' });
  // Telefonda paylaşım menüsü dosyayı istenen yere koydurur, bilgisayarda indirilir
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya] }); yedekAlindi(); hatirlat(); adim('Yedeğin hazır.', false); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(dosya); a.href = url; a.download = dosya.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  yedekAlindi(); hatirlat(); adim('Yedeğin indirildi. Dosyayı sakla.', false);
};
$('yedek-yukle').onclick = () => $('yedek-dosya').click();
$('yedek-dosya').onchange = async () => {
  const f = $('yedek-dosya').files[0]; $('yedek-dosya').value = ''; if (!f) return;
  try {
    bekleyen = yedekCoz(await f.text());
    const icerik = [bekleyen.gymVar && `${tr(bekleyen.gecmis.length)} antrenman ve ${tr(bekleyen.veri.saved_programs.length)} program`, bekleyen.food && `${tr(bekleyen.food.ogunler.length)} öğün`].filter(Boolean).join(', ');
    if (!icerik) { adim('Bu yedek boş.', false); return; }
    adim(`${new Date(bekleyen.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} yedeği: ${icerik}. Bunlar şu anki kayıtlarının yerine geçecek.`, true);
  } catch (e) { adim(e.message, false); }
};
$('onay-evet').onclick = () => { try { yedekUygula(bekleyen); ciz(); adim('Yedeğin geri yüklendi.', false); } catch (e) { adim(e.message, false); } };

ciz();
window.addEventListener('pageshow', (e) => { if (e.persisted) ciz(); });
window.addEventListener('storage', ciz);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ciz(); });
suruEsitle(suruCiz);
hesapKur(ciz);
