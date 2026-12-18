// Basit kamera kontrolü: sol tık sürükle = döndür, tekerlek = yakınlaş,
// sağ tık sürükle = kaydır. Hazır görünümlere yumuşak geçiş.
import { THREE } from './three-loader.js';

export class OrbitCam {
  constructor(camera, dom) {
    this.camera = camera;
    this.target = new THREE.Vector3(0, -40, 0);
    this.yaw = 0.6; this.pitch = 0.45; this.dist = 260;
    this.goal = null;
    let drag = null;
    dom.addEventListener('contextmenu', e => e.preventDefault());
    dom.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, b: e.button }; this.goal = null; });
    window.addEventListener('pointerup', () => { drag = null; });
    window.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.b === 2 || e.shiftKey) {
        const s = this.dist * 0.0015;
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        this.target.addScaledVector(right, -dx * s);
        this.target.y += dy * s;
      } else {
        this.yaw -= dx * 0.005;
        this.pitch = Math.max(-0.2, Math.min(1.45, this.pitch + dy * 0.005));
      }
    });
    dom.addEventListener('wheel', e => {
      e.preventDefault(); this.goal = null;
      this.dist = Math.max(8, Math.min(1500, this.dist * Math.exp(e.deltaY * 0.001)));
    }, { passive: false });
  }

  flyTo(view) { this.goal = { ...view, target: new THREE.Vector3(...view.target) }; }

  update(dt) {
    if (this.goal) {
      const k = 1 - Math.exp(-dt * 3);
      this.target.lerp(this.goal.target, k);
      this.yaw += (this.goal.yaw - this.yaw) * k;
      this.pitch += (this.goal.pitch - this.pitch) * k;
      this.dist += (this.goal.dist - this.dist) * k;
    }
    const c = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + this.dist * c * Math.sin(this.yaw),
      this.target.y + this.dist * Math.sin(this.pitch),
      this.target.z + this.dist * c * Math.cos(this.yaw));
    this.camera.lookAt(this.target);
  }
}

// Hazır görünümler
export const VIEWS = {
  yuzey:  { target: [30, 0, 10],   yaw: 0.9,  pitch: 0.45, dist: 330 },
  agiz:   { target: [0, -20, 0],   yaw: 0.3,  pitch: 0.9,  dist: 120 },
  us:     { target: [0, -84, 4],   yaw: 0.35, pitch: 0.32, dist: 58 },
  kesit:  { target: [30, -45, 0],  yaw: 0.0,  pitch: 0.05, dist: 215 },
  reaktor:{ target: [-330, 10, 380], yaw: 0.5, pitch: 0.35, dist: 90 },
};
