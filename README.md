# Gym ve Food

Antrenman ve beslenme takibi tek uygulamada. Yalnız telefon düzeni var. Hesap zorunlu değil, kayıtlar kullanılan telefonda durur ve internetsiz çalışır. Sunucuya yalnız isteğe bağlı iki şey gider.

**Hesap ve otomatik yedek** (`ortak/hesap.js`, `ortak/sifre.js`): kullanıcı adı ve şifre, e-posta yok. Şifre telefondan çıkmaz; ondan türetilen giriş anahtarının özeti sunucuda durur. Yedek telefonda AES-GCM ile şifrelenir, projeyi yöneten de okuyamaz. Şifre ve kurtarma kodu birlikte kaybolursa yedek açılamaz. Şema: `hesap_ve_yedek` migration'ı.

**Sürü**: sürüye katılanın takma adı ve günlük sayıları (antrenman, set, toplam kilo, rekor, öğün sayısı, hedef tuttu mu) Supabase'deki `gym-food-suru` projesine gönderilir. Kilo, yenenler, kalori ve harcama gönderilmez. Akıştaki mesajlar telefonda şifrelenir: davet kodunun son 12 harfi (sır) mesaj anahtarıdır ve sunucuya hiç gönderilmez, sunucu yalnız `s1:` ile başlayan şifreli yazıyı kabul eder. 30 gün sonra silinirler. Kurucu davet kodunu yenileyebilir. Rekorda hareketin adı ancak kişi açarsa görünür. Bildirimler Web Push ile gider: sıra `ic.kuyruk`, gönderici `bildir` işlevi, akşam 20.30 ve sabah 10.00 işleri pg_cron'da (`akis_bildirim_lig` migration'ı). Zincir kuralı hem `ortak/suru-hesap.js`'te hem `ic.zincir_bul`'da yazılıdır, ikisi birlikte değişmeli. Tablolar dışarıya kapalıdır, uygulama yalnız `suru_*` işlevlerini çağırır; şema projedeki `suru_kurulumu` migration'ındadır.

- `index.html`, `ana/` ana ekran ve ortak yedek
- `gym/` antrenman bölümü, Trak Fitness'tan (haktanerk/antrenmanlistesi)
- `food/mutfak.js` dolap, tarifler ve kişinin kendi ürünleri; `food/tus.js` miktar tuş takımı; `food/surukle.js` basılı tutma ve sürükleme; `food/duzen.js` alt menü, Bugün kartları ve su düğmeleri (`duzen`, `dolapSira`). Dolapta dokununca eklenen miktarı yalnız kişi değiştirir (`elle`). Öğünler malzemelerini 45 gün saklar, sonra yalnız toplam kalır.
- `ortak/karakter.js` bütün uygulamada ortak köpek ve takma ad (`gym-food-ben`). Yeni köpek eklemek: buraya, `gym/js/sozler.js` ve `food/sozler.js`'e sözleri, `gym/gorsel/<ad>-<poz>[-ember|-glacier].webp` görselleri, `food/dolap.js`'e şapka yerleri ve sunucuda `uye_avatar_check`. Görseller Gemini ile üretildi
- `gym/js/hafif.js` hafif hafta: ne zaman önerileceği, set ve kilo azaltma. Hafif seanslar `workout_data.hafif` ile işaretlenir, düşük kiloları "son kilo" sayılmaz.
- `gym/js/aylik.js` aylık özet görseli. Çizim yardımcıları `gym/js/paylasimkarti.js` içinde.
- `ana/karsila.js` ilk açılış: tarayıcıdaysa ana ekrana ekleme, köpek, takma ad, davet kodu, hesap.
- `gym/js/kopek.js` köpeğin Gym'de ne zaman ne diyeceği
- `ana/karsila.js` ilk açılış: köpek, takma ad, hesap
- `gym/css/telefon.css` telefon düzeni: dokunma boyutları, çentik boşlukları, alt menü
- `food/` beslenme bölümü, Kilo Takip'ten (ambitiousslime/kilo-takip)
- `ortak/kopru.js` iki bölümün birbirinin verisine dokunduğu tek yer

## Köprünün kuralları

- Gym'de biten antrenman Food'un egzersiz listesine bir kez eklenir ve o günün su hedefini artırır. Food'un kullanılmaya başlandığı günden öncekiler eklenmez.
- Yakılan kalori yemek hedefine eklenmez. Food'un hedefi sporu zaten içerir, eklense iki kez sayılırdı.
- Kilo ortaktır. Food kurulduktan sonra doğru kayıt Food'dakidir.

## Çalıştırma

```bash
python3 -m http.server 8930
```

```bash
node --test testler/
```

Yayınlamadan önce dosya listesini ve sürümü yenile, yoksa telefonlar eski sürümde kalır:

```bash
node araclar/surum.mjs
```
