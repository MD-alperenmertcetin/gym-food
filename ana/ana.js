// Ana ekran: Gym ve Food'a giriş, ikisinin bugünkü durumu, ortak yedek
import '../ortak/cevrimdisi.js';
import { antrenmanlariEsitle, foodBugun, gunZamani, gymOku, siradakiAntrenman } from '../ortak/kopru.js';
import { yedekAlindi, yedekCoz, yedekGerekli, yedekHazirla, yedekSustur, yedekUygula } from '../ortak/yedek.js';

import { durum, girisEkrani, hesapKur, kayitEkrani } from './hesap.js';
import { karsilaAc } from './karsila.js';
import { gorsel, gorselleriHazirla, karakterim, kimlik, kimlikYaz } from '../ortak/karakter.js';
import { hesap, telefonDolu } from '../ortak/hesap.js';
import { suruEsitle, suruHalleri, uyelikler } from '../ortak/suru-baglanti.js';
import { ozetle } from '../ortak/suru-hesap.js';
import { bildirimEsitle } from '../ortak/bildirim.js';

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
  const l = suruHalleri(), yeni = l.reduce((n, s) => n + s.yeni, 0), o = ozetle(l), uye = uyelikler().length > 0; $('suru-baslik').textContent = o?.baslik ?? (uye ? 'Sürün' : 'Sürü kur'); $('suru-alt').textContent = o?.alt ?? (uye ? 'Zincire bak' : 'Arkadaşlarınla zinciri birlikte tut');
  $('suru-yeni').hidden = !yeni; $('suru-yeni').textContent = yeni > 9 ? '9+' : yeni; $('suru-yeni').setAttribute('aria-label', `${yeni} yeni haber`);
}
function kopekCiz() {
  const k = karakterim(); $('gym-resim').src = k ? gorsel(k, 'pazi') : 'food/gorsel/i-halter.webp'; $('gym-resim').classList.toggle('kopekli', Boolean(k)); $('food-resim').src = gorsel(k, 'otur'); $('food-resim').classList.toggle('kopekli', Boolean(k) && k !== 'findik');
  $('yeni-kopek').hidden = Boolean(kimlik().karakter || kimlik().soruldu) || !telefonDolu();
}
const ciz = () => { antrenmanlariEsitle(); gymCiz(); foodCiz(); hatirlat(); suruCiz(); kopekCiz(); };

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
/* ---------- Köpek, takma ad ve ilk açılış ---------- */
const hesapPenceresi = (ekran) => { $('dosya-bolum').open = false; ekran(); if (!$('yedek').open) $('yedek').showModal(); };
const degisti = () => { ciz(); suruEsitle(suruCiz); gorselleriHazirla(); }, kopekSec = (sonra) => karsilaAc({ duzenle: true, degisti, sonra });
$('yeni-kopek').querySelector('.ac').onclick = () => kopekSec(); $('yeni-kopek').querySelector('.sonra').onclick = () => { kimlikYaz({ soruldu: 1 }); kopekCiz(); };
if (location.hash === '#kopek') { history.replaceState(null, '', location.pathname); kopekSec(); }
else if (!kimlik().karakter && !hesap() && !telefonDolu() && !uyelikler().length) karsilaAc({ degisti, kayit: () => hesapPenceresi(kayitEkrani), giris: () => hesapPenceresi(girisEkrani) });

suruEsitle(() => { suruCiz(); bildirimEsitle(); });
hesapKur(ciz, kopekSec); gorselleriHazirla();
