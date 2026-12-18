// ============================================================
// OYUN DENETLEYİCİSİ: fare ve klavye, menü, gün akışı, görünüm eşitleme.
// main.js'ten başlatılır; "Oyun" modu açıkken çalışır.
// ============================================================
import { THREE } from '../three-loader.js';
import { GAME, BY_ID } from './data.js';
import { newGame, evaluate, canPlace, place, remove, rotate, itemAt, endDay, previewDelta, cellCenter } from './engine.js';
import { GameView } from './view.js';
import { renderPalette, renderHud, renderPreview, renderItemCard, showDayLog, showReport } from './ui.js';

const $ = id => document.getElementById(id);
const DEG = Math.PI / 180;

export class GameController {
  constructor({ world, camera, canvas }) {
    this.world = world; this.camera = camera; this.canvas = canvas;
    this.view = new GameView(world);
    world.nightBoost = 1;
    this.view.onModels = () => this.refresh();
    this.ray = new THREE.Raycaster();
    this.selected = null;        // menüde seçili yapı kimliği
    this.rot = 0;
    this.hover = null;
    this.selItem = null;         // tıklanan kurulu yapı
    this.labels = new Map();
    this.reset();
    this.bind();
  }

  reset() {
    this.s = newGame();
    try { const saved = JSON.parse(localStorage.getItem('marius-oyun') || 'null'); if (saved && saved.v === 1) Object.assign(this.s, saved.s, { rand: this.s.rand }); } catch (e) { /* kayıt yok */ }
    this.selected = null; this.selItem = null;
    $('report').hidden = true;
    this.refresh();
  }
  save() {
    try { const { rand, ...rest } = this.s; localStorage.setItem('marius-oyun', JSON.stringify({ v: 1, s: rest })); } catch (e) { /* yok say */ }
  }

  // Oyun günü → güneşin konumu (saat açısı). Gece GAME.sunsetDay'de başlar.
  targetHourAngle() { return (90 - (GAME.sunsetDay - this.s.day) * 360 / 29.53) * DEG; }

  refresh() {
    this.ev = evaluate(this.s);
    this.view.sync(this.s, this.ev);
    renderPalette(this.s, this.selected);
    renderHud(this.s, this.ev);
    if (this.selItem) renderItemCard(this.s, this.ev, this.s.items.find(i => i.uid === this.selItem && !i.removed));
    this.save();
  }

  bind() {
    $('palette-list').addEventListener('click', e => {
      const b = e.target.closest('[data-yapi]');
      if (!b || b.disabled) return;
      this.selected = this.selected === b.dataset.yapi ? null : b.dataset.yapi;
      if (this.selected && document.body.classList.contains('sheet-palette')) { document.body.classList.remove('sheet-palette'); document.querySelectorAll('[data-sheet]').forEach(x => x.classList.remove('on')); }
      this.selItem = null; renderItemCard(this.s, this.ev, null);
      if (!this.selected) this.view.clearGhost();
      renderPalette(this.s, this.selected);
    });
    $('end-day').addEventListener('click', () => this.nextDay());
    // Kaynak satırına tıklayınca döküm
    document.querySelectorAll('[data-br]').forEach(r => r.addEventListener('click', () => { const ul = $(`g-${r.dataset.br}-br`); ul.hidden = !ul.hidden; }));
    // Açılış ekranı: ilk ziyarette ve "?" düğmesiyle
    const intro = $('intro');
    let seen = false; try { seen = localStorage.getItem('marius-intro-v1') === '1'; } catch (e) { /* */ }
    if (!seen) intro.hidden = false;
    $('intro-start').addEventListener('click', () => { intro.hidden = true; try { localStorage.setItem('marius-intro-v1', '1'); } catch (e) { /* */ } });
    $('help').addEventListener('click', () => { intro.hidden = false; });
    // Telefon: alt sekmeler menüyü ve durumu açıp kapar
    document.querySelectorAll('[data-sheet]').forEach(b => b.addEventListener('click', () => {
      const k = `sheet-${b.dataset.sheet}`, on = !document.body.classList.contains(k);
      document.body.classList.remove('sheet-palette', 'sheet-panel');
      document.body.classList.toggle(k, on);
      document.querySelectorAll('[data-sheet]').forEach(x => x.classList.toggle('on', on && x === b));
    }));
    $('restart').addEventListener('click', () => { try { localStorage.removeItem('marius-oyun'); } catch (e) { /* */ } this.view.meshes.forEach(m => this.view.root.remove(m.obj)); this.view.meshes.clear(); this.reset(); });
    $('info').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || !this.active) return;
      const uid = Number($('info').dataset.uid);
      if (b.dataset.act === 'rot') rotate(this.s, uid);
      if (b.dataset.act === 'sok') { remove(this.s, uid); }
      this.refresh();
    });
    this.canvas.addEventListener('pointermove', e => this.onMove(e));
    this.canvas.addEventListener('pointerdown', e => { this.downAt = [e.clientX, e.clientY]; });
    this.canvas.addEventListener('pointerup', e => this.onClick(e));
    this.canvas.addEventListener('contextmenu', e => { if (this.active && this.selected) { e.preventDefault(); this.cancel(); } });
    window.addEventListener('keydown', e => {
      if (!this.active || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') this.cancel();
      if (e.key === 'r' || e.key === 'R') { this.rot = (this.rot + 1) % 4; if (this.view.ghost) this.view.ghost.rotation.y = this.rot * Math.PI / 2; }
    });
  }

  cancel() { this.touchKey = null; this.selected = null; this.view.clearGhost(); this.view.showCursor(null); renderPreview(null); renderPalette(this.s, null); }

  cellFromEvent(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.view.pick(this.ray);
  }

  onMove(e) {
    if (!this.active) return;
    const cell = this.cellFromEvent(e);
    if (!this.selected) { this.view.showCursor(null); renderPreview(null); return; }
    if (!cell) { this.view.showCursor(null); renderPreview(null); return; }
    const v = canPlace(this.s, this.selected, cell.layer, cell.c, cell.r);
    this.view.showCursor(cell, v.ok, this.selected);
    if (this.view.ghost) this.view.ghost.rotation.y = this.rot * Math.PI / 2;
    const key = `${cell.layer}${cell.c},${cell.r}${this.selected}`;
    if (key !== this.hoverKey) { this.hoverKey = key; this.pv = v.ok ? previewDelta(this.s, this.selected, cell.layer, cell.c, cell.r) : null; this.pvv = v; }
    renderPreview(this.pv || (v.ok ? null : {}), this.pvv, this.selected, e.clientX, e.clientY);
  }

  onClick(e) {
    if (!this.active || e.button !== 0) return;
    if (!this.downAt || Math.hypot(e.clientX - this.downAt[0], e.clientY - this.downAt[1]) > 4) return;
    const cell = this.cellFromEvent(e);
    if (this.selected && cell && e.pointerType === 'touch') {
      // Dokunmatik: ilk dokunuş önizler, aynı kareye ikinci dokunuş kurar
      const k = `${cell.layer}${cell.c},${cell.r}`;
      if (this.touchKey !== k) { this.touchKey = k; this.onMove(e); return; }
      this.touchKey = null;
    }
    if (this.selected && cell) {
      const r = place(this.s, this.selected, cell.layer, cell.c, cell.r, this.rot);
      if (r.ok) {
        // Sınırlı yapı bittiyse seçimi kaldır; koridor/yol gibi sınırsızlarda devam
        if (BY_ID[this.selected].limit <= this.s.items.filter(i => i.id === this.selected && !i.removed).length) this.cancel();
        this.hoverKey = null;
        this.refresh();
      }
      return;
    }
    // Seçim yoksa: kurulu yapıya tıklayınca kart
    const it = cell && itemAt(this.s, cell.layer, cell.c, cell.r);
    this.selItem = it ? it.uid : null;
    renderItemCard(this.s, this.ev, it || null);
  }

  nextDay() {
    if (this.s.over) return;
    const msgs = endDay(this.s);
    this.refresh();
    showDayLog(this.s.log[0]);
    if (this.s.over) setTimeout(() => showReport(this.s, this.ev), 600);
  }

  // Her karede: güneş açısını oyun gününe yumuşakça taşı, etiketleri güncelle
  frame(simState, dt) {
    const target = this.targetHourAngle();
    simState.hourAngle += (target - simState.hourAngle) * Math.min(1, dt * 1.5);
    this.view.update({ isDay: simState.isDay, sunDir: simState.sunDir || { x: 0, y: 1 } }, dt);
  }

  // Modül üstü etiketler: verim yüzdesi ya da uyarı
  labelsFor(camera, w, h, layer, panelLeft, show) {
    const alive = new Set(), p = new THREE.Vector3();
    const camOut = Math.hypot(camera.position.x, camera.position.z) > 150 && camera.position.y > 0;
    for (const it of this.s.items) {
      if (it.removed || !it.built || BY_ID[it.id].baglanti || ['yol', 'park'].includes(it.id)) continue;
      alive.add(it.uid);
      let el = this.labels.get(it.uid);
      if (!el) { el = document.createElement('div'); layer.appendChild(el); this.labels.set(it.uid, el); }
      const st = this.ev.status[it.uid], eff = this.ev.eff[it.uid];
      const txt = !st ? '' : st.ok ? `${BY_ID[it.id].ad} · %${Math.round(eff.e * 100)}` : `⚠ ${BY_ID[it.id].ad}`;
      if (el.textContent !== txt) el.textContent = txt;
      el.className = `mlabel ${st && !st.ok ? 'warn' : ''}`;
      el.title = st && !st.ok ? st.why : '';
      const { x, z, y } = cellCenter(it.layer, it.c, it.r);
      p.set(x, (it.layer === 'yuzey' ? this.world.heightFn(x, z) : y) + 9, z).project(camera);
      const sx = (p.x * 0.5 + 0.5) * w;
      const hide = !show || p.z > 1 || sx > panelLeft - 40 || (it.layer === 'cukur' && camOut);
      el.style.display = hide ? 'none' : '';
      el.style.left = `${sx}px`; el.style.top = `${(-p.y * 0.5 + 0.5) * h}px`;
    }
    for (const [uid, el] of this.labels) if (!alive.has(uid)) { el.remove(); this.labels.delete(uid); }
  }

  setActive(on) {
    this.active = on;
    this.world.nightBoost = on ? 2.2 : 1;
    this.world.gameMode = on;   // gece oynanabilsin diye Dünya ışığı güçlenir
    this.view.setVisible(on);
    if (!on) { this.cancel(); for (const el of this.labels.values()) el.style.display = 'none'; }
  }
}
