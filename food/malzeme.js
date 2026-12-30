/* Malzemeler ve "2 yumurta 200 gram yulaf" gibi bir yazıyı okuyan kısım. Ekrana dokunmaz, testleri testler/malzeme.test.mjs'te.
   Değerler 100 gram için [kalori, protein, karbonhidrat, yağ]; kaynak ABD Tarım Bakanlığı FoodData Central (kamu malı).
   Ölçüler yaklaşık gramdır: a adet, d dilim, y yemek kaşığı, t tatlı kaşığı, c çay kaşığı, b su bardağı, v avuç, m 1 ml kaç gram.
   Sondaki ad, aynı malzemenin çiğ ve pişmiş hâlini eşler. */
const LISTE = [
  ["🥚", "Yumurta", "yumurta,tam yumurta,cig yumurta", [143, 12.6, 0.7, 9.5], {"a": 50}],
  ["🥚", "Haşlanmış yumurta", "haslanmis yumurta,pose yumurta", [143, 12.5, 0.7, 9.5], {"a": 50}],
  ["🍳", "Sahanda yumurta", "sahanda yumurta,yagda yumurta", [196, 13.6, 0.8, 14.8], {"a": 46}],
  ["🥚", "Yumurta beyazı", "yumurta beyazi,yumurta aki,beyaz yumurta", [52, 10.9, 0.7, 0.2], {"a": 33}],
  ["🥚", "Yumurta sarısı", "yumurta sarisi", [322, 15.9, 3.6, 26.5], {"a": 17}],
  ["🥛", "Süt (tam yağlı)", "sut,tam yagli sut,inek sutu", [60, 3.3, 4.6, 3.2], {"b": 206, "m": 1.03}],
  ["🥛", "Süt (yağsız)", "yagsiz sut,light sut", [34, 3.4, 4.9, 0.1], {"b": 206, "m": 1.03}],
  ["🥛", "Badem sütü (şekersiz)", "badem sutu", [19, 0.7, 0.7, 1.6], {"b": 200, "m": 1}],
  ["🥛", "Soya sütü", "soya sutu", [41, 2.9, 3.3, 1.6], {"b": 206, "m": 1.03}],
  ["🥛", "Kefir (az yağlı)", "kefir", [43, 3.8, 4.8, 1], {"b": 206, "m": 1.03}],
  ["🥣", "Yoğurt (tam yağlı)", "yogurt", [61, 3.5, 4.7, 3.2], {"y": 20, "t": 10, "b": 210, "m": 1.03}],
  ["🥣", "Süzme yoğurt", "suzme yogurt,yunan yogurdu,suzme", [97, 9, 4, 5], {"y": 20, "t": 10, "b": 210}],
  ["🥣", "Yağsız süzme yoğurt", "yagsiz suzme yogurt,yagsiz yunan yogurdu,skyr", [59, 10.2, 3.6, 0.4], {"y": 20, "t": 10, "b": 210}],
  ["🧀", "Beyaz peynir (feta)", "beyaz peynir,feta,peynir", [265, 14.2, 3.9, 21.5], {"d": 30, "y": 15}],
  ["🧀", "Mozzarella", "mozzarella,mozarella", [299, 22.2, 2.4, 22.1], {"d": 25}],
  ["🧀", "Çedar peyniri", "cedar,cheddar", [408, 23.3, 2.4, 34], {"d": 25}],
  ["🧀", "Parmesan", "parmesan", [392, 35.8, 3.2, 25], {"y": 5}],
  ["🧀", "Lor (cottage, az yağlı)", "cottage,cottage peyniri", [81, 10.4, 4.8, 2.3], {"y": 15, "b": 210}],
  ["🧀", "Ricotta", "ricotta", [157, 7.8, 6.9, 11], {"y": 15, "b": 230}],
  ["🧀", "Krem peynir", "krem peynir", [350, 6.2, 5.5, 34.4], {"y": 15, "t": 8}],
  ["🥣", "Krema", "krema,sivi krema", [336, 2, 3.8, 35.6], {"y": 15, "b": 200, "m": 1}],
  ["🧈", "Tereyağı", "tereyagi,tereyag", [717, 0.8, 0.1, 82.2], {"y": 14, "t": 7, "c": 5}],
  ["🫒", "Zeytinyağı", "zeytinyagi,zeytin yagi,sizma", [884, 0, 0, 100], {"y": 14, "t": 7, "c": 4.5, "b": 184, "m": 0.92}],
  ["🌻", "Ayçiçek yağı", "aycicek yagi,sivi yag,yag", [884, 0, 0, 100], {"y": 14, "t": 7, "c": 4.5, "b": 184, "m": 0.92}],
  ["🥥", "Hindistan cevizi yağı", "hindistan cevizi yagi", [833, 0, 0.8, 99.1], {"y": 14, "t": 7, "c": 4.5}],
  ["🥣", "Yulaf", "yulaf,yulaf ezmesi,yulaf gevregi", [379, 13.5, 68.7, 5.9], {"y": 8, "b": 80, "v": 30}],
  ["🌾", "Yulaf unu", "yulaf unu", [386, 13.2, 69.9, 6.3], {"y": 8, "b": 90}],
  ["🌾", "Un", "un,beyaz un,bugday unu", [366, 10.9, 77.3, 1.5], {"y": 8, "t": 4, "b": 110}],
  ["🌾", "Tam buğday unu", "tam bugday unu,kepekli un", [370, 15.1, 71.2, 2.7], {"y": 8, "t": 4, "b": 110}],
  ["🌾", "İrmik", "irmik", [366, 13.3, 72, 1.8], {"y": 11, "b": 160}],
  ["🍚", "Pirinç (çiğ)", "pirinc,cig pirinc", [365, 7.1, 80, 0.7], {"y": 13, "b": 180}, "pirinc"],
  ["🍚", "Pirinç pilavı (yağsız, pişmiş)", "pilav,pismis pirinc,haslanmis pirinc,pirinc pilavi", [130, 2.4, 28.7, 0.2], {"y": 20, "b": 160}, "pirinc"],
  ["🌾", "Bulgur (çiğ)", "bulgur,cig bulgur", [342, 12.3, 75.9, 1.3], {"y": 12, "b": 170}, "bulgur"],
  ["🌾", "Bulgur (pişmiş)", "bulgur pilavi,pismis bulgur,haslanmis bulgur", [83, 3.1, 18.6, 0.2], {"y": 20, "b": 160}, "bulgur"],
  ["🍝", "Makarna (çiğ)", "makarna,cig makarna,spagetti,eriste", [371, 13, 74.7, 1.5], {"b": 100}, "makarna"],
  ["🍝", "Makarna (haşlanmış)", "haslanmis makarna,pismis makarna", [157, 5.8, 30.6, 0.9], {"b": 140}, "makarna"],
  ["🌾", "Kuskus (çiğ)", "kuskus", [376, 12.8, 77.4, 0.6], {"b": 170}, "kuskus"],
  ["🌾", "Kuskus (pişmiş)", "pismis kuskus,haslanmis kuskus", [112, 3.8, 23.2, 0.2], {"b": 157}, "kuskus"],
  ["🫘", "Kırmızı mercimek (çiğ)", "mercimek,kirmizi mercimek", [358, 23.9, 63.1, 2.2], {"y": 12, "b": 180}],
  ["🫘", "Yeşil mercimek (çiğ)", "yesil mercimek", [352, 24.6, 63.4, 1.1], {"y": 12, "b": 180}, "mercimek"],
  ["🫘", "Mercimek (haşlanmış)", "haslanmis mercimek,pismis mercimek", [116, 9, 20.1, 0.4], {"y": 15, "b": 190}, "mercimek"],
  ["🫘", "Nohut (çiğ)", "nohut,kuru nohut", [378, 20.5, 63, 6], {"b": 190}, "nohut"],
  ["🫘", "Nohut (haşlanmış)", "haslanmis nohut,konserve nohut,pismis nohut", [164, 8.9, 27.4, 2.6], {"y": 15, "b": 160}, "nohut"],
  ["🫘", "Kuru fasulye (çiğ)", "kuru fasulye,fasulye", [333, 23.4, 60.3, 0.8], {"b": 190}, "fasulye"],
  ["🫘", "Kuru fasulye (haşlanmış)", "haslanmis fasulye,pismis fasulye", [139, 9.7, 25.1, 0.3], {"y": 15, "b": 170}, "fasulye"],
  ["🫘", "Barbunya (haşlanmış)", "barbunya,haslanmis barbunya,meksika fasulyesi", [127, 8.7, 22.8, 0.5], {"y": 15, "b": 170}],
  ["🍞", "Beyaz ekmek", "ekmek,beyaz ekmek,tost ekmegi", [263, 9.5, 50, 2.8], {"d": 25, "a": 25}],
  ["🍞", "Tam buğday ekmeği", "tam bugday ekmegi,tam bugday ekmek,kepekli ekmek,esmer ekmek", [261, 12.9, 44.5, 3.5], {"d": 28, "a": 28}],
  ["🍗", "Tavuk göğsü (çiğ)", "tavuk,tavuk gogsu,tavuk gogus,cig tavuk", [120, 22.5, 0, 2.6], {"a": 170}, "tavuk"],
  ["🍗", "Tavuk göğsü (pişmiş)", "pismis tavuk,izgara tavuk,haslanmis tavuk,pismis tavuk gogsu,izgara tavuk gogsu", [165, 31, 0, 3.6], {"a": 120}, "tavuk"],
  ["🍗", "Tavuk but (derisiz, çiğ)", "tavuk but,but,tavuk kalca,tavuk pirzola", [149, 18.6, 0, 7.9], {"a": 110}],
  ["🍗", "Hindi göğsü (çiğ)", "hindi,hindi gogsu,hindi gogus", [114, 23.7, 0.1, 1.5], {"a": 170}, "hindi"],
  ["🍗", "Hindi göğsü (pişmiş)", "pismis hindi,izgara hindi", [147, 30.1, 0, 2.1], {"a": 120}, "hindi"],
  ["🥩", "Dana kıyma (%20 yağlı, çiğ)", "kiyma,dana kiyma", [248, 17.5, 0, 19.4], {"y": 20}],
  ["🥩", "Dana kıyma (%10 yağlı, çiğ)", "yagsiz kiyma,az yagli kiyma", [190, 18.2, 0, 12.8], {"y": 20}],
  ["🥩", "Kuzu kıyma (çiğ)", "kuzu kiyma,kuzu", [242, 17.5, 0, 18.6], {"y": 20}],
  ["🥩", "Dana bonfile (çiğ)", "bonfile,biftek,dana eti,et", [149, 21.1, 0.2, 6.5], {"a": 150}],
  ["🥩", "Antrikot (NY strip, çiğ)", "antrikot", [196, 21.3, 0.2, 11.5], {"a": 200}],
  ["🐟", "Somon (çiğ)", "somon", [203, 20.3, 0, 13.1], {"a": 150, "d": 120}],
  ["🐟", "Ton balığı (konserve, suda, süzülmüş)", "ton baligi,ton,konserve ton", [90, 19, 0.1, 0.9], {"a": 100, "y": 15}],
  ["🦐", "Karides (çiğ)", "karides", [76, 15.6, 0.5, 0.8], {"a": 10}],
  ["🥜", "Badem", "badem", [584, 21.5, 20, 51.1], {"a": 1.2, "v": 28, "y": 9}],
  ["🌰", "Ceviz", "ceviz,ceviz ici", [679, 14.6, 10.9, 69.7], {"a": 5, "v": 28, "y": 8}],
  ["🌰", "Fındık", "findik", [602, 13.5, 26.5, 53.5], {"a": 1.2, "v": 28, "y": 9}],
  ["🥜", "Antep fıstığı", "antep fistigi,fistik ici", [561, 20.5, 27.7, 45], {"a": 0.7, "v": 28, "y": 9}],
  ["🥜", "Yer fıstığı", "yer fistigi,fistik", [551, 23.2, 26.5, 43.3], {"a": 1, "v": 28, "y": 9}],
  ["🥜", "Kaju", "kaju", [533, 17.4, 36.3, 38.9], {"a": 1.6, "v": 28, "y": 9}],
  ["🥜", "Fıstık ezmesi", "fistik ezmesi,yer fistigi ezmesi", [589, 24, 22.7, 49.4], {"y": 16, "t": 8}],
  ["🥜", "Badem ezmesi", "badem ezmesi", [603, 20.8, 21.2, 53], {"y": 16, "t": 8}],
  ["🥜", "Tahin", "tahin", [648, 19.7, 14.2, 62.4], {"y": 15, "t": 7, "m": 1.05}],
  ["🌻", "Ay çekirdeği içi", "ay cekirdegi,aycekirdegi", [571, 18.9, 24.5, 48.4], {"y": 9, "v": 28}],
  ["🎃", "Kabak çekirdeği içi", "kabak cekirdegi", [515, 29.9, 18.7, 40], {"y": 9, "v": 28}],
  ["🌾", "Keten tohumu (öğütülmüş)", "keten tohumu,keten", [514, 18, 34.4, 37.3], {"y": 7, "t": 4}],
  ["🌾", "Chia tohumu", "chia,cia,chia tohumu", [490, 17, 38.3, 32.9], {"y": 12, "t": 5}],
  ["🍯", "Bal", "bal", [304, 0.3, 82.4, 0], {"y": 21, "t": 10, "c": 7, "m": 1.4}],
  ["🍬", "Şeker", "seker,toz seker", [385, 0, 99.6, 0.3], {"y": 12, "t": 7, "c": 4, "a": 4}],
  ["🍫", "Kakao", "kakao", [228, 19.6, 57.9, 13.7], {"y": 5, "t": 3, "c": 2}],
  ["🍫", "Sütlü çikolata", "cikolata,sutlu cikolata", [535, 7.7, 59.4, 29.7], {"a": 5}],
  ["🍇", "Kuru üzüm", "kuru uzum", [299, 3.3, 79.3, 0.2], {"y": 10, "v": 40}],
  ["🌴", "Hurma (medjool)", "hurma", [277, 1.8, 75, 0.2], {"a": 20}],
  ["🍑", "Kuru incir", "kuru incir", [249, 3.3, 63.9, 0.9], {"a": 15}],
  ["🍌", "Muz", "muz", [89, 1.1, 22.8, 0.3], {"a": 120}],
  ["🍎", "Elma", "elma", [55, 0.1, 14.8, 0.1], {"a": 180}],
  ["🍊", "Portakal", "portakal", [47, 0.9, 11.8, 0.1], {"a": 150}],
  ["🍐", "Armut", "armut", [57, 0.4, 15.2, 0.1], {"a": 170}],
  ["🍑", "Şeftali", "seftali", [42, 0.9, 10.1, 0.3], {"a": 150}],
  ["🍑", "Kayısı", "kayisi", [48, 1.4, 11.1, 0.4], {"a": 35}],
  ["🥝", "Kivi", "kivi", [58, 1.1, 14, 0.4], {"a": 75}],
  ["🍓", "Çilek", "cilek", [32, 0.7, 7.7, 0.3], {"a": 12, "b": 150, "v": 75}],
  ["🫐", "Yaban mersini", "yaban mersini,blueberry", [57, 0.7, 14.5, 0.3], {"b": 150, "v": 70}],
  ["🍓", "Ahududu", "ahududu,frambuaz", [52, 1.2, 11.9, 0.7], {"b": 125, "v": 60}],
  ["🍒", "Kiraz", "kiraz", [63, 1, 16.2, 0.2], {"a": 8, "b": 140}],
  ["🍇", "Üzüm", "uzum", [72, 0.9, 18.6, 0.2], {"a": 5, "b": 150}],
  ["🍉", "Karpuz", "karpuz", [30, 0.6, 7.5, 0.1], {"d": 280}],
  ["🍍", "Ananas", "ananas", [54, 0.5, 14.1, 0.2], {"d": 85, "b": 165}],
  ["🥭", "Mango", "mango", [60, 0.8, 15, 0.4], {"a": 200}],
  ["🥑", "Avokado", "avokado", [206, 1.8, 8.3, 20.3], {"a": 150}],
  ["🍅", "Domates", "domates", [18, 0.9, 3.9, 0.2], {"a": 120}],
  ["🍅", "Domates salçası", "salca,domates salcasi", [88, 4.2, 20.2, 0.7], {"y": 16, "t": 8}],
  ["🥒", "Salatalık", "salatalik,hiyar", [14, 0.6, 3, 0.2], {"a": 120}],
  ["🧅", "Soğan", "sogan,kuru sogan", [40, 1.1, 9.3, 0.1], {"a": 110}],
  ["🧄", "Sarımsak", "sarimsak", [149, 6.4, 33.1, 0.5], {"a": 3}],
  ["🥔", "Patates (çiğ)", "patates", [69, 1.7, 15.7, 0.1], {"a": 150}],
  ["🍠", "Tatlı patates (çiğ)", "tatli patates", [77, 1.6, 17.3, 0.4], {"a": 150}],
  ["🥕", "Havuç", "havuc", [41, 0.9, 9.6, 0.2], {"a": 60}],
  ["🫑", "Biber (yeşil)", "biber,yesil biber", [20, 0.7, 4.8, 0.1], {"a": 40}],
  ["🫑", "Kapya biber", "kapya,kirmizi biber,kapya biber", [27, 0.9, 6.7, 0.1], {"a": 100}],
  ["🥬", "Ispanak", "ispanak", [23, 2.9, 3.6, 0.4], {"b": 30}],
  ["🥬", "Marul", "marul", [17, 1.2, 3.2, 0.3], {"a": 300, "b": 45}],
  ["🥦", "Brokoli", "brokoli", [34, 2.8, 6.6, 0.4], {"b": 90}],
  ["🥦", "Karnabahar", "karnabahar", [25, 1.9, 5, 0.3], {"b": 105}],
  ["🥬", "Lahana", "lahana", [25, 1.3, 5.8, 0.1], {"b": 75}],
  ["🍄", "Mantar", "mantar,kultur mantari", [22, 3.1, 3.3, 0.3], {"a": 15, "b": 70}],
  ["🍆", "Patlıcan", "patlican", [25, 1, 5.9, 0.2], {"a": 250}],
  ["🥒", "Kabak", "kabak,sakiz kabagi", [16, 1, 3.3, 0.2], {"a": 200}],
  ["🫛", "Taze fasulye", "taze fasulye", [31, 1.8, 7, 0.2], {"b": 110}],
  ["🌽", "Mısır (taze)", "misir", [73, 2.8, 14.7, 1.6], {"a": 100, "y": 10, "b": 150}],
  ["🌿", "Maydanoz", "maydanoz", [36, 3, 6.3, 0.8], {"y": 4, "v": 15}],
  ["🫒", "Yeşil zeytin", "yesil zeytin,zeytin", [130, 1.1, 5, 12.9], {"a": 4}],
  ["🍅", "Ketçap", "ketcap", [117, 1.1, 26.8, 0.6], {"y": 17, "t": 8}],
];
export const BIRIM = { g: 'gram', ml: 'ml', adet: 'adet', dilim: 'dilim', yk: 'yemek kaşığı', tk: 'tatlı kaşığı', ck: 'çay kaşığı', bardak: 'su bardağı', avuc: 'avuç' };
const HARF = { a: 'adet', d: 'dilim', y: 'yk', t: 'tk', c: 'ck', b: 'bardak', v: 'avuc', m: 'ml' };
const TAHMIN = { adet: 100, dilim: 30, yk: 15, tk: 10, ck: 5, bardak: 200, avuc: 30, ml: 1 }; // ölçüsü bilinmeyen malzemede kaba değer, kullanıcıya "kontrol et" denir
// Seçicideki bölümler; her biri listede bu malzemeyle başlar
const BOLUM_BASI = { 'Yumurta': 'Süt ve yumurta', 'Tereyağı': 'Yağ ve tatlı', 'Yulaf': 'Tahıl ve bakliyat', 'Tavuk göğsü (çiğ)': 'Et ve balık', 'Badem': 'Kuruyemiş', 'Bal': 'Yağ ve tatlı', 'Muz': 'Meyve', 'Domates': 'Sebze' };
export const BOLUMLER = ['Et ve balık', 'Süt ve yumurta', 'Tahıl ve bakliyat', 'Meyve', 'Sebze', 'Kuruyemiş', 'Yağ ve tatlı'];
let bolum = '';
export const MALZEME = LISTE.map(([emoji, ad, tk, b, olc, es]) => ({ emoji, ad, bolum: (bolum = BOLUM_BASI[ad] ?? bolum), tk: tk.split(','), b, es, olc: Object.fromEntries(Object.entries(olc).map(([k, n]) => [HARF[k], n])) }));
export const ozelMalzeme = (o) => ({ emoji: '🏷️', ad: o.ad, tk: [sade(o.ad)], b: o.b, olc: o.tane ? { adet: o.tane } : {}, ozel: true });

export function sade(m) { return String(m ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
export const malzemeBul = (ad, ozel = []) => [...ozel.map(ozelMalzeme), ...MALZEME].find((m) => m.ad === ad) || null;
export const esi = (m) => (m?.es ? MALZEME.find((x) => x.es === m.es && x.ad !== m.ad) : null) || null;
export const birimleri = (m) => ['g', ...(m.olc.ml ? ['ml'] : []), ...Object.keys(m.olc).filter((b) => b !== 'ml')];
export const gramla = (m, miktar, birim) => (birim === 'g' ? miktar : miktar * (m.olc[birim] ?? TAHMIN[birim]));
// 1 yumurta, 1 avuç çilek ya da badem, 1 yemek kaşığı bal, 1 bardak süt, yoksa 100 gram
export function normalMiktar(m) { const b = m.olc.adet >= 20 || (m.olc.adet && !m.olc.avuc) ? 'adet' : m.olc.avuc && m.olc.adet ? 'avuc' : m.olc.dilim ? 'dilim' : m.olc.ml && m.olc.bardak && !m.olc.ck ? 'bardak' : null; return b ? { miktar: 1, birim: b } : m.olc.yk ? { miktar: 1, birim: 'yk' } : { miktar: 100, birim: 'g' }; }

/* ---------- Yazıyı okuma ---------- */
const SAYI = { yarim: 0.5, ceyrek: 0.25, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10 };
const BIRIMLER = [['g', 'gram|gr|g'], ['kg', 'kilogram|kilo|kg'], ['ml', 'mililitre|ml'], ['lt', 'litre|lt|l'], ['yk', 'yemek kasigi|yemek kasik|yk|kasik'], ['tk', 'tatli kasigi|tatli kasik|tk'], ['ck', 'cay kasigi|cay kasik|ck'], ['yarimbardak', 'cay bardagi'], ['bardak', 'su bardagi|bardagi|bardak'], ['dilim', 'dilim'], ['avuc', 'avuc'], ['adet', 'adet|tane|olcek|paket|kutu']];
const BIRIM_RE = new RegExp(`^(${BIRIMLER.map(([, r]) => r).join('|')})(?= |$)`), birimBul = (m) => BIRIMLER.find(([, r]) => new RegExp(`^(${r})$`).test(m))[0];
const SUS = /\b(dolu|silme|kadar|orta|boy|buyuk|kucuk|taze|organik|koy|bir|adet|tane)\b/g; // anlamı değiştirmeyen sözcükler
function uzaklik(a, b) { // kaç harf farklı; yer değiştiren iki harf tek yanlıştır
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1); }
  return m[a.length][b.length];
}
// kesin: adı tam tuttu. Değilse en yakını önerilir, ekranda söylenir.
export function adBul(yazi, ozel = []) {
  const ad = sade(yazi).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), kisa = ad.replace(SUS, ' ').replace(/\s+/g, ' ').trim() || ad, hepsi = [...ozel.map(ozelMalzeme), ...MALZEME]; if (!kisa) return null;
  const tam = hepsi.find((m) => m.tk.includes(ad) || sade(m.ad) === ad) || hepsi.find((m) => m.tk.includes(kisa)); if (tam) return { m: tam, kesin: true };
  let iyi = null; const dene = (m, puan, kesin) => { if (!iyi || puan > iyi.puan) iyi = { m, puan, kesin }; }, soz = kisa.split(' ');
  for (const m of hepsi) for (const t of m.tk) {
    const ts = t.split(' '), tutan = ts.every((x) => soz.some((s) => s === x || (x.length >= 3 && s.startsWith(x) && s.length - x.length <= 4))); // yumurtası, sütü
    if (tutan) dene(m, 100 + t.length, soz.length === ts.length);
    const u = uzaklik(kisa, t), izin = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0; if (u <= izin) dene(m, 200 - u * 10 + t.length, true);
  }
  return iyi;
}
export function metniOku(metin, ozel = []) {
  let t = sade(metin).replace(/½/g, ' 0.5').replace(/¼/g, ' 0.25').replace(/(\d+) (\d)\/(\d)/g, (_, a, b, c) => String(+a + b / c)).replace(/(\d)\/(\d)/g, (_, a, b) => String(a / b)).replace(/(\d),(\d)/g, '$1.$2').replace(/%\s*\d+/g, ' ');
  t = t.replace(new RegExp(`\\b(${Object.keys(SAYI).join('|')})\\b`, 'g'), (s) => SAYI[s]).replace(/(\d+) bucuk\b/g, '$1.5').replace(/(\d)([a-z])/g, '$1 $2');
  const parcalar = [];
  for (const ham of t.split(/[,;\n+]|\bve\b/)) {
    const p = ham.replace(/[^a-z0-9. ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, ''); if (!p) continue;
    if (/^\d/.test(p)) for (const x of p.split(/ (?=\d)/)) { const [, n, son] = x.match(/^(\d+(?:\.\d+)?)\s*(.*)$/), b = son.match(BIRIM_RE); parcalar.push({ n: +n, b: b && birimBul(b[1]), ad: b ? son.slice(b[0].length).trim() : son }); }
    else { let kalan = p; while (kalan) { const e = kalan.match(/^([^\d]+?) (\d+(?:\.\d+)?)(?: |$)(.*)$/); if (!e) { parcalar.push({ n: null, b: null, ad: kalan }); break; } const b = e[3].match(BIRIM_RE); parcalar.push({ n: +e[2], b: b && birimBul(b[1]), ad: e[1] }); kalan = (b ? e[3].slice(b[0].length) : e[3]).trim(); } }
  }
  return parcalar.filter((p) => p.ad || p.n !== null).map(({ n, b, ad }) => {
    if (b === 'kg') { b = 'g'; n *= 1000; } if (b === 'lt') { b = 'ml'; n *= 1000; } if (b === 'yarimbardak') { b = 'bardak'; n /= 2; }
    const s = ad ? adBul(ad, ozel) : null, m = s?.m ?? null; if (!m) return { malzeme: null, yazilan: ad, miktar: n ?? 100, birim: b ?? 'g', bak: true };
    let bak = false;
    if (n === null) { ({ miktar: n, birim: b } = normalMiktar(m)); bak = true; }
    else if (!b) { if (m.olc.adet && n <= 20) b = 'adet'; else if (m.olc.dilim && n <= 10) b = 'dilim'; else { bak = n < 10; b = bak && m.olc.yk ? 'yk' : 'g'; } }
    else if (b !== 'g' && !m.olc[b] && !(b === 'ml' && m.olc.bardak)) bak = true;
    return { malzeme: m, yazilan: ad, kesin: s.kesin, miktar: n, birim: b, bak };
  });
}

/* ---------- Toplam ---------- satır: { ad, miktar, birim, gram, b } */
export const satirKur = (m, miktar, birim) => ({ ad: m.ad, miktar, birim, gram: Math.round(gramla(m, miktar, birim) * 10) / 10, b: m.b });
export function topla(satirlar, porsiyon = 1) { const [kcal, protein, karb, yag] = [0, 1, 2, 3].map((i) => Math.round(satirlar.reduce((n, s) => n + (s.b[i] * s.gram) / 100, 0) / porsiyon)); return { kcal, protein, karb, yag }; }
const kisaAd = (ad) => ad.replace(/ \(.*\)$/, '');
export function tabakAdi(satirlar) { const a = [...new Set(satirlar.map((s) => kisaAd(s.ad)))].slice(0, 3).map((x, i) => (i ? x.toLocaleLowerCase('tr') : x)); return a.join(', ').slice(0, 60); }

/* ---------- Dolap ---------- d.dolap: [{ ad, miktar, birim, elle, n: { ogun: kaç kez }, sabit: [ogun], gizli: [ogun] }]
   Öğüne göre değişir: elle konanlar önde, sonra o öğünde en çok kullanılanlar, kalan yeri başlangıç önerileri doldurur.
   Kişi sıraladıysa (d.dolapSira) onun sırası geçer. Dokunuşta eklenen miktarı yalnız kişi değiştirir (elle), yenen miktar onu büyütmez. */
const ONERI = { kahvalti: ['Yumurta', 'Yulaf', 'Süt (tam yağlı)', 'Muz', 'Beyaz peynir (feta)', 'Tam buğday ekmeği', 'Bal', 'Domates', 'Fıstık ezmesi'], ogle: ['Tavuk göğsü (pişmiş)', 'Pirinç pilavı (yağsız, pişmiş)', 'Bulgur (pişmiş)', 'Yoğurt (tam yağlı)', 'Zeytinyağı', 'Domates', 'Salatalık', 'Tam buğday ekmeği', 'Ton balığı (konserve, suda, süzülmüş)'], aksam: ['Tavuk göğsü (çiğ)', 'Dana kıyma (%20 yağlı, çiğ)', 'Makarna (haşlanmış)', 'Mercimek (haşlanmış)', 'Patates (çiğ)', 'Zeytinyağı', 'Yoğurt (tam yağlı)', 'Marul', 'Somon (çiğ)'], ara: ['Süzme yoğurt', 'Muz', 'Elma', 'Badem', 'Ceviz', 'Hurma (medjool)', 'Kefir (az yağlı)', 'Fıstık ezmesi', 'Sütlü çikolata'] };
const RAF = { 'Yulaf': [50, 'g'], 'Tavuk göğsü (pişmiş)': [150, 'g'], 'Tavuk göğsü (çiğ)': [150, 'g'], 'Dana kıyma (%20 yağlı, çiğ)': [150, 'g'], 'Pirinç pilavı (yağsız, pişmiş)': [150, 'g'], 'Bulgur (pişmiş)': [150, 'g'], 'Makarna (haşlanmış)': [200, 'g'], 'Mercimek (haşlanmış)': [200, 'g'], 'Yoğurt (tam yağlı)': [200, 'g'], 'Süzme yoğurt': [150, 'g'], 'Badem': [30, 'g'], 'Marul': [100, 'g'], 'Somon (çiğ)': [150, 'g'], 'Tam buğday ekmeği': [1, 'dilim'], 'Yeşil zeytin': [5, 'adet'] };
export function dolapIcerigi(dolap, ogun, ozel = [], sira = [], enCok = 11) {
  const bak = (ad) => dolap.find((x) => x.ad === ad), gizli = (ad) => bak(ad)?.gizli?.includes(ogun), sonuc = sira.filter((ad) => !gizli(ad)).map((ad) => bak(ad) || { ad });
  const l = dolap.filter((x) => !sira.includes(x.ad) && !gizli(x.ad) && (x.sabit?.includes(ogun) || x.n?.[ogun])).sort((a, b) => Boolean(b.sabit?.includes(ogun)) - Boolean(a.sabit?.includes(ogun)) || (b.n?.[ogun] || 0) - (a.n?.[ogun] || 0));
  sonuc.push(...l.slice(0, Math.max(enCok - sonuc.length, l.filter((x) => x.sabit?.includes(ogun)).length)));
  for (const ad of ONERI[ogun]) if (sonuc.length < Math.min(enCok, 9) && !sonuc.some((x) => x.ad === ad) && !gizli(ad)) sonuc.push(bak(ad) || { ad });
  return sonuc.map((x) => { const m = malzemeBul(x.ad, ozel); return m && { ad: x.ad, m, ...(x.elle && x.miktar > 0 ? { miktar: x.miktar, birim: x.birim } : rafMiktari(m)) }; }).filter(Boolean);
}
export function rafMiktari(m) { const r = RAF[m.ad]; return r ? { miktar: r[0], birim: r[1] } : normalMiktar(m); }
export function dolabaIsle(dolap, satirlar, ogun) { // yenen malzemeyi o öğünün rafında öne alır; kişinin çıkardığını geri getirmez
  const y = dolap.map((x) => ({ ...x, n: { ...x.n } }));
  for (const s of satirlar) { let e = y.find((x) => x.ad === s.ad); if (!e) y.push(e = { ad: s.ad, n: {} }); e.n[ogun] = (e.n[ogun] || 0) + 1; }
  return y;
}
export function tasi(l, eski, yeni) { const y = [...l], [x] = y.splice(eski, 1); y.splice(yeni, 0, x); return y; }
// Kişinin kendi ürünü değişince dolabı ve tarifleri de düzelir; yeni null ise ürün silinir, tariflerdeki değerleri kalır
export function urunDegistir({ malzemeler, dolap, tarifler, dolapSira = {} }, ad, yeni) {
  const m = yeni && ozelMalzeme(yeni), sira = (l) => (yeni ? l.map((x) => (x === ad ? yeni.ad : x)) : l.filter((x) => x !== ad));
  return {
    malzemeler: yeni ? malzemeler.map((x) => (x.ad === ad ? yeni : x)) : malzemeler.filter((x) => x.ad !== ad),
    dolap: yeni ? dolap.map((x) => (x.ad === ad ? { ...x, ad: yeni.ad } : x)) : dolap.filter((x) => x.ad !== ad),
    dolapSira: Object.fromEntries(Object.entries(dolapSira).map(([o, l]) => [o, sira(l)])),
    tarifler: yeni ? tarifler.map((t) => ({ ...t, malzeme: t.malzeme.map((s) => (s.ad !== ad ? s : s.birim === 'g' || m.olc[s.birim] ? satirKur(m, s.miktar, s.birim) : { ...s, ad: m.ad, b: m.b })) })) : tarifler,
  };
}

/* ---------- Miktar ---------- */
// Tuş takımındaki hazır miktarlar
export function hazirMiktar(m, birim) {
  if (birim === 'ml') return [100, 150, 200, 250, 330]; if (birim !== 'g') return [0.5, 1, 2, 3, 4];
  const az = m && !m.olc.adet && (!m.olc.bardak || m.b[0] > 800) && m.olc.yk && m.olc.yk <= 20; return az ? [5, 10, 15, 20, 30] : m?.b[0] > 500 ? [10, 20, 30, 40, 50] : [50, 100, 150, 200, 250];
}
// Ölçü değişince aynı ağırlığın yeni ölçüdeki karşılığı; adet gibi ölçüler yarıma yuvarlanır
export function cevir(m, miktar, birim, yeni) { const g = gramla(m, miktar, birim), bir = gramla(m, 1, yeni); return yeni === 'g' || yeni === 'ml' ? Math.max(1, Math.round(g / bir)) : Math.max(0.5, Math.round((g / bir) * 2) / 2); }
export const adimi = (miktar, birim, yon) => (birim === 'g' || birim === 'ml' ? (miktar + yon * 10 > 0 ? miktar + yon * 10 : miktar) : Math.max(0.5, miktar + yon * (miktar < 1 || (miktar === 1 && yon < 0) ? 0.5 : 1)));
export const olcekle = (satirlar, k) => satirlar.map((s) => ({ ad: s.ad, miktar: Math.round(s.miktar * k * 100) / 100, birim: s.birim, gram: Math.round(s.gram * k * 10) / 10, b: s.b }));
