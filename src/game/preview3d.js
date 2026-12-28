// ============================================================
// Interactive 3D Weapon Studio Showcase Renderer (Shop & Armory)
// Renders a gleaming metallic rotating 3D weapon under studio lights!
// ============================================================
import * as THREE from 'three';
import { buildWeapon3DMesh } from './weapons.js';
import { createRealisticEnvMap } from './textures.js';

export class Weapon3DPreview {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.pivot = null;
    this.currentMesh = null;
    this.currentId = null;
    this.rafId = null;
    this.mountedEl = null;
  }

  _ensureInit() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.scene = new THREE.Scene();
    this.scene.environment = createRealisticEnvMap(this.renderer);

    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 20);
    this.camera.position.set(0, 0.14, 1.35);
    this.camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight(0xfff5e0, 2.2);
    key.position.set(2.5, 3.5, 3);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rim.position.set(-3, 1.5, -2);
    const amb = new THREE.AmbientLight(0x94a3b8, 0.8);
    this.scene.add(key, rim, amb);

    // Subtle glowing studio turntable disc
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.62, 0.03, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.25 })
    );
    disc.position.y = -0.26;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.57, 0.01, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.24;
    this.scene.add(disc, ring);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
  }

  mount(container, weaponId, isPhantom = false) {
    if (!container) return;
    this._ensureInit();
    const w = container.clientWidth || 360;
    const h = container.clientHeight || 200;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.mountedEl !== container) {
      container.innerHTML = '';
      container.appendChild(this.renderer.domElement);
      this.mountedEl = container;
    }

    const key = `${weaponId}_${isPhantom}`;
    if (this.currentId !== key) {
      this.currentId = key;
      if (this.currentMesh) this.pivot.remove(this.currentMesh);
      const mesh = buildWeapon3DMesh(weaponId, isPhantom);
      // Orient sideways so side profile shines immediately
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(0, 0.02, 0);
      mesh.scale.setScalar(1.38);
      this.pivot.add(mesh);
      this.currentMesh = mesh;
    }

    if (!this.rafId) {
      const tick = () => {
        if (!this.mountedEl || !document.body.contains(this.mountedEl)) {
          this.stop();
          return;
        }
        this.rafId = requestAnimationFrame(tick);
        this.pivot.rotation.y += 0.011;
        this.renderer.render(this.scene, this.camera);
      };
      tick();
    }
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.mountedEl = null;
  }
}

export const weaponPreview3D = new Weapon3DPreview();
