// ============================================================
// OYUN GÖRÜNÜMÜ: ızgaralar, yerleştirilen yapıların 3D şekilleri,
// önizleme karesi, durum renkleri (inşaat / çalışıyor / gri), Tripo modelleri.
// ============================================================
import { THREE } from '../three-loader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRID, BY_ID, CATS } from './data.js';
import { cellCenter, cellKind, isShaft, nearestCell } from './engine.js';
import { buildHab, buildReactor, buildTanks, stdMat, regolith, fitModel } from '../scene.js';

const TAU = Math.PI * 2;
const GRAY = new THREE.MeshStandardMaterial({ color: 0x5c5f66, roughness: 0.9 });
const GHOST = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.28, depthWrite: false, wireframe: false });

export class GameView {
  constructor(world) {
    this.world = world;
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.meshes = new Map();          // uid → { obj, id, state }
    this.heightAt = (layer, x, z) => layer === 'yuzey' ? world.heightFn(x, z) : GRID.cukur.y;
    this.buildGrids();
    // Önizleme karesi
    this.cursor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x4caf50, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
    this.cursor.rotation.x = -Math.PI / 2;
    this.cursor.renderOrder = 5;
    this.cursor.visible = false;
    this.root.add(this.cursor);
    this.ghost = null;
    this.tripo = {};                  // id → gltf sahnesi (varliklar/manifest.json)
    this.loadTripo();
  }

  // Izgara çizgileri: yalnızca kullanılabilir kareler; çukurda örtülü kareler koyu
  buildGrids() {
    for (const layer of ['yuzey', 'cukur']) {
      const g = GRID[layer], pts = [], fills = [];
      for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) {
        const kind = cellKind(layer, c, r);
        if (!kind) continue;
        const { x, z } = cellCenter(layer, c, r), h = g.cell / 2 - 0.3;
        const y = (xx, zz) => this.heightAt(layer, xx, zz) + 0.25;
        const corners = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
        for (let i = 0; i < 4; i++) {
          const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
          pts.push(new THREE.Vector3(ax, y(ax, az), az), new THREE.Vector3(bx, y(bx, bz), bz));
        }
        if (kind === 'ortulu' || isShaft(layer, c, r)) fills.push({ x, z, y: y(x, z), shaft: isShaft(layer, c, r) });
      }
      const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: layer === 'yuzey' ? 0x9fc7ff : 0xffd27a, transparent: true, opacity: 0.28 }));
      lines.userData.layer = layer;
      this.root.add(lines);
      // Çukur: çıkıntı altı kareler (radyasyondan korunaklı) mor tonlu
      for (const f of fills) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(g.cell - 1, g.cell - 1), new THREE.MeshBasicMaterial({
          color: f.shaft ? 0x6fa8dc : 0x8e6fd1, transparent: true, opacity: f.shaft ? 0.35 : 0.16, depthWrite: false }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(f.x, f.y + 0.05, f.z);
        this.root.add(m);
      }
    }
  }

  // Fare ışını → katman ve hücre
  pick(raycaster) {
    const hits = raycaster.intersectObjects([this.world.terrain, this.world.pitFloor], false);
    if (!hits.length) return null;
    const p = hits[0].point;
    const layer = p.y < -50 ? 'cukur' : 'yuzey';
    const { c, r } = nearestCell(layer, p.x, p.z);
    return { layer, c, r };
  }

  showCursor(cell, ok, id) {
    if (!cell) { this.cursor.visible = false; if (this.ghost) this.ghost.visible = false; return; }
    const g = GRID[cell.layer], { x, z } = cellCenter(cell.layer, cell.c, cell.r);
    this.cursor.visible = true;
    this.cursor.scale.set(g.cell - 0.6, g.cell - 0.6, 1);
    this.cursor.position.set(x, this.heightAt(cell.layer, x, z) + 0.4, z);
    this.cursor.material.color.setHex(ok ? 0x4caf50 : 0xe05050);
    this.cursor.material.opacity = ok ? 0.45 : 0.55;
    // Hayalet yapı (önizleme)
    if (id && (!this.ghost || this.ghost.userData.id !== id || this.ghost.userData.cell !== g.cell)) {
      if (this.ghost) this.root.remove(this.ghost);
      this.ghost = this.makeShape(id, g.cell);
      this.ghost.userData.id = id; this.ghost.userData.cell = g.cell;
      this.ghost.traverse(o => { if (o.isMesh) o.material = GHOST; });
      this.root.add(this.ghost);
    }
    if (this.ghost) {
      this.ghost.visible = !!id;
      this.ghost.position.set(x, this.heightAt(cell.layer, x, z), z);
    }
  }
  clearGhost() { if (this.ghost) { this.root.remove(this.ghost); this.ghost = null; } }

  // Oyun durumunu sahneye yansıt
  sync(s, ev) {
    const alive = new Set();
    for (const it of s.items) {
      if (it.removed) continue;
      alive.add(it.uid);
      let m = this.meshes.get(it.uid);
      const g = GRID[it.layer];
      if (!m) {
        const obj = this.makeShape(it.id, g.cell);
        const { x, z } = cellCenter(it.layer, it.c, it.r);
        obj.position.set(x, this.heightAt(it.layer, x, z), z);
        obj.traverse(o => { if (o.isMesh) { o.userData.mat = o.material; o.userData.uid = it.uid; o.castShadow = o.receiveShadow = true; } });
        this.root.add(obj);
        m = { obj, id: it.id, state: '' };
        this.meshes.set(it.uid, m);
      }
      m.obj.rotation.y = it.rot * Math.PI / 2;
      const st = !it.built ? 'insaat' : it.sokum ? 'sokum' : (ev.status[it.uid]?.ok ? 'ok' : 'gri');
      if (st !== m.state) {
        m.state = st;
        m.obj.traverse(o => { if (o.isMesh) o.material = st === 'insaat' || st === 'sokum' ? GHOST : st === 'gri' ? GRAY : o.userData.mat; });
      }
    }
    for (const [uid, m] of this.meshes) if (!alive.has(uid)) { this.root.remove(m.obj); this.meshes.delete(uid); }
    this.syncCorridors(s);
  }

  // Koridor bağlantı kolları: komşu basınçlı yapılara doğru
  syncCorridors(s) {
    for (const it of s.items) {
      const st = BY_ID[it.id];
      if (!st.baglanti || it.removed) continue;
      const m = this.meshes.get(it.uid);
      if (!m) continue;
      const arms = m.obj.userData.arms;
      if (!arms) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr], k) => {
        const n = s.items.find(o => !o.removed && o.layer === it.layer && o.c === it.c + dc && o.r === it.r + dr && BY_ID[o.id].basincli)
          || (isShaft(it.layer, it.c + dc, it.r + dr) ? {} : null);
        arms[k].visible = !!n;
      });
      m.obj.rotation.y = 0;   // kollar dünya yönünde
    }
  }

  // ---------- Yapı şekilleri (Tripo modeli varsa o kullanılır)
  makeShape(id, cell) {
    if (this.tripo[id]) {
      const g = this.tripo[id].clone(true);
      fitModel(g, { size: [cell * 0.85, cell * 0.6, cell * 0.85], shape: 'x' });
      const w = new THREE.Group(); w.add(g); return w;
    }
    const st = BY_ID[id], col = CATS[st.kat].renk, k = cell / 14;
    const g = new THREE.Group();
    const mat = stdMat({ color: col, roughness: 0.5, metalness: 0.15 });
    const add = (mesh, y = 0) => { mesh.position.y += y; g.add(mesh); return mesh; };
    const hab = (len) => { const h = buildHab({ size: [cell * len, cell * 0.42, cell * 0.42] }, mat); h.position.y = cell * 0.21 + 0.4; g.add(h); return h; };
    switch (id) {
      case 'koridor': case 'havakilidi': {
        const cm = stdMat({ color: 0xd8d4cb, roughness: 0.5, metalness: 0.2 });
        const r = cell * 0.13, y = r + 0.3;
        add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, r * 2.4, 24), cm), y);
        const arms = [];
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = new THREE.Mesh(new THREE.CylinderGeometry(r, r, cell / 2, 20), cm);
          a.rotation.set(dz ? Math.PI / 2 : 0, 0, dx ? Math.PI / 2 : 0);
          a.position.set(dx * cell / 4, y, dz * cell / 4);
          a.visible = false; g.add(a); arms.push(a);
        }
        g.userData.arms = arms;
        if (id === 'havakilidi') {
          const box = add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.35, cell * 0.3, cell * 0.35), stdMat({ color: 0x6fa8dc })), cell * 0.15 + 0.3);
          add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.12, cell * 0.2, 0.2), stdMat({ color: 0x334155 })), cell * 0.1 + 0.3).position.z = cell * 0.18;
          box.castShadow = true;
        }
        break;
      }
      case 'sera': {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(cell * 0.42, 48, 24, 0, TAU, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xbfe8c4, transparent: true, opacity: 0.55, roughness: 0.15, emissive: 0x3f8a46, emissiveIntensity: 0.7, depthWrite: false }));
        add(new THREE.Mesh(new THREE.CylinderGeometry(cell * 0.4, cell * 0.4, 0.5, 40), stdMat({ color: 0x4f8f3a, emissive: 0x1c3a12 })), 0.25);
        add(dome);
        break;
      }
      case 'reaktor': { const r = buildReactor({ size: [14, 10, 14] }); r.scale.setScalar(k * 0.75); g.add(r); break; }
      case 'batarya': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, TAU, 0, Math.PI / 2), regolith(0x9a968e));
        m.scale.set(cell * 0.42, cell * 0.22, cell * 0.42); g.add(m);
        add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.2, cell * 0.12, 0.3), stdMat({ color: 0xd9a441 })), cell * 0.06).position.z = cell * 0.38;
        break;
      }
      case 'role': case 'menzil': {
        const h = cell * (id === 'menzil' ? 0.9 : 0.55);
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, h, 10), stdMat({ color: 0x9a9da3, metalness: 0.5 })), h / 2);
        add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.25, cell * 0.12, cell * 0.25), mat), h);
        if (id === 'menzil') add(new THREE.Mesh(new THREE.TorusGeometry(cell * 0.2, 0.15, 8, 32), stdMat({ color: 0xd9a441, emissive: 0x553300 })), h + 1.2).rotation.x = Math.PI / 2;
        break;
      }
      case 'inis': {
        add(new THREE.Mesh(new THREE.CylinderGeometry(cell * 0.48, cell * 0.5, 0.4, 48), stdMat({ color: 0x7c7a75, roughness: 0.95 })), 0.2);
        const ring = add(new THREE.Mesh(new THREE.RingGeometry(cell * 0.32, cell * 0.38, 48), new THREE.MeshBasicMaterial({ color: 0xffd24a, side: THREE.DoubleSide })), 0.42);
        ring.rotation.x = -Math.PI / 2;
        break;
      }
      case 'yol': case 'park': {
        add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.96, 0.25, id === 'yol' ? cell * 0.45 : cell * 0.9), stdMat({ color: 0x55575c, roughness: 0.95 })), 0.12);
        if (id === 'park') for (const x of [-0.25, 0, 0.25]) add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, cell * 0.6), new THREE.MeshBasicMaterial({ color: 0xe6e6e6 })), 0.27).position.x = x * cell;
        break;
      }
      case 'garaj': {
        const arch = new THREE.Mesh(new THREE.CylinderGeometry(cell * 0.3, cell * 0.3, cell * 0.8, 32, 1, false, 0, Math.PI), regolith(0x938f88));
        arch.rotation.set(0, 0, Math.PI / 2); arch.rotation.order = 'ZXY'; arch.rotation.x = Math.PI / 2;
        g.add(arch);
        break;
      }
      case 'kargo': {
        const cm = stdMat({ color: 0x6fa8dc });
        for (let i = 0; i < 4; i++) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.3, cell * 0.22, cell * 0.3), cm), cell * 0.11 + (i > 2 ? cell * 0.22 : 0)); b.position.x = (i % 2 - 0.5) * cell * 0.34; b.position.z = (i > 1 ? 0.2 : -0.2) * cell; }
        break;
      }
      case 'sivi': case 'rafineri': {
        const t = buildTanks({ size: [cell * 0.7, 8, cell * 0.7] }); t.scale.setScalar(k * 0.8); g.add(t);
        if (id === 'rafineri') add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.35, cell * 0.4, cell * 0.35), mat), cell * 0.2).position.x = -cell * 0.25;
        break;
      }
      case 'sogutma': {
        const fm = stdMat({ color: 0xf0f0f0, roughness: 0.4, side: THREE.DoubleSide });
        for (let i = -2; i <= 2; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.15, cell * 0.5, cell * 0.7), fm), cell * 0.27).position.x = i * cell * 0.16;
        break;
      }
      case 'gunes': {
        const pm = stdMat({ color: 0x1d3a6e, roughness: 0.25, metalness: 0.7, emissive: 0x050a18 });
        const trackers = [];
        for (const zz of [-0.22, 0.22]) {
          const t = new THREE.Group(); t.position.set(0, cell * 0.25, zz * cell);
          t.add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.8, 0.15, cell * 0.38), pm));
          g.add(t); trackers.push(t);
          add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, cell * 0.25, 8), stdMat({ color: 0x9a9da3 })), cell * 0.125).position.z = zz * cell;
        }
        g.userData.trackers = trackers;
        break;
      }
      case 'siginak': {
        add(new THREE.Mesh(new THREE.CylinderGeometry(cell * 0.32, cell * 0.36, cell * 0.35, 32), stdMat({ color: 0x9b7fd1, roughness: 0.8 })), cell * 0.175);
        add(new THREE.Mesh(new THREE.TorusGeometry(cell * 0.33, 0.4, 8, 32), stdMat({ color: 0x5c5f66 })), cell * 0.35).rotation.x = Math.PI / 2;
        break;
      }
      case 'merkez': {
        add(new THREE.Mesh(new THREE.CylinderGeometry(cell * 0.36, cell * 0.38, cell * 0.38, 8), mat), cell * 0.19 + 0.3);
        add(new THREE.Mesh(new THREE.SphereGeometry(cell * 0.2, 24, 12, 0, TAU, 0, Math.PI / 2), stdMat({ color: 0xbfe0ff, transparent: true, opacity: 0.6, emissive: 0x335577 })), cell * 0.38 + 0.3);
        break;
      }
      default: {
        // Basınçlı yaşam modülleri: kapsül
        const len = { yasam: 0.9, uyku: 0.8, mutfak: 0.8, hijyen: 0.75, revir: 0.7, sugeri: 0.85, bilim: 0.85 }[id] || 0.8;
        hab(len);
        if (id === 'bilim') add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, cell * 0.4, 8), stdMat({ color: 0x9a9da3 })), cell * 0.6);
        if (id === 'revir') add(new THREE.Mesh(new THREE.BoxGeometry(cell * 0.18, cell * 0.06, 0.1), new THREE.MeshBasicMaterial({ color: 0xd94040 })), cell * 0.25).position.z = cell * 0.22;
      }
    }
    return g;
  }

  async loadTripo() {
    let ids;
    try {
      const r = await fetch('varliklar/manifest.json', { cache: 'no-cache' });
      if (!r.ok) return;
      ids = (await r.json()).modeller || [];
    } catch (e) { return; }
    const loader = new GLTFLoader();
    // Astronotlar (Faz 3: mürettebat modelleri) çukur tabanında, asansörün yanında durur
    const crew = ids.filter(i => /^astronot\d$/.test(i));
    for (const [k, id] of crew.entries()) {
      try {
        const m = (await loader.loadAsync(`varliklar/${id}.glb`)).scene;
        fitModel(m, { size: [1, 1.85, 1], shape: 'x' });
        m.position.set(-20 + k * 2.2, GRID.cukur.y, 6 + (k % 2) * 2);
        m.rotation.y = 0.5 + k;
        m.traverse(o => { if (o.isMesh) o.castShadow = true; });
        this.root.add(m);
        if (k === 0) this.world.astro.visible = false;
      } catch (e) { console.warn(`Model yüklenemedi: ${id}`, e); }
    }
    for (const id of ids.filter(i => BY_ID[i])) {
      try { this.tripo[id] = (await loader.loadAsync(`varliklar/${id}.glb`)).scene; }
      catch (e) { console.warn(`Model yüklenemedi: ${id}`, e); }
    }
    // Var olan yapıları yeni modellerle yeniden çiz
    for (const [uid, m] of this.meshes) if (this.tripo[m.id]) { this.root.remove(m.obj); this.meshes.delete(uid); }
    this.onModels?.();
  }

  update(state, dt) {
    // Güneş tarlası panelleri güneşi izler
    const target = state.isDay ? Math.max(-1.4, Math.min(1.4, Math.atan2(-state.sunDir.x, state.sunDir.y))) : 0;
    for (const m of this.meshes.values()) for (const t of m.obj.userData.trackers || []) t.rotation.z += (target - t.rotation.z) * Math.min(1, dt * 2);
  }

  setVisible(on) { this.root.visible = on; }
}
