// ============================================================
// OYUN ARAYÜZÜ (Faz 5): yapı menüsü, göstergeler, inşaat kuyruğu,
// olay şeridi, önizleme kutusu, yapı kartı, gün sonu ve bitiş raporu.
// ============================================================
import { GAME, NEED, STRUCTURES, BY_ID, CATS, REQUIRED } from './data.js';
import { canPlace, countOf, buildPlan, upcomingEvents, score, stockCap, nextHint } from './engine.js';

const $ = id => document.getElementById(id);
const fmt = (n, d = 0) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });
const sgn = (n, d = 1) => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n), d)}`;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const badge = tag => `<span class="rozet ${tag === 'NASA' ? 'nasa' : 'oyun'}" title="${tag === 'NASA' ? 'Resmî NASA kaynağı' : 'Takımın oyun kuralı'}">${tag}</span>`;

// ---------- Yapı menüsü
export function renderPalette(s, selected) {
  const groups = Object.entries(CATS).map(([cat, c]) => {
    const items = STRUCTURES.filter(st => st.kat === cat).map(st => {
      const n = countOf(s, st.id), locked = st.acilis > s.day, full = n >= st.limit;
      const lim = st.limit > 50 ? `${n}` : `${n}/${st.limit}`;
      return `<button class="yapi ${selected === st.id ? 'sec' : ''}" data-yapi="${st.id}" ${locked || full ? 'disabled' : ''}
        title="${esc(st.ne)}${st.katman === 'yuzey' ? ' · yalnızca yüzey' : ''}">
        <span class="yad">${esc(st.ad)} ${badge(st.tag)}</span>
        <span class="ymeta">${locked ? `🔒 ${st.acilis}. gün` : `${st.saat} sa · ${lim}`}</span>
      </button>`;
    }).join('');
    return `<details open><summary><i style="background:#${c.renk.toString(16).padStart(6, '0')}"></i>${esc(c.ad)}</summary>${items}</details>`;
  }).join('');
  $('palette-list').innerHTML = groups;
}

// ---------- Göstergeler
export function renderHud(s, ev) {
  const sc = score(s, ev);
  $('g-day').textContent = `Mürettebat: ${GAME.crew} · Gün ${s.day}/${GAME.days}`;
  $('g-score').textContent = `%${fmt(sc.total)}`;
  $('g-score-bar').style.width = `${Math.min(100, sc.total)}%`;
  $('g-yapi').textContent = `${sc.yapi}/${REQUIRED.length}`;
  $('g-bilim').textContent = fmt(s.bilim);
  $('g-parts').innerHTML = Object.entries({ yasam: 'Yaşam desteği', yapi: 'Yapı tamamlama', murettebat: 'Mürettebat kapasitesi', enerji: 'Enerji dengesi', ikmal: 'Az ikmal' })
    .map(([k, ad]) => `<li><span>${ad}</span><b>${fmt(sc.parts[k], 1)} / ${GAME.weights[k]}</b></li>`).join('');

  const need = { o2: GAME.crew * NEED.o2.value, su: GAME.crew * NEED.su.value, gida: GAME.crew * NEED.gida.value };
  const cap = stockCap(s, ev);
  for (const [k, ad] of [['o2', 'Oksijen'], ['su', 'Su'], ['gida', 'Gıda']]) {
    const stock = s.stock[k], rate = ev.rates[k], days = rate < 0 ? stock / -rate : Infinity;
    const pct = 100 * stock / cap[k];
    $(`g-${k}`).innerHTML = `${fmt(stock, 1)} kg <small class="${rate >= 0 ? 'up' : 'down'}">${sgn(rate)}/gün</small>`;
    $(`g-${k}-days`).textContent = rate >= 0 ? 'yetiyor' : `${fmt(days, 1)} gün yeter`;
    const bar = $(`g-${k}-bar`);
    bar.style.width = `${Math.min(100, pct)}%`;
    bar.className = `fill ${days < 2 ? 'crit' : days < 4 ? 'warn' : 'ok'}`;
    $(`g-${k}-row`).classList.toggle('blink', stock < cap[k] * 0.2 || days < 2);
    $(`g-${k}-need`).innerHTML = `ihtiyaç ${fmt(need[k], 1)} kg/gün ${badge(NEED[k].tag)}`;
    $(`g-${k}-need`).title = NEED[k].src;
  }
  $('g-moral').textContent = `${fmt(s.morale)} / 100`;
  $('g-moral-d').textContent = `${sgn(ev.dMorale, 0)}/gün`;
  $('g-moral-bar').style.width = `${s.morale}%`;
  $('g-moral-bar').className = `fill ${s.morale < 30 ? 'crit' : s.morale < 55 ? 'warn' : 'ok'}`;

  const net = ev.prod - ev.load;
  $('g-power').innerHTML = `${fmt(ev.prod, 1)} / ${fmt(ev.load, 1)} kW <small class="${net >= 0 ? 'up' : 'down'}">${sgn(net)}</small>`;
  $('g-batt').textContent = ev.cap ? `${fmt(s.battery)} / ${fmt(ev.cap)} kWh` : 'batarya yok';
  $('g-batt-bar').style.width = ev.cap ? `${100 * s.battery / ev.cap}%` : '0%';
  $('g-night').textContent = ev.isNight ? '☾ Ay gecesi: güneş tarlası 0 kW' : `☀ Gündüz · gece ${GAME.sunsetDay}. günde başlar`;
  $('g-cool').textContent = ev.overheat ? `⚠ Soğutma yetersiz (${fmt(ev.load)} > ${fmt(ev.coolCap)} kW)` : `Soğutma ${fmt(ev.coolCap)} kW`;
  $('g-cool').className = ev.overheat ? 'down' : '';
  $('g-power-row').classList.toggle('blink', ev.blackout);

  // İnşaat kuyruğu
  const bp = buildPlan(s);
  const q = s.items.filter(i => !i.removed && (!i.built || i.sokum));
  $('g-queue').innerHTML = q.length ? q.map(it => {
    const p = bp.plan.find(x => x.it === it);
    const total = it.sokum ? Math.ceil(BY_ID[it.id].saat / 4) : BY_ID[it.id].saat;
    const doneH = total - it.kalan;
    return `<li><span>${it.sokum ? 'Sök: ' : ''}${esc(BY_ID[it.id].ad)}</span>
      <span class="qbar"><i style="width:${100 * doneH / total}%"></i><i class="today" style="width:${100 * (p?.take || 0) / total}%"></i></span>
      <b>${p?.bitecek ? 'bugün biter' : `${it.kalan} sa`}</b></li>`;
  }).join('') : '<li class="bos">Kuyruk boş: menüden yapı seç</li>';
  $('g-hours').textContent = `Bugün: ${GAME.buildSlots * 24 - bp.kalanSaat} / ${GAME.buildSlots * 24} ekip-saat dolu`;

  // Olay şeridi
  const up = upcomingEvents(s);
  $('events').innerHTML = up.map(e => `<span class="ev ${e.kalan === 0 ? 'bugun' : ''}" title="${esc(e.ne)}">
    ${e.kalan === 0 ? 'Bugün' : `${e.kalan} gün sonra`}: <b>${esc(e.ad)}</b></span>`).join('');
  $('events').hidden = !up.length;
  $('end-day').disabled = s.over;

  // Döküm listeleri (açık olanlar her yenilemede güncellenir)
  for (const k of ['o2', 'su', 'gida', 'guc']) {
    const el = $(`g-${k}-br`), u = k === 'guc' ? 'kW' : 'kg/gün', list = ev.br[k];
    const sum = list.reduce((a, b) => a + b.v, 0);
    el.innerHTML = list.map(r => `<li><span>${esc(r.ad)}</span><b class="${r.v >= 0 ? 'up' : 'down'}">${sgn(r.v)} ${u}</b></li>`).join('') +
      `<li class="top"><span>Net</span><b class="${sum >= 0 ? 'up' : 'down'}">${sgn(sum)} ${u}</b></li>`;
  }
  // Mevcut hedef
  const h = nextHint(s, ev);
  $('hint').innerHTML = h ? `<b>Sıradaki adım:</b> ${esc(h)}` : '';
  // Telefon özet çubuğu
  const lowest = ['o2', 'su', 'gida'].map(k => ({ k, d: ev.rates[k] < 0 ? s.stock[k] / -ev.rates[k] : 99 })).sort((a, b) => a.d - b.d)[0];
  $('m-hud').innerHTML = `Gün <b>${s.day}/${GAME.days}</b> · Başarı <b>%${fmt(sc.total)}</b><br>${{ o2: 'O₂', su: 'Su', gida: 'Gıda' }[lowest.k]} ${lowest.d >= 99 ? 'yetiyor' : fmt(lowest.d, 1) + ' gün'}`;
}

// ---------- Önizleme kutusu (fare imlecinin yanında)
export function renderPreview(pv, v, id, x, y) {
  const box = $('preview');
  if (!pv) { box.hidden = true; return; }
  box.hidden = false;
  box.style.left = `${x + 18}px`; box.style.top = `${y + 12}px`;
  if (!v.ok) { box.innerHTML = `<b class="down">✖ ${esc(v.why)}</b>`; return; }
  const row = (ad, d, u, dp = 1) => Math.abs(d) < 0.005 ? '' : `<li class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'} ${ad} ${fmt(Math.abs(d), dp)} ${u}</li>`;
  box.innerHTML = `<b>${esc(BY_ID[id].ad)}</b> · ${BY_ID[id].saat} sa
    <ul>${row('Oksijen', pv.d.o2, 'kg/gün')}${row('Su', pv.d.su, 'kg/gün')}${row('Gıda', pv.d.gida, 'kg/gün')}${row('Güç', pv.d.kw, 'kW')}${row('Moral', pv.d.moral, '/gün', 0)}${row('Başarı', pv.d.puan, 'puan')}</ul>
    ${pv.ok ? '' : `<p class="down">⚠ ${esc(pv.why)}</p>`}
    ${pv.adj.length ? `<p class="small">Komşuluk: ${pv.adj.map(esc).join(', ')}</p>` : ''}
    <p class="small">Kur: sol tık (dokunmatikte aynı kareye tekrar dokun) · R: döndür · Sağ tık / Esc: vazgeç</p>`;
}

// ---------- Yapı kartı (kurulu yapıya tıklayınca)
export function renderItemCard(s, ev, it) {
  const el = $('info');
  if (!it) { el.hidden = true; return; }
  const st = BY_ID[it.id], status = ev.status[it.uid], eff = ev.eff[it.uid];
  el.hidden = false;
  $('i-name').innerHTML = `${esc(st.ad)} ${badge(st.tag)}`;
  $('i-kat').textContent = `${CATS[st.kat].ad} · ${it.layer === 'yuzey' ? 'Yüzey' : 'Çukur tabanı'}`;
  $('i-role').textContent = st.ne + (st.src ? ` (Kaynak: ${st.src})` : '');
  const state = !it.built ? `İnşaatta: ${it.kalan} saat kaldı` : it.sokum ? `Sökülüyor: ${it.kalan} saat` :
    status?.ok ? `Çalışıyor · verim %${fmt(eff.e * 100)}${eff.adj.length ? ` (${eff.adj.join(', ')})` : ''}` : `⚠ Çalışmıyor: ${status?.why || 'devre dışı'}`;
  $('i-power').innerHTML = `${esc(state)}${st.guc ? `<br>${st.guc > 0 ? 'Üretim' : 'Tüketim'}: ${fmt(Math.abs(st.guc))} kW` : ''}
    <div class="kart-dugme"><button data-act="rot">↻ Döndür</button><button data-act="sok">${it.built ? 'Sök (' + Math.ceil(st.saat / 4) + ' sa)' : 'İptal et'}</button></div>`;
  el.dataset.uid = it.uid;
}

// ---------- Gün sonu özeti
export function showDayLog(entry) {
  const t = $('toast');
  t.innerHTML = `<b>${entry.day}. gün bitti</b><ul>${entry.msgs.map(m => `<li>${esc(m)}</li>`).join('') || '<li>Sakin bir gün.</li>'}</ul>`;
  t.hidden = false;
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.hidden = true; }, 6000);
}

// ---------- Bitiş raporu
export function showReport(s, ev) {
  const sc = score(s, ev);
  const built = new Set(ev.working.map(i => i.id));
  const missing = REQUIRED.filter(id => !built.has(id));
  const per = GAME.weights.yapi / REQUIRED.length;
  $('report-title').textContent = s.won ? 'Görev tamamlandı' : 'Görev başarısız';
  $('report-body').innerHTML = `
    <p class="buyuk">%${fmt(sc.total)}</p>
    <p>${esc(s.reason)}${!s.won ? ' Bir kaynak tükendiği için başarı yarıya düştü.' : ''}</p>
    <p>Zorunlu 24 yapıdan <b>${sc.yapi}</b> tanesi çalışıyor.</p>
    ${missing.length ? `<p>Eksik: ${missing.map(id => esc(BY_ID[id].ad)).join(', ')} → <b class="down">−${fmt(missing.length * per, 1)} puan</b></p>` : '<p class="up">24 yapının hepsi kuruldu.</p>'}
    <ul class="parts">${Object.entries(sc.parts).map(([k, v]) => `<li><span>${{ yasam: 'Yaşam desteği', yapi: 'Yapı tamamlama', murettebat: 'Mürettebat kapasitesi', enerji: 'Enerji dengesi', ikmal: 'Az ikmal' }[k]}</span><b>${fmt(v, 1)} / ${GAME.weights[k]}</b></li>`).join('')}</ul>
    <p class="small">Bilim puanı: ${fmt(s.bilim)} · İkmal: ${s.ikmalUsed} · Son moral: ${fmt(s.morale)}</p>`;
  $('report').hidden = false;
}
