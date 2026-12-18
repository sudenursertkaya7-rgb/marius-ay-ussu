// ============================================================
// Model inceleme sayfası (Faz 3: "Modeller inceleme sayfasında yakından kontrol edildi")
// Tripo modeli varsa (varliklar/manifest.json) onu, yoksa oyundaki basit şekli gösterir.
// ============================================================
import { THREE } from './three-loader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STRUCTURES, BY_ID, CATS } from './game/data.js';
import { GameView } from './game/view.js';
import { initAssets, regolith, fitModel } from './scene.js';

const $ = id => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
initAssets(renderer);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
scene.add(new THREE.HemisphereLight(0xc8d6ff, 0x2a2622, 0.9));
const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
sun.position.set(12, 20, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
scene.add(sun);
const ground = new THREE.Mesh(new THREE.CircleGeometry(22, 64), regolith(0x8e8a83, { repeat: [3, 3] }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

// Liste: 24 yapı + ek + astronotlar
const ITEMS = [
  ...STRUCTURES.map(s => ({ id: s.id, ad: s.ad, tag: s.tag, kat: CATS[s.kat].ad, ne: s.ne, saat: s.saat, ek: s.ek })),
  ...[1, 2, 3, 4].map(n => ({ id: `astronot${n}`, ad: `Astronot ${n}`, tag: 'Oyun', kat: 'Mürettebat', ne: 'Mürettebat modeli (Faz 3)', astro: true })),
];

const tripo = {};
let manifest = [];
try { const r = await fetch('varliklar/manifest.json', { cache: 'no-cache' }); if (r.ok) manifest = (await r.json()).modeller || []; } catch (e) { /* yok */ }
const loader = new GLTFLoader();
const shapeMaker = { tripo: {}, makeShape: GameView.prototype.makeShape };

$('sayac').textContent = `Tripo modeli: ${ITEMS.filter(i => manifest.includes(i.id)).length} / ${ITEMS.length}`;
$('butonlar').innerHTML = ITEMS.map(i => `<button data-id="${i.id}"><span>${i.ad}</span><span class="durum ${manifest.includes(i.id) ? 'var' : 'yok'}">${manifest.includes(i.id) ? 'Tripo' : 'basit'}</span></button>`).join('');

let current = null, wire = false, spin = true;
async function show(id) {
  if (current) scene.remove(current);
  const it = ITEMS.find(i => i.id === id);
  let obj, info;
  if (manifest.includes(id)) {
    try {
      tripo[id] = tripo[id] || (await loader.loadAsync(`varliklar/${id}.glb`)).scene;
      obj = tripo[id].clone(true);
      fitModel(obj, { size: it.astro ? [2, 4, 2] : [10, 7, 10], shape: 'x' });
      let tris = 0; obj.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      info = `Tripo modeli · ${Math.round(tris).toLocaleString('tr-TR')} üçgen · varliklar/${id}.glb`;
    } catch (e) { info = `Model yüklenemedi: ${e.message}`; }
  }
  if (!obj) {
    obj = it.astro ? new THREE.Group() : shapeMaker.makeShape(id, 12);
    info = info || 'Henüz Tripo modeli yok: oyundaki basit şekil gösteriliyor. Üretmek için: node tools/tripo-uret.mjs uret ' + id;
  }
  obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) o.material.wireframe = wire; } });
  scene.add(obj); current = obj;
  document.querySelectorAll('#butonlar button').forEach(b => b.classList.toggle('sec', b.dataset.id === id));
  $('k-ad').innerHTML = `${it.ad} <span class="rozet ${it.tag === 'NASA' ? 'nasa' : 'oyun'}">${it.tag}</span>`;
  $('k-meta').textContent = `${it.kat}${it.saat ? ` · yapım ${it.saat} saat` : ''}${it.ek ? ' · 24\'e sayılmaz' : ''}`;
  $('k-ne').textContent = it.ne;
  $('k-tripo').textContent = info;
  try { history.replaceState(null, '', `#${id}`); } catch (e) { /* */ }
}
$('butonlar').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) show(b.dataset.id); });
$('donus').addEventListener('click', e => { spin = !spin; e.currentTarget.classList.toggle('on', spin); });
$('tel').addEventListener('click', e => { wire = !wire; e.currentTarget.classList.toggle('on', wire); current?.traverse(o => { if (o.isMesh && o.material) o.material.wireframe = wire; }); });

// Basit yörünge kamerası
let yaw = 0.8, pitch = 0.45, dist = 26, drag = null;
canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.008; pitch = Math.max(0.05, Math.min(1.45, pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(6, Math.min(70, dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop(t => {
  const dt = (t - last) / 1000; last = t;
  if (spin && !drag) yaw += dt * 0.35;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + 2, Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(0, 3, 0);
  renderer.render(scene, camera);
});
show(location.hash.slice(1) && ITEMS.some(i => i.id === location.hash.slice(1)) ? location.hash.slice(1) : 'reaktor');
