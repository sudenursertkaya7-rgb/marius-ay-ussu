// ============================================================
// Marius Hills Ay Üssü — tüm sayılar tek yerde.
// Her değerin yanında kaynağı var. "VARSAYIM" yazanlar takımın
// kendi kararlarıdır: karar günlüğüne (docs/karar-gunlugu.md) yazın.
// ============================================================

export const SITE = {
  name: 'Marius Hills çukuru',
  latDeg: 14.0917,          // LROC Pits Atlas — https://www.lroc.asu.edu/atlases/pits/1
  lonDegE: 303.2299,        // LROC Pits Atlas (doğu boylamı; = 56,77° B)
  pitDiameterM: 65,         // NASA LRO NAC görüntüsü (PIA14004)
  pitDepthM: 90,            // JAXA SELENE ölçümü
  roofThicknessM: 25,       // JAXA SELENE ölçümü (tünel tavanı)
  overhangRadiusM: 45,      // VARSAYIM: çıkıntının altındaki boşluğun yarıçapı
  tunnelLengthM: 60,        // VARSAYIM: tünel varsa (erişilebilirliği doğrulanmadı)
};

export const MOON = {
  gravity: 1.62,            // m/s² — GRAIL modeli GRGM1200A; yerel fark < %0,5
  earthGravity: 9.81,
  synodicDayH: 29.53 * 24,  // Ay'ın bir gün-gece döngüsü (sinodik ay), saat
  pitTempC: 17,             // NASA LRO Diviner (Sükûnet çukurunda ölçüldü; Marius için VARSAYIM)
  surfaceMaxC: 127,         // NASA LRO Diviner
  surfaceMinC: -173,        // NASA LRO Diviner
};

export const CREW = {
  size: 6,                  // VARSAYIM: senaryo
  o2PerPersonKgDay: 0.82,   // NASA BVAD (NASA/TP-2015-218570) — doğrulayın
};

// Enerji ve oksijen sistemi — hepsi VARSAYIM, takım ayarlayacak.
export const SYSTEMS = {
  solarPeakKW: 120,         // güneş tarlası (tek eksenli takip); panelden değiştirilebilir
  energyOption: 'liion',    // gece enerjisi seçeneği (aşağıdaki ENERGY_OPTIONS)
  batteryStartPct: 100,
  o2StartKg: 400,           // başlangıç oksijen deposu
  o2GeneratorKgDay: 5.4,    // elektrolizle oksijen üretimi (enerji varsa çalışır)
  o2GreenhouseKgDay: 1.0,   // sera katkısı (ışık varsa)
  nightEcoMode: true,       // gece seranın LED'ini kıs, laboratuvarı kapat
};

// ---- Gece enerjisi seçenekleri (karar günlüğü: 2026-12-18)
// Gece yükü ~29 kW × ~354 saat ≈ 10,3 MWh. Üç yol karşılaştırılıyor.
// storageKWh: kullanılabilir depolama · chargeEff × dischargeEff = gidiş-dönüş verimi
// specificWhKg: depolama sisteminin kütle başına enerjisi · constantKW: gece-gündüz sabit üretim
export const ENERGY_OPTIONS = {
  liion: {
    name: 'Li-iyon batarya',
    short: 'Li-iyon',
    storageKWh: 12000,
    chargeEff: 0.95, dischargeEff: 0.95,   // VARSAYIM: ~%90 gidiş-dönüş
    specificWhKg: 140,                      // JPL (Brandon vd., 2026): uzay batarya modülü 125–150 Wh/kg
    constantKW: 0, fixedMassT: 0,
    note: 'Bugün uçuşa hazır, verimli; ama çok ağır.',
  },
  rfc: {
    name: 'Rejeneratif yakıt hücresi (RFC)',
    short: 'RFC',
    storageKWh: 18000,                      // gece ~29 kW / 0,63 × 354 sa ≈ 16,3 MWh kimyasal enerji + pay
    chargeEff: 0.62, dischargeEff: 0.63,   // NASA/TM-20210014627: Ay ekvatoru, 25 kW sınıfı ≈ %39 gidiş-dönüş
    specificWhKg: 350,                      // VARSAYIM: NASA GCD hedefi Li-iyonun 2–3,4 katı → ~2,5 × 140
    constantKW: 0, fixedMassT: 0,
    note: 'Daha hafif; ama verimi düşük: gündüz çok daha fazla güneş paneli ister. Su elektrolizi O₂ sistemiyle ortak.',
  },
  fission: {
    name: 'Fisyon reaktörü 40 kWe + küçük batarya',
    short: 'Fisyon',
    storageKWh: 500,                        // VARSAYIM: tepe yükleri için tampon batarya
    chargeEff: 0.95, dischargeEff: 0.95,
    specificWhKg: 140,
    constantKW: 40,                         // NASA FSP: ≥40 kWe, < 6 t, 10 yıl yakıt ikmalsiz
    fixedMassT: 6,
    note: 'Gece-gündüz sabit güç, en hafif. NASA hedefi 2030 (LR-1, artık 100 kWe). Nükleer güvenlik ve mesafe gerekir.',
  },
};

// Modüller: konumlar metre cinsinden. Çukur merkezi (0,0,0) yüzey seviyesi.
// x = doğu, y = yukarı, z = güney. Kat 2 tabanı y = -pitDepthM.
// powerKW: gündüz tüketim; nightKW: gece tasarruf modunda tüketim.
export const MODULES = [
  // ---- Kat 0: Yüzey
  { id: 'solar',    kat: 0, name: 'Güneş tarlası',        role: 'Gündüz enerji üretimi',               pos: [170, 0, 0],    size: [80, 3, 60],  shape: 'panels', powerKW: 0,  nightKW: 0 },
  { id: 'battery',  kat: 0, name: 'Enerji deposu',        role: 'Gece için Li-iyon batarya (seçeneğe göre boyut)', pos: [95, 0, 40],    size: [20, 6, 14],  shape: 'mound',  powerKW: 0,  nightKW: 0 },
  { id: 'antenna',  kat: 0, name: 'İletişim anteni',      role: 'Dünya bağlantısı (Dünya hep görünür)', pos: [-70, 0, -60], size: [8, 14, 8],   shape: 'antenna', powerKW: 1, nightKW: 1 },
  { id: 'garage',   kat: 0, name: 'Gezici garajı',        role: 'Rover bakım ve şarj',                 pos: [-90, 0, 50],   size: [24, 8, 16],  shape: 'mound',  powerKW: 2,  nightKW: 1 },
  { id: 'helio',    kat: 0, name: 'Heliostat',            role: 'Güneş ışığını çukur ağzından seraya yansıtır', pos: [36, 0, -14], size: [6, 6, 6],    shape: 'mirror', powerKW: 0.2, nightKW: 0 },
  { id: 'reactor',  kat: 0, name: 'Fisyon reaktörü (40 kWe)', role: 'Gece-gündüz sabit güç; üsten ~500 m uzakta, regolit setiyle korunur', pos: [-330, 0, 380], size: [14, 10, 14], shape: 'reactor', powerKW: 0, nightKW: 0, onlyWith: 'fission' },
  { id: 'rfc',      kat: 0, name: 'Yakıt hücresi tankları (H₂/O₂)', role: 'Gündüz suyu ayrıştırır, gece H₂ + O₂ ile elektrik üretir', pos: [100, 0, 70], size: [26, 8, 12], shape: 'tanks', powerKW: 0, nightKW: 0, onlyWith: 'rfc' },
  // ---- Kat 1: Şaft
  { id: 'shaft',    kat: 1, name: 'Asansör şaftı',        role: '~90 m dikey bağlantı + merdiven',     pos: [-29, -45, 0],  size: [6, 90, 6],   shape: 'shaft',  powerKW: 2,  nightKW: 1 },
  { id: 'airlock',  kat: 1, name: 'Hava kilidi + toz odası', role: 'Giysi değişimi, toz temizliği',    pos: [-38, 2.5, 0],  size: [10, 5, 8],   shape: 'box',    powerKW: 1,  nightKW: 0.5 },
  // ---- Kat 2: Çukur tabanı (çıkıntının altında)
  { id: 'living',   kat: 2, name: 'Yaşam modülü',         role: '6 kabin + banyo',                     pos: [0, -86, 38],   size: [22, 8, 9],   shape: 'hab',    powerKW: 4,  nightKW: 4 },
  { id: 'common',   kat: 2, name: 'Ortak alan',           role: 'Mutfak, yemek, toplantı',             pos: [24, -86, 26],  size: [16, 8, 12],  shape: 'hab',    powerKW: 2,  nightKW: 2 },
  { id: 'eclss',    kat: 2, name: 'Yaşam destek (ECLSS)', role: 'Hava, su geri dönüşümü, ısı + O₂ üretimi', pos: [-27, -86, 27], size: [12, 8, 10], shape: 'hab', powerKW: 12, nightKW: 12 },
  { id: 'lab',      kat: 2, name: 'Laboratuvar',          role: 'Volkanik kaya ve lav tüpü araştırması', pos: [-38, -86, -2], size: [9, 8, 16],  shape: 'hab',    powerKW: 4,  nightKW: 0 },
  { id: 'health',   kat: 2, name: 'Sağlık + egzersiz',    role: 'Kas ve kemik koruması',               pos: [-26, -86, -28], size: [12, 8, 10], shape: 'hab',    powerKW: 1,  nightKW: 1 },
  { id: 'greenhouse', kat: 2, name: 'Sera',               role: 'Besin, oksijen, moral',               pos: [8, -90, -8],   size: [14, 6, 14],  shape: 'dome',   powerKW: 15, nightKW: 5 },
  { id: 'workshop', kat: 2, name: 'Atölye + depo',        role: 'Yedek parça, 3D yazıcı',              pos: [36, -86, -12], size: [10, 8, 14],  shape: 'hab',    powerKW: 2,  nightKW: 1 },
  // ---- Kat 3: Tünel (bonus)
  { id: 'shelter',  kat: 3, name: 'Fırtına sığınağı',     role: 'Güneş fırtınasında toplanma (tünel)', pos: [70, -87, 0],   size: [16, 6, 8],   shape: 'hab',    powerKW: 0.5, nightKW: 0.5 },
];

export const KAT_NAMES = ['Kat 0 · Yüzey', 'Kat 1 · Şaft', 'Kat 2 · Çukur tabanı', 'Kat 3 · Tünel (bonus)'];

// Gerçek arazi verisi: NASA Moon Trek'ten indirilen gri tonlu yükseklik
// haritasını data/ klasörüne koyup yolunu yazın (ör. 'data/marius_dem.png').
// null ise yaklaşık (prosedürel) arazi kullanılır.
export const TERRAIN = {
  heightmapUrl: null,
  sizeM: 2400,              // haritanın kapsadığı kare alan (metre); iniş pisti ~1 km uzakta
  encoding: 'gray8',        // 'gray8' (gri PNG) ya da 'rg16' (tools/dem_to_png.py çıktısı: R = üst bayt, G = alt bayt)
  minM: 0,                  // rg16 için: siyahın yüksekliği (metre); dem_to_png.py yazdırır
  heightScaleM: 60,         // siyah→beyaz yükseklik farkı (metre)
};
