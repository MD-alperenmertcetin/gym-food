# Gym ve Food

Antrenman ve beslenme takibi tek uygulamada. Yalnız telefon düzeni var. Sunucusu ve hesabı yok, kayıtlar yalnız kullanılan telefonda durur ve internetsiz çalışır.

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
