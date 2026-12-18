# Kullanılan Veriler ve Nedenleri — Marius Hills Ay Üssü

*Teslim maddesi 3: tek sayfa. PDF'e çevirip Drive'a yükleyin ya da bu dosyanın GitHub linkini verin.*

**Amaç:** Simülasyondaki her sayı ölçülmüş bir NASA (ya da JAXA) verisine veya açıkça yazılmış bir varsayıma dayanır.

| Veri | Simülasyonda kullanımı | Değer | Kaynak |
| --- | --- | --- | --- |
| Çukur konumu | Güneş ve Dünya'nın gökyüzündeki yönü | 14,0917° K, 303,2299° D | NASA LRO / LROC Pits Atlas — lroc.asu.edu/atlases/pits/1 |
| Çukur çapı ve çıkıntı | 3D çukur geometrisi | ~65 m, çıkıntı var | NASA LRO NAC görüntüsü (PIA14004) |
| Derinlik, tavan kalınlığı | 3D çukur geometrisi | ~90 m, ~25 m | JAXA SELENE (Kaguya) |
| Taban yüzeyi | Kaya blokları | Düz, kaya bloklarıyla kaplı | LROC Pits Atlas |
| Çukur içi sıcaklık | Panel: çukur içi sıcaklık | ~17 °C (gölgede, sabit) | NASA LRO Diviner (Horvath vd., 2022; Sükûnet çukuru) — Marius için varsayım |
| Yüzey sıcaklığı | Panel: yüzey sıcaklığı | +127 °C / −173 °C | NASA LRO Diviner |
| Yer çekimi | Astronot zıplaması | 1,62 m/s² | NASA GRAIL (GRGM1200A) |
| Gün-gece döngüsü | Güneş hareketi, enerji | 29,53 Dünya günü | Ay'ın sinodik ayı |
| Oksijen tüketimi | O₂ dengesi | 0,82 kg/kişi/gün | NASA BVAD (NASA/TP-2015-218570) |
| Li-iyon batarya | Gece depolama kütlesi | 125–150 Wh/kg (modül) | JPL, Brandon vd., Space Power Workshop 2026 |
| Rejeneratif yakıt hücresi | Verim ve kütle | ~%39 gidiş-dönüş (Ay ekvatoru, 25 kW); Li-iyonun 2–3,4 katı enerji/kütle hedefi | NASA/TM-20210014627; NASA GCD RFC yıllık değerlendirme 2023 |
| Fisyon reaktörü | Sabit güç, kütle | ≥ 40 kWe, < 6 t, 10 yıl (yeni hedef LR-1: 100 kWe, 2030) | NASA Fission Surface Power projesi; NASA–DOE, Ocak 2026 |
| Mürettebat ihtiyacı (oyun) | O₂, su, gıda | 0,84 · 2,5 · 1,8 kg/kişi/gün | NASA BVAD Rev2 (2022); Ewert & Jugg 2019; NASA ASCEND 2023 |
| Su geri kazanımı (oyun) | Su geri kazanım yapısı | %98 | NASA ISS ECLSS (2023) |
| Arazi yüksekliği | Çevre arazi | Plato, ovadan 100–200 m yüksek | NASA LRO LOLA |

**Takım varsayımları** (ayrıntı: karar günlüğü): 6 kişilik ekip; 120 kW güneş tarlası; Li-iyon 12 MWh / RFC 18 MWh / fisyon tampon bataryası 0,5 MWh; RFC için 350 Wh/kg; modül güç tüketimleri; çıkıntı altı boşluğun 45 m yarıçapı; tünel uzunluğu 60 m.

**Neden bu veriler?** Konum seçimini (radyasyon ve sıcaklık koruması), enerji tasarımını (14,8 günlük gece) ve mimariyi (çukur ölçüleri) doğrudan belirledikleri için. Enerji verileri, en zor sorunu (gece) üç gerçek teknolojiyle sayısal olarak karşılaştırmamızı sağladı.

**Bilinen sınırlar:** Tünelin varlığı doğrulanmadı · Marius çukurunun iç sıcaklığı doğrudan ölçülmedi · Ay ekseninin 1,5° eğikliği ve libration ihmal edildi · arazi şimdilik yaklaşık (kraterler ve tepeler temsilî); Moon Trek yükseklik verisi için dönüştürme aracı hazır · güneş paneli kütlesi enerji karşılaştırmasına dahil değil.
