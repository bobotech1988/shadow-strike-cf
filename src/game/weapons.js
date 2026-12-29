// ============================================================
// AAA 3D First-Person Weapons + Gloved Tactical Arms + VFX
// Inspired by CrossFire Legends (Images 1-4):
// - Sculpted left forearm + fingerless leather combat glove cradling handguard
// - Ribbed handguards, M4 carry handles, triangle front sights, crystal/gold skins
// - Volumetric flame muzzle flash, ejecting brass shells & wall bullet holes!
// ============================================================
import * as THREE from 'three';
import { WEAPONS } from './constants.js';
import { getWeaponSkinTexture, getBumpTexture } from './textures.js';

function getSkinMaterials(skinStyle, isPhantomMorph = false) {
  const metalBump = getBumpTexture('metal');
  const darkMetal = new THREE.MeshStandardMaterial({
    map: getWeaponSkinTexture('tactical'),
    bumpMap: metalBump,
    bumpScale: 0.008,
    roughness: 0.28,
    metalness: 0.88
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x151921, roughness: 0.65, metalness: 0.35 });

  // LIVE PHANTOM HOLOGRAM MORPH MODE (Translucent glowing ice-cyan like Image 2 right!)
  if (isPhantomMorph) {
    const holoBody = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.68,
      roughness: 0.1,
      metalness: 0.3
    });
    const holoAccent = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0.85
    });
    return { body: holoBody, accent: holoAccent, trim: holoBody, grip: holoAccent };
  }

  if (skinStyle === 'transformer_fire') {
    // Blazing Crimson Transformer VVIP like Image 2 left!
    return {
      body: new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.55, roughness: 0.24, metalness: 0.85 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 1.75, roughness: 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x1e1b1b, roughness: 0.3, metalness: 0.9 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'demonic') {
    return {
      body: new THREE.MeshStandardMaterial({ map: getWeaponSkinTexture('inferno'), color: 0x261717, roughness: 0.28, metalness: 0.86 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xea580c, emissiveIntensity: 1.5, roughness: 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.8 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'white_tiger') {
    // Scar Light-S Bạch Hổ (Pearl White + Royal Gold!)
    return {
      body: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.65 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.95 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'cyber_mirage') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.25, metalness: 0.85 }),
      accent: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0xa855f7, emissiveIntensity: 1.6, roughness: 0.18 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.2 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'phoenix') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.26, metalness: 0.88 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.92 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35, metalness: 0.85 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'hero_blades') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.92 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.8 }),
      grip: gripMat
    };
  }

  if (skinStyle === 'inferno') {
    return {
      body: new THREE.MeshStandardMaterial({
        map: getWeaponSkinTexture('inferno'),
        roughness: 0.28,
        metalness: 0.85
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.45,
        roughness: 0.25,
        metalness: 0.65
      }),
      trim: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'beast') {
    // Translucent Crystal Sapphire Blue like CrossFire Legends Image 1!
    return {
      body: new THREE.MeshStandardMaterial({
        map: getWeaponSkinTexture('beast'),
        color: 0x60a5fa,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.16,
        metalness: 0.72
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: 0x2563eb,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.85
      }),
      trim: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.25, metalness: 0.9 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'gold') {
    // Gleaming Engraved Gold & Silver like CrossFire Legends Image 2 & 4!
    return {
      body: new THREE.MeshStandardMaterial({
        map: getWeaponSkinTexture('gold'),
        color: 0xfacc15,
        emissive: 0x713f12,
        emissiveIntensity: 0.22,
        roughness: 0.18,
        metalness: 0.96
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.95
      }),
      trim: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92 }),
      grip: new THREE.MeshStandardMaterial({ color: 0x261c14, roughness: 0.6 })
    };
  }
  if (skinStyle === 'wood') {
    return {
      body: darkMetal,
      accent: new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.58, metalness: 0.12 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.82 }),
      grip: new THREE.MeshStandardMaterial({ color: 0x5c2e14, roughness: 0.65 })
    };
  }
  if (skinStyle === 'olive') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0x45543e, roughness: 0.52, metalness: 0.32 }),
      accent: darkMetal,
      trim: new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.36, metalness: 0.85 }),
      grip: gripMat
    };
  }
  if (skinStyle === 'chrome') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.16, metalness: 0.95 }),
      accent: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.92 }),
      trim: darkMetal,
      grip: gripMat
    };
  }
  if (skinStyle === 'mutant') {
    return {
      body: new THREE.MeshStandardMaterial({ color: 0x4c0519, roughness: 0.45, metalness: 0.2 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5, roughness: 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 1.2 }),
      grip: gripMat
    };
  }
  return {
    body: darkMetal,
    accent: new THREE.MeshStandardMaterial({ color: 0x2b323d, roughness: 0.42, metalness: 0.72 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 }),
    grip: gripMat
  };
}

// Standalone 3D Weapon Mesh Builder (used by BOTH First-Person ViewModel AND 3D Shop Preview!)
export function buildWeapon3DMesh(weaponId, isPhantomMorph = false) {
  const w = WEAPONS[weaponId] || WEAPONS.m4a1;
  const useMorph = Boolean(isPhantomMorph && w.morphable);
  const mats = getSkinMaterials(w.skinStyle, useMorph);
  const g = new THREE.Group();

  const addPart = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  if (w.type === 'rifle' || w.type === 'smg' || w.type === 'shotgun' || w.type === 'mg') {
    if (weaponId === 'gatling_inferno') {
      // 6-Barrel Rotary Gatling Minigun!
      addPart(new THREE.BoxGeometry(0.12, 0.13, 0.34), mats.body, 0, 0, 0.06);
      addPart(new THREE.BoxGeometry(0.14, 0.025, 0.16), mats.accent, 0, 0.095, 0.05);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        addPart(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 8), i % 2 ? mats.trim : mats.accent, Math.cos(ang) * 0.036, 0.005 + Math.sin(ang) * 0.036, -0.36, Math.PI / 2);
      }
      addPart(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 12), mats.accent, 0, 0.005, -0.25, Math.PI / 2);
      addPart(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 12), mats.accent, 0, 0.005, -0.54, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.11, 0.14, 0.16), mats.accent, 0, -0.11, 0.02);
    } else {
      // Sculpted lower & upper receiver
      const recW = w.type === 'mg' ? 0.088 : 0.068;
      addPart(new THREE.BoxGeometry(recW, 0.084, 0.38), mats.body, 0, 0, 0.01);
      addPart(new THREE.BoxGeometry(recW - 0.008, 0.032, 0.34), mats.accent, 0, 0.05, -0.01);

      // Optics: True COD EOTech / Reflex Holographic Sight with glowing red dot + green laser module!
      const holoFrameMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.35, metalness: 0.85 });
      const holoGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.DoubleSide });
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
      // Open-top reflex sight housing (sides + base + lens + HDR glowing red dot!)
      addPart(new THREE.BoxGeometry(0.052, 0.012, 0.088), holoFrameMat, 0, 0.068, 0.01);
      addPart(new THREE.BoxGeometry(0.006, 0.044, 0.075), holoFrameMat, -0.024, 0.092, 0.01);
      addPart(new THREE.BoxGeometry(0.006, 0.044, 0.075), holoFrameMat, 0.024, 0.092, 0.01);
      addPart(new THREE.BoxGeometry(0.054, 0.006, 0.075), holoFrameMat, 0, 0.114, 0.01);
      addPart(new THREE.PlaneGeometry(0.042, 0.038), holoGlassMat, 0, 0.092, -0.01);
      addPart(new THREE.SphereGeometry(0.0034, 6, 6), dotMat, 0, 0.092, -0.01);

      // Right-rail PEQ-15 Tactical Laser Box + glowing green laser emitter!
      addPart(new THREE.BoxGeometry(0.024, 0.022, 0.075), holoFrameMat, 0.044, 0.024, -0.22);
      const laserBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0018, 0.0018, 2.2, 4).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x22ff66, transparent: true, opacity: 0.38 })
      );
      laserBeam.position.set(0.046, 0.024, -1.36);
      g.add(laserBeam);

      // Ribbed cylindrical handguard (or shotgun pump!)
      addPart(new THREE.CylinderGeometry(0.034, 0.036, 0.26, 12), mats.accent, 0, 0.006, -0.27, Math.PI / 2);
      for (let r = 0; r < 6; r++) {
        addPart(new THREE.TorusGeometry(0.037, 0.005, 6, 12), mats.trim, 0, 0.006, -0.17 - r * 0.038);
      }

      // Barrel + Under-barrel tube (for shotguns) + Silencer
      const barrelLen = w.silenced ? 0.26 : 0.25;
      addPart(new THREE.CylinderGeometry(0.013, 0.015, barrelLen, 10), mats.trim, 0, 0.014, -0.47, Math.PI / 2);
      if (w.type === 'shotgun') {
        addPart(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), mats.body, 0, -0.018, -0.36, Math.PI / 2);
      }
      if (w.silenced) {
        addPart(new THREE.CylinderGeometry(0.021, 0.021, 0.21, 12), mats.body, 0, 0.014, -0.59, Math.PI / 2);
      } else {
        addPart(new THREE.CylinderGeometry(0.018, 0.015, 0.055, 8), mats.accent, 0, 0.014, -0.6, Math.PI / 2);
      }

      // Magazine (Drum for Thompson/AA12, Box for M249, Curved for Rifles/SMGs)
      if (weaponId === 'thompson' || weaponId === 'aa12_buster') {
        addPart(new THREE.CylinderGeometry(0.08, 0.08, 0.055, 16), mats.accent, 0, -0.095, -0.08, Math.PI / 2);
      } else if (w.type === 'mg') {
        addPart(new THREE.BoxGeometry(0.11, 0.13, 0.14), mats.accent, 0, -0.1, -0.05);
      } else {
        addPart(new THREE.BoxGeometry(0.034, 0.165, 0.068), mats.trim, 0, -0.105, -0.06, 0.22);
      }

      // Pistol grip + buffer tube & stock
      addPart(new THREE.BoxGeometry(0.04, 0.12, 0.05), mats.grip, 0, -0.09, 0.11, -0.26);
      addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), mats.trim, 0, 0.005, 0.26, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.048, 0.11, 0.12), mats.accent, 0, -0.02, 0.34);
    }
  } else if (w.type === 'sniper') {
    const isBarrett = weaponId === 'barrett_m82a1';
    addPart(new THREE.BoxGeometry(isBarrett ? 0.08 : 0.064, isBarrett ? 0.095 : 0.082, 0.54), mats.body, 0, 0, 0.02);
    addPart(new THREE.CylinderGeometry(isBarrett ? 0.02 : 0.014, 0.02, 0.56, 10), mats.trim, 0, 0.018, -0.48, Math.PI / 2);
    addPart(new THREE.BoxGeometry(isBarrett ? 0.065 : 0.038, isBarrett ? 0.044 : 0.036, 0.095), mats.accent, 0, 0.018, -0.76);
    addPart(new THREE.CylinderGeometry(0.028, 0.022, 0.34, 14), mats.trim, 0, 0.098, -0.06, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 14), mats.accent, 0, 0.098, -0.22, Math.PI / 2);
    addPart(new THREE.BoxGeometry(0.048, 0.12, isBarrett ? 0.14 : 0.09), mats.trim, 0, -0.085, -0.06);
    addPart(new THREE.BoxGeometry(0.06, 0.018, 0.018), mats.accent, 0.048, 0.03, 0.12);
    addPart(new THREE.BoxGeometry(0.046, 0.11, 0.055), mats.grip, 0, -0.085, 0.15, -0.2);
  } else if (w.type === 'pistol') {
    const isCop = weaponId === 'cop357_dragon';
    addPart(new THREE.BoxGeometry(isCop ? 0.062 : 0.052, isCop ? 0.075 : 0.064, isCop ? 0.22 : 0.28), mats.body, 0, 0.02, -0.06);
    addPart(new THREE.BoxGeometry(0.044, 0.032, 0.24), mats.accent, 0, -0.022, -0.05);
    if (w.silenced) {
      addPart(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 10), mats.trim, 0, 0.02, -0.26, Math.PI / 2);
    }
    addPart(new THREE.BoxGeometry(0.042, 0.125, 0.062), mats.grip, 0, -0.085, 0.03, -0.28);
  } else if (w.type === 'melee') {
    if (weaponId === 'mutant_claws') {
      for (const side of [-1, 1]) {
        const hand = new THREE.Group();
        hand.position.set(side * 0.22 - 0.18, -0.08, -0.15);
        hand.rotation.set(0.2, side * 0.35, side * -0.2);
        hand.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.18), mats.body));
        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.24, 5), mats.accent);
          claw.rotation.x = -Math.PI / 2 - 0.18;
          claw.position.set(c * 0.028, 0.01, -0.18);
          hand.add(claw);
        }
        g.add(hand);
      }
    } else if (weaponId === 'hero_dual_blades') {
      for (const side of [-1, 1]) {
        const bladeGrp = new THREE.Group();
        bladeGrp.position.set(side * 0.24 - 0.2, -0.05, -0.14);
        bladeGrp.rotation.set(0.22, side * 0.25, side * -0.18);
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 8), mats.body);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.03), mats.accent);
        guard.position.set(0, 0.08, 0);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.048), mats.accent);
        edge.position.set(0, 0.29, -0.04); edge.rotation.x = -0.35;
        const aura = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.44, 0.022), mats.trim);
        aura.position.set(0, 0.29, -0.065); aura.rotation.x = -0.35;
        bladeGrp.add(hilt, guard, edge, aura);
        g.add(bladeGrp);
      }
    } else if (weaponId === 'katana_gold') {
      addPart(new THREE.CylinderGeometry(0.015, 0.017, 0.2, 8), mats.grip, 0, -0.08, 0.02, 0.15);
      addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 12), mats.accent, 0, 0.02, -0.01, 0.15);
      addPart(new THREE.BoxGeometry(0.012, 0.032, 0.52), mats.body, 0, 0.08, -0.26, -0.15);
      addPart(new THREE.BoxGeometry(0.016, 0.01, 0.52), mats.accent, 0, 0.095, -0.26, -0.15);
    } else if (weaponId === 'bc_axe_beast') {
      addPart(new THREE.CylinderGeometry(0.018, 0.022, 0.38, 8), mats.grip, 0, -0.02, -0.04, -0.25);
      addPart(new THREE.BoxGeometry(0.022, 0.16, 0.15), mats.body, 0, 0.12, -0.14, -0.1);
      addPart(new THREE.BoxGeometry(0.014, 0.2, 0.08), mats.accent, 0, 0.12, -0.22, -0.1);
      addPart(new THREE.ConeGeometry(0.028, 0.11, 4), mats.accent, 0, 0.16, -0.03, Math.PI / 2);
    } else {
      addPart(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 8), mats.grip, 0, -0.08, 0.02, 0.18);
      addPart(new THREE.BoxGeometry(0.018, 0.055, 0.16), mats.body, 0, 0.02, -0.06, -0.35);
      addPart(new THREE.BoxGeometry(0.016, 0.072, 0.22), mats.accent, 0, 0.052, -0.2, 0.22);
    }
  } else if (w.type === 'grenade') {
    if (w.grenadeKind === 'smoke') {
      addPart(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), mats.body, 0, -0.01, -0.06);
      addPart(new THREE.CylinderGeometry(0.047, 0.047, 0.028, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, -0.01, -0.06);
      addPart(new THREE.TorusGeometry(0.02, 0.004, 6, 12), mats.accent, 0.024, 0.07, -0.06);
    } else {
      addPart(new THREE.SphereGeometry(0.062, 12, 10), mats.body, 0, -0.02, -0.06);
      addPart(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), mats.trim, 0, 0.055, -0.06);
      addPart(new THREE.TorusGeometry(0.022, 0.004, 6, 12), mats.accent, 0.025, 0.06, -0.06);
    }
  }

  return g;
}

export class ViewModelManager {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.camera.add(this.root);

    this.weaponMesh = null;
    this.muzzleFlash = null;
    this.muzzleLight = null;
    this.currentWeaponId = null;
    this.currentTeam = 'GR';
    this.phantomMorph = false;
    this.morphAnim = 0;

    this.recoilZ = 0;
    this.recoilRot = 0;
    this.bobPhase = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.reloadProgress = 0;
    this.isReloading = false;
    this.meleeSwing = 0;
    this.adsBlend = 0;
    this.sprintBlend = 0;
    this.slideBlend = 0;
    this.muzzleTimer = 0;

    // Eye-level ADS aligns the 3D Holo Reflex Red Dot directly on screen center!
    this.hipPos = new THREE.Vector3(0.23, -0.21, -0.43);
    this.adsPos = new THREE.Vector3(0.0, -0.092, -0.26);
  }

  setTeam(team) {
    if (this.currentTeam !== team) {
      this.currentTeam = team;
      if (this.currentWeaponId) {
        const wid = this.currentWeaponId;
        this.currentWeaponId = null;
        this.buildWeapon(wid);
      }
    }
  }

  _buildFirstPersonArm(g, isLeftHandedSupport = true) {
    // Realistic CrossFire first-person forearm & fingerless leather tactical glove (Images 1-4!)
    const isBL = this.currentTeam === 'BL';
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd19a74, roughness: 0.62 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: isBL ? 0x4b5338 : 0x1d2b40, roughness: 0.75 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x232422, roughness: 0.72, metalness: 0.15 });
    const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x3b3d38, roughness: 0.55, metalness: 0.35 });

    if (isLeftHandedSupport) {
      const arm = new THREE.Group();
      arm.position.set(-0.11, -0.13, -0.15);
      arm.rotation.set(0.32, 0.42, -0.48);

      // High-poly contoured forearm (CapsuleGeometry) + sculpted fingers gripping handguard!
      const forearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.046, 0.28, 8, 14),
        isBL ? skinMat : sleeveMat
      );
      forearm.rotation.x = Math.PI / 2;
      forearm.position.set(-0.04, -0.02, 0.15);
      arm.add(forearm);

      // Sculpted glove palm + curved knuckles + wrapped fingers
      const glove = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.04, 6, 10), gloveMat);
      glove.rotation.x = Math.PI / 2;
      glove.scale.set(1.05, 0.85, 1.15);
      glove.position.set(0.02, 0.024, -0.05);
      arm.add(glove);

      for (let fi = 0; fi < 3; fi++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 8), skinMat);
        finger.rotation.z = Math.PI / 2;
        finger.position.set(0.045, 0.016 + fi * 0.018, -0.088);
        arm.add(finger);
      }

      // Knuckle guard
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.024, 0.032), knuckleMat);
      knuckle.position.set(0.02, 0.058, -0.075);
      arm.add(knuckle);

      // Exposed thumb & fingers gripping handguard (Image 1 & 2!)
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.06, 8), skinMat);
      thumb.rotation.x = 0.7;
      thumb.position.set(0.042, 0.065, -0.08);
      arm.add(thumb);

      // Tactical wristwatch on left wrist for ultra-realistic FPS detail!
      const watch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.02, 0.048), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x22c55e, emissiveIntensity: 0.6 }));
      watch.position.set(0.01, 0.032, 0.02);
      arm.add(watch);

      g.add(arm);
    }
  }

  setPhantomMorph(active) {
    this.phantomMorph = active;
    this.morphAnim = 1.0;
    if (this.currentWeaponId) {
      const wid = this.currentWeaponId;
      this.currentWeaponId = null;
      this.buildWeapon(wid);
    }
  }

  buildWeapon(weaponId) {
    if (this.currentWeaponId === weaponId && this.weaponMesh) return;
    this.currentWeaponId = weaponId;
    if (this.weaponMesh) {
      this.root.remove(this.weaponMesh);
    }

    const w = WEAPONS[weaponId] || WEAPONS.m4a1;
    const g = buildWeapon3DMesh(weaponId, this.phantomMorph);
    if (w.type !== 'melee' && w.type !== 'grenade') {
      this._buildFirstPersonArm(g, true);
    }

    // Multi-layered Volumetric Muzzle Flash Flame (CrossFire Legends Image 2 & 4!)
    const flashGroup = new THREE.Group();
    const outerColor = w.skinStyle === 'beast' ? 0x38bdf8 : 0xff9f1c;
    const outerMat = new THREE.MeshBasicMaterial({ color: outerColor, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.96, side: THREE.DoubleSide });

    const flame1 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), outerMat);
    const flame2 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), outerMat);
    flame2.rotation.z = Math.PI / 4;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 6), outerMat);
    spike.rotation.x = -Math.PI / 2;
    spike.position.z = -0.14;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), innerMat);
    flashGroup.add(flame1, flame2, spike, core);

    flashGroup.position.set(0, 0.015, w.type === 'sniper' ? -0.78 : w.type === 'pistol' ? -0.24 : -0.68);
    flashGroup.visible = false;
    g.add(flashGroup);
    this.muzzleFlash = flashGroup;

    this.muzzleLight = new THREE.PointLight(outerColor, 0, 7.5);
    this.muzzleLight.position.copy(flashGroup.position);
    g.add(this.muzzleLight);

    this.weaponMesh = g;
    this.root.add(g);
  }

  triggerFire(weapon) {
    if (weapon.type === 'melee' || weapon.type === 'grenade') {
      this.meleeSwing = 1.0;
      return;
    }
    // Tight, steady, punchy kick ("bắn đầm tay") without jerky screen shake
    const zKick = weapon.type === 'sniper' ? 0.085 : weapon.type === 'shotgun' ? 0.068 : 0.026;
    const rKick = weapon.type === 'sniper' ? 0.14 : weapon.type === 'shotgun' ? 0.11 : 0.036;
    this.recoilZ = Math.min(0.09, this.recoilZ + zKick);
    this.recoilRot = Math.min(0.16, this.recoilRot + rKick);
    this.muzzleTimer = 0.048;
    if (this.muzzleFlash) {
      this.muzzleFlash.visible = true;
      this.muzzleFlash.rotation.z = Math.random() * Math.PI;
      const sc = 0.8 + Math.random() * 0.4;
      this.muzzleFlash.scale.set(sc, sc, sc * 1.15);
    }
    if (this.muzzleLight) {
      this.muzzleLight.intensity = 6.5;
    }
  }

  setReloading(active, progress = 0) {
    this.isReloading = active;
    this.reloadProgress = progress;
  }

  addLookSway(dx, dy) {
    this.swayX = THREE.MathUtils.clamp(this.swayX - dx * 0.00025, -0.04, 0.04);
    this.swayY = THREE.MathUtils.clamp(this.swayY + dy * 0.00025, -0.03, 0.03);
  }

  update(dt, { moving, speedRatio, isAds, isScoped, sprinting, sliding, weapon }) {
    if (!this.weaponMesh) return;

    this.root.visible = !isScoped;
    const targetAds = isAds && weapon && weapon.type !== 'melee' && weapon.type !== 'grenade' ? 1 : 0;
    this.adsBlend = THREE.MathUtils.lerp(this.adsBlend, targetAds, Math.min(1, dt * 16));
    this.sprintBlend = THREE.MathUtils.lerp(this.sprintBlend, sprinting && !isAds && !sliding ? 1 : 0, Math.min(1, dt * 10));
    this.slideBlend = THREE.MathUtils.lerp(this.slideBlend, sliding ? 1 : 0, Math.min(1, dt * 12));

    // Crisp rapid recoil recovery so gun stays rock-steady while spraying
    this.recoilZ = THREE.MathUtils.lerp(this.recoilZ, 0, Math.min(1, dt * 20));
    this.recoilRot = THREE.MathUtils.lerp(this.recoilRot, 0, Math.min(1, dt * 18));
    this.swayX = THREE.MathUtils.lerp(this.swayX, 0, Math.min(1, dt * 12));
    this.swayY = THREE.MathUtils.lerp(this.swayY, 0, Math.min(1, dt * 12));

    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) {
        if (this.muzzleFlash) this.muzzleFlash.visible = false;
        if (this.muzzleLight) this.muzzleLight.intensity = 0;
      }
    }

    if (moving) this.bobPhase += dt * (sprinting ? 14.5 : 8.5 + speedRatio * 4.0);
    else this.bobPhase += dt * 1.5;

    const bobAmp = moving ? (1 - this.adsBlend * 0.85) * (sprinting ? 0.019 : 0.01) : 0.002;
    const pos = new THREE.Vector3().lerpVectors(this.hipPos, this.adsPos, this.adsBlend);
    pos.x += Math.cos(this.bobPhase) * bobAmp + this.swayX;
    pos.y -= Math.abs(Math.sin(this.bobPhase)) * bobAmp - this.swayY;
    pos.z += this.recoilZ;

    // COD Modern Warfare Tactical Sprint pose (muzzle angled high across chest!)
    pos.x -= this.sprintBlend * 0.09;
    pos.y += this.sprintBlend * 0.04;
    let rotX = this.recoilRot + this.sprintBlend * 0.42;
    let rotY = this.sprintBlend * 0.55;
    let rotZ = this.sprintBlend * 0.22 + this.slideBlend * 0.62;
    pos.x -= this.slideBlend * 0.05;
    pos.y -= this.slideBlend * 0.04;

    if (this.isReloading) {
      const dip = Math.sin(this.reloadProgress * Math.PI);
      pos.y -= dip * 0.14;
      rotX -= dip * 0.45;
      rotZ += dip * 0.55;
    }

    if (this.meleeSwing > 0) {
      this.meleeSwing = Math.max(0, this.meleeSwing - dt * 4.2);
      const s = Math.sin(this.meleeSwing * Math.PI);
      pos.x -= s * 0.24;
      pos.z -= s * 0.22;
      rotY += s * 1.15;
      rotX -= s * 0.55;
    }

    // Weapon Morph / Inspect flourish spin!
    if (this.morphAnim > 0) {
      this.morphAnim = Math.max(0, this.morphAnim - dt * 2.2);
      const m = Math.sin(this.morphAnim * Math.PI);
      rotZ += m * 0.72;
      rotY -= m * 0.45;
      pos.y += m * 0.05;
    }

    this.root.position.copy(pos);
    this.root.rotation.set(rotX, rotY, rotZ);
  }
}

// ============================================================
// World VFX Manager: Bullet Tracers, Ejecting Brass Casings,
// Persistent Wall Bullet Holes, Impact Sparks & Grenades
// ============================================================
export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.tracers = [];
    this.sparks = [];
    this.shells = [];
    this.decals = [];
    this.grenades = [];

    // Shared GPU geometries & materials (ZERO per-bullet allocation / GC stutter!)
    this.shared = {
      tracerGeo: new THREE.CylinderGeometry(0.012, 0.012, 1, 4).rotateX(Math.PI / 2),
      shellGeo: new THREE.CylinderGeometry(0.008, 0.008, 0.036, 5),
      shellMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 }),
      holeGeo: new THREE.CircleGeometry(0.072, 7),
      holeMat: new THREE.MeshBasicMaterial({
        color: 0x111111,
        transparent: true,
        opacity: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        side: THREE.DoubleSide
      }),
      sparkGeo: new THREE.BoxGeometry(0.058, 0.058, 0.058),
      sparkMatGold: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      sparkMatBlood: new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
      sparkMatWall: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      tracerMats: new Map(),
      smokeGeo: new THREE.DodecahedronGeometry(1.8, 1),
      smokeMat: new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 1.0, transparent: true, opacity: 0.72, depthWrite: false }),
      expGeo: new THREE.SphereGeometry(0.65, 10, 8)
    };
  }

  _getTracerMat(color) {
    if (!this.shared.tracerMats.has(color)) {
      this.shared.tracerMats.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
    }
    return this.shared.tracerMats.get(color);
  }

  spawnTracer(from, to, color = 0xfde047) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const dist = dir.length();
    if (dist < 0.5 || this.tracers.length > 32) return;

    const mesh = new THREE.Mesh(this.shared.tracerGeo, this._getTracerMat(color));
    mesh.scale.set(1, 1, Math.min(dist, 46));
    mesh.position.addVectors(from, to).multiplyScalar(0.5);
    mesh.lookAt(to);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life: 0.06, maxLife: 0.06, shared: true });
  }

  spawnShellCasing(camera) {
    if (this.shells.length > 18) return;
    const mesh = new THREE.Mesh(this.shared.shellGeo, this.shared.shellMat);
    const offset = new THREE.Vector3(0.24, -0.14, -0.35).applyQuaternion(camera.quaternion);
    mesh.position.copy(camera.position).add(offset);

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const vel = right.multiplyScalar(2.4 + Math.random() * 1.0)
      .addScaledVector(up, 1.3 + Math.random() * 0.7);

    this.scene.add(mesh);
    this.shells.push({ mesh, vel, life: 0.7 });
  }

  spawnBulletHole(point, normal) {
    const m = new THREE.Mesh(this.shared.holeGeo, this.shared.holeMat);
    m.position.copy(point).addScaledVector(normal, 0.015);
    m.lookAt(point.clone().add(normal));
    this.scene.add(m);
    this.decals.push({ mesh: m, life: 10 });
    if (this.decals.length > 36) {
      const old = this.decals.shift();
      this.scene.remove(old.mesh);
    }
  }

  spawnImpact(point, isBlood = false, isHeadshot = false) {
    if (this.sparks.length > 48) return;
    const count = isHeadshot ? 7 : 4;
    const mat = isHeadshot ? this.shared.sparkMatGold : isBlood ? this.shared.sparkMatBlood : this.shared.sparkMatWall;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.shared.sparkGeo, mat);
      m.position.copy(point);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        1.5 + Math.random() * 4.2,
        (Math.random() - 0.5) * 6
      );
      this.scene.add(m);
      this.sparks.push({ mesh: m, vel, life: 0.24 + Math.random() * 0.14 });
    }
  }

  spawnExplosion(pos) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
    const m = new THREE.Mesh(this.shared.expGeo, mat);
    m.position.copy(pos);
    this.scene.add(m);
    this.tracers.push({ mesh: m, life: 0.38, maxLife: 0.38, expand: true, ownMat: true });

    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(this.shared.sparkGeo, i % 2 ? this.shared.sparkMatGold : this.shared.sparkMatBlood);
      p.scale.setScalar(2.4);
      p.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 15,
        3 + Math.random() * 9,
        (Math.random() - 0.5) * 15
      );
      this.scene.add(p);
      this.sparks.push({ mesh: p, vel, life: 0.48 + Math.random() * 0.24 });
    }
  }

  spawnSmokeCloud(pos) {
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.shared.smokeGeo, this.shared.smokeMat);
      m.scale.setScalar(0.9 + Math.random() * 0.7);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 4.2,
        1.1 + Math.random() * 2.0,
        pos.z + (Math.random() - 0.5) * 4.2
      );
      this.scene.add(m);
      this.tracers.push({ mesh: m, life: 9.5, maxLife: 9.5, smoke: true, shared: true });
    }
  }

  spawnGrenade(origin, velocity, ownerId, team, onExplode, grenadeKind = 'he') {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({
        color: grenadeKind === 'smoke' ? 0x475569 : 0x3f6212,
        emissive: grenadeKind === 'smoke' ? 0x38bdf8 : 0xef4444,
        emissiveIntensity: 0.65
      })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.grenades.push({
      mesh,
      vel: velocity.clone(),
      ownerId,
      team,
      grenadeKind,
      fuse: grenadeKind === 'smoke' ? 1.5 : 2.0,
      onExplode
    });
  }

  update(dt, colliders) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        if (t.ownMat) t.mesh.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        const ratio = t.life / t.maxLife;
        if (t.expand) {
          t.mesh.material.opacity = ratio;
          const s = 1 + (1 - ratio) * 10;
          t.mesh.scale.set(s, s, s);
        } else if (t.smoke) {
          t.mesh.rotation.y += dt * 0.35;
          t.mesh.position.y += dt * 0.06;
        }
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      } else {
        s.vel.y -= 16 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.life -= dt;
      if (sh.life <= 0) {
        this.scene.remove(sh.mesh);
        this.shells.splice(i, 1);
      } else {
        sh.vel.y -= 14 * dt;
        sh.mesh.position.addScaledVector(sh.vel, dt);
        sh.mesh.rotation.x += dt * 18;
        sh.mesh.rotation.z += dt * 14;
      }
    }

    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.decals.splice(i, 1);
      }
    }

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const gr = this.grenades[i];
      gr.fuse -= dt;
      gr.vel.y -= 18 * dt;
      const next = gr.mesh.position.clone().addScaledVector(gr.vel, dt);

      if (next.y < 0.12) {
        next.y = 0.12;
        gr.vel.y *= -0.45;
        gr.vel.x *= 0.72;
        gr.vel.z *= 0.72;
      }
      for (const c of colliders) {
        if (
          next.x > c.minX - 0.12 && next.x < c.maxX + 0.12 &&
          next.z > c.minZ - 0.12 && next.z < c.maxZ + 0.12 &&
          next.y > c.minY && next.y < c.maxY
        ) {
          gr.vel.x *= -0.5;
          gr.vel.z *= -0.5;
          next.copy(gr.mesh.position);
          break;
        }
      }
      gr.mesh.position.copy(next);

      if (gr.fuse <= 0) {
        const pos = gr.mesh.position.clone();
        this.scene.remove(gr.mesh);
        gr.mesh.geometry.dispose();
        gr.mesh.material.dispose();
        this.grenades.splice(i, 1);
        if (gr.grenadeKind === 'smoke') {
          this.spawnSmokeCloud(pos);
        } else {
          this.spawnExplosion(pos);
        }
        if (gr.onExplode) gr.onExplode(pos, gr.ownerId, gr.team, gr.grenadeKind);
      }
    }
  }

  clear() {
    [...this.tracers, ...this.sparks, ...this.shells, ...this.decals, ...this.grenades].forEach((x) => {
      if (x.mesh) this.scene.remove(x.mesh);
    });
    this.tracers = [];
    this.sparks = [];
    this.shells = [];
    this.decals = [];
    this.grenades = [];
  }
}
