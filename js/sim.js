// ============================================================
// Simülasyon çekirdeği: güneş, enerji, oksijen, uyarılar.
// Three.js kullanmaz; tek başına test edilebilir (node ile).
// ============================================================
import { SITE, MOON, CREW, SYSTEMS, MODULES, ENERGY_OPTIONS } from './config.js';

const DEG = Math.PI / 180;
const lat = SITE.latDeg * DEG;
const lonE = ((SITE.lonDegE + 180) % 360 - 180) * DEG; // -180..180

// Yerel eksenler: x = doğu, y = yukarı, z = güney.
// Ay ekseninin eğikliği (1,5°) ihmal edildi → güneşin sapması 0.
export function sunDirection(hourAngle) {
  return {
    x: -Math.sin(hourAngle),
    y: Math.cos(lat) * Math.cos(hourAngle),
    z: Math.sin(lat) * Math.cos(hourAngle),
  };
}

// Dünya, Ay'dan bakınca gökyüzünde neredeyse sabit durur
// (yakın yüzdeyiz). Yön: seleno-merkezli (0°,0°) noktasına doğru.
export function earthDirection() {
  return {
    x: -Math.sin(lonE),
    y: Math.cos(lat) * Math.cos(lonE),
    z: Math.sin(lat) * Math.cos(lonE),
  };
}

export function createState(opts = {}) {
  const energyKey = opts.energyKey || SYSTEMS.energyOption;
  const s = {
    hours: 0,                         // simülasyon başından beri geçen saat
    hourAngle: -80 * DEG,             // güneş doğduktan kısa süre sonra başla
    energyKey,
    solarPeakKW: opts.solarPeakKW ?? SYSTEMS.solarPeakKW,
    batteryKWh: 0,
    o2Kg: SYSTEMS.o2StartKg,
    nightEcoMode: opts.nightEcoMode ?? SYSTEMS.nightEcoMode,
    blackout: false,
    // anlık değerler (her adımda yenilenir)
    sunElevDeg: 0, isDay: true, hoursToSwitch: 0,
    solarKW: 0, reactorKW: 0, loadKW: 0, o2BalanceKgDay: 0, surfaceTempC: 0,
    alerts: [],
  };
  setEnergyOption(s, energyKey);
  return s;
}

export function energyOption(s) { return ENERGY_OPTIONS[s.energyKey]; }

// Seçenek değişince depo dolu başlar (yeni sistem kuruldu varsayımı).
export function setEnergyOption(s, key) {
  s.energyKey = key;
  s.batteryKWh = ENERGY_OPTIONS[key].storageKWh * SYSTEMS.batteryStartPct / 100;
}

// Fırlatılacak kütle (ton): depolama + sabit sistem (reaktör).
export function energyMassT(key) {
  const e = ENERGY_OPTIONS[key];
  return e.storageKWh / e.specificWhKg + e.fixedMassT; // kWh / (Wh/kg) = ton
}

function solarOutputKW(sunElevDeg, peakKW) {
  if (sunElevDeg <= 0) return 0;
  // Takip eden paneller: ufukta yavaşça açılır (ilk 2°).
  return peakKW * Math.min(1, sunElevDeg / 2);
}

export function loadKW(isDay, ecoMode) {
  const useNight = !isDay && ecoMode;
  return MODULES.reduce((sum, m) => sum + (useNight ? m.nightKW : m.powerKW), 0);
}

export function step(s, dtHours) {
  s.hours += dtHours;
  s.hourAngle += (2 * Math.PI) * dtHours / MOON.synodicDayH;
  if (s.hourAngle > Math.PI) s.hourAngle -= 2 * Math.PI;

  const sun = sunDirection(s.hourAngle);
  s.sunElevDeg = Math.asin(Math.max(-1, Math.min(1, sun.y))) / DEG;
  s.isDay = s.sunElevDeg > 0;

  // Gün/gece değişimine kalan süre (güneş H = ±90°'de batar/doğar).
  const H = s.hourAngle / DEG;
  const degLeft = s.isDay ? 90 - H : (H < -90 ? -90 - H : 270 - H);
  s.hoursToSwitch = degLeft / 360 * MOON.synodicDayH;

  // Yüzey sıcaklığı (yaklaşık model): gece ~ -173 °C, öğle ~ +127 °C.
  const sinEl = Math.max(0, sun.y);
  s.surfaceTempC = MOON.surfaceMinC + (MOON.surfaceMaxC - MOON.surfaceMinC) * Math.pow(sinEl, 0.25);

  // Enerji: üretim − tüketim farkı depoya girer/çıkar (verim kayıplarıyla).
  const e = energyOption(s);
  s.solarKW = solarOutputKW(s.sunElevDeg, s.solarPeakKW);
  s.reactorKW = e.constantKW;
  s.loadKW = loadKW(s.isDay, s.nightEcoMode);
  const net = s.solarKW + s.reactorKW - s.loadKW;
  if (net >= 0) s.batteryKWh += net * e.chargeEff * dtHours;
  else s.batteryKWh += net / e.dischargeEff * dtHours;
  s.batteryKWh = Math.max(0, Math.min(e.storageKWh, s.batteryKWh));
  s.blackout = s.batteryKWh <= 0 && net < 0;

  // Oksijen
  const use = CREW.size * CREW.o2PerPersonKgDay;
  const gen = s.blackout ? 0 : SYSTEMS.o2GeneratorKgDay;
  const green = (s.blackout || (!s.isDay && s.nightEcoMode)) ? SYSTEMS.o2GreenhouseKgDay * 0.3 : SYSTEMS.o2GreenhouseKgDay;
  s.o2BalanceKgDay = gen + green - use;
  s.o2Kg = Math.max(0, s.o2Kg + s.o2BalanceKgDay * dtHours / 24);

  s.alerts = computeAlerts(s, use);
  return s;
}

function computeAlerts(s, useKgDay) {
  const a = [];
  const e = energyOption(s);
  const pct = 100 * s.batteryKWh / e.storageKWh;
  const o2Days = s.o2Kg / useKgDay;

  if (s.blackout) a.push({ level: 'critical', text: 'ENERJİ KESİNTİSİ: yaşam destek durdu. Batarya boş.' });
  else if (pct < 10) a.push({ level: 'critical', text: `Batarya kritik: %${pct.toFixed(0)}. Gereksiz modülleri kapatın.` });
  else if (pct < 30) a.push({ level: 'warning', text: `Batarya düşük: %${pct.toFixed(0)}.` });

  if (s.isDay && s.hoursToSwitch < 24)
    a.push({ level: 'warning', text: `Gece ${s.hoursToSwitch.toFixed(0)} saat sonra başlıyor (~14,8 gün sürecek). Batarya: %${pct.toFixed(0)}.` });

  if (!s.isDay) {
    const deficitKW = s.loadKW - s.reactorKW;
    const nightNeed = Math.max(0, deficitKW) / e.dischargeEff * s.hoursToSwitch;
    if (nightNeed > s.batteryKWh && !s.blackout)
      a.push({ level: 'warning', text: `Bu tüketimle depo sabaha yetmeyecek (${nightNeed.toFixed(0)} kWh gerekli, ${s.batteryKWh.toFixed(0)} kWh var).` });
  }

  if (o2Days < 3) a.push({ level: 'critical', text: `Oksijen ${o2Days.toFixed(1)} günlük kaldı!` });
  else if (o2Days < 7) a.push({ level: 'warning', text: `Oksijen rezervi ${o2Days.toFixed(1)} gün.` });

  if (a.length === 0) a.push({ level: 'ok', text: 'Tüm sistemler normal.' });
  return a;
}

// Bir yıllık hızlı deneme: seçenekleri karşılaştırmak için (saatlik adım).
export function simulateYear(opts) {
  const s = createState(opts);
  let blackoutH = 0, minPct = 100, endPct = 0;
  const cap = ENERGY_OPTIONS[s.energyKey].storageKWh;
  for (let h = 0; h < 24 * 365; h++) {
    step(s, 1);
    if (s.blackout) blackoutH++;
    minPct = Math.min(minPct, 100 * s.batteryKWh / cap);
  }
  endPct = 100 * s.batteryKWh / cap;
  return { blackoutH, minPct, endPct, massT: energyMassT(s.energyKey) };
}

// Zıplama: aynı bacak kuvvetiyle Dünya'da 0,5 m zıplayan biri Ay'da ne kadar yükselir?
export function jumpHeightOnMoon(earthJumpM = 0.5) {
  const v0 = Math.sqrt(2 * MOON.earthGravity * earthJumpM);
  return { v0, heightM: v0 * v0 / (2 * MOON.gravity) };
}
