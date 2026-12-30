// Aylık özet: ayın antrenmanı, rekorları ve isteyene makroları tek paylaşım görselinde
import { S } from './durum.js';
import { MUSCLE_LABELS } from './hareket-verisi.js';
import { calismaSeti, exList, rowMetrics } from './istatistik.js';
import { kasSetleri } from './kasmodeli.js';
import { kopekResmi } from './kopek.js';
import { getLocalDateKey, showAppToast } from './ortak.js';
import { W, dosyaYap, kartiPaylas, sigdir, yazilar, yukle, zemin } from './paylasimkarti.js';
import { pencereAc } from './pencere.js';
import * as H from '../../food/hesap.js';
import { foodOku, gunZamani } from '../../ortak/kopru.js';

const tr = (n, k = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: k }), GORULDU = 'gym-food-ay-ozeti';
const ayBasi = (kayma) => { const d = gunZamani(); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() + kayma); return d; };
const seanslar = (kayma) => { const a = ayBasi(kayma), b = ayBasi(kayma + 1); return S.gecmis.filter((r) => { const t = gunZamani(r.created_at); return t >= a && t < b && exList(r).length; }); };
const ayAdi = (d) => d.toLocaleDateString('tr-TR', { month: 'long' });

export function ayVerisi(kayma) {
  const l = seanslar(kayma), bas = ayBasi(kayma), sayi = l.reduce((n, r) => { const m = rowMetrics(r); return { set: n.set + m.sets, ton: n.ton + m.volume / 1000 }; }, { set: 0, ton: 0 }), rekor = new Map(); let rekorSayisi = 0;
  for (const r of l) for (const e of exList(r)) if (e.isPR) { rekorSayisi++; const kg = Math.max(Number(e.weight) || 0, ...(e.setDetails || []).filter((s) => s.type !== 'W').map((s) => Number(s.w) || 0)); if (!(rekor.get(e.name) >= kg)) rekor.set(e.name, kg); }
  const gunler = {}; l.forEach((r) => { const g = getLocalDateKey(gunZamani(r.created_at)); gunler[g] = (gunler[g] || 0) + rowMetrics(r).sets; });
  const kas = Object.entries(kasSetleri(l.flatMap(exList), calismaSeti)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => MUSCLE_LABELS[k]), d = foodOku(); let makro = null;
  if (d) { const son = ayBasi(kayma + 1); son.setDate(0); const hedef = (g) => { const h = d.hedefler.filter((x) => x.gun <= g).at(-1) ?? d.hedefler[0]; return { ...h, ...H.makrolar(h) }; }, o = H.makroOrt(H.makroGunleri({ ogunler: d.ogunler, hedef, bugun: H.gunAnahtari(), bas: getLocalDateKey(bas), bit: getLocalDateKey(son) })); if (o.n >= 3) makro = o; }
  return { bas, ad: ayAdi(bas), yil: bas.getFullYear(), seans: l.length, gun: Object.keys(gunler).length, ...sayi, rekorSayisi, rekorlar: [...rekor].filter(([, kg]) => kg > 0).sort((a, b) => b[1] - a[1]), gunler, kas, makro };
}
async function kart(v, makrolu) {
  const z = await zemin(); if (!z) return null; const { k, c, vurgu } = z, { DAR, YAZI } = yazilar, [kopek, atlet] = await Promise.all(kopekResmi(v.rekorSayisi ? 'kupa' : 'pazi').map(yukle));
  const soluk = '#9aa4b5', acik = '#f3f5f8', etiket = (x, yy, m) => { c.fillStyle = soluk; c.font = YAZI(30); c.fillText(m, x, yy); };
  etiket(70, 104, `${v.yil} aylık özetim`); c.fillStyle = acik; sigdir(c, v.ad.toLocaleUpperCase('tr'), 66, 246, 620, 170, DAR);
  // Ayın takvimi: çalışılan gün ne kadar çok set, o kadar parlak
  const kutu = 66, ara = 12, ilk = (v.bas.getDay() + 6) % 7, gunSayisi = new Date(v.bas.getFullYear(), v.bas.getMonth() + 1, 0).getDate(), enCok = Math.max(1, ...Object.values(v.gunler));
  ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].forEach((h, i) => { c.fillStyle = soluk; c.font = YAZI(24); c.textAlign = 'center'; c.fillText(h, 70 + i * (kutu + ara) + kutu / 2, 330); });
  for (let g = 1; g <= gunSayisi; g++) {
    const s = ilk + g - 1, x = 70 + (s % 7) * (kutu + ara), y = 350 + Math.floor(s / 7) * (kutu + ara), t = new Date(v.bas); t.setDate(g); const set = v.gunler[getLocalDateKey(t)];
    c.globalAlpha = set ? 0.45 + (0.55 * set) / enCok : 1; c.fillStyle = set ? vurgu : '#1b212c'; c.beginPath(); c.roundRect(x, y, kutu, kutu, 18); c.fill(); c.globalAlpha = 1; c.fillStyle = set ? '#0b0d12' : '#5d6778'; c.font = YAZI(26, 700); c.fillText(String(g), x + kutu / 2, y + 43);
  }
  c.textAlign = 'left'; if (kopek) { const o = Math.min(410 / kopek.width, 560 / kopek.height), ke = kopek.width * o, kb = kopek.height * o; for (const r of [kopek, atlet]) if (r) c.drawImage(r, W - 40 - ke, 812 - kb, ke, kb); }
  const sayilar = [['antrenman', tr(v.seans)], ['set', tr(v.set)], v.ton >= 0.1 ? ['ton', tr(v.ton, v.ton < 100 ? 1 : 0)] : ['gün', tr(v.gun)], ['rekor', tr(v.rekorSayisi)]], sutun = (l, yy, boy) => l.forEach(([ad, d], i) => { const en = (W - 140) / l.length, x = 70 + i * en; c.fillStyle = boy > 90 ? vurgu : acik; sigdir(c, d, x, yy, en - 24, boy, DAR); etiket(x, yy + 44, ad); });
  let y = 936; sutun(sayilar, y, 112); y += 130;
  if (makrolu && v.makro) { etiket(70, y, 'Günde ortalama'); y += 76; sutun([['protein', `${tr(v.makro.protein)} g`], ['karbonhidrat', `${tr(v.makro.karb)} g`], ['yağ', `${tr(v.makro.yag)} g`]], y, 72); y += 108; } else y += 40;
  c.fillStyle = acik; const satir = v.rekorlar.length ? `Rekorlar: ${v.rekorlar.slice(0, makrolu && v.makro ? 2 : 3).map(([ad, kg]) => `${ad} ${tr(kg, 2)} kg`).join(', ')}` : v.kas.length ? `En çok çalışan: ${v.kas.join(', ')}` : ''; if (satir) sigdir(c, satir, 70, Math.min(y, 1262), W - 140, 36, (b) => YAZI(b, 700));
  if (!(makrolu && v.makro) && v.rekorlar.length && v.kas.length) etiket(70, y + 56, `En çok çalışan: ${v.kas.join(', ')}`);
  return dosyaYap(k, `${v.ad}-ozeti.png`);
}
const enEski = () => { const t = S.gecmis.at(-1) && gunZamani(S.gecmis.at(-1).created_at), b = ayBasi(0); return t ? (t.getFullYear() - b.getFullYear()) * 12 + t.getMonth() - b.getMonth() : 0; };
export function aylikOzet(kayma = 0) {
  const { d, govde } = pencereAc('Aylık özet', 'aylik'), ust = document.createElement('div'), resim = document.createElement('img'), not = document.createElement('p'), secim = document.createElement('label'), kutu = document.createElement('input'), paylas = document.createElement('button'); let url = null, sira = 0, makrolu = true;
  const ok = (metin, ad, n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = metin; b.setAttribute('aria-label', ad); b.onclick = () => { kayma += n; ciz(); }; return b; }, geri = ok('‹', 'Önceki ay', -1), ileri = ok('›', 'Sonraki ay', 1), baslik = document.createElement('b');
  ust.className = 'ay-sec'; ust.append(geri, baslik, ileri); not.className = 'not'; secim.className = 'kalici'; kutu.type = 'checkbox'; kutu.checked = true; kutu.onchange = () => { makrolu = kutu.checked; ciz(); }; secim.append(kutu, 'Makrolarım da görünsün'); paylas.type = 'button'; paylas.className = 'bugun-basla'; paylas.textContent = 'Paylaş';
  async function ciz() {
    const no = ++sira, v = ayVerisi(kayma); if (kayma < 0) { try { localStorage.setItem(GORULDU, getLocalDateKey(v.bas)); } catch { /* yalnız hatırlatma */ } }
    baslik.textContent = `${v.ad} ${v.yil}`; geri.disabled = kayma <= enEski(); ileri.disabled = kayma >= 0; secim.hidden = !v.makro; paylas.disabled = true; paylas.hidden = resim.hidden = !v.seans; not.textContent = v.seans ? 'Kilon, ne yediğin ve harcaman görselde yer almaz.' : 'Bu ay henüz antrenman yok.'; if (!v.seans) return;
    const f = await kart(v, makrolu); if (no !== sira || !d.isConnected) return; if (!f) { resim.hidden = paylas.hidden = true; not.textContent = 'Görsel hazırlanamadı.'; return; }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); resim.src = url; resim.alt = `${v.ad} özeti: ${v.seans} antrenman, ${v.set} set, ${v.rekorSayisi} rekor`; paylas.disabled = false; paylas.onclick = async () => { if (await kartiPaylas(f) === 'indirildi') showAppToast('Görsel indirildi.'); };
  }
  d.addEventListener('close', () => { if (url) URL.revokeObjectURL(url); }); govde.append(ust, resim, secim, not, paylas); ciz();
}
// Yeni ayın ilk haftasında, geçen ayın özetine bakılmadıysa o ayın adı
export function yeniOzet() { if (gunZamani().getDate() > 7 || seanslar(-1).length < 4) return null; const a = ayBasi(-1); return localStorage.getItem(GORULDU) === getLocalDateKey(a) ? null : ayAdi(a); }
