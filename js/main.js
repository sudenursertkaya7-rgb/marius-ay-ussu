// ============================================================
// Giriş noktası: sahneyi kurar, simülasyonu ilerletir, paneli günceller.
// ============================================================
import { THREE } from './three-loader.js';
import { MOON, MODULES, ENERGY_OPTIONS } from './config.js';
import { createState, step, jumpHeightOnMoon, setEnergyOption, simulateYear } from './sim.js';
import { buildScene, setCutaway, setEnergyVisuals, highlightModule, updateScene, FLOOR_Y } from './scene.js';
import { OrbitCam, VIEWS } from './controls.js';
import { renderDashboard, showModuleInfo, fillEnergySelect, renderCompare } from './dashboard.js';

const $ = id => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const camera = new THREE.PerspectiveCamera(55, 1, 0.5, 9000);
const cam = new OrbitCam(camera, canvas);

const world = await buildScene(renderer);
const { scene, astro } = world;

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---- Simülasyon zamanı
const state = createState();
let speed = 12;          // simülasyon saati / gerçek saniye
let paused = false;

document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
  speed = Number(b.dataset.speed);
  document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b));
}));
$('pause').addEventListener('click', e => {
  paused = !paused;
  e.currentTarget.textContent = paused ? '▶ Devam' : '❚❚ Duraklat';
});

// ---- Enerji ayarları ve 1 yıllık karşılaştırma
function updateCompare() {
  const results = {};
  for (const k of Object.keys(ENERGY_OPTIONS))
    results[k] = simulateYear({ energyKey: k, solarPeakKW: state.solarPeakKW, nightEcoMode: state.nightEcoMode });
  renderCompare(results, state.energyKey);
}
let compareTimer = 0;
const scheduleCompare = () => { clearTimeout(compareTimer); compareTimer = setTimeout(updateCompare, 150); };

function applyEnergy(key) {
  setEnergyOption(state, key);
  setEnergyVisuals(world, key);
  fillEnergySelect(key);
  $('view-reactor').hidden = key !== 'fission';
  scheduleCompare();
}
$('energy-opt').addEventListener('change', e => applyEnergy(e.target.value));
$('solar-peak').value = state.solarPeakKW;
$('solar-peak').addEventListener('input', e => { state.solarPeakKW = Number(e.target.value); scheduleCompare(); });
$('eco').checked = state.nightEcoMode;
$('eco').addEventListener('change', e => { state.nightEcoMode = e.target.checked; scheduleCompare(); });
applyEnergy(state.energyKey);

// ---- Görünümler
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.view;
  setCutaway(world, v === 'kesit');
  $('cut').checked = v === 'kesit';
  cam.flyTo(VIEWS[v]);
  document.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('on', x === b));
}));
$('cut').addEventListener('change', e => setCutaway(world, e.target.checked));

// ---- Modül etiketleri (HTML, 3D konumdan ekrana izdüşüm)
const layer = $('labels-layer');
const labels = MODULES.map(m => {
  const el = document.createElement('div');
  el.className = `mlabel k${m.kat}`;
  el.textContent = m.name;
  layer.appendChild(el);
  return { m, el, obj: world.byId[m.id] };
});
const _p = new THREE.Vector3();
function updateLabels() {
  const show = $('labels').checked;
  const cut = $('cut').checked;
  const camOutside = Math.hypot(camera.position.x, camera.position.z) > 150 && camera.position.y > 0;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const panelLeft = w > 800 ? $('panel').getBoundingClientRect().left : w + 100;
  for (const L of labels) {
    const top = L.m.shape === 'shaft' ? 2 : L.m.size[1] / 2 + 2;
    _p.copy(L.obj.position);
    _p.y += (L.m.kat === 0 ? L.m.size[1] : top);
    const dist = camera.position.distanceTo(_p);
    // Yüzeyden uzaktan bakarken yer altı etiketlerini gizle (zeminin içinden görünmesin)
    const hidden = !show || !L.obj.visible || (L.m.kat >= 1 && L.m.id !== 'airlock' && camOutside && !cut) || dist > 1400;
    _p.project(camera);
    const sx = (_p.x * 0.5 + 0.5) * w;
    if (hidden || _p.z > 1 || sx > panelLeft - 60) { L.el.style.display = 'none'; continue; }
    L.el.style.display = '';
    L.el.style.left = `${sx}px`;
    L.el.style.top = `${(-_p.y * 0.5 + 0.5) * h - 6}px`;
  }
}

// ---- Modül seçimi (tıklayınca bilgi kartı ve vurgu)
const ray = new THREE.Raycaster();
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObjects(world.modules.children.filter(o => o.visible), true)[0];
  const m = hit ? hit.object.userData.module : null;
  showModuleInfo(m);
  highlightModule(world, m);
});

// ---- Yer çekimi gösterimi: boşluk tuşu ya da düğme ile zıpla
const jump = jumpHeightOnMoon(0.5);
$('jump-note').textContent =
  `Dünya'da 0,5 m zıplayan biri burada ${jump.heightM.toFixed(1).replace('.', ',')} m yükselir (g = ${String(MOON.gravity).replace('.', ',')} m/s²).`;
let vy = 0;
const onGround = () => astro.position.y <= FLOOR_Y + 0.001;
const doJump = () => { if (onGround()) vy = jump.v0; };
$('jump').addEventListener('click', doJump);
window.addEventListener('keydown', e => {
  if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)) { e.preventDefault(); doJump(); }
});

// ---- Ana döngü
cam.flyTo(VIEWS.yuzey);
let last = performance.now(), uiTimer = 0, t = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  t += dt;

  if (!paused) step(state, dt * speed);
  updateScene(world, state, t, dt);

  // Astronot (gerçek zamanlı, simülasyon hızından bağımsız)
  vy -= MOON.gravity * dt;
  astro.position.y = Math.max(FLOOR_Y, astro.position.y + vy * dt);
  if (onGround()) vy = 0;

  cam.update(dt);
  renderer.render(scene, camera);
  updateLabels();

  uiTimer += dt;
  if (uiTimer > 0.2) { uiTimer = 0; renderDashboard(state); }
  requestAnimationFrame(frame);
}
renderDashboard(state);
$('loading').hidden = true;
requestAnimationFrame(frame);

// Test ve ekran kaydı için: konsoldan erişim
window.marius = { state, world, cam, VIEWS, setSpeed: v => { speed = v; }, step: h => step(state, h) };
