/* Uygulamanın her yerinde aynı köpek: seçim, takma ad ve görseller. Gym, Food, Sürü ve ana ekran yalnız buradan okur.
   Sözler burada değil: Gym'inki gym/js/sozler.js, Food'unki food/sozler.js. */
import { GYM_VERI } from './kopru.js';

export const KARAKTERLER = {
  demir: { ad: 'Demir', cins: 'Sosis köpek', tanim: 'Sert, lafı dolandırmaz', selam: 'Laf değil set sayarım.' },
  boncuk: { ad: 'Boncuk', cins: 'Sosis köpek', tanim: 'Tatlı, seni yüreklendirir', selam: 'Ben hep yanındayım, hadi başlayalım!' },
  findik: { ad: 'Sosis', cins: 'Sosis köpek', tanim: 'Obur, yedikçe uzar', selam: 'Kaseye kadar uzarım, şaka yapmıyorum.' },
  pasa: { ad: 'Paşa', cins: 'Pug', tanim: 'Tembel ama lafı hazır', selam: 'Ben ısınmayı kanepede yaptım.' },
  lokum: { ad: 'Lokum', cins: 'Pug', tanim: 'Nazlı, keyfine düşkün', selam: 'Terlemem canım, ışıldarım.' },
  duman: { ad: 'Duman', cins: 'Husky', tanim: 'Drama kralı, her şeyi abartır', selam: 'Bu, tarihin en büyük antrenmanı olacak. AUUU!' },
  yildiz: { ad: 'Yıldız', cins: 'Husky', tanim: 'Sahne onun, başrol sensin', selam: 'Işıklar hazır. Sahneye çıkıyoruz!' },
  kangal: { ad: 'Kangal Abi', cins: 'Kangal', tanim: 'Az konuşur, öz konuşur', selam: 'Gel yeğenim. Acele yok.' },
  sultan: { ad: 'Sultan', cins: 'Kangal', tanim: 'Asil, bir bakışı yeter', selam: 'Dik dur. Gerisi gelir.' },
  biber: { ad: 'Biber', cins: 'Chihuahua', tanim: '2 kilo, özgüveni 200', selam: 'Küçüğüm diye bakma, o halteri ısırırım!' },
  fistik: { ad: 'Fıstık', cins: 'Chihuahua', tanim: 'Küçük boy, büyük hava', selam: 'Boyum kısa, listem uzun.' },
  bulut: { ad: 'Bulut', cins: 'Samoyed', tanim: 'Her şeye sevinir', selam: 'Geldin! Geldin! En sevdiğim insan geldi!' },
  pamuk: { ad: 'Pamuk', cins: 'Samoyed', tanim: 'Süslü, ekipmanı tam', selam: 'Küpeler tamam, suluk tamam. Şimdi spor.' }
};
// Çizimi henüz bitmeyenler seçilemez; başka bir telefondan gelirse yerine Sosis görünür
export const YAKINDA = ['yildiz', 'sultan', 'fistik', 'bulut'];
export const gecerli = (k) => typeof k === 'string' && Object.hasOwn(KARAKTERLER, k) && !YAKINDA.includes(k);
export const POZLAR = ['pazi', 'bas', 'su', 'isaret', 'selam', 'kupa', 'dinlen', 'otur'];

const ANAHTAR = 'gym-food-ben', oku = (a) => { try { return JSON.parse(localStorage.getItem(a)); } catch { return null; } };
// Yedekten ya da elle bozulmuş kayıttan yalnız geçerli olanı alır
export const kimlikTemiz = (x) => ({ ...(gecerli(x?.karakter) ? { karakter: x.karakter } : {}), ...(typeof x?.takma === 'string' && x.takma.trim().length >= 2 ? { takma: x.takma.trim().slice(0, 16) } : {}), ...(x?.soruldu ? { soruldu: 1 } : {}) });
export const kimlik = () => kimlikTemiz(oku(ANAHTAR));
export function kimlikYaz(x) { try { localStorage.setItem(ANAHTAR, JSON.stringify(kimlikTemiz({ ...kimlik(), ...x }))); } catch (e) { console.error(e); } }
const suruBen = () => { const x = oku('gym-food-suru'), u = x?.liste?.find((s) => s.anahtar === x.secili) ?? x?.liste?.[0]; return u?.veri?.uyeler?.find((m) => m.id === u.veri.ben); };
// Seçim yapılmadıysa eski Gym ayarına, o da yoksa sürüdeki köpeğe bakar. Hiçbiri yoksa null
export function karakterim() {
  const k = kimlik().karakter; if (k) return k;
  const g = { sert: 'demir', tatli: 'boncuk' }[oku(GYM_VERI)?.session_state?.__meta_settings?.karakter]; if (g) return g;
  const s = suruBen()?.avatar; return gecerli(s) ? s : null;
}
export const takmaAdim = () => kimlik().takma ?? suruBen()?.takma ?? '';
// Sosis'e Food'da konan ad korunur, ötekiler kendi adını taşır
export const kopekAdi = (profil) => { const k = karakterim(); return k && k !== 'findik' ? KARAKTERLER[k].ad : profil?.ad || 'Sosis'; };

const KOK = new URL('../', import.meta.url).href;
const SOSIS = { pazi: 'k-otur', bas: 'k-kos', su: 'k-su', isaret: 'k-saat', selam: 'k-sevinc', kupa: 'k-madalya', dinlen: 'k-uyku', otur: 'k-yemek' }, ESKI = { otur: 'selam' }; // Demir ve Boncuk'un oturan pozu yok
export function gorsel(k, poz = 'pazi') {
  if (!gecerli(k) || k === 'findik') return `${KOK}food/gorsel/${SOSIS[poz]}.webp`;
  return `${KOK}gym/gorsel/${k}-${k === 'demir' || k === 'boncuk' ? ESKI[poz] ?? poz : poz}.webp`;
}
// Atletin tema rengindeki katmanı. Görseller neon yeşil çizildi, o temada katman gerekmez
export const katman = (k, poz, tema) => (gecerli(k) && k !== 'findik' && ['ember', 'glacier'].includes(tema) ? gorsel(k, poz).replace('.webp', `-${tema}.webp`) : null);
export const durus = (k) => gorsel(k, k === 'boncuk' ? 'selam' : 'pazi');
/* Yeni cinslerin pozları güncellemeyle birlikte inmez, telefon dolmasın diye yalnız seçilen köpeğinki indirilir. Salonda internet yokken de görünsün diye baştan alınır. */
export function gorselleriHazirla(tema) { const k = karakterim(); if (!k || !globalThis.caches || !navigator.onLine) return; setTimeout(() => POZLAR.forEach((p) => [gorsel(k, p), katman(k, p, tema)].forEach((u) => u && fetch(u).catch(() => {}))), 2500); }
