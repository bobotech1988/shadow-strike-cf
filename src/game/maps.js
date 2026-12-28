// ============================================================
// 3 CrossFire Legends-Inspired 3D Arena Maps
// Realistic daytime sky dome, GLOBAL RISK containers, wooden crates,
// wall signs (CAUTION / <<), steel catwalks & rich lighting!
// ============================================================
import * as THREE from 'three';
import { MAPS } from './constants.js';
import {
  getSkyTexture,
  getFloorTexture,
  getWallTexture,
  getCrateTexture,
  getContainerTexture,
  getSignTexture,
  getSiteDecalTexture
} from './textures.js';

export function buildMap(scene, mapId = 'crossroad') {
  const meta = MAPS[mapId] || MAPS.crossroad;
  const group = new THREE.Group();
  const colliders = [];
  const shootables = [];

  // Atmospheric Sky Dome (Daylight clouds for Crossroad/Depot, Night stars for Citadel)
  const skyGeo = new THREE.SphereGeometry(185, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: getSkyTexture(meta.theme),
    side: THREE.BackSide,
    fog: false
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  const isNight = meta.theme === 'cyber-night';
  scene.background = new THREE.Color(isNight ? 0x060b17 : 0x7cb9e8);
  scene.fog = new THREE.FogExp2(isNight ? 0x0b1326 : 0xb8cad8, isNight ? 0.0085 : 0.0045);

  // Crisp realistic lighting (bright daylight bounce like CrossFire Legends Images 1-3!)
  const hemi = new THREE.HemisphereLight(
    isNight ? 0x7dd3fc : 0xf0f7ff,
    isNight ? 0x1e293b : 0x6b6355,
    isNight ? 1.0 : 1.25
  );
  hemi.position.set(0, 50, 0);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(isNight ? 0x818cf8 : 0xfff4dc, isNight ? 1.2 : 1.75);
  sun.position.set(34, 52, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.bias = -0.0005;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 150;
  const d = 48;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  group.add(sun);

  // Subtle rim fill light so soldiers always have crisp depth
  const fill = new THREE.DirectionalLight(isNight ? 0x38bdf8 : 0x93c5fd, 0.55);
  fill.position.set(-28, 22, -26);
  group.add(fill);

  const { w, d: depth } = meta.size;
  const hw = w / 2;
  const hd = depth / 2;

  const addBox = (x, y, z, bw, bh, bd, mat, castShadow = true) => {
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + bh / 2, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    shootables.push(mesh);
    colliders.push({
      minX: x - bw / 2,
      maxX: x + bw / 2,
      minY: y,
      maxY: y + bh,
      minZ: z - bd / 2,
      maxZ: z + bd / 2,
      mesh
    });
    return mesh;
  };

  // Wall decal sign helper (CAUTION / <<)
  const addSign = (x, y, z, sw, sh, ry, type = 'chevron') => {
    const mat = new THREE.MeshStandardMaterial({
      map: getSignTexture(type),
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    group.add(m);
  };

  // Floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: getFloorTexture(meta.theme, Math.round(w / 4), Math.round(depth / 4)),
    roughness: meta.theme === 'industrial-depot' ? 0.55 : 0.85,
    metalness: meta.theme === 'industrial-depot' ? 0.25 : 0.05
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, depth), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  shootables.push(floorMesh);

  // Yellow tactical lane guideline painted on floor (like Image 1!)
  if (!isNight) {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xd4a024, transparent: true, opacity: 0.7 });
    const laneLine = new THREE.Mesh(new THREE.PlaneGeometry(0.24, depth - 14), lineMat);
    laneLine.rotation.x = -Math.PI / 2;
    laneLine.position.set(0, 0.015, 0);
    group.add(laneLine);
  }

  // Outer perimeter walls
  const wallMat = new THREE.MeshStandardMaterial({
    map: getWallTexture(meta.theme, 12, 2),
    roughness: 0.78,
    metalness: 0.08
  });
  const wallH = 9.5;
  addBox(0, 0, -hd - 1, w + 4, wallH, 2, wallMat, false);
  addBox(0, 0, hd + 1, w + 4, wallH, 2, wallMat, false);
  addBox(-hw - 1, 0, 0, 2, wallH, depth + 4, wallMat, false);
  addBox(hw + 1, 0, 0, 2, wallH, depth + 4, wallMat, false);

  // Authentic CrossFire materials
  const crateMatWood = new THREE.MeshStandardMaterial({ map: getCrateTexture('#b89462'), roughness: 0.82 });
  const crateMatOlive = new THREE.MeshStandardMaterial({ map: getCrateTexture('#6b7456'), roughness: 0.72, metalness: 0.15 });
  const contGR = new THREE.MeshStandardMaterial({ map: getContainerTexture('#3b5b7a', 'GLOBAL RISK'), roughness: 0.48, metalness: 0.42 });
  const contBL = new THREE.MeshStandardMaterial({ map: getContainerTexture('#7a4332', 'BLACK LIST'), roughness: 0.5, metalness: 0.38 });
  const contTan = new THREE.MeshStandardMaterial({ map: getContainerTexture('#8c7a5b', 'CARGO-09'), roughness: 0.52, metalness: 0.32 });
  const pillarMat = new THREE.MeshStandardMaterial({ map: getWallTexture(meta.theme, 2, 2), roughness: 0.75 });
  const bulkheadMat = new THREE.MeshStandardMaterial({ map: getWallTexture('industrial-depot', 4, 1), roughness: 0.62, metalness: 0.2 });

  let spawnsGR = [];
  let spawnsBL = [];
  let bombsites = [];
  let waypoints = [];

  if (mapId === 'crossroad') {
    // === NGÃ TƯ TỬ THẦN (CrossFire Legends Concrete Courtyard & Shipping Containers) ===
    addBox(-10, 0, -10, 4.6, 6.6, 4.6, pillarMat);
    addBox(10, 0, -10, 4.6, 6.6, 4.6, pillarMat);
    addBox(-10, 0, 10, 4.6, 6.6, 4.6, pillarMat);
    addBox(10, 0, 10, 4.6, 6.6, 4.6, pillarMat);

    // Wall signs on pillars like Image 1!
    addSign(-10, 2.3, -7.65, 1.5, 0.9, 0, 'chevron');
    addSign(10, 2.3, 7.65, 1.5, 0.9, Math.PI, 'chevron');
    addSign(-7.65, 2.5, -10, 1.3, 1.8, Math.PI / 2, 'caution');
    addSign(7.65, 2.5, 10, 1.3, 1.8, -Math.PI / 2, 'caution');

    // Center iconic wood crate stack (climbable!)
    addBox(0, 0, 0, 3.6, 1.8, 3.6, crateMatWood);
    addBox(0, 1.8, 0, 2.2, 1.6, 2.2, crateMatWood);

    // Side containers stamped GLOBAL RISK / BLACK LIST
    addBox(-20, 0, 0, 3.8, 3.6, 11.5, contGR);
    addBox(20, 0, 0, 3.8, 3.6, 11.5, contBL);
    // Upper stacked tan container for Transport Ship silhouette (Image 2!)
    addBox(-20, 3.6, -2, 3.6, 3.2, 7.5, contTan);
    addBox(20, 3.6, 2, 3.6, 3.2, 7.5, contTan);

    // Spawn protection bulkhead walls
    addBox(-6.5, 0, -21, 9, 3.6, 1.6, bulkheadMat);
    addBox(6.5, 0, -21, 9, 3.6, 1.6, bulkheadMat);
    addBox(-6.5, 0, 21, 9, 3.6, 1.6, bulkheadMat);
    addBox(6.5, 0, 21, 9, 3.6, 1.6, bulkheadMat);

    // Tactical crates & headglitch cover
    addBox(-24, 0, -15, 3.6, 3.4, 8.5, contGR);
    addBox(24, 0, 15, 3.6, 3.4, 8.5, contBL);
    addBox(24, 0, -14, 3.0, 2.0, 3.0, crateMatWood);
    addBox(-24, 0, 14, 3.0, 2.0, 3.0, crateMatWood);
    addBox(-4.8, 0, -12, 2.2, 1.5, 2.2, crateMatWood);
    addBox(4.8, 0, 12, 2.2, 1.5, 2.2, crateMatWood);
    addBox(15, 0, -16, 2.4, 1.7, 2.4, crateMatOlive);
    addBox(-15, 0, 16, 2.4, 1.7, 2.4, crateMatOlive);

    spawnsGR = [
      new THREE.Vector3(-12, 0, -26),
      new THREE.Vector3(-4, 0, -26),
      new THREE.Vector3(4, 0, -26),
      new THREE.Vector3(12, 0, -26),
      new THREE.Vector3(0, 0, -25)
    ];
    spawnsBL = [
      new THREE.Vector3(-12, 0, 26),
      new THREE.Vector3(-4, 0, 26),
      new THREE.Vector3(4, 0, 26),
      new THREE.Vector3(12, 0, 26),
      new THREE.Vector3(0, 0, 25)
    ];
    bombsites = [
      { id: 'A', pos: new THREE.Vector3(-17, 0.04, -14), radius: 5.5 },
      { id: 'B', pos: new THREE.Vector3(17, 0.04, -14), radius: 5.5 }
    ];
    waypoints = [
      new THREE.Vector3(0, 0, -16), new THREE.Vector3(0, 0, 16),
      new THREE.Vector3(-14, 0, -15), new THREE.Vector3(14, 0, -15),
      new THREE.Vector3(-14, 0, 15), new THREE.Vector3(14, 0, 15),
      new THREE.Vector3(-26, 0, 0), new THREE.Vector3(26, 0, 0),
      new THREE.Vector3(-6, 0, 0), new THREE.Vector3(6, 0, 0),
      new THREE.Vector3(0, 0, -6), new THREE.Vector3(0, 0, 6)
    ];
  } else if (mapId === 'depot') {
    // === KHO HÀNG 09 / TRANSPORT SHIP (Authentic CrossFire Ship Deck from Images 2 & 3!) ===
    addBox(-14, 0, -6, 4.2, 3.6, 11.5, contGR);
    addBox(14, 0, 6, 4.2, 3.6, 11.5, contBL);
    addBox(0, 0, -8.5, 10.5, 3.6, 4.2, contTan);
    addBox(0, 0, 8.5, 10.5, 3.6, 4.2, contGR);

    // Stacked upper containers
    addBox(-14, 3.6, -6, 4.0, 3.4, 9.2, contTan);
    addBox(14, 3.6, 6, 4.0, 3.4, 9.2, contGR);

    // Climbable sniper walkways (left & right deck platforms!)
    addBox(-24, 0, 0, 6, 2.2, 12, bulkheadMat);
    addBox(-24, 0, -7.2, 3.2, 1.1, 2.6, crateMatWood);
    addBox(-24, 0, 7.2, 3.2, 1.1, 2.6, crateMatWood);
    addBox(24, 0, 0, 6, 2.2, 12, bulkheadMat);
    addBox(24, 0, -7.2, 3.2, 1.1, 2.6, crateMatWood);
    addBox(24, 0, 7.2, 3.2, 1.1, 2.6, crateMatWood);

    // Wooden supply crate clusters like Image 2!
    addBox(-4.2, 0, 0, 2.3, 1.7, 2.3, crateMatWood);
    addBox(4.2, 0, 0, 2.3, 1.7, 2.3, crateMatWood);
    addBox(4.2, 1.7, 0, 1.9, 1.5, 1.9, crateMatWood);
    addBox(-20, 0, -18, 3.2, 2.5, 3.2, crateMatWood);
    addBox(20, 0, 18, 3.2, 2.5, 3.2, crateMatWood);

    // Overhead bridge / Global Risk ship superstructure (Image 2 & 3!)
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 2.4, 5), bulkheadMat);
    bridge.position.set(0, 8.2, -hd + 3);
    group.add(bridge);
    addSign(-10, 2.6, -26.8, 1.6, 1.0, 0, 'chevron');
    addSign(10, 2.6, 26.8, 1.6, 1.0, Math.PI, 'caution');

    spawnsGR = [
      new THREE.Vector3(-28, 0, -21),
      new THREE.Vector3(-18, 0, -23),
      new THREE.Vector3(-6, 0, -23),
      new THREE.Vector3(6, 0, -23),
      new THREE.Vector3(18, 0, -22)
    ];
    spawnsBL = [
      new THREE.Vector3(-18, 0, 22),
      new THREE.Vector3(-6, 0, 23),
      new THREE.Vector3(6, 0, 23),
      new THREE.Vector3(18, 0, 23),
      new THREE.Vector3(28, 0, 21)
    ];
    bombsites = [
      { id: 'A', pos: new THREE.Vector3(-20, 0.04, -14), radius: 5.5 },
      { id: 'B', pos: new THREE.Vector3(20, 0.04, -14), radius: 5.5 }
    ];
    waypoints = [
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(-9, 0, 0), new THREE.Vector3(9, 0, 0),
      new THREE.Vector3(-22, 0, -14), new THREE.Vector3(22, 0, -14),
      new THREE.Vector3(-22, 0, 14), new THREE.Vector3(22, 0, 14),
      new THREE.Vector3(0, 0, -17), new THREE.Vector3(0, 0, 17),
      new THREE.Vector3(-30, 0, 0), new THREE.Vector3(30, 0, 0)
    ];
  } else {
    // === PHÁO ĐÀI BÓNG ĐÊM (Neon Citadel) ===
    const neonCyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 1.5 });
    const neonPink = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5 });

    addBox(0, 0, 0, 6.5, 4.8, 6.5, pillarMat);
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 6.8), neonCyan);
    beacon.position.set(0, 4.9, 0);
    group.add(beacon);

    addBox(-22, 0, -10, 2.2, 4.5, 16, pillarMat);
    addBox(-15, 0, -19, 12, 4.5, 2.2, pillarMat);
    addBox(-15, 0, -9, 3.2, 2.1, 3.2, crateMatOlive);

    addBox(22, 0, -10, 2.2, 4.5, 16, pillarMat);
    addBox(15, 0, -19, 12, 4.5, 2.2, pillarMat);
    addBox(15, 0, -9, 3.2, 2.1, 3.2, crateMatOlive);

    addBox(-14, 0, 14, 14, 4.2, 2.2, pillarMat);
    addBox(14, 0, 14, 14, 4.2, 2.2, pillarMat);
    addBox(-26, 0, 8, 4.2, 3.4, 9, contGR);
    addBox(26, 0, 8, 4.2, 3.4, 9, contBL);

    addBox(-10, 0, 4, 2.4, 1.55, 2.4, crateMatWood);
    addBox(10, 0, 4, 2.4, 1.55, 2.4, crateMatWood);
    addBox(0, 0, -15, 5.5, 1.65, 2.0, crateMatOlive);

    const pA = new THREE.PointLight(0x38bdf8, 18, 28);
    pA.position.set(-15, 6, -12);
    group.add(pA);
    const pB = new THREE.PointLight(0xf43f5e, 18, 28);
    pB.position.set(15, 6, -12);
    group.add(pB);
    const pMid = new THREE.PointLight(0xa855f7, 16, 26);
    pMid.position.set(0, 8, 0);
    group.add(pMid);

    const strip1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 16.2), neonCyan);
    strip1.position.set(-22, 4.6, -10);
    group.add(strip1);
    const strip2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 16.2), neonPink);
    strip2.position.set(22, 4.6, -10);
    group.add(strip2);

    spawnsGR = [
      new THREE.Vector3(-12, 0, -30), new THREE.Vector3(-5, 0, -30),
      new THREE.Vector3(0, 0, -31), new THREE.Vector3(5, 0, -30), new THREE.Vector3(12, 0, -30)
    ];
    spawnsBL = [
      new THREE.Vector3(-12, 0, 30), new THREE.Vector3(-5, 0, 30),
      new THREE.Vector3(0, 0, 31), new THREE.Vector3(5, 0, 30), new THREE.Vector3(12, 0, 30)
    ];
    bombsites = [
      { id: 'A', pos: new THREE.Vector3(-15, 0.04, -12), radius: 5.8 },
      { id: 'B', pos: new THREE.Vector3(15, 0.04, -12), radius: 5.8 }
    ];
    waypoints = [
      new THREE.Vector3(-15, 0, -12), new THREE.Vector3(15, 0, -12),
      new THREE.Vector3(0, 0, -20), new THREE.Vector3(0, 0, 20),
      new THREE.Vector3(-12, 0, 0), new THREE.Vector3(12, 0, 0),
      new THREE.Vector3(-29, 0, -5), new THREE.Vector3(29, 0, -5),
      new THREE.Vector3(-18, 0, 22), new THREE.Vector3(18, 0, 22),
      new THREE.Vector3(0, 0, 10), new THREE.Vector3(0, 0, -10)
    ];
  }

  // Bombsite decals
  bombsites.forEach((site) => {
    const decalMat = new THREE.MeshBasicMaterial({
      map: getSiteDecalTexture(site.id, site.id === 'A' ? '#ef4444' : '#f59e0b'),
      transparent: true,
      depthWrite: false
    });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(site.radius * 1.4, site.radius * 1.4), decalMat);
    decal.rotation.x = -Math.PI / 2;
    decal.position.copy(site.pos);
    group.add(decal);
  });

  scene.add(group);

  return {
    meta,
    group,
    colliders,
    shootables,
    spawnsGR,
    spawnsBL,
    bombsites,
    waypoints
  };
}
