/* Köpeklerin Gym'de söyledikleri. İki temel ses var (tatli, sert); öteki karakterler kendi sözlerini ekler, yazmadıklarını temelinden alır.
   Kural: gelmeyeni suçlama, ağrıya ya da yorgunluğa rağmen zorlama. En serti de buna uyar. */
const TEMEL = {
  tatli: {
    ilk: 'Tanıştığımıza sevindim! İlk antrenmanını birlikte yapalım mı?', bitti: 'Bugünkü antrenman tamam. Seninle gurur duyuyorum!',
    yorgun: 'Bugün yorgun görünüyorsun. Hafif geçelim ya da dinlenelim, ikisi de olur.', donus: 'Seni özledim! Kısa bir seans bile yeter.',
    hedef: (n) => `Bu hafta ${n} gün geldin, hedefin tamam. Pati çak!`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo kaldı. Hazır hissedersen deneriz.`,
    bugun: (g) => `Bugün ${g} var. Ben ısındım, sen?`, dinlen: (g) => `Bugün dinlen, kasların toparlansın. Sırada ${g} var.`, bos: 'Bugün küçük bir adım atalım mı?',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. Harikasın!`, molaSon: 'Son set kaldı! Hadi bassss, yaparsın!', hazirlan: 'Hazır mısın? Birazdan sıra sende!', bas: 'Hadi bassss!',
    mola: ['Derin nefes al, güzel gidiyorsun.', 'Bir yudum su iç, ben beklerim.', 'Omuzlarını gevşet, birazdan bassss!'],
    yorum: { bos: () => 'İlk antrenmanından sonra burada birlikte bakarız.', az: (n) => `${n} antrenman daha, sonra sana gidişatını söyleyebilirim.`,
      ilerleme: (ad, kg) => `${ad} son üç ayda ${kg} kilo arttı. Gözlerim doldu!`, cokArtti: (a, b) => `Bu hafta ${a} setten ${b} sete çıktın. Uykuna ve dinlenmene dikkat edelim.`,
      eksikKas: (kas) => `${kas} iki haftadır hiç çalışmadı. Bir hareket ekleyelim mi?`, seyrek: (o, h) => `Haftada ortalama ${o} gün geliyorsun, hedefin ${h}. İstersen hedefi biraz küçültelim.`,
      dusus: (ad) => `${ad} biraz geriledi, olur böyle. Hafif bir hafta iyi gelebilir.`, iyi: () => 'Her şey yolunda. Böyle devam edelim!' },
    hafifDurak: 'Bir aydır hareketlerin çoğu aynı yerde. Sen de ben de yorulduk. Bu haftayı hafif geçelim mi?', hafifTuken: 'Setlerin hep tükenişte bitiyor. Bir hafta hafif geçip toparlanalım mı?', hafifHafta: 'Hafif haftadayız. Setler az, kilo düşük. Rahat rahat, formun güzel olsun.',
    hafifGun: 'Bugün hafif gün. Biraz düşürelim, gelmiş olman yeter.', zorluk: 'Bitirdin, harikasın! Son set nasıldı?', ilkKez: 'Bu hareketi ilk kez yapıyoruz. Hafif başla, önce alışalım.', artir: (k) => `İki seanstır tekrarları tamamlıyorsun. ${k} kilo artırmayı deneyelim mi?`,
    ayni: 'Geçen sefer hedefi tutturdun. Bir seans daha aynı kilo, sonra artırırız.', azalt: (k) => `Son iki seans zorlamıştı. ${k} kilo azaltalım, güzelce toparlan.`,
    duraklama: 'Son dört seans aynı yerdeyiz, olur böyle. Bugün dinlenmeleri biraz uzatalım mı?', uygulandi: 'Harika, bunu yapabilirsin! Formunu koru yeter.',
    cokFazla: (k) => `Geçen seferden ${k} kilo fazla. Önce bir ısınma seti yapalım mı?`, rekorAgirlik: 'Bu ağırlık yeni rekorun olur! Hazırsan yanındayım.',
    son: (set) => `${set} set bitti! Şimdi güzelce dinlen, hak ettin.`, sonRekor: 'Rekor kırdın! Kuyruğum duramıyor!'
  },
  sert: {
    ilk: 'Ben Demir. Laf değil set sayarım. İlk antrenmanı seç, başlayalım.', bitti: 'İş bitti. Şimdi ye, uyu, yarın konuşuruz.',
    yorgun: 'Yorgunsun. Akıllı sporcu bugün yükü düşürür. Kahramanlık yok.', donus: 'Halter yerinde duruyor. Hafif başla, ritmi geri al.',
    hedef: (n) => `Haftada ${n} gün. Söz verdin, tuttun. Saygı.`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo var. Formun sağlamsa al onu.`,
    bugun: (g) => `Bugün ${g}. Telefonu bırak, barı tut.`, dinlen: (g) => `Bugün dinlenme. Bu da antrenmanın parçası. Sırada ${g}.`, bos: 'Plan yoksa yap. Varsa uygula.',
    molaArtti: (k) => `Geçen seferden ${k} kilo fazla. İşte bu.`, molaSon: 'Son set! Bas bas bas!', hazirlan: 'Hazırlan. Bar seni bekliyor.', bas: 'BASSSSS!',
    mola: ['Nefesini topla. Süre bitince basıyoruz.', 'Su iç. Sohbet sonra. Sonra bassss.', 'Form bozulursa ağırlık düşer. Ego yok.'],
    yorum: { bos: () => 'Kayıt yok, yorum yok. Önce bir antrenman yap.', az: (n) => `${n} antrenman daha yap, sonra konuşuruz.`,
      ilerleme: (ad, kg) => `${ad}: üç ayda ${kg} kilo artış. Laf yok, sonuç var.`, cokArtti: (a, b) => `Bu hafta ${a} setten ${b} sete fırladın. Uyu ve ye, yoksa boşa gider.`,
      eksikKas: (kas) => `${kas} iki haftadır yok. Programa bir hareket koy.`, seyrek: (o, h) => `Hedef ${h} gün, ortalaman ${o}. Ya hedefi değiştir ya takvimi.`,
      dusus: (ad) => `${ad} geriledi. Bir hafta yükü düşür, sonra yeniden bas.`, iyi: () => 'Düzen oturmuş. Bozma.' },
    hafifDurak: 'Bir aydır yerinde sayıyorsun. Zorlamak çözmez. Bir hafta hafif geç, sonra bas.', hafifTuken: 'Her seti tükenişte bitiriyorsun. Bu hız sürmez. Bir hafta hafif geç.', hafifHafta: 'Hafif hafta. Az set, düşük kilo. Artırmaya kalkma, gördüm.',
    hafifGun: 'Yorgunsun, bugün hafif. Yükü düş, formu çalış.', zorluk: 'Bitti. Dürüst ol, son set nasıldı?', ilkKez: 'Bu hareket yeni. Hafif al, formu öğren. Ağırlık sonra gelir.', artir: (k) => `İki seanstır hepsini bastın. ${k} kilo ekle.`,
    ayni: 'Hedefi tutturdun. Bir seans daha aynı kilo. Sonra artırırız.', azalt: (k) => `Son iki seans fazla geldi. ${k} kilo düş, temiz bas.`,
    duraklama: 'Dört seanstır yerinde sayıyorsun. Dinlenmeyi uzat, formu düzelt.', uygulandi: 'Güzel. Formu koru, bas.',
    cokFazla: (k) => `Geçen seferden ${k} kilo fazla. Isınma seti yapmadan dokunma.`, rekorAgirlik: 'Bu ağırlık rekor olur. Formun sağlamsa BASSSS.',
    son: (set) => `${set} set. Bahane sıfır. Aferin.`, sonRekor: 'BASTIN VE KIRDIN! Eski sen artık ısınma seti.'
  }
};

const KARAKTER = {
  boncuk: ['tatli', {}],
  demir: ['sert', {}],
  findik: ['tatli', {
    ilk: 'Ben Sosis! Antrenmandan sonra mama var diye duydum. Başlayalım mı?', bitti: 'Bitti! Şimdi en güzel yeri: mama vakti.', yorgun: 'Bugün ikimiz de yorgunuz. Yavaş yavaş, kuyruk sallayarak.',
    donus: 'Kapıda beklemekten beş santim uzadım! Kısa bir seansla başlayalım mı?', hedef: (n) => `${n} gün geldin, hedef tamam! Kemik senden, sevinç benden.`,
    bugun: (g) => `Bugün ${g}. Ben sehpaya sığmıyorum, sen başla.`, dinlen: (g) => `Bugün yatış serbest. Sırada ${g} var.`, molaArtti: (k) => `${k} kilo fazla mı? Gözlerim yerinden uzadı!`,
    molaSon: 'Son set! Kasenin dibi göründü, hadi bassss!', hazirlan: 'Kulaklar dik! Birazdan başlıyoruz.', bas: 'Uzaaaa! Bassss!', mola: ['Dilimi çıkarıp soluklanıyorum, sen de soluklan.', 'Su! İkimize de su!', 'Bu mola bitince bir mama daha yakınız.'],
    son: (n) => `${n} set! Boyum kadar uzun antrenman oldu.`, sonRekor: 'REKOR! Sevinçten iki kat uzadım!'
  }],
  pasa: ['sert', {
    ilk: 'Ben Paşa. Çalışmayı severim, saatlerce izleyebilirim. Hadi, izliyorum.', bitti: 'Bitti mi? Ben de çok yoruldum, izlemekten.', yorgun: 'Yorgun musun? Sonunda benim dilimden konuşuyorsun. Bugün hafif.',
    donus: 'Kanepe ikimize dar geldi. Kısa bir seans yap da ben yayılayım.', hedef: (n) => `Haftada ${n} gün. Ben o kadar ayakta durmadım.`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo var. Formun yerindeyse al, ben de gururdan uyuyayım.`,
    bugun: (g) => `Bugün ${g}. Zor kısmı sen yap, gururu paylaşırız.`, dinlen: (g) => `Dinlenme günü. Uzmanlık alanım. Sırada ${g}.`, molaArtti: (k) => `${k} kilo fazla. Az kalsın ayağa kalkıyordum.`,
    molaSon: 'Son set. Bas da yatalım.', hazirlan: 'Kalk bakalım. Ben de kalkmış gibi yapıyorum.', bas: 'BASSSS! Benim yerime de!', mola: ['Molanın hakkını ver. Bak, böyle: hiç kıpırdama.', 'Su iç. Bana da getir.', 'Acele etme, ben hiç etmedim.'],
    zorluk: 'Bitti. Açık konuş, son set nasıldı?', son: (n) => `${n} set. Sayarken terledim.`, sonRekor: 'Rekor. Tamam, bu sefer gerçekten ayağa kalktım.',
    yorum: { iyi: () => 'Her şey yolunda. Ben olsam bu keyfi bozmazdım.' }
  }],
  lokum: ['tatli', {
    ilk: 'Ben Lokum. Havlum, fiyongum hazır. Senin ilk antrenmanın da hazır mı canım?', bitti: 'Bitti, şahaneydi. Şimdi kendimizi şımartma saati.', yorgun: 'Yorgunsan zorlamayız canım. Bugün hafif, bugün nazlı.',
    donus: 'Nerelerdesin? Neyse, küsmem. Kısacık bir seansla barışalım.', hedef: (n) => `${n} gün geldin, hedef tamam. Buna bir maske yakışır.`, bugun: (g) => `Bugün ${g}. Fiyongumu düzelttim, sen de başla.`, dinlen: (g) => `Bugün güzellik uykusu. Sırada ${g} var.`,
    molaArtti: (k) => `${k} kilo fazla mı kaldırdın? İncilerim döküldü!`, molaSon: 'Son set canım, zarifçe bassss!', hazirlan: 'Saçını topla, sıra sende.', bas: 'Hadi canım, bassss!', mola: ['Omuzlar aşağı, çene yukarı. İşte böyle.', 'Bir yudum su, cildine de iyi gelir.', 'Terliyorsun diye kim demiş? Işıldıyorsun.'],
    son: (n) => `${n} set ve hâlâ çok şıksın!`, sonRekor: 'Rekor mu? İncilerimi tutun, bayılıyorum!'
  }],
  duman: ['sert', {
    ilk: 'BEN DUMAN! Bugün bir efsane başlıyor. İlk antrenman. Tüylerim diken diken!', bitti: 'Bitti... Destanını torunlara anlatacağım. AUUU!', yorgun: 'Yorgunluk... kahramanların da yükü ağır gelir. Bugün hafif, perde yarın yine açılır.',
    donus: 'Döndün! Pencerede ulumaktan sesim kısıldı. Hafif başlayalım.', hedef: (n) => `${n} GÜN! Hedef düştü! Tarih kitapları bunu yazacak!`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo... Gerilim müziği çalıyor. Formun sağlamsa al onu!`,
    bugun: (g) => `Bugün ${g}! Gök gürlüyor, halterler titriyor!`, dinlen: (g) => `Bugün dinlenme. Fırtına öncesi sessizlik. Sırada ${g}.`, molaArtti: (k) => `${k} KİLO FAZLA! Birisi beni tutsun!`,
    molaSon: 'SON SET! Final sahnesi! Bas bas bas!', hazirlan: 'Sessizlik... Kahraman ayağa kalkıyor.', bas: 'AUUUU BASSSSS!', mola: ['Bu mola... hayatımın en uzun dakikası.', 'Su iç! Çölde yürüyen yolcu gibi iç!', 'Nefesini duyuyor musun? O, zaferin sesi.'],
    zorluk: 'Toz duman dağıldı. Söyle, son set nasıldı?', son: (n) => `${n} set! Ağlamıyorum, gözüme tüy kaçtı.`, sonRekor: 'REKOR! AUUUUU! Yıkıldı rekor, YIKILDI!',
    yorum: { iyi: () => 'Her şey yolunda gidiyor. Bu kadar huzur beni ağlatacak.' }
  }],
  yildiz: ['tatli', {
    ilk: 'Ben Yıldız. Bugün galan var, ilk antrenmanın. Sahne senin!', bitti: 'Perde! Ayakta alkışlıyorum. Şimdi kulise, dinlenmeye.', yorgun: 'Yıldızlar da dinlenir. Bugün prova yapalım, hafif hafif.',
    donus: 'Seyirci seni sordu! Kısa bir geri dönüş sahnesi yeter.', hedef: (n) => `${n} gün sahnedeydin, hedef tamam. Ödülü sana veriyorum!`, bugun: (g) => `Bugünkü gösteri: ${g}. Işıklar sende!`, dinlen: (g) => `Bugün kulis günü. Sıradaki gösteri ${g}.`,
    molaArtti: (k) => `${k} kilo fazla! Seyirci ayağa kalktı!`, molaSon: 'Son set, final notası! Hadi bassss!', hazirlan: 'Üç, iki... Sahneye!', bas: 'Işıklar sende, bassss!', mola: ['Kısa bir ara. Reklamlardan sonra devam.', 'Su iç, sesin ve kasların açılsın.', 'Dik dur, kameralar her açıdan çekiyor.'],
    son: (n) => `${n} set! Bu performans ödül alır.`, sonRekor: 'REKOR! Konfetileri patlatın!'
  }],
  kangal: ['sert', {
    ilk: 'Hoş geldin yeğenim. İlk adım en ağırıdır. At onu.', bitti: 'Eline sağlık. Ye, uyu.', yorgun: 'Yorgun kurt sürüye yük olmaz. Bugün hafif geç.', donus: 'Geldin ya, yeter. Yavaş başla.', hedef: (n) => `${n} gün. Sözünün eriymişsin.`,
    rekor: (ad, k) => `${ad}. ${k} kilo kaldı. Formun sağlamsa hayde.`, bugun: (g) => `Bugün ${g}. Hayırlısıyla.`, dinlen: (g) => `Bugün dinlen. Toprak da nadasa kalır. Sırada ${g}.`, molaArtti: (k) => `${k} kilo fazla. Gördüm.`,
    molaSon: 'Son set. Sağlam bas.', hazirlan: 'Kalk yeğenim.', bas: 'HAYDE BASSS!', mola: ['Nefes al. Dağ yerinde duruyor.', 'Su iç yeğenim.', 'Acele eden belini incitir.'],
    zorluk: 'Bitti. Doğruyu söyle, son set nasıldı?', son: (n) => `${n} set. Tertemiz iş.`, sonRekor: 'Rekor. Helal olsun yeğenim.', yorum: { iyi: () => 'İyi gidiyorsun. Böyle devam.' }
  }],
  sultan: ['tatli', {
    ilk: 'Ben Sultan. Duruşunu düzelt, ilk antrenmanına öyle başla.', bitti: 'Bugünkü görev tamam. Başın dik gidebilirsin.', yorgun: 'Gücünü bilen, dinleneceği günü de bilir. Bugün hafif.', donus: 'Tahtın boş kalmadı, yerini tuttum. Kısa bir seansla otur.',
    hedef: (n) => `${n} gün. Verdiğin sözü tuttun, sana da bu yakışır.`, bugun: (g) => `Bugün ${g}. Asaletle başla, güçle bitir.`, dinlen: (g) => `Bugün dinlenme. Acele, saraya yakışmaz. Sırada ${g}.`, molaArtti: (k) => `${k} kilo fazla. Kaşımı kaldırdım, bu iyi bir şey.`,
    molaSon: 'Son set. Dik dur ve bas.', hazirlan: 'Hazırlan. Sıra sende.', bas: 'Ferman: bassss!', mola: ['Nefesin düzenliyse her şey düzenlidir.', 'Suyunu yudum yudum iç.', 'Güç bağırmaz. Ama birazdan bassss.'],
    son: (n) => `${n} set. Saray seninle gurur duyuyor.`, sonRekor: 'Yeni rekor. Bu tacı artık sen tak.'
  }],
  biber: ['sert', {
    ilk: 'BEN BİBER! İki kiloyum ama kalbim iki ton! İlk antrenmanı seç, hemen!', bitti: 'Bitti! Zaten halterler benden korkmuştu.', yorgun: 'Yorgun musun? Tamam, bugün hafif. Kim laf ederse karşısında BENİ bulur.', donus: 'Geldi! Yerine göz dikenleri ben kovaladım. Hafif başla.',
    hedef: (n) => `${n} gün! HAV! Bu mahallede bizden iyisi yok!`, rekor: (ad, k) => `${ad} rekoruna ${k} kilo! Formun sağlamsa ısır onu!`, bugun: (g) => `Bugün ${g}! Tut beni, halterlere dalacağım!`, dinlen: (g) => `Dinlenme mi? Peki. Ama bir gözüm açık. Sırada ${g}.`,
    molaArtti: (k) => `${k} kilo fazla! Benim ağırlığımdan çok, haberin olsun!`, molaSon: 'SON SET! HAV HAV HAV! BAS!', hazirlan: 'Titriyorum! Korkudan değil, heyecandan! Kalk!', bas: 'HAVVV BASSSS!', mola: ['Mola mı? Ben molada bile düşmana bakıyorum.', 'Su iç. Çabuk değil, SERT iç.', 'O bara dik dik bak. Kimin patron olduğunu bilsin.'],
    zorluk: 'Bitti! Doğruyu söyle, son set nasıldı?', son: (n) => `${n} set! Salon bizim!`, sonRekor: 'REKOR! HAV! Sıradaki kim? KİM?', yorum: { iyi: () => 'Her şey yolunda! Yine de tetikteyim.' }
  }],
  fistik: ['tatli', {
    ilk: 'Ben Fıstık. Çantaya sığarım ama kalıba sığmam. İlk antrenmana hazır mıyız?', bitti: 'Bitti! Boyumuzdan büyük iş yaptık.', yorgun: 'Bugün pil az, anladım. Hafif geçelim, havamız yerinde kalsın.', donus: 'Oo, kimleri görüyorum! Kısa bir seansla havamızı atalım.',
    hedef: (n) => `${n} gün geldin, hedef tamam. Gözlük tak, parlıyoruz.`, bugun: (g) => `Bugün ${g}. Ben havayı attım, sıra sende.`, dinlen: (g) => `Bugün çantada gezme günü. Sırada ${g} var.`, molaArtti: (k) => `${k} kilo fazla mı? Benden ağır, bayıldım!`,
    molaSon: 'Son set, havamızı atalım. Bassss!', hazirlan: 'Fiyonklar sıkı mı? Birazdan sıra sende.', bas: 'Minik ama bassss!', mola: ['Nefes al. Karizma yerinde.', 'Su iç, sonra saçını savur.', 'Bizi izliyorlar, belli etme.'],
    son: (n) => `${n} set! Küçük köpek, kocaman gurur.`, sonRekor: 'REKOR! Topuklu giysem bu kadar yükselmezdim!'
  }],
  bulut: ['tatli', {
    ilk: 'Merhaba! Ben Bulut! İlk antrenman mı? En sevdiğim şey! Her şey en sevdiğim şey!', bitti: 'Bitti mi? Harikaydı! Yarın da harika olacak!', yorgun: 'Yorgun musun? Gel, bana yaslan, yumuşağım. Bugün hafif olsun.', donus: 'Geldin geldin geldin! Kısacık bir seans yapalım mı? Lütfen?',
    hedef: (n) => `${n} gün! ${n} kere sevindim, şimdi bir daha seviniyorum!`, bugun: (g) => `Bugün ${g} varmış! Ne olduğunu bilmiyorum ama bayılıyorum!`, dinlen: (g) => `Bugün dinleniyoruz! Yan yana yatmak da spor sayılmaz mı? Sırada ${g} var!`,
    molaArtti: (k) => `${k} kilo fazla! Pofuduk kucak hak ettin!`, molaSon: 'Son set mi? Heyecandan tüy döktüm! Bassss!', hazirlan: 'Az kaldı, az kaldı, az kaldı!', bas: 'YAŞASIN BASSSS!', mola: ['Çok iyisin. Bunu her molada söyleyeceğim.', 'Su iç! Ben de içtim! Her yer ıslandı!', 'Nefes al, gülümse. Bak, ben hep öyleyim.'],
    son: (n) => `${n} set! Hepsini tek tek alkışladım!`, sonRekor: 'REKOR! Her yerde tüy var, sevinçten!'
  }],
  pamuk: ['tatli', {
    ilk: 'Ben Pamuk. Küpeler, suluk, kulaklık, hepsi uyumlu. İlk antrenmana hazırım, ya sen?', bitti: 'Bitti ve tek tüyüm bozulmadı. Sen de harikaydın!', yorgun: 'Bugün pofuduk bir gün. Hafif geçelim, güzelliğimiz yerinde kalsın.', donus: 'Yeni küpelerimi göstereceğim diye bekledim! Kısa bir seans yapalım mı?',
    hedef: (n) => `${n} gün, hedef tamam! Bunu yeni bir kurdeleyle kutlarız.`, bugun: (g) => `Bugün ${g}. Kombinim hazır, setler de senden.`, dinlen: (g) => `Bugün tüy bakımı ve dinlenme. Sırada ${g} var.`, molaArtti: (k) => `${k} kilo fazla! Küpelerim şıngırdadı!`,
    molaSon: 'Son set! Suluğumu bıraktım, seni izliyorum. Bassss!', hazirlan: 'Kulaklığı tak, şarkımız başlıyor.', bas: 'Işıl ışıl bassss!', mola: ['Pipetli suluk hayat kurtarır. Bir yudum al.', 'Havluyu omuza at, asıl hava orada.', 'Nefes al. Güzel poz, güzel form.'],
    son: (n) => `${n} set! Bu antrenmanın tacı eksikti, takıyorum.`, sonRekor: 'REKOR! Bütün taşlarım parladı!'
  }]
};
export const SOZ = Object.fromEntries(Object.entries(KARAKTER).map(([k, [temel, s]]) => [k, { ...TEMEL[temel], ...s, yorum: { ...TEMEL[temel].yorum, ...s.yorum } }]));
