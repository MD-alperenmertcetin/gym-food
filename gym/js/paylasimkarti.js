// Antrenman sonu paylaşım görseli: kas modeli, köpek ve günün sayıları, seçili tema renginde (1080×1350)
import { calismaSeti } from './istatistik.js';
import { kasAdlari, kasSetleri, kasSvg, oranla } from './kasmodeli.js';
import { kopekResmi } from './kopek.js';
import { gunZamani } from '../../ortak/kopru.js';

export const W = 1080, H = 1350;
export const yukle = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function svgResmi(svg) { const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); try { return await yukle(u); } finally { URL.revokeObjectURL(u); } }
export function sigdir(c, metin, x, y, en, boy, yazi) { // sığmayan yazı küçülür
  let b = boy; do { c.font = yazi(b); b -= 2; } while (c.measureText(metin).width > en && b > 18); c.fillText(metin, x, y);
}
const DAR = (b) => `800 ${b}px "Barlow Condensed", sans-serif`, YAZI = (b, k2 = 600) => `${k2} ${b}px Inter, sans-serif`;
export const yazilar = { DAR, YAZI };
// Boş kart: her zaman koyu, açık temada da aynı görünür; altta tema renginde çizgi
export async function zemin() {
  const vurgu = getComputedStyle(document.body).getPropertyValue('--accent').trim(), k = document.createElement('canvas'), c = k.getContext('2d'); k.width = W; k.height = H; if (!c) return null;
  await Promise.all([DAR(100), YAZI(30)].map(f => document.fonts.load(f, 'Ağırlık İŞ').catch(() => {})));
  c.fillStyle = '#0b0d12'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(W * .3, 620, 40, W * .3, 620, 760); g.addColorStop(0, `${vurgu}2e`); g.addColorStop(1, `${vurgu}00`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = vurgu; c.fillRect(70, 1286, W - 140, 6); return { k, c, vurgu };
}
export const dosyaYap = (k, ad) => new Promise(ok => k.toBlob(b => ok(b && new File([b], ad, { type: 'image/png' })), 'image/png'));
export async function paylasimKarti(entry, sayilar, rekorlar, an) {
  const z = await zemin(); if (!z) return null; const { k, c, vurgu } = z;
  c.fillStyle = '#9aa4b5'; c.font = YAZI(32); c.fillText(gunZamani(an).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), 70, 104);
  c.fillStyle = '#f3f5f8'; sigdir(c, (entry.dayLabel || 'Antrenman').toLocaleUpperCase('tr'), 66, 236, W - 136, 150, DAR);
  const kas = kasSetleri(entry.exercises, calismaSeti), [on, arka] = await Promise.all(kasSvg(oranla(kas), { vurgu, govde: '#222834', bos: '#333b4a', cizgi: '#0b0d12' }).map(svgResmi)), [kopek, atlet] = await Promise.all(kopekResmi(rekorlar.length ? 'kupa' : 'pazi').map(yukle));
  const boy = 600, en = boy * 176 / 392, ara = kopek ? 10 : 90, sol = kopek ? 60 : (W - 2 * en - ara) / 2; if (on) c.drawImage(on, sol, 300, en, boy); if (arka) c.drawImage(arka, sol + en + ara, 300, en, boy);
  if (kopek) { const kb = 520, ke = Math.min(400, kb * kopek.width / kopek.height), kb2 = ke * kopek.height / kopek.width; for (const r of [kopek, atlet]) if (r) c.drawImage(r, W - 50 - ke, 900 - kb2, ke, kb2); }
  c.fillStyle = '#9aa4b5'; if (Object.keys(kas).length) sigdir(c, kasAdlari(kas, 4), 70, 960, W - 140, 34, YAZI);
  sayilar.forEach(([ad, deger], i) => { const x = 70 + i * ((W - 140) / sayilar.length); c.fillStyle = vurgu; sigdir(c, deger, x, 1096, (W - 140) / sayilar.length - 24, 104, DAR); c.fillStyle = '#c4ccd9'; c.font = YAZI(30); c.fillText(ad, x, 1142); });
  c.fillStyle = '#f3f5f8'; sigdir(c, rekorlar.length ? `Yeni rekor: ${rekorlar.slice(0, 2).join(', ')}` : entry.exercises.slice(0, 4).map(e => e.name).join(', '), 70, 1238, W - 140, 38, (b) => YAZI(b, 700));
  return dosyaYap(k, 'antrenman.png');
}
export async function kartiPaylas(dosya) {
  if (navigator.canShare?.({ files: [dosya] })) { try { await navigator.share({ files: [dosya] }); return 'paylasildi'; } catch (e) { if (e.name === 'AbortError') return 'vazgecildi'; } }
  const a = document.createElement('a'), u = URL.createObjectURL(dosya); a.href = u; a.download = dosya.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500); return 'indirildi';
}
