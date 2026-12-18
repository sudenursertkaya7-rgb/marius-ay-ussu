"""
NASA yükseklik haritasını (GeoTIFF) simülasyonun okuyacağı 16 bit PNG'ye çevirir.

Kullanım:
    pip install numpy pillow tifffile
    python tools/dem_to_png.py indirilen_dem.tif --size-m 2400

Ne yapar?
  * GeoTIFF'teki yükseklikleri (metre) okur.
  * Ortadaki kareyi --size-m metrelik alana göre kırpar (çukur ortada olmalı;
    Moon Trek'te indirirken çukuru ortaya alın).
  * Yüksekliği R (üst bayt) + G (alt bayt) kanallarına 16 bit olarak yazar:
    gri tonlu 8 bit PNG'de olan basamaklanma olmaz.
  * data/marius_dem.png dosyasını yazar ve js/config.js'e girilecek değerleri gösterir.

Not: --pixel-m verilmezse piksel boyu GeoTIFF'ten okunmaya çalışılır
(ModelPixelScale etiketi). Okunamazsa elle verin (ör. SLDEM2015 için ~59 m,
LROC NAC DTM için 2–5 m).
"""
import argparse
import numpy as np
from PIL import Image
import tifffile


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('tif')
    ap.add_argument('--size-m', type=float, default=2400, help='kare alanın kenarı (metre)')
    ap.add_argument('--pixel-m', type=float, default=None, help='bir pikselin metre karşılığı')
    ap.add_argument('--out', default='data/marius_dem.png')
    ap.add_argument('--res', type=int, default=512, help='çıktı çözünürlüğü (piksel)')
    a = ap.parse_args()

    with tifffile.TiffFile(a.tif) as t:
        z = t.pages[0].asarray().astype('float64')
        px = a.pixel_m
        tag = t.pages[0].tags.get('ModelPixelScaleTag')
        if px is None and tag is not None:
            px = float(tag.value[0])
    if px is None:
        raise SystemExit('Piksel boyu bulunamadı: --pixel-m ile verin.')
    if z.ndim == 3:
        z = z[..., 0]
    z[~np.isfinite(z)] = np.nan
    z[z < -1e4] = np.nan                      # boş veri değerleri
    if np.isnan(z).any():
        z = np.where(np.isnan(z), np.nanmedian(z), z)

    n = int(round(a.size_m / px))
    h, w = z.shape
    if n > min(h, w):
        print(f'Uyarı: istenen alan ({a.size_m} m) haritadan büyük; tüm harita kullanılıyor.')
        n = min(h, w)
    cy, cx = h // 2, w // 2
    crop = z[cy - n // 2: cy - n // 2 + n, cx - n // 2: cx - n // 2 + n]

    lo, hi = float(crop.min()), float(crop.max())
    span = max(hi - lo, 1e-3)
    img = Image.fromarray(((crop - lo) / span * 65535).astype('uint16'))   # 16 bit gri
    img = img.resize((a.res, a.res), Image.BILINEAR)
    v = np.asarray(img).astype('uint32')
    rgb = np.zeros((a.res, a.res, 3), 'uint8')
    rgb[..., 0] = v >> 8
    rgb[..., 1] = v & 255
    Image.fromarray(rgb, 'RGB').save(a.out)

    print(f'Yazıldı: {a.out}  ({n} × {n} piksel kaynak, {px:g} m/piksel)')
    print('js/config.js → TERRAIN:')
    print(f"  heightmapUrl: '{a.out}',")
    print(f'  sizeM: {n * px:.0f},')
    print("  encoding: 'rg16',")
    print(f'  minM: 0,')
    print(f'  heightScaleM: {span:.1f},')


if __name__ == '__main__':
    main()
