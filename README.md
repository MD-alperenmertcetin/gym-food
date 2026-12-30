# Gym ve Food

Antrenman ve beslenme takibi tek uygulamada. Yalnız telefon düzeni var. Hesap zorunlu değil, kayıtlar kullanılan telefonda durur ve internetsiz çalışır. Sunucuya yalnız isteğe bağlı iki şey gider.

**Hesap ve otomatik yedek** (`ortak/hesap.js`, `ortak/sifre.js`): kullanıcı adı ve şifre, e-posta yok. Şifre telefondan çıkmaz; ondan türetilen giriş anahtarının özeti sunucuda durur. Yedek telefonda AES-GCM ile şifrelenir, projeyi yöneten de okuyamaz. Şifre ve kurtarma kodu birlikte kaybolursa yedek açılamaz. Şema: `hesap_ve_yedek` migration'ı.

**Sürü**: sürüye katılanın takma adı ve günlük sayıları (antrenman, set, toplam kilo, rekor, öğün sayısı, hedef tuttu mu) Supabase'deki `gym-food-suru` projesine gönderilir. Kilo, yenenler, kalori ve harcama gönderilmez. Tablolar dışarıya kapalıdır, uygulama yalnız `suru_*` işlevlerini çağırır; şema projedeki `suru_kurulumu` migration'ındadır.

- `index.html`, `ana/` ana ekran ve ortak yedek
- `gym/` antrenman bölümü, Trak Fitness'tan (haktanerk/antrenmanlistesi)
- `gym/js/kopek.js` antrenman arkadaşı: karakterler ve sözleri (görselleri Gemini ile üretildi)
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
