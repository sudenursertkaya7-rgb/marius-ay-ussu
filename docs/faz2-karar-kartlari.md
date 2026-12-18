# Faz 2 · Karar kartları (Marius Hills Ay Üssü)

Tarih: 18 Aralık 2026. Seçilenler **kalın**. Önerilen seçenek yarışma sitesinin (Görev sayfası) başlangıç önerisidir. Değiştirmek için `js/game/data.js` dosyasındaki ilgili sayıyı düzenleyin ve kararı `karar-gunlugu.md`'ye yazın.

| # | Karar | Seçenekler | Seçilen | Neden |
| --- | --- | --- | --- | --- |
| 1 | Seviye | **Zorunlu 24** · Üst 35 | Zorunlu 24 | Jüri 24'e bakıyor; süre 26 Aralık 07.00 |
| 2 | Simülasyon süresi | **10 gün (zor)** · 14 gün (rahat) | 10 gün | Takım kararı (öneri) |
| 3 | Mürettebat | 1 · 2 · 3 · **4** · (senaryodaki 6) | 4 kişi | Yarışma 1–4 kişi diyor; her astronot ayrı Tripo modeli |
| 4 | Izgara | **Yüzey + çukur tabanı** · Yalnızca yüzey | İki katlı ızgara | Projemizin farkı: çukur oyun kuralı olur |
| 5 | Olaylar | **Ay gecesi** · **Güneş patlaması** · **Mikrometeor** · **Ekipman arızası** | Dördü de | Takım kararı |
| 6 | Kütle bütçesi | Açık · **Kapalı** | Kapalı | Yarışma önerisi |
| 7 | Zaman akışı | **Tur tabanlı ("Günü bitir")** · Otomatik akış | Tur tabanlı | Yarışma önerisi; 1x/2x yok |
| 8 | Açılma günleri | **Yarışma tablosu** (1.–4. gün) | Yarışma tablosu | Değişiklik yok |
| 9 | İnşaat kapasitesi | **Aynı anda 2** (günde 48 ekip-saat) | 2 | Yarışma önerisi |
| 10 | Adet sınırı | **Yarışma önerisi** (iniş, merkez, revir 1; reaktör, rafineri, sığınak, bilim 1–2; koridor, yol sınırsız) | Öneri | — |
| 11 | Sökme / taşıma / yön | **Sökme 1/4 süre**, yön süresiz; taşıma = sök + yeniden kur | Öneri | Taşıma ayrı düğme değil |
| 12 | Bağlanma | **Basınçlı modül, koridor / hava kilidi / asansöre bitişik gruptaysa çalışır**; değilse gri | Öneri | Yarışma: "üssün tek parça olması gerekmez" |
| 13 | Güç menzili | **Kaynak ve rölelerden 3 kare, menzil genişletici 6 kare**; çukur tabanı asansör hücresi beslenirse beslenir | Oyun kuralı | "Her kararın bedeli": reaktör uzakta ise röle gerekir |
| 14 | Komşuluk | **Yarışma tablosu**, her çift ±%10, toplam en çok ±%20 | Öneri | Temiz/kirli alan kuralı (NASA NextSTEP) |
| 15 | Mesafe | **Reaktör yaşam alanından ve asansör girişinden en az 3 kare**; iniş alanı 3 kare içindeki yapıları %10 aşındırır | Öneri | NASA: reaktör habitattan ~1 km; Apollo 12 tozu Surveyor 3'ü aşındırdı |
| 16 | Çukur kuralları | **Kaya tavanı altı (mor kareler) radyasyondan korunaklı; çukurdaki basınçlı modüller %20 az ısıtma ister; çukurun açık kısmındaki sera gündüz +%10** | Oyun kuralı (dayanağı NASA verisi) | LRO Diviner: çukur içi ~17 °C sabit |
| 17 | Gece-gündüz | **Ay gecesi 6. gün başlar**, oyun sonuna dek sürer (14,8 günlük gece) | Oyun kuralı | Güneş tarlası gece 0 kW |
| 18 | Depolama | **Su deposu 120 kg (+200/sıvı deposu), gıda 80 kg (+150/kargo deposu)** | Oyun kuralı | Depoların bir işi olsun |
| 19 | Başarı formülü | **Yaşam 30 · Yapı 30 · Mürettebat 15 · Enerji 15 · Az ikmal 10** | Yarışma örneği | Kaynak tükenirse başarı yarıya düşer |
| 20 | Kaybetme | **Oksijen, su ya da gıda sıfır → oyun biter** | Yarışma kuralı | — |
| 21 | Moral | **0–100, başlangıç 80**; uyku yeri yetiyorsa +3, yetmiyorsa −5; hijyen varsa +2, yoksa −3; reaktör yakınsa −5. Verim = %70 + %30 × moral | Oyun kuralı | Yarışma moral kuralı |
| 22 | İkmal | **İniş alanı çalışıyorsa 5. gün** +10 kg O₂, +40 kg su, +30 kg gıda; her ikmal "Az ikmal" puanından −5 | Oyun kuralı | Bedeli var: puan kaybı |

## Sayılar ve rozetler

| Değer | Sayı | Rozet | Kaynak |
| --- | --- | --- | --- |
| Oksijen ihtiyacı | 0,84 kg/kişi/gün | NASA | BVAD (NASA/TP-2015-218570 Rev2) |
| Su ihtiyacı | 2,5 kg/kişi/gün | NASA | 2,0 kg içme + ~0,5 kg yemek suyu (NASA, Ewert & Jugg 2019) |
| Gıda ihtiyacı | 1,8 kg/kişi/gün | NASA | NASA ASCEND 2023: %30 nemli paket gıda |
| Reaktör | 40 kWe | NASA | NASA Fission Surface Power |
| Su geri kazanımı | %98 | NASA | NASA ISS ECLSS (2023) |
| Yaşam desteği O₂ üretimi | 4 kg/gün | Oyun | — |
| Sera | 2,5 kg gıda + 0,3 kg O₂ /gün, 0,5 kg su | Oyun | — |
| Su rafinerisi | 4 kg/gün | Oyun | Marius ekvatorda: buz az, verim düşük tutuldu |
| Güneş tarlası | 20 kW gündüz | Oyun | — |
| Batarya | 3.000 kWh | Oyun | ≈ 21 t Li-iyon (140 Wh/kg, JPL 2026) |
| Başlangıç stoku | 30 kg O₂, 60 kg su, 65 kg gıda | Oyun | — |

## Denge testi (Faz 4)

Kodla oynatılan iki deneme (10 gün):
- **Makul oyuncu** (önce yaşam desteği + uyku + koridor, reaktör röleyle): 10 günü bitirdi, 22/24 yapı, **%77**.
- **Özensiz oyuncu** (koridor yok, reaktör girişte): 6. günde su bitti, **%13**.

Yarışmanın beklentisi: çoğu oyun %40–50, iyi oyun %80.

## Açık sorular

- Taşıma ayrı bir düğme olsun mu (şu an: sök + yeniden kur)?
- Üst seviye (35 yapı) denenecek mi? Süre yetmeyebilir.
