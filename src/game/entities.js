// ============================================================
// Sculpted Realistic 3D CrossFire Soldiers & Bio-Mutants
// Based directly on CrossFire Legends reference operators:
// - Global Risk (SWAT): Navy camo, tactical helmet, goggles, MOLLE vest
// - Black List (Merc): Olive tactical vest, rolled sleeves, camo cargo pants,
//   black knee pads, thigh holster, sunglasses, comms headset, tan boots!
// Includes articulated limbs, 2-handed rifle, world muzzle flash & death fall!
// ============================================================
import * as THREE from 'three';
import { FACTIONS, WEAPONS } from './constants.js';
import { getCamoTexture } from './textures.js';

export class Combatant {
  constructor({
    id,
    name,
    team,
    isBot = false,
    isLocal = false,
    weaponId = 'm4a1',
    scene
  }) {
    this.id = id;
    this.name = name;
    this.team = team; // 'GR' | 'BL' | 'MUTANT' | 'HERO'
    this.baseTeam = team;
    this.isBot = isBot;
    this.isLocal = isLocal;
    this.weaponId = weaponId;
    this.scene = scene;

    this.hp = 100;
    this.maxHp = 100;
    this.armor = 100; // CrossFire AC (Armor/Kevlar!)
    this.maxArmor = 100;
    this.alive = true;
    this.respawnTimer = 0;

    this.kills = 0;
    this.deaths = 0;
    this.headshots = 0;
    this.streak = 0;

    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.crouching = false;
    this.onGround = true;

    this.targetPos = new THREE.Vector3(0, 0, 0);
    this.targetYaw = 0;

    // AI brain state
    this.aiWaypoint = null;
    this.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
    this.aiStrafeTimer = 0;
    this.aiFireCooldown = 0;

    this.animPhase = Math.random() * 10;
    this.hitFlash = 0;
    this.muzzleFlashTimer = 0;
    this.deathFall = 0; // 0 = upright, 1 = fallen on ground
    this.deathTimer = 0;

    this.group = null;
    this.hitMeshes = [];
    this.parts = {};

    if (!this.isLocal && this.scene) {
      this._buildMesh();
    }
  }

  _buildMesh() {
    if (this.group) {
      this.scene.remove(this.group);
    }
    this.hitMeshes = [];
    const g = new THREE.Group();
    const rig = new THREE.Group(); // rotates backwards on death knockdown!
    g.add(rig);

    const isBL = this.team === 'BL';
    const isMutant = this.team === 'MUTANT';
    const isHero = this.team === 'HERO';

    const camoTex = getCamoTexture(isMutant ? 'MUTANT' : isBL ? 'BL' : 'GR');

    // Materials crafted to match CrossFire Legends operators (Images 1, 3, 5)
    const uniformMat = new THREE.MeshStandardMaterial({
      map: camoTex,
      roughness: 0.78,
      metalness: 0.08
    });
    const vestMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0x4c0519 : isHero ? 0xd97706 : isBL ? 0x4b5338 : 0x161e2e,
      roughness: 0.65,
      metalness: isHero ? 0.65 : 0.18
    });
    const pouchMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0x701a75 : isBL ? 0x626b49 : 0x263248,
      roughness: 0.72
    });
    const gearDarkMat = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      roughness: 0.55,
      metalness: 0.25
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0x2e0530 : isBL ? 0x6b4f32 : 0x15181e,
      roughness: 0.75
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0x6b21a8 : 0xd29c76,
      roughness: 0.62
    });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0x3b0764 : isHero ? 0xfacc15 : isBL ? 0x2d241c : 0x1e2c42,
      roughness: 0.45,
      metalness: isHero ? 0.75 : 0.25
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: isMutant ? 0xf43f5e : isHero ? 0x38bdf8 : 0x0f172a,
      emissive: isMutant ? 0xe11d48 : isHero ? 0x0ea5e9 : 0x000000,
      emissiveIntensity: isMutant ? 2.2 : isHero ? 1.5 : 0,
      roughness: 0.15,
      metalness: 0.85
    });

    const registerHit = (mesh, zone) => {
      mesh.userData.entityId = this.id;
      mesh.userData.hitbox = zone;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    // Generous invisible ergonomic Hitbox Capsules (eliminates frustrating misses between limbs!)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const bodyCol = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.36, 8), hitMat);
    bodyCol.position.set(0, 0.72, 0);
    bodyCol.userData.entityId = this.id;
    bodyCol.userData.hitbox = 'body';
    rig.add(bodyCol);
    this.hitMeshes.push(bodyCol);

    const headCol = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), hitMat);
    headCol.position.set(0, 1.66, 0);
    headCol.userData.entityId = this.id;
    headCol.userData.hitbox = 'head';
    rig.add(headCol);
    this.hitMeshes.push(headCol);

    const scale = isMutant ? 1.14 : isHero ? 1.07 : 1.0;

    // ===== ARTICULATED LEGS (Thighs + Knee Pads + Calves + Boots + Holster) =====
    const makeLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.145, 0.86, 0);

      // High-poly sculpted anatomical thigh (CapsuleGeometry!)
      const thigh = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 12), uniformMat), 'body');
      thigh.position.y = -0.21;
      hip.add(thigh);

      // Thigh pistol holster (right leg) or ammo pouch (left leg) like Image 3!
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.18, 0.11), gearDarkMat);
      holster.position.set(side * 0.11, -0.22, -0.01);
      hip.add(holster);

      // Sculpted tactical knee pad (iconic black shell on knee like Image 3!)
      const kneeGroup = new THREE.Group();
      kneeGroup.position.y = -0.43;
      const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), gearDarkMat);
      kneePad.scale.set(0.95, 1.1, 0.55);
      kneePad.position.set(0, 0.01, -0.072);
      kneeGroup.add(kneePad);

      // High-poly sculpted calf / shin
      const shin = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.22, 6, 12), uniformMat), 'body');
      shin.position.y = -0.17;
      kneeGroup.add(shin);

      // Combat boot (shaft + toe box)
      const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.16, 10), bootMat);
      bootShaft.position.y = -0.34;
      kneeGroup.add(bootShaft);
      const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.095, 0.25), bootMat);
      bootFoot.position.set(0, -0.39, -0.045);
      kneeGroup.add(bootFoot);

      hip.add(kneeGroup);
      rig.add(hip);
      return { hip, kneeGroup };
    };

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    // ===== PELVIS & TACTICAL BELT =====
    const pelvis = registerHit(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.24), uniformMat), 'body');
    pelvis.position.set(0, 0.89, 0);
    rig.add(pelvis);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.07, 0.27), gearDarkMat);
    belt.position.set(0, 0.96, 0);
    rig.add(belt);

    // ===== TORSO + MOLLE BULLETPROOF VEST + MAG POUCHES + BACKPACK =====
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.24, 0);

    // Shirt/torso core
    const chestCore = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.185, 0.52, 10), uniformMat), 'body');
    chestCore.scale.set(1.05, 1, 0.7);
    torsoGroup.add(chestCore);

    // MOLLE Tactical Plate Carrier Vest
    const plate = registerHit(new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.44, 0.31), vestMat), 'body');
    plate.position.set(0, 0.02, 0);
    torsoGroup.add(plate);

    // 3 Front Magazine Pouches across chest (Image 3!)
    for (let i = -1; i <= 1; i++) {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.15, 0.065), pouchMat);
      mag.position.set(i * 0.12, -0.07, -0.175);
      torsoGroup.add(mag);
    }

    // Tactical Backpack / Radio Pack on back (Image 1!)
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), pouchMat);
    pack.position.set(0, 0.04, 0.2);
    torsoGroup.add(pack);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 5), gearDarkMat);
    antenna.position.set(0.11, 0.32, 0.21);
    torsoGroup.add(antenna);

    // Supreme Zombie Boss Demon Wings & Glowing Lava Core (Image 1!)
    if (isMutant) {
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x4c0519,
        emissive: 0xe11d48,
        emissiveIntensity: 1.1,
        side: THREE.DoubleSide
      });
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 4), wingMat);
        wing.position.set(side * 0.42, 0.25, 0.26);
        wing.rotation.z = side * -0.72;
        wing.rotation.x = 0.35;
        torsoGroup.add(wing);
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), visorMat);
      core.position.set(0, 0.05, -0.17);
      torsoGroup.add(core);
    }

    // Soft grounded contact shadow disc for crisp visual grounding!
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.52, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.025;
    g.add(shadowDisc);

    rig.add(torsoGroup);

    // ===== SCULPTED HUMAN HEAD, NECK, HELMET / BERET / HEADSET / SUNGLASSES =====
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0);

    // Neck
    const neck = registerHit(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 8), skinMat), 'head');
    neck.position.y = -0.02;
    headGroup.add(neck);

    // Sculpted head cranium
    const cranium = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat), 'head');
    cranium.scale.set(0.92, 1.08, 0.98);
    cranium.position.y = 0.12;
    headGroup.add(cranium);

    if (isMutant) {
      // Glowing Bio-Mutant Eyes + Dorsal Spikes
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.05), visorMat);
      eyeL.position.set(-0.05, 0.14, -0.13);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.05;
      headGroup.add(eyeL, eyeR);
      const hornGeo = new THREE.ConeGeometry(0.045, 0.26, 5);
      const h1 = new THREE.Mesh(hornGeo, visorMat);
      h1.position.set(-0.09, 0.3, 0.02); h1.rotation.z = 0.32;
      const h2 = new THREE.Mesh(hornGeo, visorMat);
      h2.position.set(0.09, 0.3, 0.02); h2.rotation.z = -0.32;
      headGroup.add(h1, h2);
    } else if (isBL) {
      // Black List Operator (Image 3): dark sculpted hair + comms headset + tactical sunglasses!
      const hair = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.152, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat), 'head');
      hair.position.set(0, 0.14, 0.01);
      headGroup.add(hair);

      // Tactical Sunglasses
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.052, 0.05), visorMat);
      shades.position.set(0, 0.14, -0.128);
      headGroup.add(shades);

      // Comms Headset earmuffs + boom mic (Image 3!)
      const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 8), gearDarkMat);
      earL.rotation.z = Math.PI / 2;
      earL.position.set(-0.145, 0.12, 0);
      const earR = earL.clone();
      earR.position.x = 0.145;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.014, 6, 12, Math.PI), gearDarkMat);
      band.position.set(0, 0.13, 0);
      headGroup.add(earL, earR, band);
    } else {
      // Global Risk Elite SWAT (Image 5): Ballistic Helmet + Goggles + Balaclava Mask!
      const helmet = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat), 'head');
      helmet.position.set(0, 0.145, 0.005);
      headGroup.add(helmet);

      // Balaclava / Lower tactical mask
      const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.115, 0.14, 10), gearDarkMat);
      mask.position.set(0, 0.06, -0.01);
      headGroup.add(mask);

      // Ballistic Goggles
      const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.07), visorMat);
      goggles.position.set(0, 0.15, -0.12);
      headGroup.add(goggles);
    }

    rig.add(headGroup);

    // ===== ARTICULATED ARMS (Rolled sleeves + forearms + fingerless gloves) =====
    const forearmMat = isBL && !isMutant ? skinMat : uniformMat;
    const makeArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.275, 1.41, 0);

      // Smooth anatomical shoulder pauldron + upper arm + forearm (CapsuleGeometry!)
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), vestMat);
      pauldron.position.set(0, 0.01, 0);
      shoulder.add(pauldron);
      const upper = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 6, 10), uniformMat), 'body');
      upper.position.y = -0.13;
      shoulder.add(upper);

      const fore = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 6, 10), forearmMat), 'body');
      fore.position.set(side * -0.03, -0.31, -0.11);
      fore.rotation.x = -0.85;
      shoulder.add(fore);

      // Gloved hand
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.1), gearDarkMat);
      hand.position.set(side * -0.05, -0.4, -0.23);
      shoulder.add(hand);

      // Combat rifle aiming pose
      if (isMutant) {
        shoulder.rotation.x = -1.05;
        const clawGeo = new THREE.ConeGeometry(0.028, 0.34, 5);
        for (let c = -1; c <= 1; c++) {
          const cl = new THREE.Mesh(clawGeo, visorMat);
          cl.rotation.x = -Math.PI / 2;
          cl.position.set(side * -0.05 + c * 0.025, -0.4, -0.42);
          shoulder.add(cl);
        }
      } else {
        shoulder.rotation.x = side === 1 ? -0.78 : -0.68;
        shoulder.rotation.z = side * -0.16;
      }

      rig.add(shoulder);
      return shoulder;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // ===== DETAILED 3D WORLD WEAPON + MUZZLE FLASH =====
    let muzzleFlash = null;
    let muzzleLight = null;
    if (!isMutant) {
      const wGroup = new THREE.Group();
      wGroup.position.set(0.14, 1.15, -0.34);

      const gunMetal = new THREE.MeshStandardMaterial({
        color: isHero ? 0xfacc15 : 0x1c2128,
        metalness: 0.85,
        roughness: 0.26,
        emissive: isHero ? 0x854d0e : 0x000000,
        emissiveIntensity: isHero ? 0.5 : 0
      });
      const accentGun = new THREE.MeshStandardMaterial({
        color: this.weaponId?.includes('gold') ? 0xfacc15 : this.weaponId?.includes('beast') ? 0x3b82f6 : 0x334155,
        metalness: 0.8,
        roughness: 0.3
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.54), gunMetal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), accentGun);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.4);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.075), accentGun);
      mag.position.set(0, -0.12, -0.05);
      mag.rotation.x = 0.22;
      const carry = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.2), gunMetal);
      carry.position.set(0, 0.072, 0.03);
      wGroup.add(body, barrel, mag, carry);

      // Volumetric orange muzzle flash star (like Image 2 & 4!)
      muzzleFlash = new THREE.Group();
      const fMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
      const fCore = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), fMat);
      const p2 = p1.clone(); p2.rotation.y = Math.PI / 2;
      const p3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), fCore);
      muzzleFlash.add(p1, p2, p3);
      muzzleFlash.position.set(0, 0.02, -0.62);
      muzzleFlash.visible = false;
      wGroup.add(muzzleFlash);

      muzzleLight = new THREE.PointLight(0xff9900, 0, 7);
      muzzleLight.position.copy(muzzleFlash.position);
      wGroup.add(muzzleLight);

      rig.add(wGroup);
    }

    // ===== FLOATING TACTICAL NAMEPLATE + HP BAR =====
    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 256;
    tagCanvas.height = 64;
    const tagTex = new THREE.CanvasTexture(tagCanvas);
    const tagMat = new THREE.SpriteMaterial({ map: tagTex, depthTest: false, transparent: true });
    const tagSprite = new THREE.Sprite(tagMat);
    tagSprite.position.set(0, 2.08, 0);
    tagSprite.scale.set(1.75, 0.44, 1);
    g.add(tagSprite);

    g.scale.set(scale, scale, scale);
    g.position.copy(this.pos);
    this.scene.add(g);

    this.group = g;
    this.parts = {
      rig,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      torsoGroup,
      headGroup,
      vestMat,
      muzzleFlash,
      muzzleLight,
      tagCanvas,
      tagTex,
      tagSprite
    };
    this.updateNameplate();
  }

  setTeam(newTeam, maxHp = 100) {
    this.team = newTeam;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.armor = newTeam === 'MUTANT' ? 0 : 100;
    if (!this.isLocal && this.scene) {
      this._buildMesh();
    }
  }

  triggerWorldMuzzleFlash() {
    this.muzzleFlashTimer = 0.065;
    if (this.parts.muzzleFlash) {
      this.parts.muzzleFlash.visible = true;
      this.parts.muzzleFlash.rotation.z = Math.random() * Math.PI;
    }
    if (this.parts.muzzleLight) {
      this.parts.muzzleLight.intensity = 7;
    }
  }

  updateNameplate(localTeam = 'GR') {
    if (!this.parts.tagCanvas) return;
    const ctx = this.parts.tagCanvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);

    const isAlly = this.team === localTeam || (localTeam === 'HERO' && this.team === 'GR') || (localTeam === 'GR' && this.team === 'HERO');
    const f = FACTIONS[this.team] || FACTIONS.GR;

    // Ally green arrow like Image 2!
    if (isAlly) {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(128, 60);
      ctx.lineTo(120, 48);
      ctx.lineTo(136, 48);
      ctx.closePath();
      ctx.fill();
    }

    ctx.font = 'bold 21px Chakra Petch, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isAlly ? '#4ade80' : this.team === 'MUTANT' ? '#e879f9' : '#fb923c';
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(this.name, 128, 24);
    ctx.fillText(this.name, 128, 24);

    const barW = 132;
    const barX = (256 - barW) / 2;
    ctx.fillStyle = 'rgba(10, 15, 25, 0.85)';
    ctx.fillRect(barX, 31, barW, 11);
    const pct = Math.max(0, Math.min(1, this.hp / this.maxHp));
    ctx.fillStyle = isAlly ? '#22c55e' : this.team === 'MUTANT' ? '#e879f9' : '#ef4444';
    ctx.fillRect(barX + 2, 33, (barW - 4) * pct, 7);

    this.parts.tagTex.needsUpdate = true;
  }

  flashHit() {
    this.hitFlash = 0.14;
  }

  setAlive(alive) {
    if (this.alive && !alive) {
      // Trigger dramatic knockdown fall animation!
      this.deathFall = 0.01;
      this.deathTimer = 1.6;
      if (this.parts.tagSprite) this.parts.tagSprite.visible = false;
    } else if (alive) {
      this.deathFall = 0;
      this.deathTimer = 0;
      if (this.parts.rig) {
        this.parts.rig.rotation.x = 0;
        this.parts.rig.position.y = 0;
      }
      if (this.group) this.group.visible = true;
    }
    this.alive = alive;
  }

  setStealthOpacity(alpha) {
    if (!this.group) return;
    const isStealth = alpha < 0.99;
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.material && obj !== this.parts.tagSprite) {
        obj.material.transparent = isStealth;
        obj.material.opacity = alpha;
        obj.material.depthWrite = !isStealth;
      }
    });
    if (this.parts.tagSprite) {
      this.parts.tagSprite.visible = !isStealth;
    }
  }

  updateVisual(dt, localTeam, cameraPos, isGhostMode = false) {
    if (!this.group) return;

    // Handle death fall animation before hiding corpse
    if (!this.alive) {
      if (this.deathTimer > 0) {
        this.deathTimer -= dt;
        this.deathFall = Math.min(1, this.deathFall + dt * 4.5);
        if (this.parts.rig) {
          this.parts.rig.rotation.x = -this.deathFall * (Math.PI / 2 - 0.1);
          this.parts.rig.position.y = -this.deathFall * 0.12;
        }
        this.group.visible = true;
      } else {
        this.group.visible = false;
      }
      return;
    }

    if (!this.isBot && !this.isLocal) {
      this.pos.lerp(this.targetPos, Math.min(1, dt * 14));
      let dYaw = this.targetYaw - this.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      this.yaw += dYaw * Math.min(1, dt * 14);
    }

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    // Realistic running leg + knee bend + subtle torso lean
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (speed > 0.4) {
      this.animPhase += dt * (speed * 1.55);
      const swing = Math.sin(this.animPhase) * 0.65;
      this.parts.leftLeg.hip.rotation.x = swing;
      this.parts.rightLeg.hip.rotation.x = -swing;
      this.parts.leftLeg.kneeGroup.rotation.x = Math.max(0, -swing * 0.85);
      this.parts.rightLeg.kneeGroup.rotation.x = Math.max(0, swing * 0.85);
      this.parts.torsoGroup.position.y = 1.24 + Math.abs(Math.cos(this.animPhase)) * 0.045;
      this.parts.torsoGroup.rotation.x = 0.08;
    } else {
      this.parts.leftLeg.hip.rotation.x *= 0.82;
      this.parts.rightLeg.hip.rotation.x *= 0.82;
      this.parts.leftLeg.kneeGroup.rotation.x *= 0.82;
      this.parts.rightLeg.kneeGroup.rotation.x *= 0.82;
      this.parts.torsoGroup.rotation.x *= 0.85;
    }

    // Muzzle flash decay
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        if (this.parts.muzzleFlash) this.parts.muzzleFlash.visible = false;
        if (this.parts.muzzleLight) this.parts.muzzleLight.intensity = 0;
      }
    }

    // Hit flash
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.parts.vestMat.emissive.setHex(0xef4444);
      this.parts.vestMat.emissiveIntensity = 0.75;
    } else {
      this.parts.vestMat.emissive.setHex(0x000000);
      this.parts.vestMat.emissiveIntensity = 0;
    }

    if (this.parts.tagSprite && cameraPos) {
      const dist = this.pos.distanceTo(cameraPos);
      const isAlly = this.team === localTeam;
      if (isGhostMode && this.team === 'BL' && !isAlly) {
        // Ghost Mode: nearly invisible when standing still, shimmering phantom when moving!
        const alpha = speed > 0.35 ? 0.26 : 0.05;
        this.setStealthOpacity(alpha);
      } else {
        this.parts.tagSprite.visible = isAlly || dist < 36;
      }
    }
  }

  dispose() {
    if (this.group && this.scene) {
      this.scene.remove(this.group);
    }
  }
}

// ============================================================
// Tactical Bot AI Controller (unchanged robust navigation + muzzle flash)
// ============================================================
export function updateBotAI(bot, dt, engine) {
  if (!bot.alive) return;

  const isMutant = bot.team === 'MUTANT';
  const moveSpeed = isMutant ? 7.6 : bot.team === 'HERO' ? 6.4 : 4.8;

  let bestEnemy = null;
  let bestVisible = false;
  let bestDist = Infinity;

  const allTargets = [engine.localPlayer, ...engine.entities.values()];
  for (const t of allTargets) {
    if (!t || t.id === bot.id || !t.alive) continue;
    if (!engine.areEnemies(bot.team, t.team)) continue;

    const dist = bot.pos.distanceTo(t.pos);
    const hasLOS = engine.hasLineOfSight(
      new THREE.Vector3(bot.pos.x, bot.pos.y + 1.5, bot.pos.z),
      new THREE.Vector3(t.pos.x, t.pos.y + 1.4, t.pos.z)
    );

    if (hasLOS && (!bestVisible || dist < bestDist)) {
      bestEnemy = t;
      bestVisible = true;
      bestDist = dist;
    } else if (!bestVisible && dist < bestDist) {
      bestEnemy = t;
      bestDist = dist;
    }
  }

  bot.aiFireCooldown = Math.max(0, bot.aiFireCooldown - dt);
  bot.aiStrafeTimer -= dt;
  if (bot.aiStrafeTimer <= 0) {
    bot.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
    bot.aiStrafeTimer = 0.8 + Math.random() * 1.4;
  }

  const desiredMove = new THREE.Vector3();

  if (bestEnemy && bestVisible) {
    const dx = bestEnemy.pos.x - bot.pos.x;
    const dz = bestEnemy.pos.z - bot.pos.z;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - bot.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bot.yaw += diff * Math.min(1, dt * 8.5);

    if (isMutant) {
      const toEnemy = new THREE.Vector3(dx, 0, dz).normalize();
      const perp = new THREE.Vector3(-toEnemy.z, 0, toEnemy.x);
      desiredMove.add(toEnemy).addScaledVector(perp, bot.aiStrafeDir * 0.28).normalize();

      if (bestDist < 3.0 && bot.aiFireCooldown <= 0) {
        bot.aiFireCooldown = 0.65;
        engine.applyDamage({
          attacker: bot,
          victim: bestEnemy,
          damage: 90,
          isHeadshot: false,
          weaponId: 'mutant_claws',
          hitPoint: new THREE.Vector3(bestEnemy.pos.x, bestEnemy.pos.y + 1.2, bestEnemy.pos.z)
        });
      }
    } else {
      const toEnemy = new THREE.Vector3(dx, 0, dz).normalize();
      const perp = new THREE.Vector3(-toEnemy.z, 0, toEnemy.x);
      desiredMove.addScaledVector(perp, bot.aiStrafeDir * 0.85);
      if (bestDist > 22) desiredMove.addScaledVector(toEnemy, 0.55);
      else if (bestDist < 8) desiredMove.addScaledVector(toEnemy, -0.45);
      if (desiredMove.lengthSq() > 0.01) desiredMove.normalize();

      if (bot.aiFireCooldown <= 0 && Math.abs(diff) < 0.45) {
        const w = WEAPONS[bot.weaponId] || WEAPONS.m4a1;
        const rpm = w.type === 'sniper' ? 42 : 260;
        bot.aiFireCooldown = (60 / rpm) * (0.85 + Math.random() * 0.55);
        bot.triggerWorldMuzzleFlash();
        engine.fireBotWeapon(bot, bestEnemy);
      }
    }
  } else {
    if (!bot.aiWaypoint || bot.pos.distanceTo(bot.aiWaypoint) < 2.8) {
      if (engine.mode === 'c4' && engine.c4State.planted && bot.team === 'GR') {
        bot.aiWaypoint = engine.c4State.pos.clone();
      } else if (engine.mode === 'c4' && !engine.c4State.planted && bot.team === 'BL' && Math.random() < 0.65) {
        const site = engine.mapData.bombsites[Math.floor(Math.random() * engine.mapData.bombsites.length)];
        bot.aiWaypoint = site.pos.clone();
      } else if (isMutant && bestEnemy) {
        bot.aiWaypoint = bestEnemy.pos.clone();
      } else {
        const wps = engine.mapData.waypoints;
        bot.aiWaypoint = wps[Math.floor(Math.random() * wps.length)].clone();
      }
    }

    const dx = bot.aiWaypoint.x - bot.pos.x;
    const dz = bot.aiWaypoint.z - bot.pos.z;
    if (Math.hypot(dx, dz) > 0.5) {
      desiredMove.set(dx, 0, dz).normalize();
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - bot.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      bot.yaw += diff * Math.min(1, dt * 6);
    }

    if (engine.mode === 'c4') {
      if (bot.team === 'BL' && !engine.c4State.planted) {
        for (const site of engine.mapData.bombsites) {
          if (bot.pos.distanceTo(site.pos) < site.radius - 1 && Math.random() < dt * 0.4) {
            engine.plantC4(bot, site);
            break;
          }
        }
      } else if (bot.team === 'GR' && engine.c4State.planted && engine.c4State.pos) {
        if (bot.pos.distanceTo(engine.c4State.pos) < 3.6 && Math.random() < dt * 0.25) {
          engine.defuseC4(bot);
        }
      }
    }
  }

  const oldX = bot.pos.x;
  const oldZ = bot.pos.z;
  bot.vel.x = desiredMove.x * moveSpeed;
  bot.vel.z = desiredMove.z * moveSpeed;
  engine.moveWithCollision(bot, dt);

  if (Math.hypot(bot.pos.x - oldX, bot.pos.z - oldZ) < 0.015 && desiredMove.lengthSq() > 0.2) {
    const wps = engine.mapData.waypoints;
    bot.aiWaypoint = wps[Math.floor(Math.random() * wps.length)].clone();
    bot.aiStrafeDir *= -1;
  }
}
