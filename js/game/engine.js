// ============================================================
// OYUN MOTORU (Faz 4): ızgara, yerleştirme, bağlanma, güç menzili,
// komşuluk, mesafe, günlük kaynak hesabı, olaylar, başarı yüzdesi.
// DOM ve Three.js'ten bağımsızdır: Node'da test edilebilir.
// ============================================================
import { GAME, NEED, GRID, STRUCTURES, BY_ID, REQUIRED, ADJ, EVENTS } from './data.js';
import { SITE } from '../config.js';

const R_OPEN = SITE.pitDiameterM / 2, R_CAVE = SITE.overhangRadiusM;
const key = (layer, c, r) => `${layer}:${c},${r}`;

// ---------- Izgara geometrisi
export function cellCenter(layer, c, r) {
  const g = GRID[layer];
  return { x: (c - g.cols / 2 + 0.5) * g.cell, z: (r - g.rows / 2 + 0.5) * g.cell, y: g.y };
}
export function nearestCell(layer, x, z) {
  const g = GRID[layer];
  return { c: Math.floor(x / g.cell + g.cols / 2), r: Math.floor(z / g.cell + g.rows / 2) };
}

// Asansör şaftı: iki katmanı bağlayan, baştan kurulu bağlantı
const SHAFT = { yuzey: nearestCell('yuzey', -42, 0), cukur: nearestCell('cukur', -27, 0) };
export { SHAFT };

// Hücre türü: null = kullanılamaz · 'acik' (çukurda gökyüzü görünür) · 'ortulu' (çıkıntı altında) · 'yuzey'
export function cellKind(layer, c, r) {
  const g = GRID[layer];
  if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return null;
  const { x, z } = cellCenter(layer, c, r), d = Math.hypot(x, z);
  if (layer === 'yuzey') return d < R_OPEN + 7 ? null : 'yuzey';
  if (d > R_CAVE - 4) return null;
  return d > R_OPEN - 2 ? 'ortulu' : 'acik';
}
export const isShaft = (layer, c, r) => SHAFT[layer].c === c && SHAFT[layer].r === r;

// ---------- Basit tekrarlanabilir rastgele sayı (olay hedefleri için)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- Durum
export function newGame() {
  return {
    day: 1, over: false, won: false, reason: '',
    items: [],                 // { uid, id, layer, c, r, rot, built, kalan, sokum, disabledUntil }
    nextUid: 1,
    stock: { ...GAME.start },
    battery: 0, morale: 80, bilim: 0, ikmalUsed: 0,
    history: [],               // her gün: { day, life, blackout, ... }
    log: [],                   // gün sonu olay/uyarı mesajları
    rand: rng(20261226),
  };
}

export const itemAt = (s, layer, c, r) => s.items.find(i => i.layer === layer && i.c === c && i.r === r && !i.removed);
export const countOf = (s, id) => s.items.filter(i => i.id === id && !i.removed).length;

// Yerleştirilebilir mi? { ok, why }
export function canPlace(s, id, layer, c, r) {
  const st = BY_ID[id];
  if (s.over) return { ok: false, why: 'Oyun bitti' };
  if (st.acilis > s.day) return { ok: false, why: `${st.acilis}. gün açılır` };
  const kind = cellKind(layer, c, r);
  if (!kind) return { ok: false, why: layer === 'yuzey' ? 'Çukur ağzı / alan dışı' : 'Çukur duvarı' };
  if (isShaft(layer, c, r)) return { ok: false, why: 'Asansör şaftı' };
  if (st.katman === 'yuzey' && layer !== 'yuzey') return { ok: false, why: 'Yalnızca yüzeye kurulur' };
  if (itemAt(s, layer, c, r)) return { ok: false, why: 'Dolu' };
  if (countOf(s, id) >= st.limit) return { ok: false, why: `En çok ${st.limit} tane` };
  return { ok: true, why: '' };
}

export function place(s, id, layer, c, r, rot = 0) {
  const v = canPlace(s, id, layer, c, r);
  if (!v.ok) return v;
  s.items.push({ uid: s.nextUid++, id, layer, c, r, rot, built: false, kalan: BY_ID[id].saat, sokum: false, disabledUntil: 0 });
  return { ok: true };
}

// Sök: inşaattaysa hemen iptal; kuruluysa yapım süresinin 1/4'ü kadar iş
export function remove(s, uid) {
  const it = s.items.find(i => i.uid === uid);
  if (!it || it.removed) return;
  if (!it.built) { it.removed = true; return; }
  it.sokum = true; it.kalan = Math.ceil(BY_ID[it.id].saat / 4);
}
export function rotate(s, uid) { const it = s.items.find(i => i.uid === uid); if (it) it.rot = (it.rot + 1) % 4; }

// ---------- Ağ hesapları
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cheb = (a, b) => (a.layer === b.layer ? Math.max(Math.abs(a.c - b.c), Math.abs(a.r - b.r)) : Infinity);

// Basınçlı ağ: komşu (4 yön) basınçlı hücreler bir grup oluşturur. Bir modül,
// grubunda en az bir koridor / hava kilidi / asansör varsa "bağlı"dır.
export function connectivity(s, active) {
  const pres = active.filter(i => BY_ID[i.id].basincli);
  const at = new Map(pres.map(i => [key(i.layer, i.c, i.r), i]));
  const shaftKeys = new Set([key('yuzey', SHAFT.yuzey.c, SHAFT.yuzey.r), key('cukur', SHAFT.cukur.c, SHAFT.cukur.r)]);
  const seen = new Set(), connected = new Set();
  for (const start of pres) {
    const k0 = key(start.layer, start.c, start.r);
    if (seen.has(k0)) continue;
    const group = [], stack = [start];
    let hasLink = false;
    seen.add(k0);
    while (stack.length) {
      const it = stack.pop();
      group.push(it);
      if (BY_ID[it.id].baglanti) hasLink = true;
      for (const [dc, dr] of N4) {
        const k = key(it.layer, it.c + dc, it.r + dr);
        if (shaftKeys.has(k)) hasLink = true;
        const n = at.get(k);
        if (n && !seen.has(k)) { seen.add(k); stack.push(n); }
      }
    }
    if (hasLink) group.forEach(i => connected.add(i.uid));
  }
  return connected;
}

// Güç: kaynaklar (reaktör, güneş, batarya) ve röleler zincirleme menzil oluşturur.
// Çukur tabanı, yüzeydeki asansör hücresi menzil içindeyse beslenir.
export function powerNet(s, active) {
  const nodes = active.filter(i => ['reaktor', 'gunes', 'batarya', 'role', 'menzil'].includes(i.id));
  const range = i => BY_ID[i.id].menzil || GAME.powerRange;
  const powered = new Set(nodes.filter(i => ['reaktor', 'gunes'].includes(i.id) || (i.id === 'batarya' && s.battery > 0)).map(i => i.uid));
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of nodes) {
      if (powered.has(n.uid)) continue;
      if (nodes.some(p => powered.has(p.uid) && cheb(p, n) <= range(p))) { powered.add(n.uid); grew = true; }
    }
  }
  const src = nodes.filter(n => powered.has(n.uid));
  const inRange = (cell) => src.some(p => cheb(p, cell) <= range(p));
  const shaftPowered = inRange({ layer: 'yuzey', ...SHAFT.yuzey });
  return { powered, inRange: (it) => it.layer === 'cukur' ? (shaftPowered || inRange(it)) : inRange(it), shaftPowered };
}

// Komşuluk etkisi (4 yön, aynı katman), en çok ±%20
export function adjacency(s, it, active) {
  let e = 0; const notes = [];
  for (const [dc, dr] of N4) {
    const n = active.find(o => o.layer === it.layer && o.c === it.c + dc && o.r === it.r + dr);
    if (!n) continue;
    for (const [a, b, v] of ADJ)
      if ((a === it.id && b === n.id) || (b === it.id && a === n.id)) { e += v; notes.push(`${BY_ID[n.id].ad} ${v > 0 ? '+' : '−'}%${Math.abs(v * 100)}`); }
  }
  return { e: Math.max(-GAME.adjMax, Math.min(GAME.adjMax, e)), notes };
}

// ---------- Bir günün hesabı (kayıt yapmadan): durum çubuğu ve önizleme için de kullanılır
export function evaluate(s, opts = {}) {
  const day = opts.day ?? s.day;
  const active = s.items.filter(i => i.built && !i.removed && !i.sokum && !(i.disabledUntil >= day));
  const conn = connectivity(s, active);
  const pw = powerNet(s, active);
  const isNight = day >= GAME.sunsetDay;
  const working = [], status = {};
  for (const it of active) {
    const st = BY_ID[it.id];
    const needsPower = (st.guc || 0) < 0;
    let ok = true, why = '';
    if (st.basincli && !st.baglanti && !conn.has(it.uid)) { ok = false; why = 'Bağlı değil: koridor ya da hava kilidi gerekli'; }
    else if (needsPower && !pw.inRange(it)) { ok = false; why = 'Güç menzili dışında'; }
    status[it.uid] = { ok, why };
    if (ok) working.push(it);
  }
  const has = id => working.some(i => i.id === id);
  const pads = working.filter(i => i.id === 'inis');
  const morale = s.morale;
  const moraleF = 0.7 + 0.3 * morale / 100;

  // Verim: komşuluk + iniş alanı tozu + moral + çukur ışığı
  const eff = {};
  for (const it of working) {
    const st = BY_ID[it.id];
    const adj = adjacency(s, it, working);
    let e = 1 + adj.e;
    if (!['inis', 'yol', 'park'].includes(it.id) && pads.some(p => cheb(p, it) <= GAME.padMinDist)) e -= 0.10;
    if (it.id === 'sera' && it.layer === 'cukur' && /* çukurun açık kısmı: güneş ışığı */ isOpenSky(it)) e += isNight ? 0 : 0.10;
    if (st.kat === 'yasam' || st.kat === 'koruma' || st.kat === 'sanayi') e *= moraleF;
    eff[it.uid] = { e: Math.max(0.3, e), adj: adj.notes };
  }

  // Güç dengesi (kW). Çukurdaki basınçlı modüller sabit ~17 °C sayesinde %20 az ısıtma ister.
  let prod = 0, load = 0;
  for (const it of working) {
    const st = BY_ID[it.id];
    if (st.guc > 0) prod += st.guc;
    if (st.gunesKW && !isNight) prod += st.gunesKW;
    if (st.guc < 0) load += -st.guc * (it.layer === 'cukur' && st.basincli ? 0.8 : 1);
  }
  const coolCap = 20 + working.filter(i => i.id === 'sogutma').length * BY_ID.sogutma.sogutmaKW;
  const overheat = load > coolCap;
  const cap = working.filter(i => i.id === 'batarya').length * GAME.batteryKWh;
  const netKWh = (prod - load) * 24;
  const battAfter = Math.min(cap, s.battery + netKWh);
  const blackout = battAfter < 0;
  const powerF = (blackout ? 0.5 : 1) * (overheat ? 0.85 : 1);

  // Kaynaklar (kg/gün)
  const N = GAME.crew;
  const sum = (res) => working.reduce((a, it) => a + ((BY_ID[it.id].uretim || {})[res] || 0) * eff[it.uid].e * powerF, 0);
  const o2 = sum('o2') - N * NEED.o2.value;
  const waterUse = N * NEED.su.value + working.filter(i => i.id === 'sera').length * 0.5;
  const recov = has('sugeri') ? Math.min(0.98, 0.98 * Math.max(...working.filter(i => i.id === 'sugeri').map(i => eff[i.uid].e)) * powerF) : 0;
  const su = sum('su') - waterUse * (1 - recov);
  const gida = sum('gida') - N * NEED.gida.value * (has('mutfak') ? 1 : 1.15);
  const bilim = working.reduce((a, it) => a + (BY_ID[it.id].bilim || 0) * eff[it.uid].e, 0);

  // Döküm: her kaynağın kalem kalem üretim ve tüketimi (göstergeye tıklayınca)
  const br = { o2: [], su: [], gida: [], guc: [] };
  const named = (it) => BY_ID[it.id].ad + (it.layer === 'cukur' ? ' (çukur)' : '');
  for (const it of working) {
    const st = BY_ID[it.id];
    for (const [k, v] of Object.entries(st.uretim || {})) br[k].push({ ad: named(it), v: v * eff[it.uid].e * powerF });
    if (st.guc > 0) br.guc.push({ ad: named(it), v: st.guc });
    if (st.gunesKW) br.guc.push({ ad: named(it) + (isNight ? ' · gece' : ''), v: isNight ? 0 : st.gunesKW });
    if (st.guc < 0) br.guc.push({ ad: named(it), v: st.guc * (it.layer === 'cukur' && st.basincli ? 0.8 : 1) });
  }
  br.o2.push({ ad: `Mürettebat (${N} kişi)`, v: -N * NEED.o2.value });
  br.su.push({ ad: `Mürettebat (${N} kişi)`, v: -N * NEED.su.value });
  const seraN = working.filter(i => i.id === 'sera').length;
  if (seraN) br.su.push({ ad: `Sera sulama (${seraN})`, v: -0.5 * seraN });
  if (recov) br.su.push({ ad: `Su geri kazanım (%${Math.round(recov * 100)})`, v: waterUse * recov });
  br.gida.push({ ad: `Mürettebat (${N} kişi)`, v: -N * NEED.gida.value });
  if (!has('mutfak')) br.gida.push({ ad: 'İsraf (mutfak yok)', v: -N * NEED.gida.value * 0.15 });

  // Moral: uyku yeri, hijyen; reaktör yaşam alanına yakınsa düşer
  const capacity = working.filter(i => i.id === 'uyku').length * BY_ID.uyku.kapasite;
  const shaftCell = { layer: 'yuzey', ...SHAFT.yuzey };   // asansör girişi yaşam alanı sayılır
  const reactorNear = working.some(r => r.id === 'reaktor' && (cheb(r, shaftCell) < GAME.reactorMinDist ||
    working.some(h => ['uyku', 'yasam', 'mutfak'].includes(h.id) && cheb(r, h) < GAME.reactorMinDist)));
  let dMorale = (capacity >= N ? 3 : -5) + (has('hijyen') ? 2 : -3) + (reactorNear ? -5 : 0);

  return { day, active, working, status, eff, conn, pw, isNight, prod, load, coolCap, overheat, cap, netKWh, battAfter, blackout,
    rates: { o2, su, gida }, recov, bilim, capacity, reactorNear, dMorale, br };
}
function isOpenSky(it) { return cellKind(it.layer, it.c, it.r) === 'acik'; }

// ---------- Başarı yüzdesi (yarışma örnek formülü)
export function score(s, ev = evaluate(s)) {
  const W = GAME.weights;
  const played = s.history.length;
  const life = played ? s.history.reduce((a, h) => a + h.life, 0) / played : 0;
  const built = new Set(ev.working.map(i => i.id));
  const yapi = REQUIRED.filter(id => built.has(id)).length;
  const parts = {
    yasam: W.yasam * life,
    yapi: W.yapi * yapi / REQUIRED.length,
    murettebat: W.murettebat * Math.min(1, ev.capacity / GAME.crew),
    enerji: played ? W.enerji * s.history.filter(h => !h.blackout).length / played : 0,
    ikmal: played ? Math.max(0, W.ikmal - 5 * s.ikmalUsed) : 0,
  };
  let total = Object.values(parts).reduce((a, b) => a + b, 0);
  if (s.over && !s.won) total *= 0.5;      // bir kaynak tükendiyse başarı yarıya düşer
  return { total, parts, yapi };
}

// Su ve gıda deposu sınırı: sıvı deposu suyu, kargo deposu gıdayı saklar
export function stockCap(s, ev) {
  const n = id => ev.working.filter(i => i.id === id).length;
  return { o2: 200, su: 120 + 200 * n('sivi'), gida: 80 + 150 * n('kargo') };
}

// ---------- Mevcut hedef: oyuncuya sıradaki mantıklı adım
export function nextHint(s, ev) {
  const any = id => s.items.some(i => i.id === id && !i.removed);
  const work = id => ev.working.some(i => i.id === id);
  if (s.over) return '';
  if (!any('koridor') && !any('havakilidi')) return 'Üs (içeri) görünümüne geç. Çukur tabanında asansörün (mavi kare) yanına bir Koridor kur: basınçlı modüller ona bağlanır.';
  if (!any('yasam')) return 'Koridora bitişik bir Yaşam desteği kur: oksijen üretir.';
  if (!any('uyku')) return 'Uyku alanı kur (her biri 2 kişi). Mor kareler güneş patlamasında korunaklıdır.';
  if (!any('reaktor')) return 'Yüzeye bir Reaktör kur: asansör girişinden en az 3 kare uzakta olmalı.';
  if (work('reaktor') && !ev.pw.shaftPowered) return 'Asansör girişi güç menzili dışında: reaktörle arasına Elektrik rölesi kur (2. gün açılır).';
  if (ev.capacity < GAME.crew && any('uyku') && s.items.filter(i => i.id === 'uyku' && !i.removed).length * 2 < GAME.crew) return `4 kişi için ${Math.ceil(GAME.crew / 2)} uyku alanı gerekir.`;
  if (!any('sugeri') && s.day >= 2) return 'Su hızla azalıyor: Su geri kazanım kur (%98 geri kazanım).';
  if (!any('mutfak') && s.day >= 2) return 'Mutfak kur: gıda israfını %15 azaltır.';
  if (!any('sera') && s.day >= 3) return 'Sera kur: gıda üretir. Çukurun açık kısmında gündüz daha verimli.';
  if (!any('siginak') && s.day >= 3 && !EVENTS.some(e => e.id === 'patlama' && e.gun < s.day)) return '7. gün güneş patlaması var: Radyasyon sığınağı kur ya da uyku alanlarını mor karelere taşı.';
  if (ev.overheat) return 'Soğutma yetersiz: yüzeye Soğutma kur (her biri 40 kW).';
  const missing = REQUIRED.filter(id => !any(id));
  if (missing.length) return `Kalan zorunlu yapılar (${missing.length}): ${missing.slice(0, 4).map(id => BY_ID[id].ad).join(', ')}${missing.length > 4 ? '…' : ''}`;
  return '24 yapının hepsi kurulu. Kaynakları dengede tut, günleri bitir.';
}

// ---------- Olaylar: bugün olan ve yaklaşanlar
export function upcomingEvents(s) {
  return EVENTS.filter(e => e.gun >= s.day && e.gun - s.day <= e.uyari).map(e => ({ ...e, kalan: e.gun - s.day }));
}

// ---------- İnşaat: günde 2 ekip × 24 saat; bir iş günde en çok 24 saat alır
export function buildPlan(s) {
  let pool = GAME.buildSlots * 24;
  const plan = [];
  for (const it of s.items.filter(i => !i.removed && (!i.built || i.sokum))) {
    const take = Math.min(it.kalan, 24, pool);
    pool -= take;
    plan.push({ it, take, bitecek: take >= it.kalan });
    if (pool <= 0) break;
  }
  return { plan, kalanSaat: pool };
}

// ---------- Günü bitir
export function endDay(s) {
  if (s.over) return [];
  const msgs = [];
  const r = s.rand;

  // Olaylar (günün başında etkiler)
  for (const e of EVENTS.filter(e => e.gun === s.day)) {
    if (e.id === 'meteor') {
      const t = s.items.filter(i => i.built && !i.removed && i.layer === 'yuzey');
      if (t.length) { const hit = t[Math.floor(r() * t.length)]; hit.disabledUntil = s.day; msgs.push(`☄ Mikrometeor: ${BY_ID[hit.id].ad} bugün çalışmıyor.`); }
      else msgs.push('☄ Mikrometeor yağmuru: yüzeyde yapı yoktu, hasar yok.');
    }
    if (e.id === 'ariza') {
      const t = s.items.filter(i => i.built && !i.removed && BY_ID[i.id].basincli && !BY_ID[i.id].baglanti);
      if (t.length) {
        const hit = t[Math.floor(r() * t.length)];
        const fixed = s.items.some(i => i.id === 'kargo' && i.built && !i.removed);
        if (fixed) msgs.push(`🔧 Arıza: ${BY_ID[hit.id].ad} bozuldu, kargo deposundaki yedek parçayla hemen onarıldı.`);
        else { hit.disabledUntil = s.day; msgs.push(`🔧 Arıza: ${BY_ID[hit.id].ad} bugün çalışmıyor (yedek parça yok).`); }
      }
    }
    if (e.id === 'gece') msgs.push('☾ Güneş battı: Ay gecesi başladı, güneş tarlası üretmiyor.');
  }

  const ev = evaluate(s);

  // Güneş patlaması: mürettebat korunuyor mu?
  if (EVENTS.some(e => e.id === 'patlama' && e.gun === s.day)) {
    const shelter = ev.working.some(i => i.id === 'siginak');
    const sleepCovered = ev.working.filter(i => i.id === 'uyku');
    const pitSafe = sleepCovered.length && sleepCovered.every(i => cellKind(i.layer, i.c, i.r) === 'ortulu');
    if (shelter || pitSafe) msgs.push(`☀ Güneş patlaması: mürettebat ${shelter ? 'sığınakta' : 'çukurun kaya tavanı altında'} korundu.`);
    else { const loss = ev.working.some(i => i.id === 'revir') ? 15 : 30; s.morale -= loss; msgs.push(`☀ Güneş patlaması: mürettebat korunmadı, moral −${loss}.`); }
  }

  // Kaynaklar
  const cap = stockCap(s, ev);
  for (const k of ['o2', 'su', 'gida']) s.stock[k] = Math.min(cap[k], s.stock[k] + ev.rates[k]);
  s.battery = Math.max(0, Math.min(ev.cap, ev.battAfter));
  if (ev.blackout) msgs.push('⚡ Enerji yetmedi: depo boşaldı, yapılar yarı verimle çalıştı.');
  if (ev.overheat) msgs.push('🌡 Soğutma yetersiz: verim %15 düştü.');
  s.bilim += ev.bilim;
  s.morale = Math.max(0, Math.min(100, s.morale + ev.dMorale));

  // İkmal
  if (s.day === GAME.ikmal.day && ev.working.some(i => i.id === 'inis')) {
    for (const k of ['o2', 'su', 'gida']) s.stock[k] = Math.min(cap[k], s.stock[k] + GAME.ikmal[k]);
    s.ikmalUsed++;
    msgs.push('🚀 İkmal mekiği indi: oksijen, su ve gıda geldi.');
  }

  // Yaşam puanı: üs bugün mürettebatın ihtiyacının ne kadarını karşıladı?
  const need = { o2: GAME.crew * NEED.o2.value, su: GAME.crew * NEED.su.value, gida: GAME.crew * NEED.gida.value };
  const life = ['o2', 'su', 'gida'].reduce((a, k) => a + Math.min(1, Math.max(0, 1 + ev.rates[k] / need[k])), 0) / 3;
  s.history.push({ day: s.day, life, blackout: ev.blackout });

  // İnşaat ilerler
  for (const { it, take, bitecek } of buildPlan(s).plan) {
    it.kalan -= take;
    if (bitecek) {
      if (it.sokum) { it.removed = true; msgs.push(`🏗 ${BY_ID[it.id].ad} söküldü.`); }
      else { it.built = true; msgs.push(`🏗 ${BY_ID[it.id].ad} tamamlandı.`); }
    }
  }

  // Bitiş
  const empty = ['o2', 'su', 'gida'].filter(k => s.stock[k] <= 0);
  if (empty.length) {
    s.over = true; s.won = false;
    s.reason = `${empty.map(k => ({ o2: 'Oksijen', su: 'Su', gida: 'Gıda' })[k]).join(', ')} tükendi (${s.day}. gün).`;
  } else if (s.day >= GAME.days) {
    s.over = true; s.won = true; s.reason = `${GAME.days} gün tamamlandı.`;
  }
  if (!s.over) s.day++;
  s.log.unshift({ day: s.day - (s.over ? 0 : 1), msgs });
  return msgs;
}

// Önizleme: bir yapı kurulmuş olsaydı günlük oranlar nasıl değişirdi?
export function previewDelta(s, id, layer, c, r) {
  const base = evaluate(s);
  const tmp = { ...s, items: [...s.items, { uid: -1, id, layer, c, r, rot: 0, built: true, kalan: 0, disabledUntil: 0 }] };
  const ev = evaluate(tmp);
  const st = ev.status[-1] || { ok: false, why: '' };
  return {
    ok: st.ok, why: st.why,
    d: { o2: ev.rates.o2 - base.rates.o2, su: ev.rates.su - base.rates.su, gida: ev.rates.gida - base.rates.gida,
      kw: (ev.prod - ev.load) - (base.prod - base.load), moral: ev.dMorale - base.dMorale,
      puan: score(tmp, ev).total - score(s, base).total },
    adj: ev.eff[-1]?.adj || [],
  };
}

export { STRUCTURES, BY_ID, REQUIRED };
