# Marius Hills Ay Üssü — 3D Simülasyon

Milli Ay Üssü Hackathon'u (Aralık 2026) için tarayıcıda çalışan, NASA verisine dayalı 3D Ay üssü simülasyonu.
Üs, Ay'da keşfedilen ilk çukur olan **Marius Hills çukurunun** (14,09° K, 303,23° D) içinde, kaya çıkıntısının altında.

## Proje

- **Yarışma:** Milli Ay Üssü App Tasarımı Yarışması (Hackathon), 26 Aralık 2026 teslim
- **Senaryo:** 6 kişilik ekip, 1 yıllık bilim görevi (lav tüpü ve volkanik arazi araştırması)
- **Konum:** Marius Hills çukuru, Oceanus Procellarum. Ay'da bulunan ilk çukur.
- **Neden burası:** Çukur ve çıkıntı, radyasyona, mikrometeorlara ve aşırı sıcaklıklara (+127 °C / −173 °C) karşı doğal bir kalkan sağlar. Gölgedeki çukur içi sıcaklığı yaklaşık 17 °C'de sabit kalır.
- **Bonus fikir:** Yaklaşık 200 km güneydeki Reiner Gamma manyetik anomalisinde küçük bir araştırma istasyonu

### Üssün katları

| Kat | Modüller |
| --- | --- |
| 0 · Yüzey | Güneş tarlası, enerji deposu, iletişim anteni, gezici garajı, heliostat, iniş pisti (≥ 1 km uzakta) |
| 1 · Şaft | ~90 m asansör ve merdiven, hava kilidi, toz odası, teknik kanal |
| 2 · Çukur tabanı | Yaşam modülü (6 kabin), ortak alan, sera, laboratuvar, sağlık ve egzersiz, yaşam destek (ECLSS), atölye ve depo |
| 3 · Tünel (bonus) | Fırtına sığınağı, uzun süreli depo; tünelin varlığı henüz doğrulanmadı |

### Teslim belgeleri

- [Kullanılan veriler ve nedenleri](docs/veri-belgesi.md)
- [Karar günlüğü](docs/karar-gunlugu.md)
- [Sunum taslağı](docs/sunum-taslagi.md)
- [Yol haritası durumu (fazlar)](docs/yol-haritasi-durum.md)
- [Faz 2 karar kartları](docs/faz2-karar-kartlari.md)

## Nasıl oynanır? (Oyun modu)

1. Soldaki menüden bir yapı seç, ızgarada bir kareye tıkla. Kare yeşilse kurulabilir; yanında oksijen, su, gıda, güç ve başarıya etkisi görünür. **R** döndürür, **sağ tık / Esc** vazgeçer.
2. İki ızgara var: **yüzey** ve **çukur tabanı** (asansörle bağlı). Mor kareler kaya tavanın altı: güneş patlamasından korunaklı.
3. Basınçlı modüller koridor ya da hava kilidiyle bağlanmazsa **gri** olur ve çalışmaz. Güç gerektiren yapılar reaktör, güneş tarlası ya da röle menziline girmeli.
4. **Günü bitir** ile gün ilerler: inşaatlar ilerler, kaynaklar hesaplanır, olaylar olur. 10 gün sonunda ya da bir kaynak biterse rapor çıkar.
5. Hedef: zorunlu 24 yapıyı kurup mürettebatı (4 kişi) 10 gün yaşatmak; başarı yüzdesi %80.

Telefonda alttaki **Yapılar** ve **Durum** sekmeleri menüyü ve göstergeleri açar; bir kareye ilk dokunuş önizler, ikinci dokunuş kurar. Göstergelerdeki oksijen, su, gıda ve güç satırına tıklayınca kalem kalem döküm açılır. Modelleri yakından görmek için: `inceleme.html`.

Üstteki **Sergi** düğmesi, takımın tasarladığı sabit üssü (kesit, gece enerjisi karşılaştırması) gösterir.

## Neler var?

- Gerçek ölçülerle çukur: 65 m çap, 90 m derinlik, 25 m kaya tavan, çıkıntı altı boşluk ve (doğrulanmamış) tünel
- 4 katlı üs: yüzey, şaft, çukur tabanı, tünel; her modüle tıklayınca bilgi kartı
- Gerçek güneş hareketi: 14° enlemde ~14,8 gün gündüz, ~14,8 gün gece
- Dünya gökyüzünde gerçek yönünde (~32° yükseklik, doğu-güneydoğu)
- Kontrol paneli: enerji, depo, oksijen, sıcaklık, uyarılar
- **Gece enerjisi seçenekleri:** Li-iyon, rejeneratif yakıt hücresi (RFC), fisyon reaktörü; güneş tarlası kaydırıcısı ve 1 yıllık karşılaştırma tablosu (kesinti saati, en düşük depo, kütle)
- Kesit görünümü: kaya dilimi, lav katmanları, derinlik ölçüleri ve kat etiketleri
- Modül etiketleri, tıklayınca vurgu ve bilgi kartı
- Güneşi izleyen paneller, seraya ışık yansıtan heliostat, çalışan asansör, tur atan gezici
- Dünya'nın evresi ve geceleri "Dünya ışığı"
- Yer çekimi gösterimi: 1,62 m/s² ile zıplayan astronot
- İnternetsiz çalışır (Three.js `vendor/` içinde)
- **Kalite seçici:** Normal / Yüksek / Ultra (2× çözünürlük); parıltı (bloom), kenar yumuşatma, 4K gölgeler
- **Tripo 3D modelleri:** `varliklar/<kimlik>.glb` varsa modülün basit şeklinin yerine geçer

## Bilgisayarda çalıştırma

Tarayıcılar güvenlik nedeniyle modül dosyalarını çift tıklayarak (`file://`) açmaz; küçük bir yerel sunucu gerekir.

**Seçenek A: VS Code + Live Server (en kolay)**
1. [VS Code](https://code.visualstudio.com/) kurun.
2. Eklentiler'den **Live Server**'ı (Ritwick Dey) kurun.
3. Bu klasörü VS Code'da açın, `index.html`'e sağ tıklayın → **Open with Live Server**.

**Seçenek B: Python**
1. [Python](https://www.python.org/downloads/) kurun (Windows'ta kurulumda "Add to PATH" kutusunu işaretleyin).
2. Bu klasörde bir terminal açıp şunu yazın: `python -m http.server 8000`
3. Tarayıcıda `http://localhost:8000` adresini açın.

## Three.js

Three.js 0.170.0 ve kullanılan eklentileri (parıltı efekti, GLB yükleyici) `vendor/` içinde: simülasyon internetsiz çalışır (yedek demo şartı). Sayfa yerel sunucuyla açılmalıdır (yukarıdaki A ya da B).

## GitHub Pages'e yükleme (teslim maddesi 1)

1. [github.com](https://github.com) hesabı açın, **New repository** → ad: `marius-ay-ussu` → **Public**.
2. **Add file → Upload files** ile bu klasördeki her şeyi yükleyin (klasör yapısı korunmalı).
3. **Settings → Pages → Branch: main / (root) → Save**.
4. 1–2 dakika sonra adres hazır: `https://<kullanici-adi>.github.io/marius-ay-ussu/`

Ekipte biri Git kullanıyorsa [GitHub Desktop](https://desktop.github.com/) ile herkes aynı depoda çalışabilir.

## Klasörler

| Yol | İçerik |
| --- | --- |
| `index.html`, `css/` | Sayfa ve görünüm |
| `js/game/data.js` | **Oyun kuralları ve sayıları** (24 yapı, ihtiyaçlar, olaylar, başarı formülü) |
| `js/game/engine.js`, `view.js`, `ui.js`, `controller.js` | Oyun motoru, 3D ızgara, arayüz |
| `js/config.js` | Sergi modunun sayıları ve kaynakları |
| `js/sim.js` | Güneş, enerji, oksijen, uyarı hesapları |
| `js/scene.js` | 3D arazi, çukur, kesit, modüller, gökyüzü |
| `js/controls.js`, `js/dashboard.js`, `js/main.js` | Kamera, panel, ana döngü |
| `data/` | NASA'dan indirilen veriler (yükseklik haritası talimatı) |
| `tools/dem_to_png.py` | GeoTIFF yükseklik haritasını 16 bit PNG'ye çevirir |
| `tools/tripo-uret.mjs`, `tools/tripo-promptlar.json` | Tripo ile modül modellerini üretir |
| `varliklar/` | Tripo'dan gelen GLB modeller ve üretim kaydı |
| `vendor/` | Three.js (internetsiz çalışma için) |
| `docs/` | Teslim belgeleri: veri belgesi, karar günlüğü, sunum taslağı, yol haritası durumu |

## Tripo ile 3D modeller

Modüllerin gerçek 3D modellerini Tripo AI ile üretmek için (bilgisayarınızda, Node.js 20+):

```
npx -y tripo-cli login --region ov      # bir kez; tarayıcıda kodu onaylayın
node tools/tripo-uret.mjs liste           # hangi modül hazır
node tools/tripo-uret.mjs plan            # tahmini kredi (kredi harcamaz)
node tools/tripo-uret.mjs uret            # onay ister, modülleri sırayla üretir
node tools/tripo-uret.mjs uret sera       # yalnızca bir yapı
```

Promptlar `tools/tripo-promptlar.json` içinde: yarışmanın 24 yapısı, 4 astronot ve ek güneş tarlası (29 model). Üretilen modeller `varliklar/` klasörüne yazılır; sayfa yenilenince oyunda o yapının basit şeklinin yerine geçer. Var olan model yeniden üretilmez (önce dosyayı silin). Kayıt: `varliklar/uretim-kaydi.md`.

## Kontroller

Sol tık sürükle: döndür · Tekerlek: yakınlaş · Sağ tık (ya da Shift) sürükle: kaydır · Boşluk: astronotu zıplat · Modüle tıkla: bilgi kartı ve vurgu · Üst çubuk: hazır görünümler (Reaktör görünümü fisyon seçiliyken çıkar)

## Haklar

Proje takımımıza aittir. Kaynak veriler: NASA LRO (LROC, Diviner, LOLA), NASA GRAIL, JAXA SELENE.
