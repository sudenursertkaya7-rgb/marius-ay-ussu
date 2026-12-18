# Devir notu — Marius Hills Ay Üssü

Son güncelleme: 18 Aralık 2026, 23.00 · Son teslim: **26 Aralık 2026, 07.00**

## Neredeyiz?
- Faz 0–1 bitti (Tripo girişi takımda yapılacak).
- Faz 2 kararları verildi: `docs/faz2-karar-kartlari.md`.
- Faz 4–5 ilk sürüm yazıldı: **Oyun modu** (`js/game/`): iki katlı ızgara, 24 yapı, bağlanma, güç menzili, komşuluk, mesafe, günlük O₂/su/gıda/güç, moral, olaylar, başarı yüzdesi, bitiş raporu. Tarayıcıda test edildi.
- Faz 3: Tripo promptları 24 yapı + 4 astronot için hazır (`tools/tripo-promptlar.json`); üretim takımın bilgisayarında `node tools/tripo-uret.mjs` ile.

- 18 Aralık gece: kaynak dökümü, açılış ekranı, "sıradaki adım" ipucu, telefon düzeni, model inceleme sayfası (`inceleme.html`) eklendi. GitHub Pages açık: https://sudenursertkaya7-rgb.github.io/marius-ay-ussu/

## Sıradaki işler
1. Tripo ile 29 modeli üret (Faz 3), `inceleme.html`'de kontrol et.
2. Takım oyunu oynasın, denge notlarını yazsın (Faz 6); telefonda dene.
3. 60 sn ekran kaydı; sunum slaytları (Faz 7).

## Dosyalar
- Kurallar ve sayılar: `js/game/data.js` · motor: `js/game/engine.js` · görünüm: `js/game/view.js` · arayüz: `js/game/ui.js`
- Kararlar: `docs/karar-gunlugu.md` · yol haritası durumu: `docs/yol-haritasi-durum.md`
