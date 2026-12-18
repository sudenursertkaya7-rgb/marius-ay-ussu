# data/ — NASA verileri

## Yükseklik haritası (önerilen ilk iş)

1. [NASA Moon Trek](https://trek.nasa.gov/moon/) sitesini açın.
2. Arama kutusuna **Marius Hills** yazın ya da 14,09° K, 56,77° B'ye gidin.
3. Katmanlardan LOLA ya da SLDEM yükseklik (DEM) katmanını seçin; araçlardan bölge indirmeyi (Download / Subset) kullanın.
4. Çukur ortada kalacak şekilde ~2,4 km × 2,4 km'lik bir alanı **GeoTIFF** olarak indirin (daha ayrıntılısı varsa LROC NAC DTM'yi tercih edin; küresel LOLA 2,4 km'de yalnızca ~20 piksel eder).
5. Dönüştürün (16 bit, basamaksız):
   ```
   pip install numpy pillow tifffile
   python tools/dem_to_png.py indirilen.tif --size-m 2400
   ```
   Araç `data/marius_dem.png` dosyasını yazar ve `js/config.js` → `TERRAIN` için değerleri ekrana basar; onları yapıştırın.
6. Gri tonlu (8 bit) PNG'niz varsa doğrudan da olur: `encoding: 'gray8'`, `heightScaleM` = siyah-beyaz arası metre.

Not: Çukurun kendisi bu haritalarda çok küçük (65 m); simülasyon çukuru ölçülerden ayrıca çizer, harita yalnızca çevre araziyi verir. Yükleyici çukur ağzının çevresini otomatik olarak 0 m'ye hizalar ve haritadaki çukuru düzleştirir.

## Görüntüler

- LROC NAC çukur görüntüleri: [LROC Pits Atlas — Marius Hills](https://www.lroc.asu.edu/atlases/pits/1)
- Sunum ve veri belgesi için kullanabilirsiniz; kaynak olarak "NASA/GSFC/Arizona State University" yazın.
