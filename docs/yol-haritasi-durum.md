# Yol Haritası Durumu: Marius Hills Ay Üssü

Kaynak: [EarthBase Hackathon · Yol haritası](https://earthbasespace.github.io/hackathon/yol-haritasi.html) (8 faz). Durum: 18 Aralık 2026 (akşam). Son teslim: 26 Aralık 07.00.
Her fazın **"Bitti sayılır"** maddeleri tek tek işaretlendi. ✅ tamam · 🟡 kısmen · ❌ yok.

> **18 Aralık akşamı güncellemesi:** Oyun modu yazıldı (ızgaraya yerleştirme, 24 yapı, bağlanma, komşuluk, mesafe, günlük kaynaklar, olaylar, başarı yüzdesi). Faz 2 kararları verildi. Kalan büyük iş Faz 3 (Tripo modelleri) ve Faz 6–7.

## Faz 0 · Kurulum: 🟡
- ✅ Sahne tarayıcıda açılıyor · ✅ `CLAUDE.md` · ✅ `devir-notu.md` · ✅ `karar-gunlugu.md`
- ❌ Tripo girişi ve bakiye (takımın bilgisayarında: `npx -y tripo-cli login --region ov`)
- ❌ Kit dosyaları klasörde (yarışma kitinin 5 dosyası)

## Faz 1 · Anlama ve araştırma: ✅
- ✅ Araştırma özeti (veri belgesi) · ✅ En az 3 kaynak (LROC, Diviner, SELENE, GRAIL, BVAD, FSP, RFC…)
- ✅ Bölge seçildi: Ay, Marius Hills çukuru · ✅ Kararlar günlükte · ✅ Sayılar `js/config.js`'te kaynaklı

## Faz 2 · Planlama: ✅
- ✅ Kural tablosu ve ekran taslağı (`docs/faz2-karar-kartlari.md`) · ✅ Kararlar günlükte · ✅ Açık sorular listeli
- 🟡 Takım onayı: kartları takımla gözden geçirin

## Faz 3 · Varlıklar: 🟡
- ✅ 24 yapı + 4 astronot + güneş tarlası için promptlar ve üretim betiği hazır; GLB gelince oyunda otomatik yer alır
- ❌ Modeller üretilmedi (Tripo kredisi ve girişi takımda) · ✅ İnceleme sayfası (`inceleme.html`: döndür, yakınlaş, tel kafes, Tripo/basit durumu)

## Faz 4 · Çekirdek: ✅ (ilk sürüm)
- ✅ Yerleşim değişince sayılar değişiyor · ✅ Bağlantısız modül gri ve çalışmıyor
- ✅ 10 günde kazanma / kaybetme · ✅ Olaylar geri sayımla geliyor
- ✅ 24 yapı 10 güne sığıyor (yapım toplamı 382 saat, kapasite 480 saat) · ✅ Koridor kolları komşu modüllere uzanıyor · ✅ Komşuluk ve mesafe verimi etkiliyor
- 🟡 Denge: takım oynayıp ayarlamalı (`js/game/data.js`)

## Faz 5 · Arayüz: ✅ (ilk sürüm)
- ✅ Yaşam / Enerji / Görev grupları, çubuk + sayı + günlük ±, %20 altı yanıp söner
- ✅ "Mürettebat: 4 · Gün X/10", Günü bitir, inşaat kuyruğu, olay şeridi, NASA/Oyun rozetleri
- ✅ Yerleştirmeden önce yeşil/kırmızı kare ve +/− önizleme; sağ tık ile vazgeçme
- ✅ Kaynak satırına tıklayınca üretim/tüketim dökümü · ✅ Açılış ekranı (hikâye + nasıl oynanır, "?" ile yeniden) · ✅ "Sıradaki adım" ipucu

## Faz 6 · Test ve cila: 🟡
- ✅ Otomatik tarayıcı testi: tüm görünümler, gece/gündüz, üç enerji seçeneği hatasız
- ❌ Takım dışından 2 kişi · ✅ Telefon düzeni (alt sekmeler, dokunmatikte iki dokunuşla kurma; 390 px'te test edildi) · ❌ Test notları belgesi

## Faz 7 · Yayın ve sunum: 🟡
- 🟡 Herkesin açabileceği bağlantı: GitHub deposu + Pages (yükleme aşamasında)
- ✅ İnternetsiz yedek demo (Three.js `vendor/`'da) · ❌ 60 sn ekran kaydı
- ✅ Veri sayfası (`veri-belgesi.md`) · 🟡 Sunum taslağı var, slaytlar yok

## Sitede işaretlenebilecek fazlar
Dürüst işaretleme: **Faz 0** (eksik kit dosyaları tamamlanınca) ve **Faz 1**. Site, bir fazı işaretleyince öncekileri de işaretler; Faz 2 ve sonrası yukarıdaki eksikler kapanınca işaretlenmeli.
