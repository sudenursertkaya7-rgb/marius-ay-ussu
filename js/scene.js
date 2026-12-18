// ============================================================
// 3D sahne: arazi, çukur (çıkıntılı), tünel, modüller, gökyüzü.
// Görsel ayrıntılar (doku, kraterler, duvar katmanları) temsilidir;
// ölçüler config.js'teki verilerden gelir.
// ============================================================
import { THREE } from './three-loader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SITE, MODULES, TERRAIN, ENERGY_OPTIONS, KAT_NAMES } from './config.js';
import { earthDirection, sunDirection } from './sim.js';

const R_OPEN = SITE.pitDiameterM / 2;   // çukur ağzı yarıçapı
const R_CAVE = SITE.overhangRadiusM;    // çıkıntının altındaki boşluk
const ROOF = SITE.roofThicknessM;
const DEPTH = SITE.pitDepthM;
const R_TERRAIN = TERRAIN.sizeM / 2;
const TAU = Math.PI * 2;

// Kesit görünümü: z > 0 yarısını gizleyen düzlem.
export const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
const cuttable = [];

// ---------- Gürültü (tekrarlanabilir: her açılışta aynı sahne)
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function smoothNoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => 0.55 * smoothNoise(x, z) + 0.3 * smoothNoise(x * 2.1, z * 2.1) + 0.15 * smoothNoise(x * 4.3, z * 4.3);

// ---------- Dokular (tuvalde üretilir, dosya gerekmez)
function regolithTexture() {
  const N = 512, c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d'), img = ctx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // Döşenebilir gürültü: kenarlar birbirine uyar
    const fx = x / N, fy = y / N;
    const n = (f) => {
      const a = fbm(fx * f, fy * f), b = fbm((fx - 1) * f, fy * f);
      const c2 = fbm(fx * f, (fy - 1) * f), d = fbm((fx - 1) * f, (fy - 1) * f);
      return (a * (1 - fx) + b * fx) * (1 - fy) + (c2 * (1 - fx) + d * fx) * fy;
    };
    let v = 0.62 + 0.3 * (n(8) - 0.5) + 0.16 * (n(32) - 0.5) + 0.08 * (n(96) - 0.5);
    if (hash(x, y * 7.3) > 0.985) v += 0.18;          // parlak taneler
    else if (hash(x * 3.1, y) > 0.985) v -= 0.15;     // koyu taneler
    const g = Math.max(0, Math.min(255, v * 255));
    const i = (y * N + x) * 4;
    img.data[i] = g; img.data[i + 1] = g * 0.985; img.data[i + 2] = g * 0.96; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
let REGO_TEX = null;

function regolith(color = 0x8a8782, { side = THREE.FrontSide, repeat = [1, 1], vertexColors = false } = {}) {
  const map = REGO_TEX.clone();
  map.repeat.set(...repeat);
  map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.97, metalness: 0, side, map, bumpMap: map, bumpScale: 0.8, vertexColors });
  cuttable.push(m);
  return m;
}

// ---------- Arazi
// Sabit krater listesi (görsel; Marius Hills platosunda küçük çarpma kraterleri)
const CRATERS = [];
for (let i = 0; i < 60; i++) {
  const a = hash(i, 21) * TAU, r = 90 + hash(i, 22) * (R_TERRAIN - 120);
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  const rad = 4 + Math.pow(hash(i, 23), 3) * 45;
  // Modüllerin ve pistin üstüne krater koyma
  const clash = MODULES.some(m => m.kat === 0 && Math.hypot(m.pos[0] - x, m.pos[2] - z) < rad + 35) || Math.hypot(x + 760, z + 650) < rad + 60;
  if (!clash) CRATERS.push({ x, z, rad, depth: rad * 0.18 });
}

function proceduralHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r < R_OPEN + 25) return 0;                       // çukur çevresi düz
  const fade = Math.min(1, (r - R_OPEN - 25) / 120);
  let h = 0;
  h += smoothNoise(x / 180, z / 180) * 14;
  h += smoothNoise(x / 45, z / 45) * 3;
  h += smoothNoise(x / 12, z / 12) * 0.6;
  // Marius Hills'teki volkanik kubbeleri temsil eden yumuşak tepeler (görsel)
  h += 22 * Math.exp(-((x + 380) ** 2 + (z - 260) ** 2) / 2 / 110 ** 2);
  h += 16 * Math.exp(-((x - 300) ** 2 + (z + 330) ** 2) / 2 / 90 ** 2);
  h += 30 * Math.exp(-((x - 700) ** 2 + (z - 600) ** 2) / 2 / 180 ** 2);
  h += 26 * Math.exp(-((x + 800) ** 2 + (z + 150) ** 2) / 2 / 160 ** 2);
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z) / c.rad;
    if (d < 1) h -= c.depth * (1 - d * d);                       // çanak
    else if (d < 1.6) h += c.depth * 0.25 * Math.cos((d - 1) / 0.6 * Math.PI / 2) ** 2; // kenar
  }
  return h * fade;
}

async function heightFromImage(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const W = c.width, H = c.height;
  const val = (i) => TERRAIN.encoding === 'rg16'
    ? TERRAIN.minM + ((px[i] << 8) | px[i + 1]) / 65535 * TERRAIN.heightScaleM
    : (px[i] / 255) * TERRAIN.heightScaleM;
  const sample = (x, z) => {
    // Çift doğrusal ara değer (basamaklı görünmesin)
    const u = Math.min(W - 1.001, Math.max(0, (x / TERRAIN.sizeM + 0.5) * (W - 1)));
    const v = Math.min(H - 1.001, Math.max(0, (z / TERRAIN.sizeM + 0.5) * (H - 1)));
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
    const at = (xx, yy) => val((yy * W + xx) * 4);
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  };
  // Çukur ağzının çevresi y = 0 olacak şekilde kaydır; çukurun kendisini
  // (haritada görünüyorsa) düzleştir: çukur ölçülerden ayrıca çizilir.
  let ref = 0;
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; ref += sample(Math.cos(a) * (R_OPEN + 40), Math.sin(a) * (R_OPEN + 40)); }
  ref /= 64;
  return (x, z) => {
    const r = Math.hypot(x, z);
    const k = Math.min(1, Math.max(0, (r - R_OPEN - 15) / 30));
    return (sample(x, z) - ref) * k;
  };
}

function buildTerrain(heightFn) {
  // Halka biçimli yüzey: ortası çukur ağzı kadar boş; merkeze yakın daha sık.
  const SEG_A = 360, SEG_R = 200;
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j <= SEG_R; j++) {
    const t = j / SEG_R;
    const r = R_OPEN + (R_TERRAIN - R_OPEN) * Math.pow(t, 2.2);
    for (let i = 0; i <= SEG_A; i++) {
      const a = i / SEG_A * TAU;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, heightFn(x, z), z);
      uv.push(x / 23, z / 23);
      // Büyük ölçekli ton farkı (doku tekrarını gizler); çukur çevresi daha açık (taze toz)
      const v = 0.82 + 0.26 * fbm(x / 140 + 3, z / 140) + 0.1 * Math.exp(-(((r - R_OPEN) / 60) ** 2));
      col.push(v, v, v * 0.98);
    }
  }
  const row = SEG_A + 1;
  for (let j = 0; j < SEG_R; j++) for (let i = 0; i < SEG_A; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, regolith(0x9c988f, { vertexColors: true }));
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

// ---------- Çukur
// Duvar yarıçapı açıya ve yüksekliğe göre biraz düzensiz (yalnızca dışa doğru:
// modüller duvara girmesin).
const angNoise = (a, y, k, s) => fbm(Math.cos(a) * k + y / s + 11, Math.sin(a) * k - y / s + 5);
export function neckR(a, y) { return R_OPEN + 2.2 * Math.min(1, -y / 6) * angNoise(a, y, 2.2, 6); }
export function caveR(a, y) { return R_CAVE + 3.5 * angNoise(a, y, 1.6, 9); }

// Lav katmanları: koyu-açık bantlar (LROC görüntülerinde çukur duvarında görülür)
function layerShade(y, a) {
  const band = Math.sin(y * 1.3 + 2 * smoothNoise(a * 3, y / 8)) * 0.5 + 0.5;
  return 0.72 + 0.2 * band + 0.12 * (smoothNoise(a * 9, y / 2) - 0.5);
}

function wallGeometry(rFn, yTop, yBot, segA = 128, segY = 24, uvScale = 8) {
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j <= segY; j++) {
    const y = yTop + (yBot - yTop) * j / segY;
    for (let i = 0; i <= segA; i++) {
      const a = i / segA * TAU, r = rFn(a, y);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uv.push(a * R_CAVE / uvScale, y / uvScale);
      const s = layerShade(y, a);
      col.push(s, s * 0.98, s * 0.95);
    }
  }
  const row = segA + 1;
  for (let j = 0; j < segY; j++) for (let i = 0; i < segA; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// İç ve dış kenarı açıya göre değişen yatay halka (tavan ya da taban)
function annulusGeometry(rIn, rOut, yFn, segA = 128, segR = 10, up = true) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= segR; j++) {
    const t = j / segR;
    for (let i = 0; i <= segA; i++) {
      const a = i / segA * TAU;
      const r = rIn(a) + (rOut(a) - rIn(a)) * t;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, yFn(x, z, t), z);
      uv.push(x / 8, z / 8);
    }
  }
  const row = segA + 1;
  for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    if (up) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Modül taban izleri (kaya bloklarını bunların dışına koymak için)
function nearModule(x, z, margin) {
  return MODULES.some(m => {
    if (m.kat < 1) return false;
    const [w, , d] = m.size;
    return Math.abs(x - m.pos[0]) < w / 2 + margin && Math.abs(z - m.pos[2]) < d / 2 + margin;
  }) || CORRIDORS.some(([p, q]) => distToSeg(x, z, p, q) < margin + 1.5);
}
function distToSeg(x, z, p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
}

function buildPit() {
  const g = new THREE.Group();
  const wallMat = regolith(0x8a857e, { side: THREE.BackSide, repeat: [1, 1], vertexColors: true });

  // Ağız: yüzeyden tavanın altına (25 m kaya)
  const neck = new THREE.Mesh(wallGeometry(neckR, 0, -ROOF, 256, 28), wallMat);
  // Çıkıntının alt yüzü (tavan): pürüzlü
  const ceil = new THREE.Mesh(annulusGeometry(a => neckR(a, -ROOF), a => caveR(a, -ROOF),
    (x, z, t) => -ROOF + 1.6 * Math.sin(Math.PI * t) * (fbm(x / 6, z / 6) - 0.3), 256, 20, false),
    regolith(0x6c6862, { side: THREE.DoubleSide }));
  // Boşluğun duvarı
  const cave = new THREE.Mesh(wallGeometry(caveR, -ROOF, -DEPTH, 256, 56), wallMat);
  // Taban (kaya bloklarıyla kaplı; LROC)
  const floor = new THREE.Mesh(annulusGeometry(() => 0, a => caveR(a, -DEPTH),
    (x, z) => -DEPTH + 0.25 * fbm(x / 3, z / 3), 256, 28, true), regolith(0x8e8a83));
  floor.receiveShadow = true;
  for (const m of [neck, ceil, cave]) { m.receiveShadow = true; m.castShadow = true; }
  g.add(neck, ceil, cave, floor);
  g.userData.floor = floor;

  // Kaya blokları: tavan çökmesinden kalan moloz, çoğu ağzın altında
  const rockMat = regolith(0x77736d);
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  let placed = 0;
  for (let i = 0; placed < 110 && i < 600; i++) {
    const a = hash(i, 1) * TAU;
    const r = (hash(i, 2) < 0.6 ? hash(i, 6) * R_OPEN : hash(i, 7) * (R_CAVE - 3));
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const s = 0.25 + Math.pow(hash(i, 3), 2.5) * 1.8;
    if (nearModule(x, z, s + 2) || Math.hypot(x + 12, z - 18) < 4) continue;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.scale.set(s * (0.8 + hash(i, 8) * 0.5), s * (0.5 + hash(i, 9) * 0.4), s);
    rock.position.set(x, -DEPTH + s * 0.3, z);
    rock.rotation.set(hash(i, 4) * 3, hash(i, 5) * 3, 0);
    rock.castShadow = true; rock.receiveShadow = true;
    g.add(rock);
    placed++;
  }

  // Tünel (bonus): doğuya uzanan, yarı saydam = "henüz doğrulanmadı"
  const tunnelMat = new THREE.MeshStandardMaterial({ color: 0xc9975a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, emissive: 0x3a2410 });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, SITE.tunnelLengthM, 32, 1, true), tunnelMat);
  tunnel.rotation.z = Math.PI / 2;
  tunnel.position.set(R_CAVE + SITE.tunnelLengthM / 2 - 2, -DEPTH + 9, 0);
  const tunnelEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(9, 9, SITE.tunnelLengthM, 12, 1, true)),
    new THREE.LineDashedMaterial({ color: 0xe0b070, dashSize: 2, gapSize: 2 }));
  tunnelEdges.computeLineDistances();
  tunnelEdges.rotation.copy(tunnel.rotation);
  tunnelEdges.position.copy(tunnel.position);
  g.add(tunnel, tunnelEdges);
  return g;
}

// ---------- Kesit: kayanın z = 0 düzlemindeki dilimi (yalnızca kesit görünümünde)
function strataTexture() {
  const H = 512, c = document.createElement('canvas');
  c.width = 8; c.height = H;
  const ctx = c.getContext('2d');
  const total = 160;                                  // doku 0 … −160 m
  for (let y = 0; y < H; y++) {
    const depth = y / H * total;
    let v;
    if (depth < 6) v = [150, 145, 136];               // regolit (gevşek toprak)
    else {
      // Bazalt lav akıntıları: kalınlığı değişen, belli belirsiz katmanlar
      const band = smoothNoise(depth / 4.5, 3.7);
      const s = 92 + 22 * band + 3 * (hash(y, 5) - 0.5);
      v = [s, s * 0.95, s * 0.9];
    }
    ctx.fillStyle = `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})`;
    ctx.fillRect(0, y, 8, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return { tex: t, total };
}

function buildSection(heightFn) {
  const W = 340, BOTTOM = -160;
  const pts = [];
  // Üst kenar: batıdan çukur ağzına kadar arazi
  for (let x = -W; x <= -R_OPEN; x += 4) pts.push([x, heightFn(x, 0)]);
  // Çukur profili (batı yarısı, aşağı), sonra doğu yarısı (yukarı)
  const W_A = Math.PI, E_A = 0;
  for (let y = 0; y >= -ROOF; y -= 2.5) pts.push([-neckR(W_A, y), y]);
  for (let y = -ROOF; y >= -DEPTH; y -= 3) pts.push([-caveR(W_A, y), y]);
  for (let y = -DEPTH; y <= -ROOF; y += 3) pts.push([caveR(E_A, y), y]);
  for (let y = -ROOF; y <= 0; y += 2.5) pts.push([neckR(E_A, y), y]);
  for (let x = Math.ceil(R_OPEN / 4) * 4; x <= W; x += 4) pts.push([x, heightFn(x, 0)]);
  pts.push([W, BOTTOM], [-W, BOTTOM]);

  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ShapeGeometry(shape);
  const { tex, total } = strataTexture();
  tex.repeat.set(1 / 40, 1 / total);
  tex.offset.set(0, 1);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });   // şema: ışıktan bağımsız
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = 0.05;
  mesh.receiveShadow = true;

  const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.slice(0, -2).map(([x, y]) => new THREE.Vector3(x, y, 0.2))),
    new THREE.LineBasicMaterial({ color: 0xffd27a }));

  const g = new THREE.Group();
  g.add(mesh, outline);

  // Ölçü ve kat etiketleri
  const lab = (text, x, y, opts) => { const s = textSprite(text, opts); s.position.set(x, y, 1); g.add(s); return s; };
  const lines = [
    [0, '0 m · yüzey'], [-ROOF, `−${ROOF} m · kaya tavan`], [-DEPTH, `−${DEPTH} m · çukur tabanı`],
  ];
  for (const [y, t] of lines) {
    lab(t, -R_CAVE - 62, y + 4.5, { color: '#ffd27a', size: 30 });
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-W + 10, y, 0.3), new THREE.Vector3(-R_CAVE - 4, y, 0.3)]),
      new THREE.LineDashedMaterial({ color: 0xffd27a, dashSize: 3, gapSize: 3 }));
    l.computeLineDistances();
    g.add(l);
  }
  lab(KAT_NAMES[0], 75, 22, { size: 30 });
  lab(KAT_NAMES[1], -R_CAVE - 40, -55, { size: 30 });
  lab(KAT_NAMES[2], 0, -DEPTH - 10, { size: 30 });
  lab('Kat 3 · Tünel? (doğrulanmadı)', R_CAVE + 32, -DEPTH - 10, { size: 30, color: '#e0b070' });
  lab(`${SITE.pitDiameterM} m çap`, 0, 9, { size: 28, color: '#ffd27a' });
  g.visible = false;
  return g;
}

function textSprite(text, { color = '#ffffff', size = 32, bg = 'rgba(10,12,18,0.72)' } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const font = `600 ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + size, h = Math.ceil(size * 1.6);
  c.width = w; c.height = h;
  ctx.font = font;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, h * 0.25); ctx.fill();
  ctx.fillStyle = color; ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, h / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 10;
  const scale = 0.2;                                 // metre / piksel
  s.scale.set(w * scale, h * scale, 1);
  return s;
}

// ---------- Modüller
const KAT_COLORS = [0xd9a441, 0x6fa8dc, 0xeae6dd, 0xb08a5a];
const SHAFT_X = MODULES.find(m => m.id === 'shaft').pos[0];
const HUB = [-10, 8];
const FLOOR_Y = -DEPTH;
const CORRIDOR_Y = -DEPTH + 1.8;

// Çukur tabanındaki modülleri merkezdeki bağlantı düğümüne bağlayan koridorlar
const CORRIDORS = (() => {
  const list = [];
  for (const m of MODULES) {
    if (m.kat !== 2) continue;
    const [w, , d] = m.size;
    const [mx, , mz] = m.pos;
    // Modülün düğüme bakan kenarındaki nokta
    const dx = HUB[0] - mx, dz = HUB[1] - mz;
    let ex = mx, ez = mz;
    if (m.shape === 'dome') { const L = Math.hypot(dx, dz); ex += dx / L * w / 2; ez += dz / L * w / 2; }
    else if (Math.abs(dx) / (w / 2) > Math.abs(dz) / (d / 2)) ex += Math.sign(dx) * w / 2;
    else ez += Math.sign(dz) * d / 2;
    list.push([HUB, [ex, ez]]);
  }
  list.push([HUB, [SHAFT_X + 3, 0]]);                // asansöre
  return list;
})();

// Modüllerin metal yüzeyleri için hafif yansıma ortamı (arazi etkilenmez)
let ENV = null;
function stdMat(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, envMap: ENV, envMapIntensity: 0.35, ...opts }); }

function buildHab(m, mat) {
  const [w, h, d] = m.size;
  const r = h / 2, len = Math.max(0.1, Math.max(w, d) - h);
  const obj = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 16, 56), mat);
  obj.add(body);
  // Pencere şeritleri (gece içeriden yanar) ve bağlantı halkaları
  const winMat = stdMat({ color: 0x2a2a2a, emissive: 0xffc77a, emissiveIntensity: 1.2, roughness: 0.3 });
  const ringMat = stdMat({ color: 0x8c8f96, metalness: 0.6, roughness: 0.35 });
  for (const t of [-0.25, 0.25]) {
    const win = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.6, 56, 1, true), winMat);
    win.position.y = t * len;
    obj.add(win);
  }
  for (const t of [-0.5, 0, 0.5]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.18, 10, 56), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = t * len;
    obj.add(ring);
  }
  // Kapsül y ekseninde; en uzun yatay eksene çevir
  if (d > w) obj.rotation.x = Math.PI / 2; else obj.rotation.z = Math.PI / 2;
  obj.userData.windows = winMat;
  return obj;
}

function buildShaft(m) {
  const [w, h] = m.size;
  const obj = new THREE.Group();
  const steel = stdMat({ color: 0x6fa8dc, metalness: 0.5, roughness: 0.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), steel);
    post.position.set(sx * w / 2, 0, sz * w / 2);
    obj.add(post);
  }
  const ringGeo = new THREE.BoxGeometry(w + 0.4, 0.3, w + 0.4);
  const edges = new THREE.EdgesGeometry(ringGeo);
  for (let y = -h / 2; y <= h / 2; y += 6) {
    const ring = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x9cc6ee }));
    ring.position.y = y;
    obj.add(ring);
  }
  // Çapraz destekler (iki yüzde)
  const brace = new THREE.BoxGeometry(0.15, Math.hypot(w, 6), 0.15);
  for (let y = -h / 2; y < h / 2; y += 6) for (const sz of [-1, 1]) {
    const b = new THREE.Mesh(brace, steel);
    b.position.set(0, y + 3, sz * w / 2);
    b.rotation.z = Math.atan2(w, 6) * (((y / 6) | 0) % 2 ? 1 : -1);
    obj.add(b);
  }
  // Asansör kabini (main.js'te hareket eder)
  const car = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 3, w - 1.2), stdMat({ color: 0xf2f0ea, emissive: 0xffd9a0, emissiveIntensity: 0.25 }));
  obj.add(car);
  obj.userData.car = car;
  return obj;
}

function buildReactor(m) {
  const [w, h] = m.size;
  const obj = new THREE.Group();
  const metal = stdMat({ color: 0xc8ccd2, metalness: 0.6, roughness: 0.35 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, h * 0.6, 20), metal);
  core.position.y = h * 0.3;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.6, 2, 20), metal);
  top.position.y = h * 0.6 + 1;
  obj.add(core, top);
  // Isı atım radyatörleri (dikey paneller)
  const radMat = stdMat({ color: 0xe9e9e9, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, h * 0.8, 6), radMat);
    p.position.set(Math.cos(a) * 5, h * 0.45, Math.sin(a) * 5);
    p.rotation.y = -a;
    obj.add(p);
  }
  // Radyasyona karşı regolit seti
  const berm = new THREE.Mesh(new THREE.TorusGeometry(w * 0.9, 2.2, 8, 40, Math.PI * 1.6), regolith(0x938f88));
  berm.rotation.x = -Math.PI / 2;
  berm.rotation.z = Math.PI * 0.1;
  berm.scale.z = 1.6;
  obj.add(berm);
  return obj;
}

function buildTanks(m) {
  const [w, , d] = m.size;
  const obj = new THREE.Group();
  const white = stdMat({ color: 0xf4f4f0, metalness: 0.2, roughness: 0.35 });
  const n = 3;
  for (let i = 0; i < n; i++) {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, w * 0.7, 6, 18), white);
    t.rotation.z = Math.PI / 2;
    t.position.set(0, 2.6, -d / 2 + 2.5 + i * (d - 5) / (n - 1));
    obj.add(t);
  }
  const box = new THREE.Mesh(new THREE.BoxGeometry(4, 4, d), stdMat({ color: 0xd9a441 }));
  box.position.set(w / 2 + 1, 2, 0);
  obj.add(box);
  return obj;
}

function buildModule(m) {
  const [w, h, d] = m.size;
  const color = KAT_COLORS[m.kat];
  const mat = stdMat({ color, roughness: 0.55, metalness: 0.15 });
  let obj;
  if (m.shape === 'panels') {
    obj = new THREE.Group();
    const pm = stdMat({ color: 0x1d3a6e, roughness: 0.25, metalness: 0.7, emissive: 0x050a18 });
    const frame = stdMat({ color: 0x9a9da3, metalness: 0.5 });
    const trackers = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const t = new THREE.Group();
      t.position.set(-w / 2 + 6 + i * 13.5, 3, -d / 2 + 6 + j * 15);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 6), pm);
      panel.castShadow = true;
      t.add(panel);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 3, 8), frame);
      post.position.set(t.position.x, 1.5, t.position.z);
      obj.add(t, post);
      trackers.push(t);
    }
    obj.userData.trackers = trackers;
  } else if (m.shape === 'mound') {
    obj = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, 0, TAU, 0, Math.PI / 2), regolith(0x9a968e));
    obj.scale.set(w / 2, h, d / 2);
  } else if (m.shape === 'antenna') {
    obj = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, h, 12), mat);
    mast.position.y = h / 2;
    const dish = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 12, 0, TAU, 0, Math.PI / 3), stdMat({ color: 0xeeeeee, side: THREE.DoubleSide }));
    dish.position.y = h + 3;
    // Çanağın içbükey yüzü (-Y) Dünya'ya bakar
    const e = earthDirection();
    dish.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(e.x, e.y, e.z).normalize());
    obj.add(mast, dish);
  } else if (m.shape === 'mirror') {
    obj = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 8), stdMat({ color: 0x9a9da3 }));
    post.position.y = 1.5;
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), stdMat({ color: 0xe6eef6, metalness: 1, roughness: 0.05 }));
    mirror.position.y = 3.2;
    obj.add(post, mirror);
    obj.userData.mirror = mirror;
  } else if (m.shape === 'dome') {
    obj = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(w / 2, 64, 32, 0, TAU, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xbfe8c4, transparent: true, opacity: 0.55, roughness: 0.15, emissive: 0x3f8a46, emissiveIntensity: 0.7, depthWrite: false }));
    dome.scale.y = h / (w / 2);
    const beds = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 - 1, w / 2 - 1, 0.6, 32), stdMat({ color: 0x4f8f3a, emissive: 0x1c3a12 }));
    beds.position.y = 0.3;
    obj.add(beds, dome);
  } else if (m.shape === 'hab') {
    obj = buildHab(m, mat);
  } else if (m.shape === 'shaft') {
    obj = buildShaft(m);
  } else if (m.shape === 'reactor') {
    obj = buildReactor(m);
  } else if (m.shape === 'tanks') {
    obj = buildTanks(m);
  } else {
    obj = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  }
  const holder = new THREE.Group();
  holder.add(obj);
  holder.position.set(...m.pos);
  holder.userData.module = m;
  holder.userData.inner = obj;
  holder.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.module = m; } });
  return holder;
}

function buildCorridors() {
  const g = new THREE.Group();
  const mat = stdMat({ color: 0xcfcac0, roughness: 0.5, metalness: 0.2 });
  const up = new THREE.Vector3(0, 1, 0);
  for (const [p, q] of CORRIDORS) {
    const a = new THREE.Vector3(p[0], CORRIDOR_Y, p[1]), b = new THREE.Vector3(q[0], CORRIDOR_Y, q[1]);
    const len = a.distanceTo(b);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, len, 32, 1, true), mat);
    tube.position.copy(a).add(b).multiplyScalar(0.5);
    tube.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    tube.castShadow = tube.receiveShadow = true;
    g.add(tube);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.6, 48), mat);
  hub.position.set(HUB[0], -DEPTH + 1.8, HUB[1]);
  hub.castShadow = true;
  g.add(hub);
  return g;
}

// ---------- Gökyüzü
function earthTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d'), img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lon = x / W * TAU, lat = (y / H - 0.5) * Math.PI;
    const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
    const land = fbm(px * 2.2 + 7, pz * 2.2 + py * 1.7);
    const cloud = fbm(px * 4 + py * 3 + 3, pz * 4 - py * 2);
    let col;
    if (Math.abs(lat) > 1.25) col = [235, 240, 245];                // kutup buzu
    else if (land > 0.56) col = land > 0.66 ? [150, 130, 90] : [70, 115, 60];
    else col = [25, 60, 130];
    const cl = Math.max(0, (cloud - 0.55) * 3);
    const i = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) img.data[i + k] = col[k] * (1 - cl) + 250 * cl;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture(inner = 'rgba(255,246,220,1)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.15, 'rgba(255,240,200,0.6)'); g.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSky(scene) {
  // Yıldızlar (sabit konumlar, farklı parlaklıklar)
  const n = 3000, arr = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = hash(i, 11) * 2 - 1, t = hash(i, 12) * TAU, s = Math.sqrt(1 - u * u);
    arr.set([Math.cos(t) * s * 5000, Math.abs(u) * 5000 - 200, Math.sin(t) * s * 5000], i * 3);
    const b = 0.35 + Math.pow(hash(i, 13), 3) * 0.65, warm = hash(i, 14);
    col.set([b * (0.9 + 0.1 * warm), b * 0.95, b * (1 - 0.1 * warm)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true }));
  scene.add(stars);

  // Dünya: gerçek yönünde (yaklaşık 32° yükseklik, doğu-güneydoğu).
  // Evresi güneş yönünden hesaplanır: Ay gecesinde "dolunay Dünya" görünür.
  const e = earthDirection();
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: earthTexture() }, sunDir: { value: new THREE.Vector3(1, 0, 0) } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position,1.0); vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 c = texture2D(map, vUv).rgb;
        float l = dot(normalize(vN), normalize(sunDir));
        float day = smoothstep(-0.08, 0.25, l);
        float rim = pow(1.0 - max(dot(normalize(vN), vV), 0.0), 3.0);
        vec3 col = c * (0.015 + 1.15 * day) + vec3(0.3,0.5,1.0) * rim * day * 0.8;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(70, 96, 48), earthMat);
  earth.position.set(e.x * 3500, e.y * 3500, e.z * 3500);
  earth.rotation.x = 0.41;                           // eksen eğikliği (görsel)
  scene.add(earth);

  // Güneş diski + parıltı
  const sun = new THREE.Group();
  sun.add(new THREE.Mesh(new THREE.SphereGeometry(24, 24, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d5 })));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(420, 420, 1);
  sun.add(glow);
  scene.add(sun);
  return { earth, sun, stars };
}

// ---------- Astronot ve gezici
function buildAstronaut() {
  const g = new THREE.Group();
  const suit = stdMat({ color: 0xf5f5f2, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 6, 12), suit);
  body.position.y = 1.0;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), suit);
  helmet.position.y = 1.72;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, -0.9, 1.8, 0.9, 1.0), stdMat({ color: 0xd4a017, metalness: 1, roughness: 0.15 }));
  visor.position.set(0, 1.72, 0.06);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.25), suit);
  pack.position.set(0, 1.15, -0.32);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.26), suit);
  legs.position.y = 0.3;
  g.add(body, helmet, visor, pack, legs);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function buildRover() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.4, 2.6), stdMat({ color: 0xeeeeea }));
  body.position.y = 1.4;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 2.2), stdMat({ color: 0x334155, metalness: 0.5, roughness: 0.2 }));
  cab.position.set(1.2, 2.4, 0);
  g.add(body, cab);
  const wheelGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.5, 14);
  const wheelMat = stdMat({ color: 0x3a3a3a });
  for (const x of [-1.6, 0, 1.6]) for (const z of [-1.5, 1.5]) {
    const wh = new THREE.Mesh(wheelGeo, wheelMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(x, 0.6, z);
    g.add(wh);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Dokular ve yansıma ortamı (inceleme sayfası da kullanır)
export function initAssets(renderer) {
  if (!REGO_TEX) REGO_TEX = regolithTexture();
  if (!ENV) { const pmrem = new THREE.PMREMGenerator(renderer); ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; }
}

// ---------- Kurulum
export async function buildScene(renderer) {
  renderer.localClippingEnabled = true;
  initAssets(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  let heightFn = proceduralHeight;
  if (TERRAIN.heightmapUrl) {
    try { heightFn = await heightFromImage(TERRAIN.heightmapUrl); }
    catch (e) { console.warn('Yükseklik haritası yüklenemedi, yaklaşık arazi kullanılıyor.', e); }
  }

  const terrain = buildTerrain(heightFn);
  const pit = buildPit();
  scene.add(terrain, pit);
  const section = buildSection(heightFn);
  scene.add(section);

  const modules = new THREE.Group();
  const byId = {};
  for (const m of MODULES) {
    const obj = buildModule(m);
    if (m.kat === 0) obj.position.y = heightFn(m.pos[0], m.pos[2]);
    modules.add(obj);
    byId[m.id] = obj;
  }
  scene.add(modules);
  const corridors = buildCorridors();
  scene.add(corridors);

  // Hava kilidinden asansöre köprü
  const shaftTop = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 3), stdMat({ color: 0x9a9da3, metalness: 0.4 }));
  shaftTop.position.set((byId.airlock.position.x + SHAFT_X) / 2, 0.4, 0);
  scene.add(shaftTop);

  // İniş pisti: ~1 km uzakta (roket egzozu tozu üsse ulaşmasın)
  const padPos = [-760, -650];
  const pad = new THREE.Group();
  const padY = heightFn(...padPos);
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(22, 23, 0.6, 48), stdMat({ color: 0x7c7a75, roughness: 0.95 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(17, 19, 48), new THREE.MeshBasicMaterial({ color: 0xffd24a, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.35;
  pad.add(slab, ring);
  pad.position.set(padPos[0], padY + 0.3, padPos[1]);
  scene.add(pad);

  // Işıklar
  const sunLight = new THREE.DirectionalLight(0xfff4e6, 3.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  const sc = sunLight.shadow.camera;
  sc.left = -230; sc.right = 230; sc.top = 230; sc.bottom = -230; sc.near = 10; sc.far = 1800;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.4;
  scene.add(sunLight, sunLight.target);

  // Dünya ışığı: geceleri dolunay Dünya yüzeyi mavimsi aydınlatır
  const earthLight = new THREE.DirectionalLight(0x9fb8ff, 0);
  const ed = earthDirection();
  earthLight.position.set(ed.x * 800, ed.y * 800, ed.z * 800);
  scene.add(earthLight);
  scene.add(new THREE.HemisphereLight(0x8aa0c8, 0x1a1a1a, 0.12));
  // Kesit görünümü için sunum ışığı (gerçekte yok; yalnızca şema okunsun diye)
  const showLight = new THREE.AmbientLight(0xffffff, 0);
  const showDir = new THREE.DirectionalLight(0xffffff, 0);
  showDir.position.set(60, 40, 300);
  scene.add(showLight, showDir);

  const habLights = new THREE.Group(); // üs içi aydınlatma
  for (const [x, z] of [[0, 30], [-25, 15], [20, -10], [-25, -20], [30, 20], [-8, 2]]) {
    const l = new THREE.PointLight(0xffe2b0, 300, 60, 2);
    l.position.set(x, -DEPTH + 16, z);
    habLights.add(l);
  }
  scene.add(habLights);

  const sky = buildSky(scene);

  // Heliostat ışın demeti
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(beam);

  // Zıplayan astronot (yer çekimi gösterimi)
  const astro = buildAstronaut();
  astro.position.set(-12, FLOOR_Y, 18);
  astro.rotation.y = 0.6;
  scene.add(astro);

  const rover = buildRover();
  scene.add(rover);

  const world = { scene, sunLight, earthLight, sky, modules, byId, astro, rover, habLights, section, beam, heightFn, showLight, showDir,
    terrain, pitFloor: pit.userData.floor, corridors, shaftTop };
  loadTripoModels(world);   // beklemeden: modeller geldikçe yerine oturur
  return world;
}

// ---------- Tripo modelleri: varliklar/manifest.json içindeki her kimlik için
// varliklar/<kimlik>.glb modülün basit şeklinin yerine geçer.
// Manifest yoksa (henüz model üretilmediyse) sessizce basit şekiller kalır.
const CENTERED = new Set(['hab', 'box', 'shaft']);   // kökeni ortada olan şekiller
async function loadTripoModels(world) {
  let ids;
  try {
    const r = await fetch('varliklar/manifest.json', { cache: 'no-cache' });
    if (!r.ok) return;
    ids = (await r.json()).modeller || [];
  } catch (e) { return; }
  const loader = new GLTFLoader();
  for (const id of ids) {
    const holder = world.byId[id];
    if (!holder) continue;
    const inner = holder.userData.inner;
    // Hareketli parçası olanlar (paneller, asansör, ayna) kodla çizilmiş hâliyle kalır
    if (inner.userData.trackers || inner.userData.car || inner.userData.mirror) continue;
    try {
      const gltf = await loader.loadAsync(`varliklar/${id}.glb`);
      fitModel(gltf.scene, holder.userData.module);
      gltf.scene.traverse(o => {
        if (o.isMesh) {
          o.castShadow = o.receiveShadow = true;
          o.userData.module = holder.userData.module;
          if (o.material && 'envMap' in o.material) { o.material.envMap = ENV; o.material.envMapIntensity = 0.5; }
        }
      });
      inner.visible = false;
      holder.add(gltf.scene);
      holder.userData.tripo = gltf.scene;
    } catch (e) { console.warn(`Model yüklenemedi: varliklar/${id}.glb`, e); }
  }
}

// Modeli modülün ölçülerine sığdır: en uzun yatay kenar ve yükseklik oranı korunur
function fitModel(obj, m) {
  const [w, h, d] = m.size;
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
  // Model uzun ekseni modülün uzun ekseniyle hizalı olsun
  if ((size.x >= size.z) !== (w >= d)) { obj.rotation.y = Math.PI / 2; box.setFromObject(obj); box.getSize(size); }
  const k = Math.min(Math.max(w, d) / Math.max(size.x, size.z), h * 1.6 / size.y);
  obj.scale.multiplyScalar(k);
  box.setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z;
  obj.position.y += (CENTERED.has(m.shape) ? -h / 2 : 0) - box.min.y;
}

export function setCutaway(world, on) {
  for (const m of cuttable) { m.clippingPlanes = on ? [cutPlane] : []; m.needsUpdate = true; }
  world.section.visible = on;
  world.showLight.intensity = on ? 0.9 : 0;
  world.showDir.intensity = on ? 1.6 : 0;
}

// Seçilen gece enerjisi seçeneğine göre yüzey modüllerini göster/gizle
export function setEnergyVisuals(world, key) {
  for (const obj of world.modules.children) {
    const m = obj.userData.module;
    if (m.onlyWith) obj.visible = m.onlyWith === key;
  }
  const bat = world.byId.battery;
  const s = Math.cbrt(ENERGY_OPTIONS[key].storageKWh / 12000);   // batarya hacmi kapasiteyle orantılı
  bat.visible = key !== 'rfc';
  bat.scale.setScalar(Math.max(0.35, s));
}

// Seçili modülü vurgula
let highlighted = null;
export function highlightModule(world, m) {
  if (highlighted) highlighted.traverse(o => { if (o.isMesh && o.material.emissive && o.userData._em !== undefined) { o.material.emissive.setHex(o.userData._em); o.material = o.userData._mat; } });
  highlighted = null;
  if (!m) return;
  const obj = world.modules.children.find(o => o.userData.module === m);
  if (!obj) return;
  obj.traverse(o => {
    if (o.isMesh && o.material.emissive) {
      o.userData._mat = o.material;
      o.material = o.material.clone();
      o.userData._em = o.userData._mat.emissive.getHex();
      o.material.emissive.setHex(0x8a5a10);
      o.material.emissiveIntensity = 1;
    }
  });
  highlighted = obj;
}

// Her karede: güneş, Dünya, paneller, heliostat, asansör, gezici
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
export function updateScene(world, state, t, dt) {
  const sd = sunDirection(state.hourAngle);
  const dir = _v.set(sd.x, sd.y, sd.z).clone();
  const { sunLight, earthLight, sky } = world;

  sunLight.position.copy(dir).multiplyScalar(900);
  sunLight.target.position.set(0, -40, 0);
  // Ufka yakınken yumuşak geçiş (güneş diski ~0,5°)
  const rise = Math.max(0, Math.min(1, (state.sunElevDeg + 0.5) / 1.5));
  sunLight.intensity = 3.4 * rise;
  sky.sun.position.copy(dir).multiplyScalar(4200);
  sky.sun.visible = state.sunElevDeg > -1;

  // Dünya evresi: güneş ve Dünya zıt yönlerdeyse Dünya dolu
  const ed = earthDirection();
  const full = (1 - (sd.x * ed.x + sd.y * ed.y + sd.z * ed.z)) / 2;
  sky.earth.material.uniforms.sunDir.value.copy(dir);
  sky.earth.rotation.y = state.hours / 24 * TAU;     // Dünya 24 saatte bir döner
  earthLight.intensity = 0.55 * full * (1 - rise) * (world.nightBoost || 1);   // oyunda gece biraz daha aydınlık
  world.habLights.children.forEach(l => { l.intensity = state.blackout ? 15 : 300; });

  for (const obj of world.modules.children) {
    const m = obj.userData.module, inner = obj.userData.inner;
    // Güneş panelleri güneşi kuzey-güney ekseni etrafında izler; gece yatay
    if (inner.userData.trackers) {
      const target = state.isDay ? Math.max(-1.4, Math.min(1.4, Math.atan2(-sd.x, sd.y))) : 0;
      for (const tr of inner.userData.trackers) tr.rotation.z += (target - tr.rotation.z) * Math.min(1, dt * 2);
    }
    // Heliostat: ayna normali = güneş yönü + hedef yönünün ortası
    if (inner.userData.mirror) {
      const mp = new THREE.Vector3(); inner.userData.mirror.getWorldPosition(mp);
      const gh = world.byId.greenhouse.position.clone().add(new THREE.Vector3(0, 6, 0));
      const toT = gh.clone().sub(mp).normalize();
      const n = dir.clone().add(toT).normalize();
      inner.userData.mirror.quaternion.copy(_q.setFromUnitVectors(_up, n));
      const on = state.isDay && state.sunElevDeg > 3 && !world.gameMode;
      world.beam.visible = on;
      if (on) {
        const len = gh.distanceTo(mp);
        world.beam.scale.set(1, len, 1);
        world.beam.position.copy(mp).add(gh).multiplyScalar(0.5);
        world.beam.quaternion.setFromUnitVectors(_up, toT);
      }
    }
    // Asansör kabini: 90 m'yi ~20 s'de iner/çıkar (gerçek zaman)
    if (inner.userData.car) {
      const h = m.size[1];
      inner.userData.car.position.y = (Math.cos(t * TAU / 40) * 0.5) * (h - 4);
    }
    // Pencereler gece daha parlak
    if (inner.userData.windows) inner.userData.windows.emissiveIntensity = state.blackout ? 0.05 : (state.isDay ? 0.6 : 1.4);
  }

  // Gezici: çukurun çevresinde yavaşça tur atar
  const a = t * 0.02, R = 150;
  const x = Math.cos(a) * R - 20, z = Math.sin(a) * R * 0.8 + 10;
  world.rover.position.set(x, world.heightFn(x, z), z);
  world.rover.rotation.y = -a - Math.PI / 2 + Math.atan(0.2 * Math.cos(a));
}

export { FLOOR_Y };
// Oyun görünümü (js/game/view.js) için yapı çizim yardımcıları
export { buildHab, buildReactor, buildTanks, stdMat, regolith, textSprite, fitModel, ENV_GETTER as envMap };
function ENV_GETTER() { return ENV; }
