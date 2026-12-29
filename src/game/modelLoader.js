// ============================================================
// GLTF / GLB 3D Asset Loader Pipeline (Gói 3 — Real 3D Assets)
// Automatically loads custom .glb soldier/weapon models placed in
// public/models/ with full PBR shadows, or falls back smoothly
// to our high-poly sculpted anatomical Three.js PBR rigs!
// ============================================================
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

class AssetModelLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.failed = new Set();
  }

  async tryLoadGLB(relativePath) {
    if (this.cache.has(relativePath)) return this.cache.get(relativePath);
    if (this.failed.has(relativePath)) return null;

    const url = new URL(`models/${relativePath}`, document.baseURI).href;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) {
        this.failed.add(relativePath);
        return null;
      }
      const gltf = await this.loader.loadAsync(url);
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.cache.set(relativePath, gltf);
      return gltf;
    } catch {
      this.failed.add(relativePath);
      return null;
    }
  }
}

export const modelLoader = new AssetModelLoader();
