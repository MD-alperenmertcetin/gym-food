/* Sürünün hesapları: günlerin özeti, ortak zincir ve kapışma. Ekrana ve ağa dokunmaz, testleri testler/suru.test.mjs'te.
   Zincir kuralı: gün, antrenman ya da egzersiz yapan veya en az iki öğün yazan için sayılır. Bütün sürünün haftada
   ORTAK 2 hakkı vardır; kaçıran her kişi birini harcar. Hak bitince kaçıran olursa zincir herkes için sıfırlanır.
   Haklar pazartesi yenilenir. Üye, katıldığı günden sorumlu değildir, ertesi gün başlar. */
import * as H from '../food/hesap.js';
export const HAK = 2, GERI = 14;
const ust = (n, en) => Math.max(0, Math.min(en, Math.round(Number(n) || 0)));

// Son iki haftanın gönderilecek özeti. Kilo, öğün adı, kalori ve harcama bilerek yoktur.
// rekorAdi: kişi izin verdiyse son iki günün rekorlarında hareketin adı ve kilosu da gider
export function gunOzetleri({ food, gecmis, bugun, geri = GERI, rekorAdi = false }) {
  const gunler = Array.from({ length: geri }, (_, i) => H.gunKaydir(bugun, i - geri + 1)), seans = {}, ogun = {}, egz = {};
  for (const s of gecmis || []) (seans[H.gunAnahtari(new Date(s.created_at))] ??= []).push(s.workout_data);
  for (const o of food?.ogunler || []) (ogun[o.gun] ??= []).push(o);
  for (const e of food?.egzersiz || []) (egz[e.gun] ??= []).push(e);
  return gunler.map((gun) => {
    const w = seans[gun] || [], l = ogun[gun] || [], e = egz[gun] || [], hareket = w.flatMap((x) => x.exercises || []), h = food ? food.hedefler.filter((x) => x.gun <= gun).at(-1) ?? food.hedefler[0] : null;
    return { gun, antrenman: ust(w.length, 6), egzersiz: ust(e.filter((x) => !String(x.id).startsWith('gym-')).length, 10), // Gym'den köprüyle gelen seans iki kez sayılmasın
      setler: ust(hareket.reduce((n, x) => n + (x.setDetails?.length ? x.setDetails.filter((s) => s.type !== 'W').length : Number(x.sets) || 0), 0), 150), hacim: ust(w.reduce((n, x) => n + (Number(x.totalVolume) || 0), 0), 150000), rekor: ust(hareket.filter((x) => x.isPR).length, 60),
      ogun: ust(l.length, 30), tam: Boolean(h && l.length && H.gunDurumu(l, h.kcal, e.reduce((n, x) => n + x.kcal, 0)).tam), protein: Boolean(h && l.length && l.reduce((n, x) => n + (x.protein || 0), 0) >= h.protein * 0.95), ...(rekorAdi && gun >= H.gunKaydir(bugun, -1) && hareket.some((x) => x.isPR) ? { rekorlar: hareket.filter((x) => x.isPR).slice(0, 5).map((x) => ({ ad: String(x.name).slice(0, 40), kg: Math.round((Number(x.weight) || 0) * 100) / 100 })) } : {}) };
  });
}
export const sayilirMi = (g) => g.antrenman > 0 || g.egzersiz > 0 || g.ogun >= 2;

/* Bu telefonun söz hakkı olan günler: kaydı olanlar ve daha önce gönderip sonradan sildikleri. Kaydı hiç olmayan gün
   "boş" diye gönderilmez; yoksa yeni telefon ya da eski yedek sunucudaki günleri siler, herkesin zincirini kırardı. */
export const doluMu = (g) => Boolean(g.antrenman || g.egzersiz || g.ogun);
export const bildigim = (gunler, gonderilen = []) => gunler.filter((g) => doluMu(g) || gonderilen.includes(g.gun));

// Kendi telefonumdaki son durum sunucudan gelenin önüne geçer; internet yokken de doğru görünür
export function kendiniKoy(veri, benim) {
  return { ...veri, uyeler: veri.uyeler.map((u) => {
    if (u.id !== veri.ben) return u; const yeni = benim.filter((g) => g.gun >= u.katildi), gun = new Set(yeni.map((g) => g.gun));
    return { ...u, sayilan: [...u.sayilan.filter((g) => !gun.has(g)), ...yeni.filter(sayilirMi).map((g) => g.gun)].sort(), gunler: [...u.gunler.filter((g) => !gun.has(g.gun)), ...yeni.filter(doluMu)] };
  }) };
}

export function zincirHesapla(uyeler, bugun) {
  const l = uyeler.map((u) => ({ ...u, s: new Set(u.sayilan) })), gunler = []; let zincir = 0, enUzun = 0, kalan = HAK, hafta = '', kirik = null;
  for (let g = uyeler.map((u) => u.katildi).sort()[0]; g <= bugun; g = H.gunKaydir(g, 1)) {
    if (H.haftaBasi(g) !== hafta) { hafta = H.haftaBasi(g); kalan = HAK; }
    const zorunlu = l.filter((u) => u.katildi < g), sayan = l.filter((u) => u.s.has(g)), eksik = zorunlu.filter((u) => !u.s.has(g)); let durum;
    if (g === bugun) { durum = sayan.length && !eksik.length ? 'tam' : 'bekliyor'; if (durum === 'tam') zincir++; }
    else if (!zorunlu.length && !sayan.length) durum = 'bos';
    else if (eksik.length <= kalan) { kalan -= eksik.length; zincir++; durum = eksik.length ? 'hak' : 'tam'; }
    else { durum = 'kirik'; kalan = 0; zincir = 0; kirik = { gun: g, kim: eksik }; }
    enUzun = Math.max(enUzun, zincir); gunler.push({ gun: g, durum, eksik });
  }
  const son = gunler.at(-1), bas = H.haftaBasi(bugun);
  return { zincir, enUzun, kalan, kirik, bekleyen: son?.eksik ?? [], tamam: l.filter((u) => u.s.has(bugun)), hafta: Array.from({ length: 7 }, (_, i) => { const g = H.gunKaydir(bas, i); return gunler.find((x) => x.gun === g) ?? { gun: g, durum: g > bugun ? 'gelecek' : 'bos', eksik: [] }; }) };
}

/* ---------- Kapışma ---------- */
export const OLCU = {
  hacim: { bolum: 'gym', ad: 'Kaldırılan', deger: (g) => g.hacim / 1000, birim: 'ton', basamak: 1 },
  setler: { bolum: 'gym', ad: 'Set', deger: (g) => g.setler, birim: 'set' },
  antrenman: { bolum: 'gym', ad: 'Antrenman', deger: (g) => g.antrenman + g.egzersiz, birim: 'antrenman' },
  rekor: { bolum: 'gym', ad: 'Rekor', deger: (g) => g.rekor, birim: 'rekor' },
  tam: { bolum: 'food', ad: 'Hedefi tuttu', deger: (g) => (g.tam ? 1 : 0), birim: 'gün' },
  protein: { bolum: 'food', ad: 'Protein', deger: (g) => (g.protein ? 1 : 0), birim: 'gün' },
  yazilan: { bolum: 'food', ad: 'Yazdığı gün', deger: (g) => (g.ogun >= 2 ? 1 : 0), birim: 'gün' },
};
// Eşitler aynı sırayı paylaşır; sıfırı olan sıralanır ama birinci sayılmaz
export function siralama(uyeler, olcu, bas) {
  const bit = H.gunKaydir(bas, 6), l = uyeler.map((u) => ({ u, n: u.gunler.filter((g) => g.gun >= bas && g.gun <= bit).reduce((t, g) => t + OLCU[olcu].deger(g), 0) })).sort((a, b) => b.n - a.n || a.u.id - b.u.id);
  return l.map((x) => ({ ...x, sira: l.findIndex((y) => y.n === x.n) + 1, birinci: x.n > 0 && x.n === l[0].n }));
}
/* ---------- Haftanın ortak görevi ---------- her hafta sırayla değişir, herkes için aynıdır */
const GOREV = [{ olcu: 'setler', kisi: 45, ad: (n) => `Sürüce ${n} set` }, { olcu: 'yazilan', kisi: 5, ad: (n) => `Toplam ${n} gün öğün yazın` }, { olcu: 'antrenman', kisi: 3, ad: (n) => `Sürüce ${n} antrenman` }, { olcu: 'protein', kisi: 4, ad: (n) => `Proteini toplam ${n} gün tamamlayın` }];
export function gorev(uyeler, bas, ben) { // hafta ortasında katılan, kalan günü kadar pay alır
  const g = GOREV[(H.gunNo(bas) / 7 | 0) % GOREV.length], bit = H.gunKaydir(bas, 6), hedef = Math.max(1, Math.round(uyeler.reduce((n, u) => n + (g.kisi * Math.min(7, Math.max(0, H.gunNo(bit) - H.gunNo(u.katildi)))) / 7, 0)));
  const l = siralama(uyeler, g.olcu, bas), yapilan = l.reduce((n, x) => n + x.n, 0); return { ad: g.ad(hedef), hedef, yapilan, bitti: yapilan >= hedef, payim: l.find((x) => x.u.id === ben)?.n ?? 0, birim: OLCU[g.olcu].birim };
}
export function gecenGorevler(uyeler, bugun, n = 4) { const ilk = uyeler.map((u) => u.katildi).sort()[0], bas = H.haftaBasi(bugun); return Array.from({ length: n }, (_, i) => H.gunKaydir(bas, (i - n) * 7)).filter((b) => H.gunKaydir(b, 6) > ilk).map((b) => ({ bas: b, bitti: gorev(uyeler.filter((u) => u.katildi < H.gunKaydir(b, 6)), b).bitti })); }

/* ---------- Akış ---------- */
export function akisMetni(o, uyeler) {
  const ad = (id) => uyeler.find((u) => u.id === id)?.takma ?? 'Biri', s = (n, b) => n.toLocaleString('tr-TR', { maximumFractionDigits: b }), v = o.veri ?? {};
  if (o.tur === 'mesaj') return o.metin; if (o.tur === 'egzersiz') return 'egzersiz yaptı 🏃'; if (o.tur === 'katildi') return 'sürüye katıldı 👋'; if (o.tur === 'durt') return `${ad(v.kime)} dürtüldü 🐾`;
  if (o.tur === 'zincir') return `Bugün herkes tamam. Zincir ${v.zincir} gün! 🔥`; if (o.tur === 'hak') return `${adlar((v.kim ?? []).map(ad))} bir gün kaçırdı. ${v.kalan ? `Ortak ${v.kalan} hak kaldı.` : 'Bu hafta hak kalmadı.'}`; if (o.tur === 'kirildi') return `${adlar((v.kim ?? []).map(ad))} kaçırdı ve zincir kırıldı. Yenisi başladı, hep birlikte!`;
  const p = [v.setler && `${v.setler} set`, v.hacim >= 100 && `${s(v.hacim / 1000, 1)} ton`].filter(Boolean).join(', '), r = v.rekorlar?.length ? v.rekorlar.map((x) => `${x.ad}${x.kg ? ` ${s(x.kg, 2)} kg` : ''}`).join(', ') : v.rekor ? `${v.rekor} rekor` : '';
  return `antrenmanını bitirdi${p ? `: ${p}` : ''}${r ? ` 🏆 ${r}` : ''}`;
}
export const adlar = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ve ${l.at(-1)}` : l[0] || '');

// Ana ekran, Gym ve Food'daki kısa haber. Birden çok sürü varsa hepsini bir satıra toplar
export function ozetle(l) {
  if (!l.length) return null; if (l.length === 1) {
    const [s] = l, kim = s.bekleyen.map((u) => (u.id === s.ben ? 'sen' : u.takma));
    return { baslik: `${s.zincir} günlük zincir`, alt: kim.length > 2 ? `Bugün ${kim.length} kişi bekleniyor` : kim.length ? `Bugün beklenen: ${adlar(kim)}` : s.tamam.length ? 'Bugün herkes tamam' : 'Bugün ilk sen ol', kart: `${s.benTamam ? 'Sen bugün tamamsın' : 'Sürü bugün seni bekliyor'}, ${s.kalan ? `ortak ${s.kalan} hak var` : 'hak kalmadı'}` };
  }
  const beni = l.filter((s) => !s.benTamam).map((s) => s.ad), eksik = l.filter((s) => s.bekleyen.length).map((s) => s.ad), kisa = (a) => (a.length === l.length ? 'hepsi' : adlar(a));
  const alt = beni.length ? `Bugün seni bekleyen: ${kisa(beni)}` : eksik.length ? `Sen tamamsın, eksiği olan: ${kisa(eksik)}` : 'Bugün bütün sürüler tamam';
  return { baslik: `${l.length} sürü: ${adlar(l.map((s) => String(s.zincir)))} gün`, alt, kart: alt };
}
