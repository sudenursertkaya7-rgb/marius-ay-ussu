# Yol Haritası Durumu: Marius Hills Ay Üssü

Kaynak: [EarthBase Hackathon · Yol haritası](https://earthbasespace.github.io/hackathon/yol-haritasi.html) (8 faz). Durum: 18 Aralık 2026.
Her fazın **"Bitti sayılır"** maddeleri tek tek işaretlendi. ✅ tamam · 🟡 kısmen · ❌ yok.

> **Önemli fark:** Yarışmanın beklediği oyun yapısı şu: oyuncu **24 yapıyı (zorunlu seviye) bir ızgaraya yerleştirir**; koridora bağlı olmayan modül çalışmaz, komşuluk ve mesafe verimi etkiler; oksijen, su, gıda ve enerji **her gün** yeniden hesaplanır; başarı yüzdesi ve kazanma/kaybetme vardır; sayılarda "NASA" / "Oyun" rozeti bulunur.
> Bizim projemiz şu an **sabit yerleşimli bir üs simülasyonu**: 15 modül, enerji ve oksijen hesabı, gece enerjisi karşılaştırması. Izgaraya yerleştirme, 24 yapı, su/gıda, bağlantı/komşuluk kuralları ve başarı yüzdesi **yok**. Faz 3 ve Faz 4 bu yüzden açık.

## Faz 0 · Kurulum: 🟡
- ✅ Boş sahne tarayıcıda açılıyor (sahne dolu, çalışıyor)
- ❌ Tripo bağlantısı ve kredi bakiyesi (kullanılmadı; modeller kodla çizildi)
- ❌ Kit dosyaları klasörde · ❌ `CLAUDE.md` · ❌ `devir-notu.md`
- ✅ `karar-gunlugu.md` var (docs/)

## Faz 1 · Anlama ve araştırma: ✅
- ✅ Araştırma özeti (veri belgesi) · ✅ En az 3 kaynak (LROC, Diviner, SELENE, GRAIL, BVAD, FSP, RFC…)
- ✅ Bölge seçildi: Ay, Marius Hills çukuru · ✅ Kararlar günlükte · ✅ Sayılar `js/config.js`'te kaynaklı

## Faz 2 · Planlama: 🟡
- 🟡 Kural tablosu: enerji/oksijen kuralları var; **yapı listesi (24), açılma günü, inşaat kapasitesi, bağlanma/komşuluk/mesafe tablosu, başarı formülü, kaybetme koşulu, simülasyon süresi (10/14 gün), moral kuralı yok**
- ✅ Ekran taslağı (tek panel) · ✅ Kararlar günlükte · 🟡 Açık sorular günlükte listeli

## Faz 3 · Varlıklar: ❌
- ❌ 24 yapı model olarak üretilmedi (şu an 15 modül, basit geometri)
- ❌ Mürettebat modelleri (6) · ❌ Model kaydı / harcanan kredi · ❌ İnceleme sayfası
- ✅ Modüller 3D olarak sahnede görünüyor

## Faz 4 · Çekirdek: ❌
- ❌ Yerleşim değişince sayılar değişmiyor (yerleşim sabit) · ❌ Bağlantısız modül gri değil
- ❌ Kazanma/kaybetme yok · ❌ Olaylar ön uyarıyla gelmiyor (yalnızca gece uyarısı var)
- ❌ 24 yapının seçilen sürede sığması · 🟡 Koridorlar modüllere bağlı (görsel) · ❌ Komşuluk/mesafe etkisi

## Faz 5 · Arayüz: 🟡
- ✅ Tek ekran panel, renkli barlar, uyarılar · 🟡 Kaynak adları `config.js`'te var ama ekranda NASA/Oyun rozeti yok
- ❌ Su ve gıda göstergesi · ❌ Başarı yüzdesi · ❌ "Mürettebat: N · Gün X/Y" ve "Günü bitir"

## Faz 6 · Test ve cila: 🟡
- ✅ Otomatik tarayıcı testi: tüm görünümler, gece/gündüz, üç enerji seçeneği hatasız
- ❌ Takım dışından 2 kişi · ❌ Telefonda deneme notu · ❌ Test notları belgesi

## Faz 7 · Yayın ve sunum: 🟡
- 🟡 Herkesin açabileceği bağlantı: GitHub deposu + Pages (yükleme aşamasında)
- ✅ İnternetsiz yedek demo (Three.js `vendor/`'da) · ❌ 60 sn ekran kaydı
- ✅ Veri sayfası (`veri-belgesi.md`) · 🟡 Sunum taslağı var, slaytlar yok

## Sitede işaretlenebilecek fazlar
Dürüst işaretleme: **Faz 0** (eksik kit dosyaları tamamlanınca) ve **Faz 1**. Site, bir fazı işaretleyince öncekileri de işaretler; Faz 2 ve sonrası yukarıdaki eksikler kapanınca işaretlenmeli.
