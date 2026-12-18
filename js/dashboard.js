// Kontrol paneli: simülasyon durumunu ekrana yazar.
import { SYSTEMS, CREW, MOON, KAT_NAMES, ENERGY_OPTIONS } from './config.js';
import { energyMassT } from './sim.js';

const $ = id => document.getElementById(id);
const fmt = (n, d = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });
export { fmt };

export function renderDashboard(s) {
  const lunarDay = Math.floor(s.hours / MOON.synodicDayH) + 1;
  const earthDays = s.hours / 24;
  $('d-time').textContent = `Ay günü ${lunarDay} · görevin ${fmt(earthDays, 1)}. Dünya günü`;
  $('d-phase').textContent = s.isDay ? '☀ Gündüz' : '☾ Gece';
  $('d-phase').className = s.isDay ? 'phase day' : 'phase night';
  $('d-switch').textContent = `${s.isDay ? 'Gün batımına' : 'Gün doğumuna'} ${fmt(s.hoursToSwitch / 24, 1)} gün (${fmt(s.hoursToSwitch)} saat)`;
  $('d-sun').textContent = `${fmt(s.sunElevDeg, 1)}°`;

  const e = ENERGY_OPTIONS[s.energyKey];
  $('d-solarpeak').textContent = `${fmt(s.solarPeakKW)} kW tepe`;
  $('d-solar').textContent = `${fmt(s.solarKW, 1)} kW`;
  $('row-reactor').hidden = !e.constantKW;
  $('d-reactor').textContent = `${fmt(s.reactorKW, 1)} kW (sabit)`;
  $('d-load').textContent = `${fmt(s.loadKW, 1)} kW`;
  const pct = 100 * s.batteryKWh / e.storageKWh;
  $('d-storename').textContent = s.energyKey === 'rfc' ? 'H₂/O₂ deposu' : 'Batarya';
  $('d-bat').textContent = `%${fmt(pct)} · ${fmt(s.batteryKWh)} kWh`;
  bar('b-bat', pct, pct < 10 ? 'crit' : pct < 30 ? 'warn' : 'ok');
  $('d-mass').textContent = `≈ ${fmt(energyMassT(s.energyKey), 1)} t`;

  const useDay = CREW.size * CREW.o2PerPersonKgDay;
  const o2Days = s.o2Kg / useDay;
  $('d-o2').textContent = `${fmt(s.o2Kg)} kg · ${fmt(o2Days, 1)} gün`;
  $('d-o2bal').textContent = `${s.o2BalanceKgDay >= 0 ? '+' : ''}${fmt(s.o2BalanceKgDay, 2)} kg/gün`;
  bar('b-o2', Math.min(100, 100 * s.o2Kg / SYSTEMS.o2StartKg), o2Days < 3 ? 'crit' : o2Days < 7 ? 'warn' : 'ok');

  $('d-tin').textContent = `${MOON.pitTempC} °C`;
  $('d-tout').textContent = `${fmt(s.surfaceTempC)} °C`;

  const box = $('alerts');
  const html = s.alerts.map(a => `<li class="alert ${a.level}">${a.text}</li>`).join('');
  if (box.innerHTML !== html) box.innerHTML = html;
}

function bar(id, pct, level) {
  const el = $(id);
  el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  el.className = `fill ${level}`;
}

export function fillEnergySelect(current) {
  $('energy-opt').innerHTML = Object.entries(ENERGY_OPTIONS)
    .map(([k, e]) => `<option value="${k}"${k === current ? ' selected' : ''}>${e.name}</option>`).join('');
  $('energy-note').textContent = ENERGY_OPTIONS[current].note;
}

// results: { key: { blackoutH, minPct, massT } }
export function renderCompare(results, current) {
  $('compare').querySelector('tbody').innerHTML = Object.entries(results).map(([k, r]) => `
    <tr class="${k === current ? 'sel' : ''}">
      <td>${ENERGY_OPTIONS[k].short}</td>
      <td class="${r.blackoutH ? 'bad' : 'good'}">${r.blackoutH ? fmt(r.blackoutH) + ' sa' : 'yok'}</td>
      <td>%${fmt(r.minPct)}</td>
      <td>${fmt(r.massT, 1)} t</td>
    </tr>`).join('');
}

export function showModuleInfo(m) {
  const el = $('info');
  if (!m) { el.hidden = true; return; }
  el.hidden = false;
  $('i-name').textContent = m.name;
  $('i-kat').textContent = KAT_NAMES[m.kat];
  $('i-role').textContent = m.role;
  $('i-power').textContent = m.powerKW ? `${m.powerKW} kW gündüz · ${m.nightKW} kW gece` : 'Tüketim yok';
}
