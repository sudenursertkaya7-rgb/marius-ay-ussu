# Karar Günlüğü — Marius Hills Ay Üssü

Her önemli kararı buraya ekleyin: **ne** karar verdik, **hangi seçenekler** vardı, **neden** bunu seçtik, **hangi veriye** dayandık.
En yeni karar en üstte.

| Tarih | Karar | Değerlendirilen seçenekler | Gerekçe | Veri / kaynak | Kim |
| --- | --- | --- | --- | --- | --- |
| 2026-12-18 | **Faz 2 kararları:** 24 yapı · 10 gün · 4 kişi · iki katlı ızgara (yüzey + çukur tabanı) · 4 olay (Ay gecesi, güneş patlaması, mikrometeor, arıza) · tur tabanlı | 14 gün; 6 kişi; yalnızca yüzey | Yarışma önerileri + projemizin farkı olan çukur. Tüm kartlar: `docs/faz2-karar-kartlari.md` | Yarışma Görev sayfası; NASA BVAD | |
| 2026-12-18 | Oyun modu (Faz 4–5) ana mod oldu; eski sabit üs "Sergi" modunda kalıyor | Sergi modunu kaldırmak | Enerji karşılaştırması ve kesit sunumda değerli | Takım kararı | |
| 2026-12-18 | Görüntü kalitesi seçilebilir; Tripo modelleri basit şekillerin yerine geçer | Tek kalite; yalnızca kodla çizilen modüller | Sunumda etkileyici görüntü (Ultra), zayıf bilgisayarda akıcılık (Normal). Tripo modelleri gelmezse simülasyon yine çalışır. Asansör şaftı kodla kalır (hareketli kabin) | Görsel karar | |
| 2026-12-18 | Kesit görünümünde modüller kesilmez; kaya dilimi şema olarak çizilir | Her şeyi kes; yalnız araziyi kes | Yaşam modüllerinin çoğu z > 0 yarısında; kesilince kesit boş görünüyordu. Kaya dilimi katman çizgileri ve derinlik ölçüleriyle mimari sunuma uygun | Görsel karar | |
| 2026-12-18 | İniş pisti ~1 km uzağa taşındı, arazi 2,4 km'ye büyütüldü | 640 m (eski); ≥ 1 km | Roket egzozunun kaldırdığı toz üsse ulaşmasın (README'deki kuralla uyum) | Takım kuralı | |
| 2026-12-18 | Gece enerjisi üç seçenekle karşılaştırılıyor; öneri: **fisyon + küçük batarya** | Li-iyon 12 MWh; RFC 18 MWh; fisyon 40 kWe + 0,5 MWh batarya | 1 yıllık simülasyon (120 kW güneş, tasarruf modu açık): Li-iyon kesintisiz ama ~86 t; RFC ~51 t ama %39 verim yüzünden 120 kW güneşle 111 saat kesinti, ≥ 130 kW gerekiyor; fisyon kesintisiz ve ~10 t. Tasarruf modu kapalıyken (46,7 kW) 40 kWe yetmiyor: tasarruf modu zorunlu kalır | NASA FSP (40 kWe, < 6 t); NASA/TM-20210014627 (RFC %39); JPL 2026 (Li-iyon 125–150 Wh/kg); `simulateYear()` | |
| 2026-12-11 | Batarya kapasitesi 12 MWh (varsayım) | 6,5 MWh; 12 MWh; küçük nükleer reaktör | Gece yükü ~29 kW × ~354 saat ≈ 10,3 MWh. 6,5 MWh ile simülasyonda gece yarısında enerji kesildi. 12 MWh çok ağır (Li-iyonla onlarca ton); alternatif olarak yenilenebilir yakıt hücresi ya da nükleer güç ileride değerlendirilecek | `js/sim.js` simülasyon sonucu | |
| 2026-12-11 | Gece tasarruf modu varsayılan açık | Sürekli tam yük; gece tasarruf | Sera LED'i kısılır, laboratuvar kapanır: gece yükü 46,7 kW'tan 29 kW'a iner | `js/config.js` | |
| 2026-12-11 | Tünel "bonus"; üs tünelsiz de çalışır | Üssü tünele kurmak; çıkıntı altına kurmak | Tünelin açık ve erişilebilir olduğu doğrulanmadı; çıkıntı LRO görüntüleriyle doğrulandı | LROC NAC (PIA14004) | |
| 2026-12-11 | Ekip 6 kişi, görev 1 yıl | 4 / 6 / 8 kişi | Modül sayısı ve oksijen ihtiyacı için gerçekçi ölçek | NASA BVAD: 0,82 kg O₂/kişi/gün | |
| 2026-12-11 | Yaşam modülleri çıkıntının en derin yerinde | Çukur ortası; çıkıntı altı | Ortası açık gökyüzüne bakar (radyasyon, mikrometeor); çıkıntı altında 25 m kaya kalkan | SELENE: tavan ~25 m | |
| 2026-12-11 | Yer çekimi tüm sahnede 1,62 m/s² | Konuma göre farklı değer | Aday konumlar arasındaki fark < %0,5, ihmal edilebilir | GRAIL GRGM1200A | |
| 2026-12-11 | Konum: Marius Hills çukuru | Güney kutbu (Shackleton), Sükûnet Denizi çukuru, Reiner Gamma, Marius Hills | Ay'da bulunan ilk çukur; doğal radyasyon ve sıcaklık koruması; volkanik arazi; çoğu takımın seçmeyeceği bir yer. Reiner Gamma ~200 km güneyde, bonus istasyon için | LROC Pits Atlas, JAXA SELENE, NASA Diviner | |

## Açık sorular

- [ ] Çukur tabanındaki modüllerin kesin ölçüleri (kâğıt çizimi)
- [x] Gece enerjisi: batarya mı, yakıt hücresi mi, nükleer mi? → üçü de simülasyonda; öneri fisyon (2026-12-18)
- [ ] Fisyon reaktörünün üsse uzaklığı ve kalkanı (şu an ~500 m, regolit seti; kaynakla doğrulanacak)
- [ ] Güneş paneli kütlesi karşılaştırmaya eklenecek mi? (RFC daha çok panel istiyor)
- [ ] Gerçek yükseklik haritası (Moon Trek) indirilecek: araç hazır (`tools/dem_to_png.py`, data/README.md)
- [ ] Reiner Gamma istasyonu yapılacak mı (zaman kalırsa)?
