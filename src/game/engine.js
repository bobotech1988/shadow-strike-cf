// ============================================================
// Core 3D FPS Game Engine — Three.js + Physics + 3 Modes
// TDM 5v5, C4 Search & Destroy, Bio-Ghost Mutation (Zombie)
// ============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  GAME_MODES,
  WEAPONS,
  BOT_NAMES,
  KILL_STREAK_LABELS
} from './constants.js';
import { buildMap } from './maps.js';
import { createRealisticEnvMap } from './textures.js';
import { ViewModelManager, VFXManager } from './weapons.js';
import { Combatant, updateBotAI } from './entities.js';
import { InputController } from './controls.js';
import { sound } from './audio.js';
import { progression } from './progression.js';

const PLAYER_RADIUS = 0.44;
const PLAYER_HEIGHT = 1.72;
const EYE_STAND = 1.56;
const EYE_CROUCH = 1.06;
const GRAVITY = 24.5;
const JUMP_SPEED = 8.9;

export class GameEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;

    // Renderer (capped DPR at 1.5 for locked silky-smooth 60+ FPS during heavy sprays!)
    const initSize = this._getViewportSize();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(initSize.width, initSize.height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    // Scene & Camera + Realistic PMREM Environment Reflection Map!
    this.scene = new THREE.Scene();
    this.scene.environment = createRealisticEnvMap(this.renderer);
    this.camera = new THREE.PerspectiveCamera(75, initSize.width / initSize.height, 0.08, 320);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Cinematic COD / Battlefield HDR Bloom Post-Processing Pipeline!
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(initSize.width, initSize.height),
      0.38, // cinematic HDR bloom intensity
      0.45, // soft bloom spread
      0.86  // high threshold so only muzzle flashes, tracers, optics, embers & explosions glow!
    );
    this.composer.addPass(this.bloomPass);

    this.viewModel = new ViewModelManager(this.camera);
    this.vfx = new VFXManager(this.scene);
    this.raycaster = new THREE.Raycaster();

    this.input = new InputController(this.renderer.domElement, {
      onReload: () => this.startReload(),
      onSlot: (s) => this.switchSlot(s),
      onQuickSwitch: () => this.quickSwitch(),
      onQuickGrenade: () => this.switchSlot(4),
      onMorph: () => this.toggleWeaponMorph(),
      onElixir: () => this.useAwakeningElixir(),
      onUav: () => this.activateUav(),
      onAirstrike: () => this.activateAirstrike(),
      onWheelSlot: (dir) => this.cycleSlot(dir),
      onPointerLockChange: (locked) => {
        if (this.cb.onPointerLockChange) this.cb.onPointerLockChange(locked);
      },
      onScoreboard: (show) => {
        if (this.cb.onScoreboard) this.cb.onScoreboard(show);
      },
      onOpenChat: () => {
        if (this.cb.onOpenChat) this.cb.onOpenChat();
      },
      shouldHoldAds: () => {
        const w = this.getActiveWeapon();
        return !w || !w.scopeOverlay;
      }
    });

    // State
    this.running = false;
    this.paused = false;
    this.matchEnded = false;
    this.mode = 'tdm';
    this.mapId = 'crossroad';
    this.mapData = null;
    this.network = null;

    this.entities = new Map(); // id -> Combatant (bots + remote players)
    this.localPlayer = null;
    this.localTeam = 'GR';

    // Weapon state per slot
    this.slots = {};
    this.activeSlot = 1;
    this.lastSlot = 2;
    this.fireTimer = 0;
    this.reloadTimer = 0;
    this.reloading = false;
    this.fireReleased = true;
    this.eyeHeight = EYE_STAND;
    this.damageFlash = 0;
    this.hitMarkerTimer = 0;
    this.hitMarkerHead = false;
    this.camRecoilPitch = 0;
    this.camRecoilYaw = 0;
    this.targetRecoilPitch = 0;
    this.targetRecoilYaw = 0;
    this.camShake = 0;
    this.camRoll = 0;
    this.smoothYaw = 0;
    this.smoothPitch = 0;
    this.aimingEnemy = null;
    this.useBloom = false; // Default locked 60FPS direct render; toggleable to High (Bloom) in Settings!
    this.slideTimer = 0;
    this.slideDir = new THREE.Vector3();
    this.timeSinceHit = 10;
    this.damageDirAngle = 0;
    this.damageDirTimer = 0;
    this.uavReady = false;
    this.uavActiveTimer = 0;
    this.airstrikeReady = false;
    this.crosshairSpread = 0;

    // Match Scores & Timers
    this.scoreGR = 0;
    this.scoreBL = 0;
    this.roundNum = 1;
    this.timeLeft = 420;
    this.infectionTimer = 0;
    this.infectionStarted = false;
    this.heroSpawned = false;
    this.netSyncAccum = 0;
    this.hudAccum = 0;
    this.matchStats = { shotsFired: 0, shotsHit: 0 };
    this.uavReady = false;
    this.uavActiveTimer = 0;
    this.airstrikeReady = false;
    this.slideTimer = 0;
    this.camShake = 0;
    this.phantomMorph = false;
    this.elixirCooldown = 0;
    this.supplyBoostTimer = 0;
    this.supplyCrates = [];
    this.supplySpawnTimer = 14;

    // C4 Bomb state
    this.c4State = {
      planted: false,
      siteId: null,
      pos: null,
      timer: 0,
      beepAccum: 0,
      mesh: null,
      light: null,
      actionProgress: 0,
      actionType: null // 'plant' | 'defuse'
    };

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._lastTime = performance.now();
    this._rafId = null;
  }

  _getViewportSize() {
    const cw = this.container?.clientWidth || 0;
    const ch = this.container?.clientHeight || 0;
    if (cw > 0 && ch > 0) return { width: cw, height: ch };
    const ww = window.innerWidth || 1280;
    const wh = window.innerHeight || 720;
    const forceLandscape = document.documentElement.classList.contains('force-landscape');
    return forceLandscape && wh > ww ? { width: wh, height: ww } : { width: ww, height: wh };
  }

  resize() {
    const { width, height } = this._getViewportSize();
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) this.composer.setSize(width, height);
  }

  applyGraphicsQuality(level = 'high') {
    if (level === 'low') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
      this.renderer.shadowMap.enabled = false;
      this.useBloom = false;
    } else if (level === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.shadowMap.enabled = true;
      this.useBloom = false;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.useBloom = true;
    }
    this.resize();
  }

  startMatch({ mode = 'tdm', mapId = 'crossroad', team = 'GR', botsEnabled = true, network = null, remotePlayers = [] }) {
    this.stopMatch();

    this.mode = mode;
    this.mapId = mapId;
    this.localTeam = team;
    this.botsEnabled = botsEnabled !== false;
    this.network = network;
    this.matchEnded = false;
    this.paused = false;

    const cfg = GAME_MODES[mode] || GAME_MODES.tdm;
    this.scoreGR = 0;
    this.scoreBL = 0;
    this.roundNum = 1;
    this.timeLeft = cfg.durationSec || cfg.roundDurationSec || 120;
    this.matchStats = { shotsFired: 0, shotsHit: 0 };
    this.uavReady = false;
    this.uavActiveTimer = 0;
    this.airstrikeReady = false;
    this.slideTimer = 0;
    this.camShake = 0;
    this.phantomMorph = false;
    this.elixirCooldown = 0;
    this.supplyBoostTimer = 0;
    this.supplyCrates = [];
    this.supplySpawnTimer = 14;
    this.ghostBreathTimer = 0;

    // Apply player settings & graphics quality preset
    const s = progression.profile.settings;
    this.input.setSensitivity(s.sensitivity);
    this.input.setMobileMode(s.mobileControls);
    this.applyGraphicsQuality(s.graphics || 'high');
    sound.setVolume(s.volume);

    // Build 3D Map
    this.mapData = buildMap(this.scene, mapId);

    // Local Player
    const profile = progression.profile;
    const localId = network && network.clientId ? network.clientId : 'local_player';
    this.localPlayer = new Combatant({
      id: localId,
      name: profile.nickname,
      team: mode === 'zombie' ? 'GR' : team,
      isLocal: true,
      weaponId: profile.loadout.primary,
      scene: null
    });

    // Apply VVIP Character + Tactical Gear max armor
    const ch = progression.getCharacter();
    const extraArmor = (ch.armorBonus || 0) + (progression.hasGear('vvip_armor') ? 25 : 0);
    this.localPlayer.maxArmor = 100 + extraArmor;
    this.localPlayer.armor = this.localPlayer.maxArmor;

    this._initLocalLoadout();
    this.phantomMorph = false;
    this.viewModel.setPhantomMorph(false);
    this.viewModel.setTeam(this.localPlayer.team);
    this._spawnEntity(this.localPlayer);

    // Spawn remote players if connected online
    for (const rp of remotePlayers) {
      if (rp.id !== localId) {
        this.addRemotePlayer(rp);
      }
    }

    // Backfill with smart AI bots unless user created a Solo 1v1 / No-Bot PvP room!
    if (this.botsEnabled) {
      this._backfillBots();
    }

    if (mode === 'zombie') {
      this._setupZombieRound();
    } else if (mode === 'c4' || mode === 'ghost') {
      this._setupC4Round();
    }

    this.running = true;
    this.input.enabled = true;
    this._lastTime = performance.now();
    this._loop();

    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: cfg.name,
        sub: `${this.mapData.meta.name} — CHÚC CHIẾN THẮNG!`,
        color: cfg.color
      });
    }
  }

  stopMatch() {
    this.running = false;
    this.input.enabled = false;
    this.input.exitPointerLock();
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.vfx.clear();
    this._clearC4Mesh();
    this._clearSupplyCrates();
    for (const ent of this.entities.values()) {
      ent.dispose();
    }
    this.entities.clear();
    if (this.mapData && this.mapData.group) {
      this.scene.remove(this.mapData.group);
      this.mapData = null;
    }
  }

  _initLocalLoadout(overridePrimary = null, isMutant = false, isHero = false) {
    const lo = progression.profile.loadout;
    if (isMutant) {
      this.slots = { 3: this._makeSlotState('mutant_claws') };
      this.activeSlot = 3;
      this.viewModel.buildWeapon('mutant_claws');
      return;
    }
    if (this.mode === 'melee' || (this.mode === 'ghost' && this.localPlayer?.team === 'BL')) {
      this.slots = { 3: this._makeSlotState(lo.melee) };
      this.activeSlot = 3;
      this.lastSlot = 3;
      this.reloading = false;
      this.viewModel.buildWeapon(this.slots[3].id);
      return;
    }
    if (this.mode === 'sniper') {
      const sniperId = WEAPONS[lo.primary]?.type === 'sniper' ? lo.primary : 'awm';
      this.slots = {
        1: this._makeSlotState(sniperId),
        3: this._makeSlotState(lo.melee)
      };
      this.activeSlot = 1;
      this.lastSlot = 3;
      this.reloading = false;
      this.viewModel.buildWeapon(this.slots[1].id);
      return;
    }
    this.slots = {
      1: this._makeSlotState(overridePrimary || lo.primary),
      2: this._makeSlotState(lo.secondary),
      3: this._makeSlotState(isHero ? 'hero_dual_blades' : lo.melee),
      4: this._makeSlotState(lo.grenade)
    };
    this.activeSlot = isHero ? 3 : 1;
    this.lastSlot = isHero ? 1 : 2;
    this.reloading = false;
    this.reloadTimer = 0;
    this.viewModel.buildWeapon(this.slots[this.activeSlot].id);
  }

  _makeSlotState(weaponId) {
    const w = WEAPONS[weaponId] || WEAPONS.m4a1;
    return {
      id: w.id,
      ammo: w.magSize,
      reserve: w.reserve
    };
  }

  getActiveWeapon() {
    const slot = this.slots[this.activeSlot];
    return slot ? WEAPONS[slot.id] : null;
  }

  switchSlot(slotNum) {
    if (!this.localPlayer || !this.localPlayer.alive) return;
    if (!this.slots[slotNum] || slotNum === this.activeSlot) return;
    if (slotNum === 4 && this.slots[4].ammo <= 0) return;

    this.lastSlot = this.activeSlot;
    this.activeSlot = slotNum;
    this.reloading = false;
    this.reloadTimer = 0;
    this.input.ads = false;
    this.viewModel.setReloading(false, 0);
    this.viewModel.buildWeapon(this.slots[slotNum].id);
    this.localPlayer.weaponId = this.slots[slotNum].id;
    sound.playUIClick();
  }

  quickSwitch() {
    if (this.slots[this.lastSlot] && this.lastSlot !== this.activeSlot) {
      this.switchSlot(this.lastSlot);
    } else {
      this.switchSlot(this.activeSlot === 1 ? 2 : 1);
    }
  }

  cycleSlot(dir) {
    const keys = Object.keys(this.slots).map(Number).sort((a, b) => a - b);
    const idx = keys.indexOf(this.activeSlot);
    const next = keys[(idx + dir + keys.length) % keys.length];
    this.switchSlot(next);
  }

  startReload() {
    if (!this.localPlayer || !this.localPlayer.alive || this.reloading) return;
    const slot = this.slots[this.activeSlot];
    if (!slot) return;
    const w = WEAPONS[slot.id];
    if (!w || w.type === 'melee' || w.type === 'grenade') return;
    if (slot.ammo >= w.magSize || slot.reserve <= 0) return;

    this.reloading = true;
    const ch = progression.getCharacter();
    this.reloadTimer = w.reloadTime / (ch.reloadBonus || 1.0);
    this.input.ads = false;
    sound.playReload();
  }

  toggleWeaponMorph() {
    const w = this.getActiveWeapon();
    if (!w || !w.morphable || !this.localPlayer?.alive) return;
    this.phantomMorph = !this.phantomMorph;
    this.viewModel.setPhantomMorph(this.phantomMorph);
    sound.playGachaWin();
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: this.phantomMorph ? '⚡ DẠNG HOLOGRAM BĂNG XANH!' : '🔥 DẠNG HỎA NGỤC CƯỜNG HÓA!',
        sub: this.phantomMorph
          ? '+15% Tốc Độ Bắn & Giảm 35% Độ Giật!'
          : '+12% Sát Thương Xuyên Giáp!',
        color: this.phantomMorph ? '#38bdf8' : '#f97316'
      });
    }
  }

  useAwakeningElixir() {
    if (!this.localPlayer || !this.localPlayer.alive) return;
    if (!progression.hasGear('awakening_elixir')) return;
    if (this.elixirCooldown > 0) return;

    this.elixirCooldown = 20;
    this.localPlayer.hp = Math.min(this.localPlayer.maxHp, this.localPlayer.hp + 55);
    this.localPlayer.armor = Math.min(this.localPlayer.maxArmor, this.localPlayer.armor + 35);
    sound.playGachaWin();
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: '🧪 NƯỚC THỨC TỈNH KÍCH HOẠT!',
        sub: 'Hồi ngay +55 HP & +35 AC Giáp Chiến Đấu!',
        color: '#4ade80'
      });
    }
  }

  activateUav() {
    if (!this.uavReady || !this.localPlayer?.alive) return;
    this.uavReady = false;
    this.uavActiveTimer = 16;
    sound.playUavPing();
    sound.announce('UAV online! Recon active!');
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: '📡 UAV TRINH SÁT ĐÃ CẤT CÁNH!',
        sub: 'Quét toàn bộ vị trí địch trên Radar chiến thuật trong 16 giây!',
        color: '#38bdf8'
      });
    }
  }

  activateAirstrike() {
    if (!this.airstrikeReady || !this.localPlayer?.alive) return;
    this.airstrikeReady = false;
    sound.playJetFlyby();
    sound.announce('Precision airstrike inbound!');
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: '✈ KHÔNG KÍCH PHÁO BINH ĐANG ĐỔ BỘ!',
        sub: '6 quả tên lửa dội thẳng vào đội hình địch — HÃY CHÚ Ý RUNG CHẤN!',
        color: '#ef4444'
      });
    }
    // Rain 6 Battlefield-style artillery strikes onto enemy positions!
    const enemies = [...this.entities.values()].filter((e) => e.alive && this.areEnemies(this.localPlayer.team, e.team));
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        if (!this.running || this.matchEnded) return;
        const target = enemies[i % Math.max(1, enemies.length)];
        const pos = target && target.alive
          ? new THREE.Vector3(target.pos.x + (Math.random() - 0.5) * 4, 0.4, target.pos.z + (Math.random() - 0.5) * 4)
          : new THREE.Vector3((Math.random() - 0.5) * 32, 0.4, (Math.random() - 0.5) * 32);
        this.vfx.spawnExplosion(pos);
        this.camShake = Math.min(1.0, this.camShake + 0.55);
        this._handleExplosion(pos, this.localPlayer, 155, 11.5);
      }, 650 + i * 360);
    }
  }

  _spawnSupplyCrate() {
    if (!this.mapData || this.supplyCrates.length >= 2) return;
    const wps = this.mapData.waypoints;
    const wp = wps[Math.floor(Math.random() * wps.length)];
    const grp = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.75, metalness: 0.5 })
    );
    box.position.y = 0.4;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 11, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    beam.position.y = 5.5;
    grp.add(box, beam);
    grp.position.set(wp.x, 0, wp.z);
    this.scene.add(grp);
    this.supplyCrates.push({ grp, box, pos: new THREE.Vector3(wp.x, 0, wp.z) });
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: '📦 HÒM TIẾP TẾ ZOMBIE ĐÃ RƠI!',
        sub: 'Nhặt cột sáng xanh để nạp đầy đạn + Cường hóa +30% Sát Thương!',
        color: '#38bdf8'
      });
    }
  }

  _clearSupplyCrates() {
    for (const c of this.supplyCrates) this.scene.remove(c.grp);
    this.supplyCrates = [];
  }

  _backfillBots() {
    const targetPerTeam = 5;
    let grCount = this.localPlayer.team === 'GR' ? 1 : 0;
    let blCount = this.localPlayer.team === 'BL' ? 1 : 0;

    for (const ent of this.entities.values()) {
      if (ent.team === 'GR') grCount++;
      else if (ent.team === 'BL') blCount++;
    }

    const usedNames = new Set([this.localPlayer.name]);
    for (const e of this.entities.values()) usedNames.add(e.name);
    const pool = BOT_NAMES.filter((n) => !usedNames.has(n)).sort(() => Math.random() - 0.5);
    let nameIdx = 0;

    const botWeapons = this.mode === 'sniper'
      ? ['awm', 'awm_dragon', 'barrett_m82a1', 'm200_cheytac']
      : this.mode === 'melee'
        ? ['kukri', 'kukri_beast', 'bc_axe_beast', 'katana_gold']
        : ['m4a1', 'ak47', 'awm', 'm4a1_beast', 'ak47_inferno', 'thompson', 'qbz03_demonic'];

    const spawnBot = (team) => {
      const id = `bot_${team}_${Math.random().toString(36).slice(2, 7)}`;
      const name = pool[nameIdx++ % pool.length] || `Agent_${nameIdx}`;
      const isGhostBL = this.mode === 'ghost' && team === 'BL';
      const b = new Combatant({
        id,
        name,
        team: this.mode === 'zombie' ? 'GR' : team,
        isBot: true,
        weaponId: isGhostBL ? 'kukri_beast' : botWeapons[Math.floor(Math.random() * botWeapons.length)],
        scene: this.scene
      });
      b.baseTeam = team;
      this._spawnEntity(b);
      this.entities.set(id, b);
    };

    while (grCount < targetPerTeam) {
      spawnBot('GR');
      grCount++;
    }
    while (blCount < targetPerTeam) {
      spawnBot('BL');
      blCount++;
    }
  }

  addRemotePlayer(info) {
    if (this.entities.has(info.id) || (this.localPlayer && info.id === this.localPlayer.id)) return;
    // Replace a bot on the same team if we have bots
    for (const [eid, ent] of this.entities.entries()) {
      if (ent.isBot && ent.team === info.team) {
        ent.dispose();
        this.entities.delete(eid);
        break;
      }
    }
    const rp = new Combatant({
      id: info.id,
      name: info.name || 'OnlinePlayer',
      team: this.mode === 'zombie' ? (info.team === 'MUTANT' ? 'MUTANT' : 'GR') : (info.team || 'BL'),
      isBot: false,
      weaponId: info.weaponId || 'm4a1',
      scene: this.scene
    });
    if (info.pos) {
      rp.pos.set(info.pos.x, info.pos.y, info.pos.z);
      rp.targetPos.copy(rp.pos);
    } else {
      this._spawnEntity(rp);
    }
    this.entities.set(info.id, rp);
  }

  removeRemotePlayer(id) {
    const ent = this.entities.get(id);
    if (ent) {
      ent.dispose();
      this.entities.delete(id);
    }
  }

  handleRemoteState(msg) {
    const ent = this.entities.get(msg.id);
    if (!ent || ent.isBot) return;
    ent.targetPos.set(msg.x, msg.y, msg.z);
    ent.targetYaw = msg.yaw;
    ent.hp = msg.hp ?? ent.hp;
    ent.setAlive(msg.alive !== false);
    if (msg.team && msg.team !== ent.team) {
      ent.setTeam(msg.team, msg.maxHp || 100);
    }
    ent.updateNameplate(this.localPlayer.team);
  }

  handleRemoteFire(msg) {
    const ent = this.entities.get(msg.id);
    if (!ent) return;
    const from = new THREE.Vector3(msg.fx, msg.fy, msg.fz);
    const to = new THREE.Vector3(msg.tx, msg.ty, msg.tz);
    this.vfx.spawnTracer(from, to, 0xf97316);
    const dist = this.localPlayer ? this.localPlayer.pos.distanceTo(from) : 10;
    sound.playGunshot(msg.weaponId || 'm4a1', dist);
  }

  handleRemoteHit(msg) {
    if (!this.localPlayer || msg.victimId !== this.localPlayer.id) return;
    const attacker = this.entities.get(msg.attackerId) || { id: msg.attackerId, name: msg.attackerName || 'Địch', team: msg.attackerTeam || 'BL' };
    this.applyDamage({
      attacker,
      victim: this.localPlayer,
      damage: msg.damage,
      isHeadshot: msg.isHeadshot,
      weaponId: msg.weaponId,
      fromNetwork: true
    });
  }

  _spawnEntity(ent) {
    const spawns = ent.team === 'BL' || ent.baseTeam === 'BL' ? this.mapData.spawnsBL : this.mapData.spawnsGR;
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    ent.pos.set(sp.x + (Math.random() - 0.5) * 2.2, 0.05, sp.z + (Math.random() - 0.5) * 2.2);
    ent.vel.set(0, 0, 0);
    ent.yaw = ent.pos.z < 0 ? Math.PI : 0;
    ent.pitch = 0;
    ent.hp = ent.maxHp;
    ent.armor = ent.team === 'MUTANT' ? 0 : ent.maxArmor;
    ent.setAlive(true);
    if (ent.isLocal) {
      this.eyeHeight = EYE_STAND;
      this.camRecoilPitch = 0;
      this.camRecoilYaw = 0;
      this.targetRecoilPitch = 0;
      this.targetRecoilYaw = 0;
      this.smoothYaw = ent.yaw;
      this.smoothPitch = ent.pitch;
    } else {
      ent.updateNameplate(this.localPlayer ? this.localPlayer.team : 'GR');
    }
  }

  // ============================================================
  // Mode Setup: Bio-Ghost Mutation & C4 Bomb Defusal
  // ============================================================
  _setupZombieRound() {
    const cfg = GAME_MODES.zombie;
    this.timeLeft = cfg.roundDurationSec;
    this.infectionTimer = cfg.infectionDelaySec;
    this.infectionStarted = false;
    this.heroSpawned = false;

    // Everyone starts as Survivor (GR) with full ammo!
    const all = [this.localPlayer, ...this.entities.values()];
    all.forEach((e) => {
      e.setTeam('GR', 120);
      this._spawnEntity(e);
    });
    this._initLocalLoadout();
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: `HIỆP ${this.roundNum}: BÓNG MA ĐỘT BIẾN`,
        sub: `Chạy tìm vị trí phòng thủ! Virus bùng phát sau ${cfg.infectionDelaySec}s...`,
        color: '#a855f7'
      });
    }
  }

  _triggerMutation() {
    this.infectionStarted = true;
    const bots = [...this.entities.values()].filter((e) => e.alive);
    // Pick 2 initial Mother Mutants from bots (so player gets thrilling defense right away, or 15% chance player becomes Mutant Lord!)
    const shuffled = bots.sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, 2);
    chosen.forEach((m) => {
      m.setTeam('MUTANT', 2200);
      m.weaponId = 'mutant_claws';
      m.updateNameplate(this.localPlayer.team);
    });
    sound.playMutantRoar();
    sound.announce('Biohazard detected! Mutants unleashed!');
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: 'HUYẾT MA XUẤT HIỆN!',
        sub: `${chosen.map((c) => c.name).join(' & ')} đã bị đột biến! Tiêu diệt hoặc sống sót!`,
        color: '#e879f9'
      });
    }
  }

  _checkZombieHero() {
    if (this.mode !== 'zombie' || !this.infectionStarted) return;
    const all = [this.localPlayer, ...this.entities.values()].filter((e) => e.alive);
    const survivors = all.filter((e) => e.team === 'GR' || e.team === 'HERO');
    const mutants = all.filter((e) => e.team === 'MUTANT');

    if (survivors.length === 0) {
      this._endRound('BL', 'HUYẾT MA XÂM CHIẾM TOÀN BỘ!');
      return;
    }
    if (mutants.length === 0) {
      this._endRound('GR', 'TOÀN BỘ HUYẾT MA ĐÃ BỊ TIÊU DIỆT!');
      return;
    }

    // Last 1-2 survivors ascend to HERO (Chiến Binh Thép)!
    if (!this.heroSpawned && survivors.length <= 2) {
      this.heroSpawned = true;
      survivors.forEach((s) => {
        s.setTeam('HERO', 950);
        if (s.isLocal) {
          this._initLocalLoadout('hero_railgun', false, true);
        } else {
          s.weaponId = 'hero_railgun';
          s.updateNameplate(this.localPlayer.team);
        }
      });
      sound.playGachaWin();
      sound.announce('Supreme Hero has arrived!');
      if (this.cb.onBanner) {
        this.cb.onBanner({
          title: 'CHIẾN BINH TỐI THƯỢNG (HERO) THỨC TỈNH!',
          sub: 'Kích hoạt SONG KIẾM QUANG NĂNG [3] & HYPER-RAILGUN [1] — 950 HP!',
          color: '#facc15'
        });
      }
    }
  }

  _setupC4Round() {
    const cfg = GAME_MODES.c4;
    this.timeLeft = cfg.roundDurationSec;
    this._clearC4Mesh();
    this.c4State = {
      planted: false,
      siteId: null,
      pos: null,
      timer: 0,
      beepAccum: 0,
      mesh: null,
      light: null,
      actionProgress: 0,
      actionType: null
    };

    const all = [this.localPlayer, ...this.entities.values()];
    all.forEach((e) => {
      e.setTeam(e.baseTeam || e.team, 100);
      this._spawnEntity(e);
    });
    this._initLocalLoadout();
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: this.mode === 'ghost' ? `HIỆP ${this.roundNum} — GHOST BÓNG MA` : `HIỆP ${this.roundNum} — ĐẶT BOM C4`,
        sub: this.mode === 'ghost'
          ? (this.localPlayer.team === 'BL' ? 'Đứng yên để TÀNG HÌNH 96% — Lẻn vào đặt C4 hoặc chém lén!' : 'Lắng nghe tiếng thở Bóng Ma & bảo vệ Site A/B!')
          : (this.localPlayer.team === 'BL' ? 'Tiến vào Site A/B và giữ [E] để đặt C4!' : 'Bảo vệ Site A/B và gỡ bom C4 nếu bị đặt!'),
        color: this.mode === 'ghost' ? '#22d3ee' : '#ef4444'
      });
    }
  }

  plantC4(planter, site) {
    if (this.c4State.planted) return;
    this.c4State.planted = true;
    this.c4State.siteId = site.id;
    this.c4State.pos = new THREE.Vector3(planter.pos.x, 0.16, planter.pos.z);
    this.c4State.timer = GAME_MODES.c4.c4FuseSec;
    this.c4State.beepAccum = 0;

    // 3D C4 Pack + pulsing red light
    const c4Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xef4444, emissiveIntensity: 1.5 })
    );
    c4Mesh.position.copy(this.c4State.pos);
    const light = new THREE.PointLight(0xef4444, 8, 12);
    light.position.set(this.c4State.pos.x, 0.8, this.c4State.pos.z);
    this.scene.add(c4Mesh, light);
    this.c4State.mesh = c4Mesh;
    this.c4State.light = light;

    sound.announce('The bomb has been planted!');
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: `BOM C4 ĐÃ ĐẶT TẠI SITE ${site.id}!`,
        sub: `${planter.name} đã kích hoạt C4 — Phát nổ sau ${GAME_MODES.c4.c4FuseSec}s!`,
        color: '#ef4444'
      });
    }
  }

  defuseC4(defuser) {
    if (!this.c4State.planted) return;
    this._clearC4Mesh();
    this.c4State.planted = false;
    sound.announce('Bomb has been defused!');
    this._endRound('GR', `${defuser.name} ĐÃ GỠ BOM THÀNH CÔNG!`);
  }

  _clearC4Mesh() {
    if (this.c4State.mesh) this.scene.remove(this.c4State.mesh);
    if (this.c4State.light) this.scene.remove(this.c4State.light);
    this.c4State.mesh = null;
    this.c4State.light = null;
  }

  _endRound(winnerTeam, reason) {
    if (this.matchEnded) return;
    if (winnerTeam === 'GR') this.scoreGR++;
    else this.scoreBL++;

    const cfg = GAME_MODES[this.mode];
    const target = cfg.targetRounds || 5;
    if (this.scoreGR >= target || this.scoreBL >= target) {
      this._finishMatch(this.scoreGR >= target ? 'GR' : 'BL', reason);
      return;
    }

    this.roundNum++;
    if (this.cb.onBanner) {
      this.cb.onBanner({
        title: winnerTeam === 'GR' ? 'GLOBAL RISK THẮNG HIỆP!' : 'BLACK LIST THẮNG HIỆP!',
        sub: reason,
        color: winnerTeam === 'GR' ? '#38bdf8' : '#f97316'
      });
    }

    setTimeout(() => {
      if (!this.running || this.matchEnded) return;
      if (this.mode === 'zombie') this._setupZombieRound();
      else if (this.mode === 'c4' || this.mode === 'ghost') this._setupC4Round();
    }, 3000);
  }

  _finishMatch(winnerTeam, reason = '') {
    if (this.matchEnded) return;
    this.matchEnded = true;
    this.input.enabled = false;
    this.input.exitPointerLock();

    const won = this.localPlayer.team === winnerTeam || (this.mode === 'zombie' && winnerTeam === 'GR' && (this.localPlayer.team === 'GR' || this.localPlayer.team === 'HERO'));
    const rewards = progression.recordMatch({
      kills: this.localPlayer.kills,
      deaths: this.localPlayer.deaths,
      headshots: this.localPlayer.headshots,
      won
    });

    sound.announce(won ? 'Victory!' : 'Mission failed!');

    if (this.cb.onMatchEnd) {
      this.cb.onMatchEnd({
        winnerTeam,
        won,
        reason,
        scoreGR: this.scoreGR,
        scoreBL: this.scoreBL,
        rewards,
        accuracy: this.matchStats.shotsFired > 0
          ? Math.round((this.matchStats.shotsHit / this.matchStats.shotsFired) * 100)
          : 0,
        scoreboard: this.getScoreboard()
      });
    }
  }

  areEnemies(teamA, teamB) {
    if (this.mode === 'zombie') {
      const aMut = teamA === 'MUTANT';
      const bMut = teamB === 'MUTANT';
      return aMut !== bMut;
    }
    return teamA !== teamB;
  }

  // ============================================================
  // Combat: Firing, Raycasting, Headshots & Bot Shooting
  // ============================================================
  _fireLocalWeapon(isMoving) {
    const slot = this.slots[this.activeSlot];
    if (!slot || this.reloading) return;
    const w = WEAPONS[slot.id];
    if (!w) return;

    if (w.type === 'grenade') {
      if (slot.ammo <= 0) return;
      slot.ammo--;
      this.fireTimer = 0.8;
      this.viewModel.triggerFire(w);
      sound.playGunshot('kukri');

      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const origin = this.camera.position.clone().addScaledVector(dir, 0.7);
      const vel = dir.multiplyScalar(17).add(new THREE.Vector3(0, 4.5, 0));
      const gKind = w.grenadeKind || 'he';
      this.vfx.spawnGrenade(origin, vel, this.localPlayer.id, this.localPlayer.team, (pos, ownerId, team, kind) => {
        if (kind === 'smoke') {
          sound.playReload();
        } else {
          this._handleExplosion(pos, this.localPlayer, w.damage, w.radius);
        }
      }, gKind);
      if (slot.ammo <= 0) {
        setTimeout(() => this.switchSlot(1), 400);
      }
      return;
    }

    if (w.type !== 'melee') {
      if (slot.ammo <= 0) {
        sound.playEmptyClick();
        this.startReload();
        return;
      }
      slot.ammo--;
    }

    const isMorphPhantom = Boolean(this.phantomMorph && w.morphable);
    const isMorphFire = Boolean(!this.phantomMorph && w.morphable);
    const rpmBoost = isMorphPhantom ? 1.15 : 1.0;
    this.fireTimer = 60 / (w.fireRate * rpmBoost);
    this.viewModel.triggerFire(w);
    sound.playGunshot(w.id, 0);

    // Smooth Spring-Damped Recoil ("Bắn đầm, giữ tâm cực êm chuẩn CrossFire!")
    if (w.recoilPitch) {
      const adsFactor = (this.input.ads ? 0.45 : 0.72) * (isMorphPhantom ? 0.62 : 1.0);
      const isHeavy = w.type === 'sniper' || w.type === 'shotgun';
      const pitchKick = w.recoilPitch * (isHeavy ? 0.55 : 0.36) * adsFactor;
      const yawKick = (Math.random() - 0.5) * w.recoilYaw * 0.42 * adsFactor;
      // Add gently to damped recoil offset (auto-recovers smoothly back to aim center!)
      this.targetRecoilPitch = Math.min(isHeavy ? 0.085 : 0.042, this.targetRecoilPitch + pitchKick);
      this.targetRecoilYaw = THREE.MathUtils.clamp(this.targetRecoilYaw + yawKick, -0.025, 0.025);
    }

    // Ultra-tight, responsive bullet spread so bullets go cleanly where your crosshair points!
    const pellets = w.pellets || 1;
    const spread = w.type === 'melee'
      ? 0
      : this.input.ads
        ? w.spreadAds * 0.45
        : isMoving
          ? w.spreadMove * 0.36
          : w.spreadBase * 0.35;

    const origin = this.camera.position.clone();
    this.raycaster.far = w.range || 150;

    // Collect enemy hit meshes
    const targets = [];
    for (const ent of this.entities.values()) {
      if (ent.alive && this.areEnemies(this.localPlayer.team, ent.team)) {
        targets.push(...ent.hitMeshes);
      }
    }

    const muzzlePos = origin.clone()
      .add(new THREE.Vector3(0.16, -0.1, -0.6).applyQuaternion(this.camera.quaternion));
    const tracerColor = w.skinStyle === 'beast' ? 0x38bdf8 : w.skinStyle === 'inferno' ? 0xf97316 : 0xfde047;

    let anyHit = false;
    let anyHead = false;
    let totalDamageShown = 0;

    for (let pi = 0; pi < pellets; pi++) {
      const dir = new THREE.Vector3(0, 0, -1);
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 2;
      dir.normalize().applyQuaternion(this.camera.quaternion);

      this.raycaster.set(origin, dir);
      const wallHits = this.raycaster.intersectObjects(this.mapData.shootables, false);
      const wallDist = wallHits.length > 0 ? wallHits[0].distance : this.raycaster.far;
      let entHits = this.raycaster.intersectObjects(targets, false);

      // Gentle bullet magnetism for near-miss shots so shooting feels crisp, smooth & rewarding!
      if (entHits.length === 0 && w.type !== 'melee' && pi === 0) {
        let bestMagEnt = null;
        let bestMagAng = this.input.mobileMode ? 0.055 : 0.032;
        for (const ent of this.entities.values()) {
          if (!ent.alive || !this.areEnemies(this.localPlayer.team, ent.team)) continue;
          const aimPt = new THREE.Vector3(ent.pos.x, ent.pos.y + 1.32, ent.pos.z);
          const toE = aimPt.clone().sub(origin);
          const d = toE.length();
          if (d > this.raycaster.far || d > wallDist) continue;
          const ang = dir.angleTo(toE.normalize());
          if (ang < bestMagAng) {
            bestMagAng = ang;
            bestMagEnt = { ent, point: aimPt, distance: d };
          }
        }
        if (bestMagEnt) {
          entHits = [{
            distance: bestMagEnt.distance,
            point: bestMagEnt.point,
            object: { userData: { entityId: bestMagEnt.ent.id, hitbox: bestMagAng < 0.012 ? 'head' : 'body' } }
          }];
        }
      }

      if (pi === 0) this.matchStats.shotsFired++;
      let endPoint = origin.clone().addScaledVector(dir, Math.min(wallDist, 85));

      if (entHits.length > 0 && entHits[0].distance < wallDist) {
        const hit = entHits[0];
        endPoint = hit.point.clone();
        const victim = this.entities.get(hit.object.userData.entityId);
        if (victim && victim.alive) {
          const isHead = hit.object.userData.hitbox === 'head';
          let dmgMult = isHead ? w.headMult : 1;
          if (isMorphFire) dmgMult *= 1.12;
          if (this.supplyBoostTimer > 0) dmgMult *= 1.3;
          if (victim.team === 'MUTANT' && progression.hasGear('red_dragon_doll')) dmgMult *= 1.2;
          const dmg = Math.round(w.damage * dmgMult);
          anyHit = true;
          if (isHead) anyHead = true;
          totalDamageShown += dmg;
          this.vfx.spawnImpact(hit.point, true, isHead);

          if (victim.team === 'MUTANT') {
            const kb = dir.clone().setY(0).normalize().multiplyScalar(w.type === 'shotgun' ? 0.55 : w.id === 'thompson' ? 1.4 : 0.9);
            victim.pos.add(kb);
          }

          this.applyDamage({
            attacker: this.localPlayer,
            victim,
            damage: dmg,
            isHeadshot: isHead,
            weaponId: w.id,
            hitPoint: hit.point
          });
        }
      } else if (wallHits.length > 0 && w.type !== 'melee') {
        const wh = wallHits[0];
        if (pi < 3) this.vfx.spawnImpact(wh.point, false, false);
        if (wh.face && pi < 4) {
          const n = wh.face.normal.clone().transformDirection(wh.object.matrixWorld).normalize();
          this.vfx.spawnBulletHole(wh.point, n);
        }
      }

      if (w.type !== 'melee' && pi < 4) {
        this.vfx.spawnTracer(muzzlePos, endPoint, tracerColor);
        if (pi === 0 && this.network && this.network.connected) {
          this.network.sendFire(muzzlePos, endPoint, w.id);
        }
      }
    }

    if (anyHit) {
      this.matchStats.shotsHit++;
      this.hitMarkerTimer = 0.16;
      this.hitMarkerHead = anyHead;
      sound.playHitmarker(anyHead);
      if (progression.hasGear('hit_effect_bam') && this.cb.onHitEffect) {
        this.cb.onHitEffect({ isHead: anyHead, damage: totalDamageShown });
      }
    }

    if (w.type !== 'melee') {
      this.vfx.spawnShellCasing(this.camera);
    }

    // Auto-reload if mag empty
    if (w.type !== 'melee' && slot.ammo <= 0 && slot.reserve > 0) {
      setTimeout(() => this.startReload(), 160);
    }
  }

  fireBotWeapon(bot, target) {
    const w = WEAPONS[bot.weaponId] || WEAPONS.m4a1;
    const from = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.42, bot.pos.z);
    const toTarget = new THREE.Vector3(target.pos.x, target.pos.y + 1.25, target.pos.z);
    const dist = from.distanceTo(toTarget);

    // Balanced bot accuracy (scary at close range, fair at long range)
    const inaccuracy = 0.045 + Math.min(0.09, dist * 0.0022);
    const dir = toTarget.clone().sub(from).normalize();
    dir.x += (Math.random() - 0.5) * inaccuracy * 2;
    dir.y += (Math.random() - 0.5) * inaccuracy * 2;
    dir.z += (Math.random() - 0.5) * inaccuracy * 2;
    dir.normalize();

    const endPos = from.clone().addScaledVector(dir, Math.min(dist + 4, 65));
    this.vfx.spawnTracer(from, endPos, bot.team === 'GR' ? 0x38bdf8 : 0xf97316);
    sound.playGunshot(w.id, this.localPlayer ? this.localPlayer.pos.distanceTo(from) : 20);

    // Simple angular hit check against target
    const idealDir = toTarget.clone().sub(from).normalize();
    const ang = dir.angleTo(idealDir);
    const hitCone = Math.atan2(0.55, Math.max(2, dist));
    if (ang < hitCone) {
      const isHead = Math.random() < 0.1;
      const dmg = Math.round(w.damage * (target.isLocal ? 0.32 : 0.72) * (isHead ? 1.65 : 1));
      this.applyDamage({
        attacker: bot,
        victim: target,
        damage: dmg,
        isHeadshot: isHead,
        weaponId: w.id,
        hitPoint: toTarget
      });
    }
  }

  _handleExplosion(pos, attacker, maxDamage, radius) {
    const distLocal = this.localPlayer ? this.localPlayer.pos.distanceTo(pos) : 20;
    sound.playExplosion(distLocal);

    const all = [this.localPlayer, ...this.entities.values()];
    for (const ent of all) {
      if (!ent || !ent.alive) continue;
      if (ent.id !== attacker.id && !this.areEnemies(attacker.team, ent.team)) continue;
      const d = ent.pos.distanceTo(pos);
      if (d < radius) {
        const dmg = Math.round(maxDamage * (1 - d / radius));
        this.applyDamage({
          attacker,
          victim: ent,
          damage: ent.id === attacker.id ? Math.round(dmg * 0.35) : dmg,
          isHeadshot: false,
          weaponId: 'grenade',
          hitPoint: ent.pos.clone()
        });
      }
    }
  }

  applyDamage({ attacker, victim, damage, isHeadshot, weaponId, hitPoint, fromNetwork = false }) {
    if (!victim || !victim.alive || this.matchEnded) return;

    // Network relay if hitting a real remote player
    if (!fromNetwork && !victim.isBot && !victim.isLocal && this.network && this.network.connected) {
      this.network.sendHit({
        victimId: victim.id,
        damage,
        isHeadshot,
        weaponId
      });
    }

    // In Zombie mode, Mutant claw attack immediately infects regular Survivors!
    if (this.mode === 'zombie' && attacker && attacker.team === 'MUTANT' && victim.team === 'GR') {
      victim.setTeam('MUTANT', 1600);
      victim.weaponId = 'mutant_claws';
      if (victim.isLocal) {
        this._initLocalLoadout(null, true);
        this.damageFlash = 1.0;
        if (this.cb.onBanner) {
          this.cb.onBanner({
            title: 'BẠN ĐÃ BỊ LÂY NHIỄM!',
            sub: 'Hóa thành HUYẾT MA (1600 HP) — Săn lùng các Chiến Binh còn lại!',
            color: '#e879f9'
          });
        }
      } else {
        victim.updateNameplate(this.localPlayer.team);
      }
      sound.playMutantRoar();
      if (this.cb.onKillFeed) {
        this.cb.onKillFeed({
          attacker: attacker.name,
          attackerTeam: attacker.team,
          victim: victim.name,
          victimTeam: 'GR',
          weapon: 'LÂY NHIỄM',
          isHeadshot: false
        });
      }
      this._checkZombieHero();
      return;
    }

    // CrossFire Kevlar Armor (AC) absorbs 35% of body damage (+30% HS reduction with VVIP Armor!)
    let effDmg = damage;
    if (isHeadshot && victim.isLocal && progression.hasGear('vvip_armor')) {
      effDmg = Math.round(effDmg * 0.7);
    }
    if (!isHeadshot && victim.armor > 0) {
      const absorbed = Math.min(victim.armor, Math.round(effDmg * 0.35));
      victim.armor -= absorbed;
      effDmg = Math.max(1, effDmg - Math.round(absorbed * 0.7));
    }
    victim.hp -= effDmg;
    victim.flashHit();

    if (victim.isLocal) {
      this.damageFlash = Math.min(1, this.damageFlash + 0.65);
      this.timeSinceHit = 0;
      this.camShake = Math.min(0.65, this.camShake + 0.22);
      if (attacker && attacker.pos) {
        const dx = attacker.pos.x - victim.pos.x;
        const dz = attacker.pos.z - victim.pos.z;
        const worldAng = Math.atan2(-dx, -dz);
        this.damageDirAngle = worldAng - victim.yaw;
        this.damageDirTimer = 1.1;
      }
    } else {
      victim.updateNameplate(this.localPlayer.team);
    }

    if (victim.hp <= 0) {
      this._handleKill(attacker, victim, isHeadshot, weaponId);
    }
  }

  _handleKill(attacker, victim, isHeadshot, weaponId) {
    victim.hp = 0;
    victim.setAlive(false);
    victim.deaths++;
    victim.streak = 0;

    if (attacker && attacker.id !== victim.id) {
      attacker.kills++;
      attacker.streak++;
      if (isHeadshot) attacker.headshots++;

      if (attacker.isLocal) {
        // COD Killstreaks: 3 Kills -> UAV Recon, 5 Kills -> Artillery Airstrike!
        if (attacker.streak === 3) {
          this.uavReady = true;
          sound.playUavPing();
        }
        if (attacker.streak === 5) {
          this.airstrikeReady = true;
          sound.playGachaWin();
        }

        const badgeIdx = Math.min(attacker.streak, KILL_STREAK_LABELS.length - 1);
        const badge = isHeadshot
          ? { text: 'HEADSHOT!', sub: attacker.streak >= 2 ? KILL_STREAK_LABELS[badgeIdx].text : 'XUYÊN SỌ HOÀN HẢO!', color: '#facc15' }
          : KILL_STREAK_LABELS[badgeIdx] || { text: 'KILL', sub: victim.name, color: '#38bdf8' };

        sound.playKillStreak(attacker.streak, isHeadshot);
        if (this.cb.onKillBadge) {
          this.cb.onKillBadge({ ...badge, isHeadshot, streak: attacker.streak });
        }
      }

      // TDM / Sniper / Melee Score
      if (this.mode === 'tdm' || this.mode === 'sniper' || this.mode === 'melee') {
        if (attacker.team === 'GR') this.scoreGR++;
        else if (attacker.team === 'BL') this.scoreBL++;

        const target = GAME_MODES[this.mode]?.targetKills || 40;
        if (this.scoreGR >= target || this.scoreBL >= target) {
          this._finishMatch(this.scoreGR >= target ? 'GR' : 'BL', 'ĐẠT ĐỦ SỐ MẠNG MỤC TIÊU!');
        }
      }
    }

    const wName = weaponId === 'grenade' ? 'HE-GRENADE' : (WEAPONS[weaponId]?.name || 'RIFLE');
    if (this.cb.onKillFeed) {
      this.cb.onKillFeed({
        attacker: attacker ? attacker.name : 'SYSTEM',
        attackerTeam: attacker ? attacker.team : 'GR',
        victim: victim.name,
        victimTeam: victim.team,
        weapon: wName,
        isHeadshot
      });
    }

    // Respawn / Round End logic
    if (this.mode === 'tdm' || this.mode === 'sniper' || this.mode === 'melee') {
      victim.respawnTimer = GAME_MODES[this.mode]?.respawnSec || 2.2;
    } else if (this.mode === 'c4' || this.mode === 'ghost') {
      // Check team wipe
      const all = [this.localPlayer, ...this.entities.values()];
      const grAlive = all.filter((e) => e.team === 'GR' && e.alive).length;
      const blAlive = all.filter((e) => e.team === 'BL' && e.alive).length;
      if (grAlive === 0) {
        this._endRound('BL', 'TOÀN BỘ GLOBAL RISK ĐÃ BỊ HẠ GỤC!');
      } else if (blAlive === 0 && !this.c4State.planted) {
        this._endRound('GR', 'TOÀN BỘ BLACK LIST ĐÃ BỊ TIÊU DIỆT!');
      }
    } else if (this.mode === 'zombie') {
      // Mutants killed by non-headshot respawn after 4s unless headshot-finished (classic CF rule!)
      if (victim.team === 'MUTANT' && !isHeadshot) {
        victim.respawnTimer = 4.0;
      }
      this._checkZombieHero();
    }
  }

  // ============================================================
  // Physics, Collision & Line-of-Sight
  // ============================================================
  moveWithCollision(ent, dt) {
    // Gravity
    ent.vel.y -= GRAVITY * dt;

    // Horizontal X
    ent.pos.x += ent.vel.x * dt;
    this._resolveHorizontal(ent, 'x');

    // Horizontal Z
    ent.pos.z += ent.vel.z * dt;
    this._resolveHorizontal(ent, 'z');

    // Vertical Y
    ent.pos.y += ent.vel.y * dt;
    ent.onGround = false;

    if (ent.pos.y <= 0) {
      ent.pos.y = 0;
      ent.vel.y = 0;
      ent.onGround = true;
    }

    for (const c of this.mapData.colliders) {
      if (
        ent.pos.x + PLAYER_RADIUS > c.minX &&
        ent.pos.x - PLAYER_RADIUS < c.maxX &&
        ent.pos.z + PLAYER_RADIUS > c.minZ &&
        ent.pos.z - PLAYER_RADIUS < c.maxZ
      ) {
        // Landing on top of a box/crate
        if (ent.vel.y <= 0 && ent.pos.y >= c.maxY - 0.45 && ent.pos.y <= c.maxY + 0.2) {
          ent.pos.y = c.maxY;
          ent.vel.y = 0;
          ent.onGround = true;
        }
      }
    }
  }

  _resolveHorizontal(ent, axis) {
    const footY = ent.pos.y;
    const headY = ent.pos.y + PLAYER_HEIGHT;

    for (const c of this.mapData.colliders) {
      if (headY <= c.minY + 0.05 || footY >= c.maxY - 0.05) continue;

      if (
        ent.pos.x + PLAYER_RADIUS > c.minX &&
        ent.pos.x - PLAYER_RADIUS < c.maxX &&
        ent.pos.z + PLAYER_RADIUS > c.minZ &&
        ent.pos.z - PLAYER_RADIUS < c.maxZ
      ) {
        // Auto-step up low crates (< 0.65m) smoothly!
        if (c.maxY - footY <= 0.65 && ent.onGround) {
          ent.pos.y = c.maxY;
          continue;
        }

        if (axis === 'x') {
          if (ent.vel.x > 0) ent.pos.x = c.minX - PLAYER_RADIUS;
          else if (ent.vel.x < 0) ent.pos.x = c.maxX + PLAYER_RADIUS;
          ent.vel.x = 0;
        } else {
          if (ent.vel.z > 0) ent.pos.z = c.minZ - PLAYER_RADIUS;
          else if (ent.vel.z < 0) ent.pos.z = c.maxZ + PLAYER_RADIUS;
          ent.vel.z = 0;
        }
      }
    }
  }

  hasLineOfSight(from, to) {
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 0.1) return true;
    this.raycaster.set(from, dir.normalize());
    this.raycaster.far = dist - 0.3;
    const hits = this.raycaster.intersectObjects(this.mapData.shootables, false);
    return hits.length === 0;
  }

  // ============================================================
  // Mobile Aim Assist & Auto-Fire Check
  // ============================================================
  _checkAimAndAssist(dt) {
    if (!this.localPlayer.alive) {
      this.aimingEnemy = null;
      return { autoFire: false, onTarget: false };
    }
    const settings = progression.profile.settings;
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const origin = this.camera.position.clone();
    this.raycaster.set(origin, camDir);
    this.raycaster.far = 120;

    const targets = [];
    for (const ent of this.entities.values()) {
      if (ent.alive && this.areEnemies(this.localPlayer.team, ent.team)) {
        targets.push(...ent.hitMeshes);
      }
    }

    const wallHits = this.raycaster.intersectObjects(this.mapData.shootables, false);
    const wallDist = wallHits.length ? wallHits[0].distance : 120;
    const entHits = this.raycaster.intersectObjects(targets, false);
    let onTarget = false;
    this.aimingEnemy = null;

    if (entHits.length && entHits[0].distance < wallDist) {
      const ent = this.entities.get(entHits[0].object.userData.entityId);
      if (ent && ent.alive) {
        onTarget = true;
        this.aimingEnemy = ent.name;
      }
    }

    // Smooth Sticky Aim Assist (stronger on Mobile, subtle assist when ADS on PC)
    if (settings.aimAssist && (this.input.mobileMode || this.input.ads)) {
      let bestEnt = null;
      let bestAng = this.input.mobileMode ? 0.145 : 0.055;
      for (const ent of this.entities.values()) {
        if (!ent.alive || !this.areEnemies(this.localPlayer.team, ent.team)) continue;
        const aimPt = new THREE.Vector3(ent.pos.x, ent.pos.y + 1.38, ent.pos.z);
        const toE = aimPt.clone().sub(origin);
        const ang = camDir.angleTo(toE.clone().normalize());
        if (ang < bestAng && this.hasLineOfSight(origin, aimPt)) {
          bestAng = ang;
          bestEnt = aimPt;
        }
      }
      if (bestEnt) {
        const dx = bestEnt.x - origin.x;
        const dy = bestEnt.y - origin.y;
        const dz = bestEnt.z - origin.z;
        const targetYaw = Math.atan2(-dx, -dz);
        const horiz = Math.hypot(dx, dz);
        const targetPitch = Math.atan2(dy, horiz);
        let dYaw = targetYaw - this.localPlayer.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const pull = this.input.mobileMode ? 10.5 : 4.5;
        this.localPlayer.yaw += dYaw * Math.min(1, dt * pull);
        this.localPlayer.pitch += (targetPitch - this.localPlayer.pitch) * Math.min(1, dt * pull);
      }
    }

    let autoFire = false;
    if (this.input.mobileMode && settings.autoFireMobile && onTarget) {
      const w = this.getActiveWeapon();
      if (w && w.type !== 'grenade' && (w.type !== 'melee' || entHits[0].distance < w.range + 0.5)) {
        autoFire = true;
      }
    }
    return { autoFire, onTarget };
  }

  // ============================================================
  // Main Frame Loop
  // ============================================================
  _loop() {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(() => this._loop());

    const now = performance.now();
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;

    if (!this.paused && !this.matchEnded) {
      this._update(dt);
    }

    if (this.composer && this.useBloom !== false) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _update(dt) {
    const inp = this.input.sample();
    const p = this.localPlayer;
    const w = this.getActiveWeapon();

    // Global match/round timer
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      if (this.mode === 'tdm' || this.mode === 'sniper' || this.mode === 'melee') {
        this._finishMatch(this.scoreGR >= this.scoreBL ? 'GR' : 'BL', 'HẾT GIỜ THI ĐẤU!');
      } else if (this.mode === 'zombie') {
        this._endRound('GR', 'CHIẾN BINH SỐNG SÓT THÀNH CÔNG!');
      } else if ((this.mode === 'c4' || this.mode === 'ghost') && !this.c4State.planted) {
        this._endRound('GR', 'HẾT GIỜ — BLACK LIST KHÔNG KỊP ĐẶT BOM!');
      }
    }

    // Zombie mutation countdown
    if (this.mode === 'zombie' && !this.infectionStarted) {
      this.infectionTimer -= dt;
      if (this.infectionTimer <= 0) {
        this._triggerMutation();
      }
    }

    // C4 planted countdown & beep
    if ((this.mode === 'c4' || this.mode === 'ghost') && this.c4State.planted) {
      this.c4State.timer -= dt;
      const beepInterval = this.c4State.timer < 8 ? 0.25 : this.c4State.timer < 15 ? 0.55 : 1.0;
      this.c4State.beepAccum += dt;
      if (this.c4State.beepAccum >= beepInterval) {
        this.c4State.beepAccum = 0;
        sound.playC4Beep(this.c4State.timer < 8);
        if (this.c4State.light) this.c4State.light.intensity = 14;
      } else if (this.c4State.light) {
        this.c4State.light.intensity = Math.max(1, this.c4State.light.intensity - dt * 28);
      }

      if (this.c4State.timer <= 0) {
        const pos = this.c4State.pos.clone();
        this._clearC4Mesh();
        this.c4State.planted = false;
        this.vfx.spawnExplosion(pos);
        sound.playExplosion(0);
        this._endRound('BL', 'BOM C4 ĐÃ PHÁT NỔ!');
      }
    }

    // Zombie Supreme Supply Crates & Cooldowns
    this.elixirCooldown = Math.max(0, this.elixirCooldown - dt);
    this.supplyBoostTimer = Math.max(0, this.supplyBoostTimer - dt);
    if (this.mode === 'zombie' && this.infectionStarted) {
      this.supplySpawnTimer -= dt;
      if (this.supplySpawnTimer <= 0) {
        this.supplySpawnTimer = 22;
        this._spawnSupplyCrate();
      }
      for (let i = this.supplyCrates.length - 1; i >= 0; i--) {
        const sc = this.supplyCrates[i];
        sc.box.rotation.y += dt * 1.8;
        if (p.alive && p.team !== 'MUTANT' && p.pos.distanceTo(sc.pos) < 2.2) {
          this.scene.remove(sc.grp);
          this.supplyCrates.splice(i, 1);
          this.supplyBoostTimer = 20;
          // Refill full ammo + bonus armor!
          Object.values(this.slots).forEach((s) => {
            const sw = WEAPONS[s.id];
            if (sw && sw.type !== 'melee') {
              s.ammo = sw.magSize;
              s.reserve = sw.reserve;
            }
          });
          p.armor = Math.min(p.maxArmor, p.armor + 50);
          sound.playGachaWin();
          if (this.cb.onBanner) {
            this.cb.onBanner({
              title: '⚡ ĐÃ NHẶT HÒM TIẾP TẾ!',
              sub: 'Đầy 100% Đạn +50 Giáp & +30% Sát Thương (20s)!',
              color: '#38bdf8'
            });
          }
        }
      }
    }

    // Floating battlefield ash & ember drift + Killstreak/Combat timers
    if (this.mapData && this.mapData.dustPoints) {
      this.mapData.dustPoints.rotation.y += dt * 0.025;
      this.mapData.dustPoints.position.y = Math.sin(performance.now() * 0.0007) * 0.45;
    }
    this.uavActiveTimer = Math.max(0, this.uavActiveTimer - dt);
    this.damageDirTimer = Math.max(0, this.damageDirTimer - dt);
    this.camShake = Math.max(0, this.camShake - dt * 2.6);
    this.timeSinceHit += dt;
    if (p.alive && p.hp < 30) {
      sound.playHeartbeat();
    }
    if (p.alive && this.timeSinceHit > 4.2 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + dt * 16);
    }

    if (this.mode === 'ghost' && p.alive && p.team === 'GR') {
      this.ghostBreathTimer = (this.ghostBreathTimer || 0) - dt;
      if (this.ghostBreathTimer <= 0) {
        this.ghostBreathTimer = 1.6;
        for (const ent of this.entities.values()) {
          if (ent.alive && ent.team === 'BL') {
            const dist = ent.pos.distanceTo(p.pos);
            if (dist < 14) {
              sound.playGhostBreath(dist);
              break;
            }
          }
        }
      }
    }

    // Update Local Player
    if (p.alive) {
      const ch = progression.getCharacter();
      // Target Friction: gently slow aim sensitivity by 28% when crosshair is on an enemy so you never overshoot!
      const friction = this.aimingEnemy ? 0.72 : 1.0;
      const adsSens = (this.input.ads && w && w.scopeOverlay ? 0.35 : this.input.ads ? 0.65 : 1.0) * friction;
      p.yaw -= inp.lookX * adsSens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - inp.lookY * adsSens, -Math.PI / 2 + 0.08, Math.PI / 2 - 0.08);
      this.viewModel.addLookSway(inp.lookX * 90, inp.lookY * 90);

      // Sub-frame butter-smooth camera interpolation (eliminates jerky touch/mouse stepping!)
      let dSmoothYaw = p.yaw - this.smoothYaw;
      while (dSmoothYaw > Math.PI) dSmoothYaw -= Math.PI * 2;
      while (dSmoothYaw < -Math.PI) dSmoothYaw += Math.PI * 2;
      const lookLerp = Math.min(1, dt * 32);
      this.smoothYaw += dSmoothYaw * lookLerp;
      this.smoothPitch = THREE.MathUtils.lerp(this.smoothPitch, p.pitch, lookLerp);

      // Spring-damped smooth recoil kick & auto-recovery back to aim center!
      this.camRecoilPitch = THREE.MathUtils.lerp(this.camRecoilPitch, this.targetRecoilPitch, Math.min(1, dt * 22));
      this.camRecoilYaw = THREE.MathUtils.lerp(this.camRecoilYaw, this.targetRecoilYaw, Math.min(1, dt * 22));
      this.targetRecoilPitch = THREE.MathUtils.lerp(this.targetRecoilPitch, 0, Math.min(1, dt * 12));
      this.targetRecoilYaw = THREE.MathUtils.lerp(this.targetRecoilYaw, 0, Math.min(1, dt * 12));

      // Movement vector relative to yaw
      const forward = new THREE.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
      const right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
      const moveDir = new THREE.Vector3()
        .addScaledVector(forward, inp.moveY)
        .addScaledVector(right, inp.moveX);

      const isMoving = moveDir.lengthSq() > 0.01;
      if (isMoving) moveDir.normalize();

      // COD Tactical Slide Trigger (Press C while Sprinting!)
      if (inp.slide && this.slideTimer <= 0 && p.onGround && isMoving) {
        this.slideTimer = 0.62;
        this.slideDir.copy(moveDir);
        sound.playSlide();
      }
      const isSliding = this.slideTimer > 0;
      if (isSliding) this.slideTimer = Math.max(0, this.slideTimer - dt);

      const isSprinting = inp.sprinting && isMoving && !isSliding && !inp.crouching;
      const baseSpeed = (p.team === 'MUTANT' ? 9.4 : p.team === 'HERO' ? 8.4 : 7.5) * (ch.speedBonus || 1.0);
      const wMult = w?.speedMult || 1.0;

      // Smooth COD / Apex Movement Acceleration & Friction (no more stiff instant velocity snapping!)
      const accelRate = p.onGround ? (isMoving ? 15 : 13) : 5.5;
      const blend = Math.min(1, dt * accelRate);
      if (isSliding) {
        const slideSpeed = baseSpeed * 1.48 * (0.55 + this.slideTimer);
        p.vel.x = THREE.MathUtils.lerp(p.vel.x, this.slideDir.x * slideSpeed, Math.min(1, dt * 18));
        p.vel.z = THREE.MathUtils.lerp(p.vel.z, this.slideDir.z * slideSpeed, Math.min(1, dt * 18));
      } else {
        const sprintMult = isSprinting ? 1.32 : 1.0;
        const speed = baseSpeed * wMult * sprintMult * (inp.crouching ? 0.58 : this.input.ads ? 0.76 : 1.0);
        p.vel.x = THREE.MathUtils.lerp(p.vel.x, moveDir.x * speed, blend);
        p.vel.z = THREE.MathUtils.lerp(p.vel.z, moveDir.z * speed, blend);
      }

      if (inp.jump && p.onGround) {
        const jBonus = ch.jumpBonus || 1.0;
        p.vel.y = (p.team === 'MUTANT' ? JUMP_SPEED * 1.18 : JUMP_SPEED) * jBonus;
        p.onGround = false;
        this.slideTimer = 0;
      }

      this.moveWithCollision(p, dt);

      if (isMoving && p.onGround && !isSliding) {
        sound.playFootstep(!inp.crouching);
      }

      // Dynamic Crosshair Spread feedback
      const targetSpread = isSliding ? 10 : isSprinting ? 14 : this.input.ads ? 0 : isMoving ? 6 : 1;
      this.crosshairSpread = THREE.MathUtils.lerp(this.crosshairSpread, targetSpread + this.targetRecoilPitch * 160, Math.min(1, dt * 15));

      // Camera positioning, subtle COD strafe roll, Tactical Slide roll, Explosion shake & Dynamic FOV!
      const targetEye = (inp.crouching || isSliding) ? EYE_CROUCH : EYE_STAND;
      this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEye, Math.min(1, dt * 15));
      const shakeX = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.14 : 0;
      const shakeY = this.camShake > 0.01 ? (Math.random() - 0.5) * this.camShake * 0.14 : 0;
      const targetRoll = isSliding ? 0.095 : (-inp.moveX * 0.018);
      this.camRoll = THREE.MathUtils.lerp(this.camRoll, targetRoll, Math.min(1, dt * 10));

      this.camera.position.set(p.pos.x + shakeX, p.pos.y + this.eyeHeight + shakeY, p.pos.z);
      this.camera.rotation.set(
        THREE.MathUtils.clamp(this.smoothPitch + this.camRecoilPitch + shakeY * 0.35, -Math.PI / 2 + 0.06, Math.PI / 2 - 0.06),
        this.smoothYaw + this.camRecoilYaw + shakeX * 0.35,
        this.camRoll
      );

      const baseFov = progression.profile.settings.fov || 75;
      const targetFov = this.input.ads && w ? (w.adsFov || 50) : isSliding ? baseFov + 9 : isSprinting ? baseFov + 6 : baseFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.2) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 14));
        this.camera.updateProjectionMatrix();
      }

      // Reload timer
      if (this.reloading && w) {
        this.reloadTimer -= dt;
        const prog = 1 - Math.max(0, this.reloadTimer / w.reloadTime);
        this.viewModel.setReloading(true, prog);
        if (this.reloadTimer <= 0) {
          const slot = this.slots[this.activeSlot];
          const need = w.magSize - slot.ammo;
          const take = Math.min(need, slot.reserve);
          slot.ammo += take;
          slot.reserve -= take;
          this.reloading = false;
          this.viewModel.setReloading(false, 0);
        }
      }

      // Fire cooldown, Red Crosshair target check & smooth Aim Assist
      this.fireTimer = Math.max(0, this.fireTimer - dt);
      const assist = this._checkAimAndAssist(dt);
      const wantsFire = inp.firing || assist.autoFire;
      if (!wantsFire) this.fireReleased = true;

      if (wantsFire && this.fireTimer <= 0 && w) {
        if (w.auto || this.fireReleased) {
          this.fireReleased = false;
          this._fireLocalWeapon(isMoving);
        }
      }

      // C4 Local Plant / Defuse interaction
      this._updateLocalC4Interaction(dt, inp.interacting);

      // Update 3D weapon viewmodel with COD Tactical Sprint & Slide poses!
      const isScoped = Boolean(this.input.ads && w && w.scopeOverlay);
      this.viewModel.update(dt, {
        moving: isMoving && p.onGround,
        speedRatio: Math.hypot(p.vel.x, p.vel.z) / 8,
        isAds: this.input.ads,
        isScoped,
        sprinting: isSprinting,
        sliding: isSliding,
        weapon: w
      });
    } else {
      // Dead / Respawn countdown
      if (p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          this._spawnEntity(p);
          this._initLocalLoadout(p.team === 'HERO' ? 'hero_railgun' : null, p.team === 'MUTANT');
        }
      }
      // Subtle death camera tilt
      this.camera.position.set(p.pos.x, p.pos.y + 0.65, p.pos.z);
      this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, 0.35, dt * 4);
    }

    if (p.alive && Math.abs(this.camera.rotation.z) > 0.001) {
      this.camera.rotation.z = 0;
    }

    const isGhostMode = this.mode === 'ghost';
    for (const ent of this.entities.values()) {
      if (!ent.alive) {
        ent.updateVisual(dt, p.team, this.camera.position, isGhostMode);
        if (ent.respawnTimer > 0) {
          ent.respawnTimer -= dt;
          if (ent.respawnTimer <= 0) {
            this._spawnEntity(ent);
          }
        }
        continue;
      }
      if (ent.isBot) {
        updateBotAI(ent, dt, this);
      }
      ent.updateVisual(dt, p.team, this.camera.position, isGhostMode);
    }

    // VFX & Grenades
    this.vfx.update(dt, this.mapData.colliders);

    // Damage & Hitmarker decay
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);

    // Online Network sync (15 Hz)
    if (this.network && this.network.connected) {
      this.netSyncAccum += dt;
      if (this.netSyncAccum >= 0.066) {
        this.netSyncAccum = 0;
        this.network.sendState({
          x: p.pos.x,
          y: p.pos.y,
          z: p.pos.z,
          yaw: p.yaw,
          hp: p.hp,
          maxHp: p.maxHp,
          alive: p.alive,
          team: p.team,
          weaponId: p.weaponId
        });
      }
    }

    // Emit HUD state (20 Hz)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.05 && this.cb.onHudUpdate) {
      this.hudAccum = 0;
      const slot = this.slots[this.activeSlot];
      this.cb.onHudUpdate({
        hp: Math.max(0, Math.ceil(p.hp)),
        maxHp: p.maxHp,
        armor: Math.max(0, Math.ceil(p.armor)),
        maxArmor: p.maxArmor,
        alive: p.alive,
        respawnTimer: Math.ceil(p.respawnTimer),
        team: p.team,
        streak: p.streak,
        mode: this.mode,
        scoreGR: this.scoreGR,
        scoreBL: this.scoreBL,
        timeLeft: Math.ceil(this.timeLeft),
        weapon: w,
        ammo: slot ? slot.ammo : 0,
        reserve: slot ? slot.reserve : 0,
        activeSlot: this.activeSlot,
        slots: this.slots,
        reloading: this.reloading,
        isScoped: Boolean(this.input.ads && w && w.scopeOverlay),
        isAds: Boolean(this.input.ads && w && w.type !== 'melee' && w.type !== 'grenade'),
        damageFlash: this.damageFlash,
        damageDirAngle: this.damageDirAngle,
        damageDirActive: this.damageDirTimer > 0,
        crosshairSpread: this.crosshairSpread,
        aimingEnemy: this.aimingEnemy,
        yaw: p.yaw,
        uavReady: this.uavReady,
        uavActive: this.uavActiveTimer > 0,
        airstrikeReady: this.airstrikeReady,
        hitMarker: this.hitMarkerTimer > 0,
        hitMarkerHead: this.hitMarkerHead,
        c4: {
          planted: this.c4State.planted,
          siteId: this.c4State.siteId,
          timer: Math.ceil(this.c4State.timer),
          canPlant: this._getPlantableSite() !== null,
          canDefuse: this._canDefuseC4(),
          actionProgress: this.c4State.actionProgress,
          actionType: this.c4State.actionType
        },
        infectionTimer: !this.infectionStarted && this.mode === 'zombie' ? Math.ceil(this.infectionTimer) : 0,
        morphable: Boolean(w?.morphable),
        phantomMorph: this.phantomMorph,
        hasElixir: progression.hasGear('awakening_elixir'),
        elixirCooldown: Math.ceil(this.elixirCooldown),
        supplyBoostTimer: Math.ceil(this.supplyBoostTimer),
        radar: this._getRadarData()
      });
    }
  }

  _getPlantableSite() {
    if ((this.mode !== 'c4' && this.mode !== 'ghost') || this.c4State.planted || this.localPlayer.team !== 'BL' || !this.localPlayer.alive) {
      return null;
    }
    for (const site of this.mapData.bombsites) {
      if (this.localPlayer.pos.distanceTo(site.pos) <= site.radius) return site;
    }
    return null;
  }

  _canDefuseC4() {
    if ((this.mode !== 'c4' && this.mode !== 'ghost') || !this.c4State.planted || !this.c4State.pos || this.localPlayer.team !== 'GR' || !this.localPlayer.alive) {
      return false;
    }
    return this.localPlayer.pos.distanceTo(this.c4State.pos) <= 3.8;
  }

  _updateLocalC4Interaction(dt, holding) {
    if (this.mode !== 'c4' && this.mode !== 'ghost') return;
    const plantSite = this._getPlantableSite();
    const canDefuse = this._canDefuseC4();

    if (holding && plantSite) {
      this.c4State.actionType = 'plant';
      this.c4State.actionProgress = Math.min(1, this.c4State.actionProgress + dt / GAME_MODES.c4.plantSec);
      if (this.c4State.actionProgress >= 1) {
        this.c4State.actionProgress = 0;
        this.c4State.actionType = null;
        this.plantC4(this.localPlayer, plantSite);
      }
    } else if (holding && canDefuse) {
      this.c4State.actionType = 'defuse';
      this.c4State.actionProgress = Math.min(1, this.c4State.actionProgress + dt / GAME_MODES.c4.defuseSec);
      if (this.c4State.actionProgress >= 1) {
        this.c4State.actionProgress = 0;
        this.c4State.actionType = null;
        this.defuseC4(this.localPlayer);
      }
    } else {
      this.c4State.actionProgress = 0;
      this.c4State.actionType = null;
    }
  }

  _getRadarData() {
    const p = this.localPlayer;
    const blips = [];
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      const isAlly = !this.areEnemies(p.team, ent.team);
      blips.push({
        dx: ent.pos.x - p.pos.x,
        dz: ent.pos.z - p.pos.z,
        isAlly,
        isMutant: ent.team === 'MUTANT'
      });
    }
    return {
      yaw: p.yaw,
      blips,
      c4: this.c4State.planted && this.c4State.pos
        ? { dx: this.c4State.pos.x - p.pos.x, dz: this.c4State.pos.z - p.pos.z }
        : null
    };
  }

  getScoreboard() {
    const all = [this.localPlayer, ...this.entities.values()].filter(Boolean);
    return all
      .map((e) => ({
        id: e.id,
        name: e.name,
        team: e.team,
        kills: e.kills,
        deaths: e.deaths,
        headshots: e.headshots,
        isLocal: e.isLocal,
        isBot: e.isBot,
        alive: e.alive
      }))
      .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
  }

  destroy() {
    this.stopMatch();
    this.input.destroy();
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
