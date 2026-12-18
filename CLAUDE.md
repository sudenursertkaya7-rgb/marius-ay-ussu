# Marius Hills Ay Üssü — Claude için proje notu

- Dil: Türkçe. Kullanıcıya karar kartıyla seçenek sun, önerileni işaretle.
- Proje: EarthBase Milli Ay Üssü hackathonu. Tarayıcıda çalışan 3D Ay üssü oyunu/simülasyonu (Three.js 0.170, `vendor/` içinde; derleme adımı yok).
- Her yeni sayı `js/game/data.js` (oyun) ya da `js/config.js` (sergi) dosyasına, kaynağıyla birlikte girer. NASA verisi "NASA", takım kuralı "Oyun" rozeti alır. Uydurma sayı yok.
- Her karar `docs/karar-gunlugu.md`'ye yazılır; her faz sonunda `devir-notu.md` güncellenir.
- Motor (`js/game/engine.js`) DOM'dan bağımsızdır; değişiklikten sonra Node ile 10 günlük deneme oynat, dengeyi kontrol et.
- Tripo modelleri: `node tools/tripo-uret.mjs plan|uret`; kredi harcamadan önce kullanıcı onayı.
- Yerel çalıştırma: `python -m http.server 8000`.
