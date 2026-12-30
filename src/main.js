// ============================================================
// SHADOW STRIKE: ĐỘT KÍCH ONLINE — Main Application & UI
// Lobby, Online Room Browser, VIP Armory, Gacha, Combat & Mobile HUD
// ============================================================
import './style.css';
import { GAME_MODES, MAPS, WEAPONS, FACTIONS, CHARACTERS, TACTICAL_GEAR, VVIP_SELECT_WEAPONS, WEAPON_CATEGORIES } from './game/constants.js';
import { GameEngine } from './game/engine.js';
import { NetworkClient } from './game/network.js';
import { progression } from './game/progression.js';
import { sound } from './game/audio.js';
import { renderWeaponSVG, renderCharacterSVG } from './game/art2d.js';
import { weaponPreview3D } from './game/preview3d.js';
import { cloud } from './game/cloud.js';

const app = document.getElementById('app');

const state = {
  screen: 'lobby', // 'lobby' | 'game'
  tab: 'play', // 'play' | 'shop' | 'armory' | 'gacha' | 'settings'
  armorySubTab: 'weapons', // 'weapons' | 'characters' | 'gear'
  weaponCategory: 'all',
  previewWeaponId: 'm4a1_transformer',
  previewPhantom: false,
  selectedMode: 'tdm',
  selectedMap: 'crossroad',
  selectedTeam: 'GR',
  botsEnabled: true,
  leaderboard: [],
  leaderboardLoaded: false,
  musicOn: false,
  onlineConnected: false,
  onlineCount: 1,
  ping: 0,
  rooms: [],
  lanUrls: [],
  activeRoom: null,
  gachaSpinning: false,
  lastGachaResult: null,
  tickerMsg: '[QuaHayZîny] vừa mở trúng [QBZ-03 Demonic Beast VVIP] từ Hòm Báu Vật QCMM!',
  chatLog: [],
  killFeed: []
};

let engine = null;
let network = null;
let bannerTimer = null;
let medalTimer = null;
let toastTimer = null;

// 3 Fixed HD Lobby Wallpapers (switchable 1-click right from Topbar!)
const WALLPAPERS = [
  { id: 'cf', label: 'CrossFire Squad', file: 'assets/lobby-bg-cf.jpg' },
  { id: 'tactical', label: 'Biệt Đội 4K', file: 'assets/lobby-bg.jpg' },
  { id: 'zombie', label: 'Zombie Tối Thượng', file: 'assets/lobby-bg-zombie.jpg' }
];

function applyLobbyWallpaper(wpId) {
  const found = WALLPAPERS.find((w) => w.id === wpId) || WALLPAPERS[0];
  const absUrl = new URL(found.file, document.baseURI).href + '?v=61';
  document.documentElement.style.setProperty('--lobby-bg', `url('${absUrl}')`);
  progression.updateSetting('wallpaper', found.id);
}

// ============================================================
// Automatic Mobile Landscape Engine (Works on iPhone Safari,
// Android Chrome, Zalo/Messenger WebView & Portrait-Locked Phones!)
// ============================================================
function isMobileDeviceViewport() {
  const vv = window.visualViewport;
  const vw = Math.round(vv ? vv.width : window.innerWidth);
  const vh = Math.round(vv ? vv.height : window.innerHeight);
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return isMobileUA || isCoarse || Math.min(vw, vh) <= 540;
}

function syncMobileOrientation() {
  const vv = window.visualViewport;
  const vw = Math.round(vv ? vv.width : window.innerWidth);
  const vh = Math.round(vv ? vv.height : window.innerHeight);
  const isMobile = isMobileDeviceViewport();
  const isPortrait = vh > vw;

  document.documentElement.classList.toggle('mobile-ui', isMobile);

  // Auto-switch to Landscape immediately on mobile whenever screen is portrait
  // (BOTH in Lobby AND while playing!). When OS rotates physically to landscape,
  // vw >= vh automatically disables CSS rotation for native landscape!
  const shouldForceLandscape = isMobile && isPortrait;
  document.documentElement.classList.toggle('force-landscape', shouldForceLandscape);

  if (shouldForceLandscape) {
    document.documentElement.style.setProperty('--stage-w', `${vh}px`);
    document.documentElement.style.setProperty('--stage-h', `${vw}px`);
  } else {
    document.documentElement.style.setProperty('--stage-w', `${vw}px`);
    document.documentElement.style.setProperty('--stage-h', `${vh}px`);
  }

  if (engine) {
    engine.resize();
    if (isMobile) {
      engine.input.isTouchDevice = true;
      if (progression.profile.settings.mobileControls === 'auto') {
        engine.input.setMobileMode('auto');
      }
    }
  }
}

syncMobileOrientation();
window.addEventListener('resize', syncMobileOrientation);
window.addEventListener('orientationchange', () => {
  syncMobileOrientation();
  setTimeout(syncMobileOrientation, 180);
});
window.visualViewport?.addEventListener('resize', syncMobileOrientation);

applyLobbyWallpaper(progression.profile.settings.wallpaper || 'cf');

// Build persistent DOM skeleton
app.innerHTML = `
  <div id="game-viewport"></div>
  <div id="lobby-bg-fixed" class="lobby-bg-fixed"></div>

  <div id="lobby-root" class="lobby-shell"></div>

  <div id="hud-root" class="hud-layer" style="display:none;">
    <div id="damage-vignette" class="damage-vignette"></div>
    <div id="scope-overlay" class="scope-overlay">
      <div class="scope-h"></div>
      <div class="scope-v"></div>
    </div>

    <div id="crosshair" class="crosshair">
      <div class="ch-line ch-top"></div>
      <div class="ch-line ch-bot"></div>
      <div class="ch-line ch-left"></div>
      <div class="ch-line ch-right"></div>
      <div class="ch-line ch-dot"></div>
    </div>
    <div id="hitmarker" class="hitmarker"></div>
    <div id="aim-target-tag" class="aim-target-tag"></div>
    <div id="dmg-arc" class="dmg-arc"></div>
    <div id="hit-comic" class="hit-comic">BAM!</div>

    <div id="cod-compass" class="cod-compass">
      <div class="cod-compass-tick"></div>
      <span id="compass-text">W • NW • N • NE • E</span>
    </div>

    <div class="killstreak-rail">
      <button id="btn-ks-uav" class="ks-btn">📡 [Z] UAV TRINH SÁT</button>
      <button id="btn-ks-air" class="ks-btn" style="border-color:#ef4444;color:#fca5a5;">✈ [X] KHÔNG KÍCH</button>
    </div>

    <div id="skill-bar" class="skill-bar">
      <button id="btn-skill-morph" class="skill-pill fire" style="display:none;">⚡ [F] BIẾN HÌNH</button>
      <button id="btn-skill-heal" class="skill-pill heal" style="display:none;">🧪 [H] HỒI MÁU</button>
    </div>

    <div class="radar-wrap">
      <canvas id="radar-canvas" width="128" height="128"></canvas>
    </div>

    <div class="hud-top">
      <span style="font-size:11px;font-weight:800;color:#38bdf8;">GR</span>
      <span id="hud-score-gr" class="score-gr">0</span>
      <span id="hud-timer" class="hud-timer">05:00</span>
      <span id="hud-score-bl" class="score-bl">0</span>
      <span style="font-size:11px;font-weight:800;color:#f59e0b;">BL</span>
      <button id="hud-room-btn" class="hud-room-pill" style="display:none;"></button>
    </div>

    <div id="killfeed" class="killfeed"></div>

    <div id="hud-banner" class="hud-banner">
      <h2 id="banner-title"></h2>
      <p id="banner-sub"></p>
    </div>

    <div id="kill-medal" class="kill-medal">
      <div id="km-main" class="km-main"></div>
      <div id="km-sub" class="km-sub"></div>
    </div>

    <div id="c4-prompt" class="c4-prompt">
      <div id="c4-prompt-text">GIỮ [E] ĐỂ ĐẶT BOM C4</div>
      <div class="c4-bar"><div id="c4-bar-fill" class="c4-bar-fill"></div></div>
    </div>

    <div class="chat-box">
      <div id="chat-log" class="chat-log"></div>
      <div id="chat-input-wrap" class="chat-input-wrap">
        <input id="chat-input" class="text-input" placeholder="Nhập tin nhắn (Enter)..." maxlength="100" />
      </div>
    </div>

    <div class="hud-bottom-left">
      <div id="hud-avatar" class="hud-avatar"></div>
      <div class="hud-vitals">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span id="hud-role-tag" style="font-size:11px;font-weight:800;color:#38bdf8;">GLOBAL RISK</span>
          <span id="hud-ace-badge" class="ace-badge">ACE ★</span>
        </div>
        <div class="vital-line">
          <span class="vital-label">HP</span>
          <div class="hp-bar"><div id="hud-hp-fill" class="hp-fill" style="width:100%;"></div></div>
          <span id="hud-hp" class="vital-val" style="color:#4ade80;">100</span>
        </div>
        <div class="vital-line">
          <span class="vital-label">AC</span>
          <div class="hp-bar"><div id="hud-ac-fill" class="ac-fill" style="width:100%;"></div></div>
          <span id="hud-ac" class="vital-val" style="color:#fde047;">100</span>
        </div>
      </div>
    </div>

    <div id="killmark-row" class="killmark-row"></div>

    <div class="hud-bottom-right">
      <div id="hud-weapon-name" style="font-size:12px;font-weight:800;color:#fbbf24;">M4A1-S Tactical</div>
      <div>
        <span id="hud-ammo" class="ammo-main">35</span>
        <span id="hud-reserve" class="ammo-res">/ 140</span>
      </div>
      <div id="slot-strip" class="slot-strip"></div>
    </div>
  </div>

  <!-- COD MOBILE / CROSSFIRE LEGENDS ERGONOMIC TOUCH CONTROLS -->
  <div id="mobile-hud" class="mobile-hud">
    <div id="touch-move-area" class="touch-move-area">
      <div id="touch-joy-ring" class="touch-joy-ring">
        <div class="joy-arrows"></div>
        <div id="touch-joy-knob" class="touch-joy-knob"></div>
      </div>
    </div>
    <div id="touch-look-zone" class="touch-look-zone"></div>

    <button id="tb-autofire" class="touch-btn tb-autofire">AUTO BẮN: BẬT</button>
    <button id="tb-fire-left" class="touch-btn tb-fire-left" title="Bắn phụ (Claw)">🔥</button>
    <button id="tb-fire" class="touch-btn tb-fire">BẮN</button>
    <button id="tb-ads" class="touch-btn tb-ads">NGẮM</button>
    <button id="tb-switch" class="touch-btn tb-switch" title="Đổi súng nhanh">⇄</button>
    <button id="tb-jump" class="touch-btn tb-jump">NHẢY</button>
    <button id="tb-reload" class="touch-btn tb-reload">NẠP</button>
    <button id="tb-crouch" class="touch-btn tb-crouch">NGỒI</button>
    <button id="tb-c4" class="touch-btn tb-c4">C4</button>
    <button id="tb-morph" class="touch-btn tb-morph">⚡F</button>
    <button id="tb-heal" class="touch-btn tb-heal">🧪</button>
    <button id="tb-menu" class="touch-btn tb-menu">☰</button>
  </div>

  <!-- PAUSE / RESUME MODAL -->
  <div id="pause-modal" class="modal-backdrop">
    <div class="modal-card">
      <div class="panel-title">
        <span>TẠM DỪNG — SHADOW STRIKE</span>
        <span id="pause-room-code" style="color:#38bdf8;"></span>
      </div>
      <p style="font-size:13px;color:#cbd5e1;margin-bottom:14px;">
        <strong>PC (Chuẩn COD / Battlefield):</strong> WASD di chuyển • <strong>Shift Chạy nước rút Tactical Sprint</strong> • <strong>Shift + C Trượt Slide</strong> • Chuột phải Ngắm Holo 3D / Scope • <strong>F Biến hình súng</strong> • <strong>H Hồi máu</strong> • <strong>Z Gọi UAV (3 mạng)</strong> • <strong>X Gọi Không Kích (5 mạng)</strong> • E Đặt/gỡ C4.<br/>
        <strong>Mobile:</strong> Đẩy mạnh cần trái để tự chạy nước rút • Nút Ngồi khi chạy để Trượt Slide • Nút UAV & Không Kích hiện ở góc trên bên trái!
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
        <label style="font-size:13px;display:flex;justify-content:space-between;align-items:center;">
          <span>Độ nhạy chuột / cảm ứng</span>
          <input id="pause-sens" type="range" min="0.3" max="2.5" step="0.1" />
        </label>
        <label style="font-size:13px;display:flex;justify-content:space-between;align-items:center;">
          <span>Hiện nút cảm ứng Mobile trên màn hình</span>
          <input id="pause-mobile-toggle" type="checkbox" />
        </label>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button id="btn-resume" class="btn-primary" style="flex:1;">TIẾP TỤC CHIẾN ĐẤU</button>
        <button id="btn-copy-invite" class="btn-secondary">SAO CHÉP LINK MỜI</button>
        <button id="btn-leave-match" class="btn-ghost">RỜI TRẬN</button>
      </div>
    </div>
  </div>

  <!-- TAB SCOREBOARD MODAL -->
  <div id="scoreboard-modal" class="modal-backdrop">
    <div class="modal-card" style="max-width:680px;">
      <div class="panel-title">
        <span>BẢNG XẾP HẠNG TRẬN ĐẤU</span>
        <span id="sb-score-summary"></span>
      </div>
      <table class="sb-table">
        <thead>
          <tr><th>Chiến Binh</th><th>Phe</th><th>Hạ Gục</th><th>Tử Trận</th><th>Headshot</th></tr>
        </thead>
        <tbody id="sb-body"></tbody>
      </table>
    </div>
  </div>

  <!-- POST-MATCH MVP MODAL -->
  <div id="mvp-modal" class="modal-backdrop">
    <div class="modal-card" style="max-width:640px;">
      <div id="mvp-header" style="text-align:center;margin-bottom:14px;"></div>
      <div id="mvp-rewards" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;"></div>
      <table class="sb-table">
        <thead>
          <tr><th>Chiến Binh</th><th>Phe</th><th>K / D</th><th>HS</th></tr>
        </thead>
        <tbody id="mvp-body"></tbody>
      </table>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
        <button id="btn-rematch" class="btn-primary" style="flex:1;">CHƠI LẠI NGAY</button>
        <button id="btn-share-mvp" class="btn-secondary">KHOE THÀNH TÍCH</button>
        <button id="btn-back-lobby" class="btn-ghost">VỀ SẢNH CHÍNH</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <!-- AAA TACTICAL MATCH LOADING SCREEN -->
  <div id="loading-screen" class="loading-screen">
    <img src="./assets/game-avatar-192.png" alt="Shadow Strike Avatar" class="loading-avatar" />
    <div style="font-family:Orbitron;font-size:24px;font-weight:900;color:#fde047;letter-spacing:2px;">SHADOW STRIKE V6.4</div>
    <div id="loading-mode-title" style="font-size:13px;color:#38bdf8;font-weight:800;margin-top:6px;">ĐANG TẢI CHIẾN TRƯỜNG 3D...</div>
    <div class="loading-bar-wrap"><div id="loading-bar-fill" class="loading-bar-fill"></div></div>
    <div id="loading-tip" style="font-size:12px;color:#cbd5e1;max-width:460px;">Mẹo: Chạm nửa trái để di chuyển & chạy nhanh, giữ nút BẮN bên phải và rê ngón tay để ghìm tâm cực mượt!</div>
  </div>
`;

// Cached HUD refs
const els = {
  lobby: document.getElementById('lobby-root'),
  hud: document.getElementById('hud-root'),
  mobileHud: document.getElementById('mobile-hud'),
  dmgVig: document.getElementById('damage-vignette'),
  scope: document.getElementById('scope-overlay'),
  crosshair: document.getElementById('crosshair'),
  hitmarker: document.getElementById('hitmarker'),
  radarCanvas: document.getElementById('radar-canvas'),
  scoreGR: document.getElementById('hud-score-gr'),
  scoreBL: document.getElementById('hud-score-bl'),
  timer: document.getElementById('hud-timer'),
  roomBtn: document.getElementById('hud-room-btn'),
  killfeed: document.getElementById('killfeed'),
  banner: document.getElementById('hud-banner'),
  bannerTitle: document.getElementById('banner-title'),
  bannerSub: document.getElementById('banner-sub'),
  medal: document.getElementById('kill-medal'),
  kmMain: document.getElementById('km-main'),
  kmSub: document.getElementById('km-sub'),
  c4Prompt: document.getElementById('c4-prompt'),
  c4PromptText: document.getElementById('c4-prompt-text'),
  c4BarFill: document.getElementById('c4-bar-fill'),
  roleTag: document.getElementById('hud-role-tag'),
  avatar: document.getElementById('hud-avatar'),
  aceBadge: document.getElementById('hud-ace-badge'),
  hp: document.getElementById('hud-hp'),
  hpFill: document.getElementById('hud-hp-fill'),
  ac: document.getElementById('hud-ac'),
  acFill: document.getElementById('hud-ac-fill'),
  killmarkRow: document.getElementById('killmark-row'),
  weaponName: document.getElementById('hud-weapon-name'),
  ammo: document.getElementById('hud-ammo'),
  reserve: document.getElementById('hud-reserve'),
  slotStrip: document.getElementById('slot-strip'),
  chatLog: document.getElementById('chat-log'),
  chatWrap: document.getElementById('chat-input-wrap'),
  chatInput: document.getElementById('chat-input'),
  pauseModal: document.getElementById('pause-modal'),
  sbModal: document.getElementById('scoreboard-modal'),
  mvpModal: document.getElementById('mvp-modal'),
  toast: document.getElementById('toast'),
  tbC4: document.getElementById('tb-c4'),
  tbMorph: document.getElementById('tb-morph'),
  tbHeal: document.getElementById('tb-heal'),
  skillMorph: document.getElementById('btn-skill-morph'),
  skillHeal: document.getElementById('btn-skill-heal'),
  hitComic: document.getElementById('hit-comic'),
  aimTargetTag: document.getElementById('aim-target-tag'),
  dmgArc: document.getElementById('dmg-arc'),
  compassText: document.getElementById('compass-text'),
  ksUav: document.getElementById('btn-ks-uav'),
  ksAir: document.getElementById('btn-ks-air')
};

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2800);
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ============================================================
// Initialize 3D Engine & Online Network Client
// ============================================================
let hitComicTimer = null;

function initCore() {
  engine = new GameEngine(document.getElementById('game-viewport'), {
    onHudUpdate: updateHud,
    onBanner: showBanner,
    onKillBadge: showKillMedal,
    onKillFeed: pushKillFeed,
    onHitEffect: ({ isHead, damage }) => {
      const words = isHead ? ['HEADSHOT!', 'WOAH!', 'CRIT!'] : ['BAM!', 'POW!', `-${damage}`];
      els.hitComic.textContent = words[Math.floor(Math.random() * words.length)];
      els.hitComic.style.color = isHead ? '#fde047' : '#38bdf8';
      els.hitComic.style.left = `${52 + Math.random() * 8}%`;
      els.hitComic.style.top = `${38 + Math.random() * 9}%`;
      els.hitComic.classList.add('show');
      clearTimeout(hitComicTimer);
      hitComicTimer = setTimeout(() => els.hitComic.classList.remove('show'), 260);
    },
    onPointerLockChange: (locked) => {
      if (state.screen !== 'game' || engine.matchEnded) return;
      if (!locked && !engine.input.mobileMode && !els.chatWrap.classList.contains('open')) {
        openPauseMenu();
      } else if (locked) {
        closePauseMenu();
      }
    },
    onScoreboard: (show) => {
      if (state.screen !== 'game') return;
      if (show) renderScoreboard();
      els.sbModal.classList.toggle('open', show);
    },
    onOpenChat: () => {
      if (state.screen !== 'game') return;
      engine.input.exitPointerLock();
      els.chatWrap.classList.add('open');
      els.chatInput.focus();
    },
    onMatchEnd: (data) => {
      cloud.pushProfile();
      showMvpModal(data);
    }
  });

  // Bind Bulletproof Pointer-Captured Mobile Touch Controls (Floating Joystick + Look Pad + Fire-Drag!)
  engine.input.bindTouchZones({
    moveArea: document.getElementById('touch-move-area'),
    joyRing: document.getElementById('touch-joy-ring'),
    joyKnob: document.getElementById('touch-joy-knob'),
    lookZone: document.getElementById('touch-look-zone'),
    fireBtn: document.getElementById('tb-fire')
  });

  const bindPointerBtn = (id, onDown, onUp) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sound.init();
      btn.classList.add('pressed');
      onDown(btn);
    }, { passive: false });
    const release = (e) => {
      e.preventDefault();
      btn.classList.remove('pressed');
      if (onUp) onUp(btn);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  };

  bindPointerBtn('tb-fire-left', () => { engine.input.firing = true; }, () => { engine.input.firing = false; });
  bindPointerBtn('tb-ads', (btn) => {
    engine.input.ads = !engine.input.ads;
    btn.classList.toggle('on', engine.input.ads);
  });
  bindPointerBtn('tb-switch', () => engine.quickSwitch());
  bindPointerBtn('tb-jump', () => { engine.input.jumpQueued = true; });
  bindPointerBtn('tb-reload', () => engine.startReload());
  bindPointerBtn('tb-crouch', () => {
    if (engine.input.joyVec.y > 0.7) engine.input.slideQueued = true;
    engine.input.crouching = !engine.input.crouching;
  });
  bindPointerBtn('tb-c4', () => { engine.input.interacting = true; }, () => { engine.input.interacting = false; });
  bindPointerBtn('tb-morph', () => engine.toggleWeaponMorph());
  bindPointerBtn('tb-heal', () => engine.useAwakeningElixir());
  bindPointerBtn('tb-menu', () => openPauseMenu());

  const autoFireBtn = document.getElementById('tb-autofire');
  const syncAutoFirePill = () => {
    if (!autoFireBtn) return;
    const on = Boolean(progression.profile.settings.autoFireMobile);
    autoFireBtn.textContent = on ? 'AUTO BẮN: BẬT' : 'AUTO BẮN: TẮT';
    autoFireBtn.classList.toggle('off', !on);
  };
  syncAutoFirePill();
  bindPointerBtn('tb-autofire', () => {
    const next = !progression.profile.settings.autoFireMobile;
    progression.updateSetting('autoFireMobile', next);
    syncAutoFirePill();
    showToast(next ? 'Đã BẬT Tự Động Bắn trên Mobile!' : 'Đã TẮT Tự Động Bắn (Chế độ tự bóp cò)');
  });

  els.skillMorph.addEventListener('click', () => engine.toggleWeaponMorph());
  els.skillHeal.addEventListener('click', () => engine.useAwakeningElixir());
  els.ksUav.addEventListener('click', () => engine.activateUav());
  els.ksAir.addEventListener('click', () => engine.activateAirstrike());

  // Chat input handler
  els.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const txt = els.chatInput.value.trim();
      if (txt) {
        if (network && network.connected && state.activeRoom) {
          network.sendChat(txt);
        }
        pushChat({ sender: progression.profile.nickname, team: engine.localPlayer?.team || 'GR', text: txt });
      }
      els.chatInput.value = '';
      els.chatWrap.classList.remove('open');
      if (!engine.input.mobileMode) engine.input.requestPointerLock();
    } else if (e.key === 'Escape') {
      els.chatWrap.classList.remove('open');
    }
  });

  const lobbyBgEl = document.getElementById('lobby-bg-fixed');
  const tryLockLandscape = async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // iOS Safari / WebView restricts fullscreen — CSS Auto-Landscape handles it seamlessly!
    }
    try {
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch {
      // CSS Auto-Landscape stage guarantees landscape view even without hardware lock!
    }
    syncMobileOrientation();
  };

  // On Mobile: gently request hardware fullscreen + landscape lock on first user tap
  // (CSS Auto-Landscape is already active immediately on load!)
  if (isMobileDeviceViewport()) {
    const onFirstMobileTap = () => {
      tryLockLandscape();
    };
    window.addEventListener('pointerdown', onFirstMobileTap, { once: true, passive: true });
  }

  // Expose helper for launchMatch & fullscreen button
  window.__cfTryLockLandscape = tryLockLandscape;
  window.__cfSetLobbyBgVisible = (vis) => {
    if (lobbyBgEl) lobbyBgEl.style.display = vis ? 'block' : 'none';
  };

  // Smooth touch-scroll inside Lobby & Modals when CSS Auto-Landscape (90deg) is active
  (() => {
    let dragEl = null;
    let dragAxis = 'y';
    let startPt = null;
    let lastPt = null;
    let dragging = false;
    const toStage = (cx, cy) => {
      const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
      return { x: cy, y: vw - cx };
    };
    app.addEventListener('pointerdown', (e) => {
      if (!document.documentElement.classList.contains('force-landscape')) return;
      if (state.screen === 'game' && !els.pauseModal.classList.contains('open') && !els.mvpModal.classList.contains('open')) return;
      if (e.target.closest('input, select, textarea')) return;
      const hScroll = e.target.closest('.nav-tabs');
      const vScroll = e.target.closest('.modal-card') || e.target.closest('.lobby-shell');
      if (!hScroll && !vScroll) return;
      dragEl = hScroll || vScroll;
      dragAxis = hScroll ? 'x' : 'y';
      startPt = toStage(e.clientX, e.clientY);
      lastPt = startPt;
      dragging = false;
    }, { passive: true });
    app.addEventListener('pointermove', (e) => {
      if (!dragEl || !lastPt) return;
      const pt = toStage(e.clientX, e.clientY);
      const dx = pt.x - lastPt.x;
      const dy = pt.y - lastPt.y;
      if (!dragging) {
        if (Math.hypot(pt.x - startPt.x, pt.y - startPt.y) < 9) return;
        dragging = true;
      }
      if (dragAxis === 'x') dragEl.scrollLeft -= dx;
      else dragEl.scrollTop -= dy;
      lastPt = pt;
    }, { passive: true });
    const endDrag = () => { dragEl = null; lastPt = null; dragging = false; };
    app.addEventListener('pointerup', endDrag, { passive: true });
    app.addEventListener('pointercancel', endDrag, { passive: true });
  })();

  // Pause & MVP buttons
  document.getElementById('btn-resume').addEventListener('click', () => {
    closePauseMenu();
    if (!engine.input.mobileMode) engine.input.requestPointerLock();
  });
  document.getElementById('btn-leave-match').addEventListener('click', leaveMatchToLobby);
  document.getElementById('btn-copy-invite').addEventListener('click', copyInviteLink);
  els.roomBtn.addEventListener('click', copyInviteLink);

  document.getElementById('pause-sens').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    progression.updateSetting('sensitivity', v);
    engine.input.setSensitivity(v);
  });
  document.getElementById('pause-mobile-toggle').addEventListener('change', (e) => {
    const mode = e.target.checked ? 'on' : 'off';
    progression.updateSetting('mobileControls', mode);
    engine.input.setMobileMode(mode);
    els.mobileHud.classList.toggle('active', engine.input.mobileMode);
    els.hud.classList.toggle('mobile-layout', engine.input.mobileMode);
    syncMobileOrientation();
  });

  document.getElementById('btn-rematch').addEventListener('click', () => {
    els.mvpModal.classList.remove('open');
    launchMatch(state.activeRoom);
  });
  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    els.mvpModal.classList.remove('open');
    leaveMatchToLobby();
  });
  document.getElementById('btn-share-mvp').addEventListener('click', () => {
    const p = engine.localPlayer;
    const text = `🔥 SHADOW STRIKE: ĐỘT KÍCH ONLINE | Tôi vừa đạt ${p.kills} Kills (${p.headshots} HEADSHOT) ở chế độ ${GAME_MODES[engine.mode].name}! Vào đấu cùng tôi: ${location.href}`;
    navigator.clipboard?.writeText(text).then(() => showToast('Đã sao chép bảng thành tích để chia sẻ!'));
  });

  // Online WebSocket Network
  network = new NetworkClient({
    onStatus: (ok) => {
      state.onlineConnected = ok;
      if (state.screen === 'lobby') renderLobby();
    },
    onInfo: ({ onlineCount, lanUrls }) => {
      state.onlineCount = onlineCount;
      state.lanUrls = lanUrls || [];
      if (state.screen === 'lobby') renderLobby();
    },
    onPing: (ping, onlineCount) => {
      state.ping = ping;
      state.onlineCount = onlineCount;
      const badge = document.getElementById('net-ping-label');
      if (badge) badge.textContent = `${onlineCount} Online • ${ping}ms`;
    },
    onRooms: (rooms) => {
      state.rooms = rooms;
      if (state.screen === 'lobby' && state.tab === 'play') renderLobby();
    },
    onRoomJoined: (room) => {
      state.activeRoom = room;
      state.selectedMode = room.mode;
      state.selectedMap = room.mapId;
      launchMatch(room);
    },
    onPlayerJoined: (player) => {
      if (state.screen === 'game') {
        engine.addRemotePlayer(player);
        pushChat({ sender: 'SYSTEM', team: 'GR', text: `${player.name} đã tham gia phòng!` });
      }
    },
    onPlayerLeft: (id, name) => {
      if (state.screen === 'game') {
        engine.removeRemotePlayer(id);
        pushChat({ sender: 'SYSTEM', team: 'BL', text: `${name} đã rời phòng.` });
      }
    },
    onRemoteState: (msg) => engine.handleRemoteState(msg),
    onRemoteFire: (msg) => engine.handleRemoteFire(msg),
    onRemoteHit: (msg) => engine.handleRemoteHit(msg),
    onChat: (msg) => pushChat(msg),
    onError: (msg) => showToast(msg)
  });
  network.connect();

  // Auto-join room from URL ?room=XXXX
  const urlRoom = new URLSearchParams(location.search).get('room');
  if (urlRoom) {
    setTimeout(() => {
      if (network.connected) {
        network.joinRoom({
          code: urlRoom,
          name: progression.profile.nickname,
          weaponId: progression.profile.loadout.primary
        });
      }
    }, 900);
  }
}

function copyInviteLink() {
  const code = state.activeRoom?.code;
  const pageUrl = `${location.origin}${location.pathname}`;
  const link = code ? `${pageUrl}?room=${code}` : (state.lanUrls[0] || pageUrl);
  navigator.clipboard?.writeText(link)
    .then(() => showToast(code ? `Đã copy link phòng [${code}]!` : `Đã copy link game: ${link}`))
    .catch(() => showToast(`Mã phòng: ${code || 'SOLO'}`));
}

// ============================================================
// Launch & Leave Match
// ============================================================
function launchMatch(room = null) {
  weaponPreview3D.stop();
  sound.init();
  if (state.musicOn) sound.toggleLobbyMusic(false);
  document.body.classList.add('in-match');
  syncMobileOrientation();
  if ((engine.input.isTouchDevice || isMobileDeviceViewport()) && window.__cfTryLockLandscape) {
    window.__cfTryLockLandscape();
  }

  const mode = room ? room.mode : state.selectedMode;
  const mapId = room ? room.mapId : state.selectedMap;
  const botsOn = room ? room.botsEnabled !== false : state.botsEnabled;

  // Show sleek AAA Loading Screen while compiling PBR shaders & building map
  const ls = document.getElementById('loading-screen');
  const bar = document.getElementById('loading-bar-fill');
  document.getElementById('loading-mode-title').textContent = `${GAME_MODES[mode]?.name || mode} • ${MAPS[mapId]?.name || mapId}`;
  ls.classList.add('show');
  bar.style.width = '35%';

  setTimeout(() => {
    bar.style.width = '80%';
    state.screen = 'game';
    state.killFeed = [];
    state.chatLog = [];
    els.killfeed.innerHTML = '';
    els.chatLog.innerHTML = '';

    els.lobby.style.display = 'none';
    if (window.__cfSetLobbyBgVisible) window.__cfSetLobbyBgVisible(false);
    els.hud.style.display = 'block';
    els.pauseModal.classList.remove('open');
    els.mvpModal.classList.remove('open');

    engine.startMatch({
      mode,
      mapId,
      team: state.selectedTeam,
      botsEnabled: botsOn,
      network: room ? network : null,
      remotePlayers: room ? room.players : []
    });

    els.mobileHud.classList.toggle('active', engine.input.mobileMode);
    els.hud.classList.toggle('mobile-layout', engine.input.mobileMode);
    syncMobileOrientation();

    if (room) {
      els.roomBtn.style.display = 'inline-block';
      els.roomBtn.textContent = `PHÒNG #${room.code} 📋`;
    } else {
      els.roomBtn.style.display = 'none';
    }

    bar.style.width = '100%';
    setTimeout(() => {
      ls.classList.remove('show');
      if (!engine.input.mobileMode) {
        engine.input.requestPointerLock();
      }
    }, 220);
  }, 140);
}

function leaveMatchToLobby() {
  closePauseMenu();
  if (network && state.activeRoom) {
    network.leaveRoom();
  }
  state.activeRoom = null;
  engine.stopMatch();
  state.screen = 'lobby';
  document.body.classList.remove('in-match');
  els.hud.style.display = 'none';
  els.mobileHud.classList.remove('active');
  els.lobby.style.display = 'flex';
  if (window.__cfSetLobbyBgVisible) window.__cfSetLobbyBgVisible(true);
  syncMobileOrientation();
  if (network && network.connected) network.requestRooms();
  renderLobby();
}

function openPauseMenu() {
  engine.paused = true;
  engine.input.resetTouchState();
  document.getElementById('pause-sens').value = progression.profile.settings.sensitivity;
  document.getElementById('pause-mobile-toggle').checked = engine.input.mobileMode;
  document.getElementById('pause-room-code').textContent = state.activeRoom ? `PHÒNG #${state.activeRoom.code}` : 'CHẾ ĐỘ ĐẤU NHANH';
  els.pauseModal.classList.add('open');
}

function closePauseMenu() {
  engine.paused = false;
  els.pauseModal.classList.remove('open');
}

// ============================================================
// HUD Updates, Radar Minimap, Banners & Scoreboard
// ============================================================
function getAvatarSVG(team) {
  if (team === 'MUTANT') {
    return `<svg viewBox="0 0 64 64" width="52" height="52"><rect width="64" height="64" fill="#2e0530"/><path d="M18 46 Q32 58 46 46 L42 26 Q32 12 22 26 Z" fill="#6b21a8"/><polygon points="18,22 24,8 27,22" fill="#f43f5e"/><polygon points="46,22 40,8 37,22" fill="#f43f5e"/><rect x="22" y="28" width="8" height="4" fill="#fb7185"/><rect x="34" y="28" width="8" height="4" fill="#fb7185"/></svg>`;
  }
  if (team === 'BL') {
    // Rugged Black List mercenary with sunglasses & comms headset (Image 3!)
    return `<svg viewBox="0 0 64 64" width="52" height="52"><rect width="64" height="64" fill="#261f18"/><path d="M12 64 Q16 44 32 44 Q48 44 52 64 Z" fill="#4b5338"/><rect x="26" y="38" width="12" height="10" fill="#c78d66"/><ellipse cx="32" cy="27" rx="12" ry="14" fill="#d8a27a"/><path d="M19 24 Q20 10 32 10 Q44 10 45 24 Q38 17 32 18 Q26 17 19 24 Z" fill="#231c16"/><rect x="21" y="23" width="10" height="5" rx="1.5" fill="#0f172a"/><rect x="33" y="23" width="10" height="5" rx="1.5" fill="#0f172a"/><rect x="17" y="22" width="4" height="10" rx="2" fill="#1e293b"/><rect x="43" y="22" width="4" height="10" rx="2" fill="#1e293b"/></svg>`;
  }
  // Global Risk SWAT Operator with ballistic helmet & goggles (Image 5!)
  return `<svg viewBox="0 0 64 64" width="52" height="52"><rect width="64" height="64" fill="#0f1d33"/><path d="M12 64 Q16 44 32 44 Q48 44 52 64 Z" fill="#1e3a5f"/><ellipse cx="32" cy="28" rx="13" ry="14" fill="#162133"/><path d="M17 25 Q18 9 32 9 Q46 9 47 25 Z" fill="#284066"/><rect x="20" y="22" width="24" height="8" rx="3" fill="#0ea5e9" stroke="#0f172a" stroke-width="2"/><path d="M23 33 L41 33 L38 41 L26 41 Z" fill="#0f172a"/></svg>`;
}

let lastAvatarTeam = null;
let killmarkOrbs = [];

function updateHud(h) {
  els.scoreGR.textContent = h.scoreGR;
  els.scoreBL.textContent = h.scoreBL;
  els.timer.textContent = h.c4.planted
    ? `C4 ${h.c4.timer}s`
    : h.infectionTimer > 0
      ? `BIO ${h.infectionTimer}s`
      : fmtTime(h.timeLeft);
  els.timer.style.color = h.c4.planted ? '#ef4444' : h.infectionTimer > 0 ? '#e879f9' : '#fff';

  // Avatar & Health/Armor bars
  if (lastAvatarTeam !== h.team) {
    lastAvatarTeam = h.team;
    els.avatar.innerHTML = getAvatarSVG(h.team);
  }
  const f = FACTIONS[h.team] || FACTIONS.GR;
  els.roleTag.textContent = h.alive ? `${progression.profile.nickname} • ${f.short}` : `HỒI SINH (${h.respawnTimer}s)`;
  els.roleTag.style.color = f.color;
  els.aceBadge.classList.toggle('show', (h.streak || 0) >= 3);

  els.hp.textContent = h.hp;
  const hpPct = Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100));
  els.hpFill.style.width = `${hpPct}%`;
  els.hpFill.style.background = hpPct < 30 ? '#ef4444' : h.team === 'MUTANT' ? '#e879f9' : 'linear-gradient(90deg, #16a34a, #4ade80)';

  const acVal = h.armor ?? 0;
  els.ac.textContent = acVal;
  els.acFill.style.width = `${Math.max(0, Math.min(100, (acVal / (h.maxArmor || 100)) * 100))}%`;

  // Reset killmark orbs when dead
  if (!h.alive && killmarkOrbs.length > 0) {
    killmarkOrbs = [];
    els.killmarkRow.innerHTML = '';
  }

  // Weapon & Ammo
  if (h.weapon) {
    els.weaponName.textContent = h.reloading ? 'ĐANG NẠP ĐẠN...' : h.weapon.name;
    els.ammo.textContent = h.weapon.type === 'melee' ? '∞' : h.ammo;
    els.reserve.textContent = h.weapon.type === 'melee' || h.weapon.type === 'grenade' ? '' : `/ ${h.reserve}`;
  }

  // Clickable weapon slot strip
  const slotHtml = Object.entries(h.slots)
    .map(([num, s]) => {
      const wn = WEAPONS[s.id]?.name.split(' ')[0] || num;
      return `<button class="slot-chip ${Number(num) === h.activeSlot ? 'active' : ''}" data-slot="${num}">[${num}]<span class="slot-wname"> ${wn}</span></button>`;
    })
    .join('');
  if (els.slotStrip.innerHTML !== slotHtml) {
    els.slotStrip.innerHTML = slotHtml;
    els.slotStrip.querySelectorAll('.slot-chip').forEach((btn) => {
      btn.addEventListener('click', () => engine.switchSlot(Number(btn.dataset.slot)));
    });
  }

  // Scope, Dynamic Crosshair (turns BRIGHT RED on enemy + shows enemy name!), Hitmarker & Directional Damage Arc
  els.scope.classList.toggle('active', h.isScoped);
  els.crosshair.style.display = h.isScoped || h.isAds || !h.alive ? 'none' : 'block';
  els.crosshair.classList.toggle('on-enemy', Boolean(h.aimingEnemy));
  els.aimTargetTag.classList.toggle('show', Boolean(h.aimingEnemy && h.alive));
  if (h.aimingEnemy) els.aimTargetTag.textContent = `🎯 ${h.aimingEnemy}`;
  const sp = Math.round(h.crosshairSpread || 0);
  const chTop = els.crosshair.querySelector('.ch-top');
  const chBot = els.crosshair.querySelector('.ch-bot');
  const chLeft = els.crosshair.querySelector('.ch-left');
  const chRight = els.crosshair.querySelector('.ch-right');
  if (chTop) {
    chTop.style.top = `${-sp}px`;
    chBot.style.bottom = `${-sp}px`;
    chLeft.style.left = `${-sp}px`;
    chRight.style.right = `${-sp}px`;
  }

  els.hitmarker.classList.toggle('show', h.hitMarker);
  els.hitmarker.classList.toggle('head', h.hitMarkerHead);
  els.dmgVig.style.opacity = String(h.damageFlash);
  els.dmgArc.classList.toggle('show', Boolean(h.damageDirActive));
  if (h.damageDirActive) {
    els.dmgArc.style.transform = `rotate(${Math.round((-h.damageDirAngle * 180) / Math.PI)}deg)`;
  }

  // Battlefield / COD Top Compass Bar (rotates with camera heading!)
  const deg = (((-h.yaw * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  const dL2 = dirs[(idx + 6) % 8];
  const dL1 = dirs[(idx + 7) % 8];
  const dC = dirs[idx];
  const dR1 = dirs[(idx + 1) % 8];
  const dR2 = dirs[(idx + 2) % 8];
  els.compassText.textContent = `${dL2} · ${dL1} · [${dC} ${String(Math.round(deg)).padStart(3, '0')}°] · ${dR1} · ${dR2}`;

  // COD Killstreak Ready Buttons (UAV [Z] & Airstrike [X])
  els.ksUav.classList.toggle('show', Boolean(h.uavReady && h.alive));
  els.ksAir.classList.toggle('show', Boolean(h.airstrikeReady && h.alive));

  // C4 Plant / Defuse Prompt & Mobile C4 button
  const showC4 = h.c4.canPlant || h.c4.canDefuse;
  els.c4Prompt.classList.toggle('show', showC4);
  els.tbC4.classList.toggle('show', showC4);
  if (showC4) {
    els.c4PromptText.textContent = h.c4.canPlant ? 'GIỮ [E] HOẶC NÚT C4 ĐỂ ĐẶT BOM' : 'GIỮ [E] HOẶC NÚT C4 ĐỂ GỠ BOM';
    els.c4BarFill.style.width = `${Math.round(h.c4.actionProgress * 100)}%`;
  }

  // Skill pills (Weapon Morph [F] & Awakening Elixir [H])
  els.skillMorph.style.display = h.morphable && h.alive ? 'inline-block' : 'none';
  els.tbMorph.classList.toggle('show', Boolean(h.morphable && h.alive));
  if (h.morphable) {
    els.skillMorph.textContent = h.phantomMorph ? '❄ [F] HOLOGRAM (+15% RPM)' : '🔥 [F] HỎA NGỤC (+12% DMG)';
    els.skillMorph.className = `skill-pill ${h.phantomMorph ? '' : 'fire'}`;
  }

  els.skillHeal.style.display = h.hasElixir && h.alive ? 'inline-block' : 'none';
  els.tbHeal.classList.toggle('show', Boolean(h.hasElixir && h.alive));
  if (h.hasElixir) {
    els.skillHeal.textContent = h.elixirCooldown > 0 ? `🧪 [H] ${h.elixirCooldown}s` : '🧪 [H] HỒI MÁU';
    els.skillHeal.classList.toggle('cd', h.elixirCooldown > 0);
  }

  drawRadar(h.radar);
}

function drawRadar(radar) {
  const ctx = els.radarCanvas.getContext('2d');
  const w = els.radarCanvas.width;
  const cx = w / 2;
  const cy = w / 2;
  ctx.clearRect(0, 0, w, w);

  // Grid rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
  ctx.arc(cx, cy, w * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Forward vision cone
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, w * 0.45, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();

  const scale = 1.45;
  const cos = Math.cos(radar.yaw);
  const sin = Math.sin(radar.yaw);

  for (const b of radar.blips) {
    // Rotate relative to player facing (-Z is forward)
    const rx = b.dx * cos - b.dz * sin;
    const rz = b.dx * sin + b.dz * cos;
    let px = cx + rx * scale;
    let py = cy + rz * scale;
    const dist = Math.hypot(px - cx, py - cy);
    if (dist > w * 0.44) {
      px = cx + ((px - cx) / dist) * (w * 0.44);
      py = cy + ((py - cy) / dist) * (w * 0.44);
    }
    ctx.fillStyle = b.isAlly ? '#38bdf8' : b.isMutant ? '#e879f9' : '#ef4444';
    ctx.beginPath();
    ctx.arc(px, py, b.isAlly ? 3.5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (radar.c4) {
    const rx = radar.c4.dx * cos - radar.c4.dz * sin;
    const rz = radar.c4.dx * sin + radar.c4.dz * cos;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx + rx * scale - 4, cy + rz * scale - 4, 8, 8);
  }

  // Player center dot
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
}

function showBanner({ title, sub, color = '#f59e0b' }) {
  els.bannerTitle.textContent = title;
  els.bannerTitle.style.color = color;
  els.bannerSub.textContent = sub;
  els.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => els.banner.classList.remove('show'), 3600);
}

function showKillMedal({ text, sub, color = '#facc15', isHeadshot = false }) {
  els.kmMain.textContent = text;
  els.kmMain.style.color = color;
  els.kmSub.textContent = sub;
  els.medal.classList.add('show');
  clearTimeout(medalTimer);
  medalTimer = setTimeout(() => els.medal.classList.remove('show'), 1650);

  // Add iconic CrossFire glowing circular killmark orb at bottom-center (Image 2!)
  killmarkOrbs.push({ isHeadshot });
  if (killmarkOrbs.length > 6) killmarkOrbs.shift();
  els.killmarkRow.innerHTML = killmarkOrbs
    .map((o) => `<div class="km-orb ${o.isHeadshot ? 'hs' : ''}">${o.isHeadshot ? '☠' : '★'}</div>`)
    .join('');
}

function pushKillFeed(entry) {
  state.killFeed.unshift(entry);
  if (state.killFeed.length > 5) state.killFeed.pop();
  els.killfeed.innerHTML = state.killFeed
    .map((k) => {
      const cA = (FACTIONS[k.attackerTeam] || FACTIONS.GR).color;
      const cV = (FACTIONS[k.victimTeam] || FACTIONS.BL).color;
      return `<div class="kf-row">
        <span class="kf-name" style="color:${cA}">${k.attacker}</span>
        <span class="kf-wpn" style="color:${k.isHeadshot ? '#facc15' : '#94a3b8'};">[${k.isHeadshot ? '☠ ' : ''}${k.weapon.split(' ')[0]}]</span>
        <span class="kf-name" style="color:${cV}">${k.victim}</span>
      </div>`;
    })
    .join('');
}

function pushChat(msg) {
  state.chatLog.push(msg);
  if (state.chatLog.length > 6) state.chatLog.shift();
  els.chatLog.innerHTML = state.chatLog
    .map((m) => `<div><strong style="color:${m.team === 'GR' ? '#38bdf8' : '#f59e0b'}">${m.sender}:</strong> ${m.text}</div>`)
    .join('');
}

function renderScoreboard() {
  const rows = engine.getScoreboard();
  document.getElementById('sb-score-summary').textContent = `GR ${engine.scoreGR} — ${engine.scoreBL} BL`;
  document.getElementById('sb-body').innerHTML = rows
    .map((r) => `
      <tr class="${r.isLocal ? 'me' : ''}">
        <td>${r.name} ${r.isBot ? '<span style="font-size:10px;color:#64748b;">[AI]</span>' : ''}</td>
        <td style="color:${(FACTIONS[r.team] || FACTIONS.GR).color};font-weight:700;">${r.team}</td>
        <td style="font-weight:800;">${r.kills}</td>
        <td>${r.deaths}</td>
        <td style="color:#facc15;">${r.headshots}</td>
      </tr>
    `)
    .join('');
}

function showMvpModal(data) {
  els.mobileHud.classList.remove('active');
  document.getElementById('mvp-header').innerHTML = `
    <div style="font-family:Orbitron;font-size:28px;font-weight:900;color:${data.won ? '#facc15' : '#ef4444'};">
      ${data.won ? 'CHIẾN THẮNG TUYỆT ĐỐI!' : 'NHIỆM VỤ THẤT BẠI'}
    </div>
    <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">
      ${data.reason} • Tỷ số GR ${data.scoreGR} — ${data.scoreBL} BL
    </div>
  `;
  document.getElementById('mvp-rewards').innerHTML = `
    <div class="panel" style="text-align:center;padding:10px;">
      <div style="font-size:11px;color:#94a3b8;">THƯỞNG GP</div>
      <div style="font-family:Orbitron;font-size:20px;font-weight:900;color:#facc15;">+${data.rewards.gpGain}</div>
    </div>
    <div class="panel" style="text-align:center;padding:10px;">
      <div style="font-size:11px;color:#94a3b8;">KINH NGHIỆM XP</div>
      <div style="font-family:Orbitron;font-size:20px;font-weight:900;color:#38bdf8;">+${data.rewards.xpGain}</div>
    </div>
    <div class="panel" style="text-align:center;padding:10px;">
      <div style="font-size:11px;color:#94a3b8;">CHÍNH XÁC</div>
      <div style="font-family:Orbitron;font-size:20px;font-weight:900;color:#4ade80;">${data.accuracy}%</div>
    </div>
  `;
  document.getElementById('mvp-body').innerHTML = data.scoreboard
    .slice(0, 8)
    .map((r) => `
      <tr class="${r.isLocal ? 'me' : ''}">
        <td>${r.name}</td>
        <td style="color:${(FACTIONS[r.team] || FACTIONS.GR).color};font-weight:700;">${r.team}</td>
        <td><strong>${r.kills}</strong> / ${r.deaths}</td>
        <td style="color:#facc15;">${r.headshots}</td>
      </tr>
    `)
    .join('');
  els.mvpModal.classList.add('open');
}

// ============================================================
// Lobby Renderer (Play, VIP Armory, Gacha, Settings)
// ============================================================
function renderLobby() {
  const p = progression.profile;
  const rank = progression.getRank();
  const kd = p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);

  els.lobby.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <div class="brand-logo"><img src="./assets/game-avatar-192.png" alt="Shadow Strike CF" /></div>
        <div>
          <div class="brand-title">SHADOW STRIKE</div>
          <div class="brand-sub">ĐỘT KÍCH ONLINE • PC & MOBILE</div>
        </div>
      </div>

      <nav class="nav-tabs">
        <button class="nav-tab ${state.tab === 'play' ? 'active' : ''}" data-tab="play">⚔ ĐẤU<span class="hide-mob"> TRƯỜNG</span></button>
        <button class="nav-tab ${state.tab === 'shop' ? 'active' : ''}" data-tab="shop">🛒 SHOP<span class="hide-mob"> SÚNG</span></button>
        <button class="nav-tab ${state.tab === 'armory' ? 'active' : ''}" data-tab="armory">🔫 KHO<span class="hide-mob"> ĐỒ & BALO</span></button>
        <button class="nav-tab ${state.tab === 'gacha' ? 'active' : ''}" data-tab="gacha">🎁 VVIP<span class="hide-mob"> BÁU VẬT</span></button>
        <button class="nav-tab ${state.tab === 'rank' ? 'active' : ''}" data-tab="rank">🏆 BXH<span class="hide-mob"> & GIFTCODE</span></button>
        <button class="nav-tab ${state.tab === 'settings' ? 'active' : ''}" data-tab="settings">⚙ CÀI ĐẶT</button>
      </nav>

      <div class="profile-pill">
        <button id="btn-fullscreen-landscape" class="music-btn" title="Toàn màn hình & Xoay ngang">⛶</button>
        <button id="btn-wallpaper-cycle" class="music-btn" title="Đổi hình nền Sảnh">🖼 <span class="hide-mob">Đổi Nền</span></button>
        <button id="btn-music-toggle" class="music-btn ${state.musicOn ? 'on' : ''}">${state.musicOn ? '🎵' : '🔇'}<span class="hide-mob"> ${state.musicOn ? 'Nhạc' : 'Tắt'}</span></button>
        <span class="rank-badge">${rank.current.icon} <span class="hide-mob">${rank.current.name}</span></span>
        <div class="profile-user-meta">
          <div style="font-weight:800;font-size:13px;">${p.nickname}</div>
          <div style="font-size:11px;color:#94a3b8;">K/D: ${kd} • HS: ${p.headshots}</div>
        </div>
        <div class="gp-pill">${p.gp.toLocaleString()} GP</div>
        <div class="profile-net-meta" style="font-size:11px;color:#cbd5e1;border-left:1px solid var(--border);padding-left:10px;">
          <span class="online-dot ${state.onlineConnected ? '' : 'offline'}"></span>
          <span id="net-ping-label">${state.onlineConnected ? `${network?.modeLabel || 'Online'} • ${state.onlineCount} người • ${state.ping || 18}ms` : 'Đang kết nối...'}</span>
        </div>
      </div>
    </header>

    <main class="lobby-content">
      ${state.tab === 'play' ? renderPlayTab() : ''}
      ${state.tab === 'shop' ? renderShopTab() : ''}
      ${state.tab === 'armory' ? renderArmoryTab() : ''}
      ${state.tab === 'gacha' ? renderGachaTab() : ''}
      ${state.tab === 'rank' ? renderRankTab() : ''}
      ${state.tab === 'settings' ? renderSettingsTab() : ''}
    </main>
  `;

  if (state.tab !== 'shop' && !(state.tab === 'armory' && state.armorySubTab === 'weapons')) {
    weaponPreview3D.stop();
  }

  document.getElementById('btn-fullscreen-landscape')?.addEventListener('click', () => {
    sound.playUIClick();
    if (window.__cfTryLockLandscape) window.__cfTryLockLandscape();
    showToast('🔄 Đã bật chế độ Màn Hình Ngang Toàn Màn Hình!');
  });

  document.getElementById('btn-wallpaper-cycle')?.addEventListener('click', () => {
    sound.playUIClick();
    const cur = progression.profile.settings.wallpaper || 'cf';
    const idx = WALLPAPERS.findIndex((w) => w.id === cur);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    applyLobbyWallpaper(next.id);
    showToast(`🖼 Đã đổi hình nền: ${next.label}`);
  });

  document.getElementById('btn-music-toggle')?.addEventListener('click', () => {
    state.musicOn = !state.musicOn;
    sound.toggleLobbyMusic(state.musicOn);
    renderLobby();
  });

  // Tab bindings
  els.lobby.querySelectorAll('.nav-tab').forEach((b) => {
    b.addEventListener('click', () => {
      sound.playUIClick();
      state.tab = b.dataset.tab;
      if (state.tab === 'play' && network?.connected) network.requestRooms();
      if (state.tab === 'rank') loadLeaderboardData();
      renderLobby();
    });
  });

  if (state.tab === 'play') bindPlayTab();
  if (state.tab === 'shop') bindShopTab();
  if (state.tab === 'armory') bindArmoryTab();
  if (state.tab === 'gacha') bindGachaTab();
  if (state.tab === 'rank') bindRankTab();
  if (state.tab === 'settings') bindSettingsTab();
}

function renderPlayTab() {
  const lo = progression.profile.loadout;
  const primaryW = WEAPONS[lo.primary];

  return `
    <div class="play-grid">
      <div class="panel">
        <div class="panel-title">
          <span>1. CHỌN CHẾ ĐỘ CHƠI ĐỘT KÍCH</span>
          <span style="color:#38bdf8;font-size:11px;">Vũ khí đang cầm: ${primaryW.name}</span>
        </div>
        <div class="mode-grid">
          ${Object.values(GAME_MODES).map((m) => `
            <div class="mode-card ${state.selectedMode === m.id ? 'selected' : ''}" data-mode="${m.id}">
              <span class="mode-badge" style="background:${m.color}">${m.badge}</span>
              <h3>${m.name}</h3>
              <p>${m.desc}</p>
            </div>
          `).join('')}
        </div>

        <div class="panel-title"><span>2. CHỌN BẢN ĐỒ TÁC CHIẾN 3D</span></div>
        <div class="map-grid">
          ${Object.values(MAPS).map((mp) => `
            <div class="map-card ${state.selectedMap === mp.id ? 'selected' : ''}" data-map="${mp.id}">
              <div class="map-banner ${mp.id}">${mp.name}</div>
              <div class="map-desc">${mp.desc}</div>
            </div>
          `).join('')}
        </div>

        <div class="panel-title"><span>3. CHỌN PHE & VÀO TRẬN</span></div>
        <div class="faction-row">
          <button class="faction-btn gr ${state.selectedTeam === 'GR' ? 'selected' : ''}" data-team="GR">
            <span>🛡 GLOBAL RISK (Cảnh Sát)</span>
            <span style="color:#38bdf8;font-size:11px;">PHÒNG THỦ</span>
          </button>
          <button class="faction-btn bl ${state.selectedTeam === 'BL' ? 'selected' : ''}" data-team="BL">
            <span>☠ BLACK LIST (Bóng Ma)</span>
            <span style="color:#f59e0b;font-size:11px;">TẤN CÔNG</span>
          </button>
        </div>

        <div class="bot-toggle-bar" style="display:flex;align-items:center;justify-content:space-between;background:rgba(15,23,42,0.8);border:1px solid var(--border);border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12.5px;">
          <span>🤖 Tự động bù Bot AI <span class="hide-mob">(Tắt để mở kèo <strong>Solo 1v1 PvP</strong> với bạn bè!)</span></span>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:800;color:${state.botsEnabled ? '#4ade80' : '#f59e0b'};">
            <input id="chk-bots-enabled" type="checkbox" ${state.botsEnabled ? 'checked' : ''} />
            ${state.botsEnabled ? 'BẬT BOT 5v5' : 'SOLO 1v1 (KHÔNG BOT)'}
          </label>
        </div>

        <div class="cta-row">
          <button id="btn-create-online" class="btn-primary">
            ${state.onlineConnected ? '🌐 TẠO PHÒNG ONLINE & CHIẾN NGAY' : '⚔ VÀO TRẬN NGAY (5v5 BOT AI)'}
          </button>
          <button id="btn-quick-solo" class="btn-secondary">⚡ ĐẤU NHANH TỨC THÌ</button>
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">
          <span>PHÒNG ĐẤU ONLINE (MULTIPLAYER)</span>
          <button id="btn-refresh-rooms" class="btn-ghost" style="padding:4px 10px;font-size:11px;">↻ LÀM MỚI</button>
        </div>

        <div class="input-row">
          <input id="join-code-input" class="text-input" placeholder="Nhập mã phòng (VD: X7K2)..." maxlength="6" style="text-transform:uppercase;" />
          <button id="btn-join-code" class="btn-secondary" style="padding:10px 14px;">VÀO PHÒNG</button>
        </div>

        <div class="room-list">
          ${state.rooms.length === 0
            ? `<div style="text-align:center;padding:24px 10px;color:#94a3b8;font-size:13px;">
                Chưa có phòng nào đang mở.<br/>Bấm <strong>TẠO PHÒNG ONLINE</strong> để mở phòng và mời bạn bè vào bắn cùng (tự động bù Bot AI 5v5)!
              </div>`
            : state.rooms.map((r) => `
              <div class="room-item">
                <div>
                  <div><span class="room-code">#${r.code}</span><strong>${r.name}</strong></div>
                  <div style="font-size:11px;color:#94a3b8;">${GAME_MODES[r.mode]?.name || r.mode} • ${MAPS[r.mapId]?.name || r.mapId} • ${r.playerCount}/${r.maxPlayers} người</div>
                </div>
                <button class="btn-primary btn-join-room" data-code="${r.code}" style="padding:7px 12px;font-size:12px;">VÀO</button>
              </div>
            `).join('')}
        </div>

        <div class="lan-box">
          <strong>🌐 CHƠI ONLINE TOÀN CẦU (PC & MOBILE):</strong><br/>
          ${network?.useSupabase
            ? `Đang kết nối <strong style="color:#4ade80;">Supabase Realtime Cloud (Singapore)</strong>! Tạo phòng rồi bấm copy link gửi cho bạn bè trên PC hoặc điện thoại 4G/Wi-Fi để bắn chung ngay!`
            : state.lanUrls.length > 0
              ? `Mở trình duyệt điện thoại vào: <strong style="color:#fde68a;">${state.lanUrls[0]}</strong> rồi nhập mã phòng để đấu Online cùng PC!`
              : `Tự động tối ưu giao diện cảm ứng Dual-Stick + Auto-Fire khi mở trên điện thoại!`}
        </div>
      </div>
    </div>
  `;
}

function bindPlayTab() {
  els.lobby.querySelectorAll('.mode-card').forEach((c) => {
    c.addEventListener('click', () => {
      sound.playUIClick();
      state.selectedMode = c.dataset.mode;
      renderLobby();
    });
  });
  els.lobby.querySelectorAll('.map-card').forEach((c) => {
    c.addEventListener('click', () => {
      sound.playUIClick();
      state.selectedMap = c.dataset.map;
      renderLobby();
    });
  });
  els.lobby.querySelectorAll('.faction-btn').forEach((b) => {
    b.addEventListener('click', () => {
      sound.playUIClick();
      state.selectedTeam = b.dataset.team;
      renderLobby();
    });
  });

  document.getElementById('chk-bots-enabled')?.addEventListener('change', (e) => {
    state.botsEnabled = e.target.checked;
    renderLobby();
  });

  document.getElementById('btn-create-online').addEventListener('click', () => {
    if (network && network.connected) {
      network.createRoom({
        name: progression.profile.nickname,
        roomName: `${GAME_MODES[state.selectedMode].name} - ${progression.profile.nickname}`,
        mode: state.selectedMode,
        mapId: state.selectedMap,
        team: state.selectedTeam,
        weaponId: progression.profile.loadout.primary,
        botsEnabled: state.botsEnabled
      });
    } else {
      launchMatch(null);
    }
  });

  document.getElementById('btn-quick-solo').addEventListener('click', () => launchMatch(null));

  document.getElementById('btn-refresh-rooms').addEventListener('click', () => {
    sound.playUIClick();
    if (network?.connected) network.requestRooms();
    else showToast('Đang kết nối máy chủ...');
  });

  document.getElementById('btn-join-code').addEventListener('click', () => {
    const code = document.getElementById('join-code-input').value.trim().toUpperCase();
    if (!code) return showToast('Vui lòng nhập mã phòng!');
    if (!network?.connected) return showToast('Chưa kết nối máy chủ Online!');
    network.joinRoom({
      code,
      name: progression.profile.nickname,
      team: state.selectedTeam,
      weaponId: progression.profile.loadout.primary
    });
  });

  els.lobby.querySelectorAll('.btn-join-room').forEach((btn) => {
    btn.addEventListener('click', () => {
      network.joinRoom({
        code: btn.dataset.code,
        name: progression.profile.nickname,
        team: state.selectedTeam,
        weaponId: progression.profile.loadout.primary
      });
    });
  });
}

function getCatalogWeapons(onlyOwned = false) {
  const ownedSet = new Set(progression.profile.ownedWeapons);
  return Object.values(WEAPONS).filter((w) => {
    if (w.category === 'special') return false;
    if (onlyOwned && !ownedSet.has(w.id)) return false;
    if (state.weaponCategory !== 'all' && w.category !== state.weaponCategory) return false;
    return true;
  });
}

function render3DShowcaseCard(weaponId) {
  const p = progression.profile;
  const w = WEAPONS[weaponId] || WEAPONS.m4a1_transformer;
  const owned = p.ownedWeapons.includes(w.id);
  const eqSet = new Set([p.loadout.primary, p.loadout.secondary, p.loadout.melee, p.loadout.grenade]);
  const equipped = eqSet.has(w.id);
  const dmgEff = w.pellets ? `${w.damage}x${w.pellets}` : w.damage;
  const dmgPct = Math.min(100, Math.round(((w.pellets ? w.damage * w.pellets : w.damage) / 176) * 100));
  const rpmPct = Math.min(100, Math.round(((w.fireRate || 100) / 1020) * 100));
  const stabPct = Math.max(18, Math.min(100, Math.round((1 - (w.recoilPitch || 0.015) * 10) * 100)));

  return `
    <div class="shop-showcase">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-family:Orbitron;font-size:11px;color:#38bdf8;letter-spacing:1.2px;">XEM TRƯỚC MÔ HÌNH 3D</span>
        ${w.morphable
          ? `<button id="btn-preview-morph" class="btn-ghost" style="padding:3px 9px;font-size:11px;border-color:#38bdf8;color:#7dd3fc;">${state.previewPhantom ? '🔥 Xem Dạng Đỏ' : '❄ Thử Biến Hình'}</button>`
          : `<span style="font-size:10px;color:#facc15;font-weight:800;">${(w.category || '').toUpperCase()}</span>`}
      </div>
      <div id="preview-3d-stage" class="preview-3d-stage"></div>

      <div style="font-family:Orbitron;font-size:16px;font-weight:900;color:${w.vip ? '#fde047' : '#fff'};">${w.name}</div>
      <p style="font-size:12px;color:#cbd5e1;margin:5px 0 10px;line-height:1.35;">${w.desc}</p>

      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;color:#cbd5e1;margin-bottom:12px;">
        <div>Sát thương (${dmgEff})<div class="stat-bar"><div class="stat-fill" style="width:${dmgPct}%"></div></div></div>
        <div>Tốc độ bắn (${w.fireRate} RPM)<div class="stat-bar"><div class="stat-fill" style="width:${rpmPct}%"></div></div></div>
        <div>Độ ổn định (${stabPct}%) • Băng đạn: ${w.magSize}/${w.reserve}<div class="stat-bar"><div class="stat-fill" style="width:${stabPct}%"></div></div></div>
      </div>

      ${equipped
        ? `<button class="btn-ghost" style="width:100%;border-color:#38bdf8;color:#38bdf8;" disabled>✓ ĐANG TRANG BỊ TRONG BALO</button>`
        : owned
          ? `<button class="btn-secondary btn-equip" data-id="${w.id}" style="width:100%;">TRANG BỊ VÀO Ô [${w.slot}]</button>`
          : `<button class="btn-primary btn-buy-weapon" data-id="${w.id}" style="width:100%;">🛒 MUA NGAY — ${(w.priceGP || 0).toLocaleString()} GP</button>`}
    </div>
  `;
}

function renderShopTab() {
  const p = progression.profile;
  const list = getCatalogWeapons(false);
  const eqSet = new Set([p.loadout.primary, p.loadout.secondary, p.loadout.melee, p.loadout.grenade]);

  return `
    <div class="panel">
      <div class="panel-title">
        <span>🛒 CỬA HÀNG SÚNG QUÂN DỤNG — ĐẦY ĐỦ CÁC THỂ LOẠI</span>
        <span style="color:#facc15;font-family:Orbitron;">Số dư: ${p.gp.toLocaleString()} GP</span>
      </div>

      <div class="cat-bar">
        ${WEAPON_CATEGORIES.map((c) => `
          <button class="cat-pill ${state.weaponCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
        `).join('')}
      </div>

      <div class="shop-layout">
        ${render3DShowcaseCard(state.previewWeaponId)}

        <div class="armory-grid" style="grid-template-columns:repeat(auto-fill,minmax(225px,1fr));">
          ${list.map((w) => {
            const owned = p.ownedWeapons.includes(w.id);
            const equipped = eqSet.has(w.id);
            const selected = state.previewWeaponId === w.id;
            return `
              <div class="weapon-card ${w.vip ? 'vip' : ''} ${equipped ? 'equipped' : ''} ${selected ? 'selected-preview' : ''}" data-preview="${w.id}">
                <div class="weapon-thumb" data-preview="${w.id}">
                  ${renderWeaponSVG(w.id)}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <strong style="font-size:13.5px;color:${w.rarity === 'vvip' ? '#fde047' : w.vip ? '#fb923c' : '#fff'};">${w.name}</strong>
                  <span style="font-size:9.5px;font-weight:800;padding:2px 5px;border-radius:4px;background:${w.vip ? '#f59e0b' : '#334155'};color:${w.vip ? '#000' : '#cbd5e1'};">
                    ${w.morphable ? '⚡VVIP' : (w.category || '').toUpperCase()}
                  </span>
                </div>
                <div style="font-size:11px;color:#94a3b8;">
                  DMG ${w.pellets ? `${w.damage}x${w.pellets}` : w.damage} • ${w.fireRate} RPM • Đạn ${w.magSize}/${w.reserve}
                </div>
                <div style="margin-top:4px;">
                  ${equipped
                    ? `<button class="btn-ghost" style="width:100%;padding:7px;font-size:12px;border-color:#38bdf8;color:#38bdf8;" disabled>✓ ĐANG CẦM</button>`
                    : owned
                      ? `<button class="btn-secondary btn-equip" data-id="${w.id}" style="width:100%;padding:7px;font-size:12px;">TRANG BỊ</button>`
                      : `<button class="btn-primary btn-buy-weapon" data-id="${w.id}" style="width:100%;padding:7px;font-size:12px;">MUA ${(w.priceGP || 0).toLocaleString()} GP</button>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function bindWeaponCatalogActions() {
  const stage = document.getElementById('preview-3d-stage');
  if (stage) {
    weaponPreview3D.mount(stage, state.previewWeaponId, state.previewPhantom);
  }

  const morphBtn = document.getElementById('btn-preview-morph');
  if (morphBtn) {
    morphBtn.addEventListener('click', () => {
      sound.playUIClick();
      state.previewPhantom = !state.previewPhantom;
      renderLobby();
    });
  }

  els.lobby.querySelectorAll('.cat-pill').forEach((b) => {
    b.addEventListener('click', () => {
      sound.playUIClick();
      state.weaponCategory = b.dataset.cat;
      renderLobby();
    });
  });

  els.lobby.querySelectorAll('[data-preview]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const wid = card.dataset.preview;
      if (wid && wid !== state.previewWeaponId) {
        sound.playUIClick();
        state.previewWeaponId = wid;
        state.previewPhantom = false;
        renderLobby();
      }
    });
  });

  els.lobby.querySelectorAll('.btn-equip').forEach((b) => {
    b.addEventListener('click', () => {
      sound.playUIClick();
      progression.equipWeapon(b.dataset.id);
      state.previewWeaponId = b.dataset.id;
      showToast(`Đã trang bị ${WEAPONS[b.dataset.id].name} vào Balo!`);
      renderLobby();
    });
  });

  els.lobby.querySelectorAll('.btn-buy-weapon').forEach((b) => {
    b.addEventListener('click', () => {
      const res = progression.buyWeapon(b.dataset.id);
      if (res.ok) {
        sound.playGachaWin();
        state.previewWeaponId = b.dataset.id;
        state.tickerMsg = `[${progression.profile.nickname}] vừa mua thành công [${res.weapon?.name || WEAPONS[b.dataset.id].name}] tại Cửa Hàng!`;
      } else {
        sound.playEmptyClick();
      }
      showToast(res.msg);
      renderLobby();
    });
  });
}

function bindShopTab() {
  bindWeaponCatalogActions();
}

function renderArmoryTab() {
  const p = progression.profile;
  const sub = state.armorySubTab || 'weapons';
  const lo = p.loadout;

  return `
    <div class="panel">
      <div class="panel-title">
        <span>🔫 KHO ĐỒ & BALO TÁC CHIẾN 4 Ô</span>
        <span style="color:#facc15;">GP hiện có: ${p.gp.toLocaleString()} GP</span>
      </div>

      <div class="loadout-bar">
        <div class="loadout-slot"><div style="font-size:10px;color:#38bdf8;font-weight:800;">Ô [1] VŨ KHÍ CHÍNH</div><div style="font-weight:800;font-size:13px;color:#fde047;">${WEAPONS[lo.primary]?.name || '-'}</div></div>
        <div class="loadout-slot"><div style="font-size:10px;color:#38bdf8;font-weight:800;">Ô [2] SÚNG LỤC</div><div style="font-weight:800;font-size:13px;">${WEAPONS[lo.secondary]?.name || '-'}</div></div>
        <div class="loadout-slot"><div style="font-size:10px;color:#38bdf8;font-weight:800;">Ô [3] CẬN CHIẾN</div><div style="font-weight:800;font-size:13px;">${WEAPONS[lo.melee]?.name || '-'}</div></div>
        <div class="loadout-slot"><div style="font-size:10px;color:#38bdf8;font-weight:800;">Ô [4] LỰU ĐẠN</div><div style="font-weight:800;font-size:13px;">${WEAPONS[lo.grenade]?.name || '-'}</div></div>
      </div>

      <div class="subtab-bar">
        <button class="subtab-btn ${sub === 'weapons' ? 'active' : ''}" data-sub="weapons">🔫 VŨ KHÍ ĐÃ SỞ HỮU (${p.ownedWeapons.length})</button>
        <button class="subtab-btn ${sub === 'characters' ? 'active' : ''}" data-sub="characters">🧑‍✈️ NHÂN VẬT VVIP (${(p.ownedCharacters || []).length}/5)</button>
        <button class="subtab-btn ${sub === 'gear' ? 'active' : ''}" data-sub="gear">🛡 TRANG BỊ & PHỤ KIỆN (${(p.equippedGear || []).length}/5)</button>
      </div>

      ${sub === 'weapons' ? renderArmoryWeapons() : ''}
      ${sub === 'characters' ? renderArmoryCharacters() : ''}
      ${sub === 'gear' ? renderArmoryGear() : ''}
    </div>
  `;
}

function renderArmoryWeapons() {
  const p = progression.profile;
  const list = getCatalogWeapons(true);
  const eqSet = new Set([p.loadout.primary, p.loadout.secondary, p.loadout.melee, p.loadout.grenade]);

  return `
    <div class="cat-bar">
      ${WEAPON_CATEGORIES.map((c) => `
        <button class="cat-pill ${state.weaponCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
      `).join('')}
    </div>
    <div class="shop-layout">
      ${render3DShowcaseCard(state.previewWeaponId)}
      <div class="armory-grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr));">
        ${list.length === 0
          ? `<div style="grid-column:1/-1;text-align:center;padding:28px;color:#94a3b8;">Bạn chưa có súng thuộc thể loại này. Vào <strong>🛒 CỬA HÀNG SÚNG</strong> để mua ngay!</div>`
          : list.map((w) => {
            const equipped = eqSet.has(w.id);
            const selected = state.previewWeaponId === w.id;
            return `
              <div class="weapon-card ${w.vip ? 'vip' : ''} ${equipped ? 'equipped' : ''} ${selected ? 'selected-preview' : ''}" data-preview="${w.id}">
                <div class="weapon-thumb" data-preview="${w.id}">${renderWeaponSVG(w.id)}</div>
                <strong style="font-size:13.5px;color:${w.vip ? '#fde047' : '#fff'};">${w.name}</strong>
                <div style="font-size:11px;color:#94a3b8;">DMG ${w.pellets ? `${w.damage}x${w.pellets}` : w.damage} • ${w.fireRate} RPM • Ô [${w.slot}]</div>
                ${equipped
                  ? `<button class="btn-ghost" style="width:100%;padding:7px;font-size:12px;border-color:#38bdf8;color:#38bdf8;" disabled>✓ ĐANG TRANG BỊ</button>`
                  : `<button class="btn-secondary btn-equip" data-id="${w.id}" style="width:100%;padding:7px;font-size:12px;">TRANG BỊ NGAY</button>`}
              </div>
            `;
          }).join('')}
      </div>
    </div>
  `;
}

function renderArmoryCharacters() {
  const p = progression.profile;
  return `
    <div class="armory-grid">
      ${Object.values(CHARACTERS).map((c) => {
        const owned = (p.ownedCharacters || []).includes(c.id);
        const active = p.equippedCharacter === c.id;
        return `
          <div class="weapon-card ${c.rarity === 'vvip' ? 'vip' : ''} ${active ? 'equipped' : ''}">
            <div style="display:flex;gap:12px;align-items:center;">
              <div class="char-thumb">${renderCharacterSVG(c.id)}</div>
              <div style="flex:1;">
                <strong style="font-size:15.5px;color:${c.accent};">${c.name}</strong>
                <div style="font-size:11px;color:#cbd5e1;font-weight:700;">${c.title}</div>
                <span style="display:inline-block;margin-top:4px;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:4px;background:${c.rarity === 'vvip' ? '#f59e0b' : '#334155'};color:${c.rarity === 'vvip' ? '#000' : '#fff'};">${c.rarity.toUpperCase()}</span>
              </div>
            </div>
            <p style="font-size:12px;color:#94a3b8;min-height:34px;">${c.perk}</p>
            <div style="font-size:11px;color:#e2e8f0;display:grid;grid-template-columns:1fr 1fr;gap:4px;">
              <span>⚡ Tốc chạy: +${Math.round((c.speedBonus - 1) * 100)}%</span>
              <span>🦘 Nhảy cao: +${Math.round((c.jumpBonus - 1) * 100)}%</span>
              <span>🔄 Nạp đạn: +${Math.round((c.reloadBonus - 1) * 100)}%</span>
              <span>🛡 Giáp AC: +${c.armorBonus}</span>
            </div>
            <div style="margin-top:6px;">
              ${active
                ? `<button class="btn-ghost" style="width:100%;border-color:#38bdf8;color:#38bdf8;" disabled>✓ ĐANG XUẤT TRẬN</button>`
                : owned
                  ? `<button class="btn-secondary btn-char" data-id="${c.id}" style="width:100%;padding:9px;">CHỌN NHÂN VẬT</button>`
                  : `<button class="btn-primary btn-char" data-id="${c.id}" style="width:100%;padding:9px;font-size:12px;">MỞ KHÓA (${c.priceGP.toLocaleString()} GP)</button>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderArmoryGear() {
  const p = progression.profile;
  return `
    <div class="armory-grid">
      ${Object.values(TACTICAL_GEAR).map((g) => {
        const owned = (p.ownedGear || []).includes(g.id);
        const equipped = (p.equippedGear || []).includes(g.id);
        return `
          <div class="weapon-card ${owned ? 'vip' : ''} ${equipped ? 'equipped' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:15px;color:#fde68a;">${g.icon} ${g.name}</strong>
              <span style="font-size:10px;font-weight:800;color:${equipped ? '#4ade80' : '#94a3b8'};">${equipped ? 'ĐANG BẬT' : owned ? 'ĐÃ SỞ HỮU' : 'CỬA HÀNG'}</span>
            </div>
            <p style="font-size:12px;color:#cbd5e1;min-height:46px;">${g.desc}</p>
            <div style="margin-top:6px;">
              ${equipped
                ? `<button class="btn-ghost btn-gear" data-id="${g.id}" style="width:100%;border-color:#4ade80;color:#4ade80;">✓ ĐANG TRANG BỊ (Bấm để tháo)</button>`
                : owned
                  ? `<button class="btn-secondary btn-gear" data-id="${g.id}" style="width:100%;padding:9px;">TRANG BỊ NGAY</button>`
                  : `<button class="btn-primary btn-gear" data-id="${g.id}" style="width:100%;padding:9px;font-size:12px;">MUA VĨNH VIỄN (${g.priceGP.toLocaleString()} GP)</button>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindArmoryTab() {
  els.lobby.querySelectorAll('.subtab-btn').forEach((b) => {
    b.addEventListener('click', () => {
      sound.playUIClick();
      state.armorySubTab = b.dataset.sub;
      renderLobby();
    });
  });
  if (state.armorySubTab === 'weapons') {
    bindWeaponCatalogActions();
  }
  els.lobby.querySelectorAll('.btn-char').forEach((b) => {
    b.addEventListener('click', () => {
      const res = progression.buyOrEquipCharacter(b.dataset.id);
      if (res.ok) {
        if (res.unlocked) sound.playGachaWin();
        else sound.playUIClick();
      }
      showToast(res.msg);
      renderLobby();
    });
  });
  els.lobby.querySelectorAll('.btn-gear').forEach((b) => {
    b.addEventListener('click', () => {
      const res = progression.buyOrToggleGear(b.dataset.id);
      if (res.ok) {
        if (res.unlocked) sound.playGachaWin();
        else sound.playUIClick();
      }
      showToast(res.msg);
      renderLobby();
    });
  });
}

function renderGachaTab() {
  const p = progression.profile;
  const gp = p.gp;
  const res = state.lastGachaResult;
  const tokens = p.vvipSelectTokens || 0;
  const pity = (p.gachaSpins || 0) % 5;

  return `
    <div class="gacha-stage">
      <div style="font-family:Orbitron;font-size:21px;font-weight:900;color:#fde047;">
        BÁU VẬT QCMM & ROYAL BOX — QUAY NỔ HŨ VŨ KHÍ VVIP
      </div>
      <p style="font-size:13px;color:#cbd5e1;margin-top:6px;">
        Mở khóa M4A1-S Transformer, QBZ-03 Demonic Beast, Scar Light-S Bạch Hổ, AK-47-K Fury Beast, COP .357 Huyền Long, B.C Axe VVIP!
      </p>

      <div id="gacha-box" class="gacha-box ${state.gachaSpinning ? 'spinning' : ''}">
        ${state.gachaSpinning ? '⚡' : res ? '★' : 'VVIP'}
      </div>

      ${res && !state.gachaSpinning ? `
        <div style="margin:12px auto;max-width:460px;background:rgba(15,23,42,0.92);border:1.5px solid #facc15;border-radius:10px;padding:12px;">
          <div style="font-size:11px;color:#38bdf8;font-weight:800;">
            ${res.isDuplicate ? 'TRÙNG VŨ KHÍ — HOÀN 550 GP!' : '🎉 CHÚC MỪNG MỞ KHÓA & TỰ ĐỘNG TRANG BỊ!'}
            ${res.bonusToken ? ' • +1 HỘP TỰ CHỌN VVIP!' : ''}
          </div>
          <div style="font-family:Orbitron;font-size:18px;font-weight:900;color:#fde047;margin-top:4px;">${res.weapon.name}</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">${res.weapon.desc}</div>
        </div>
      ` : ''}

      <div style="margin-top:16px;display:flex;justify-content:center;gap:14px;align-items:center;flex-wrap:wrap;">
        <button id="btn-spin-gacha" class="btn-primary" ${state.gachaSpinning || gp < 1000 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
          🎲 QUAY QCMM (1,000 GP)
        </button>
        <span style="font-weight:800;color:#facc15;">Hiện có: ${gp.toLocaleString()} GP</span>
        <span style="font-size:12px;color:#38bdf8;font-weight:700;">Bảo hiểm Hộp Tự Chọn: ${pity}/5 lượt</span>
      </div>
    </div>

    <div class="vvip-box-frame">
      <div class="panel-title" style="margin-bottom:4px;">
        <span>📦 [VVIP WEAPON SELECT BOX] — HỘP TỰ CHỌN VŨ KHÍ ĐỈNH CAO</span>
        <span style="color:${tokens > 0 ? '#4ade80' : '#94a3b8'};">Đang có: ${tokens} Hộp Tự Chọn</span>
      </div>
      <p style="font-size:12px;color:#cbd5e1;">
        Mỗi người chơi được tặng sẵn <strong>1 Hộp Tự Chọn VVIP</strong> (và nhận thêm 1 hộp sau mỗi 5 lượt quay QCMM). Bấm chọn ngay 1 siêu phẩm bên dưới để sở hữu vĩnh viễn!
      </p>
      <div class="vvip-select-grid">
        ${VVIP_SELECT_WEAPONS.map((wid) => {
          const w = WEAPONS[wid];
          const owned = p.ownedWeapons.includes(wid);
          return `
            <div class="vvip-select-card">
              <div>
                <div style="font-weight:900;font-size:13.5px;color:#fde047;">${w.name}</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:3px;">DMG ${w.damage} • ${w.fireRate} RPM ${w.morphable ? '• ⚡ Biến Hình [F]' : ''}</div>
              </div>
              ${owned
                ? `<button class="btn-ghost" style="width:100%;padding:6px;font-size:11.5px;color:#4ade80;" disabled>✓ ĐÃ SỞ HỮU</button>`
                : `<button class="btn-primary btn-claim-select" data-id="${wid}" style="width:100%;padding:7px;font-size:11.5px;" ${tokens <= 0 ? 'disabled' : ''}>
                    ${tokens > 0 ? 'CHỌN NHẬN NGAY' : 'CẦN 1 HỘP TỰ CHỌN'}
                  </button>`}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="cf-ticker">★ ${state.tickerMsg}</div>
  `;
}

function bindGachaTab() {
  const btn = document.getElementById('btn-spin-gacha');
  if (btn) {
    btn.addEventListener('click', () => {
      if (state.gachaSpinning) return;
      sound.playUIClick();
      state.gachaSpinning = true;
      renderLobby();
      setTimeout(() => {
        const result = progression.spinGacha(1000);
        state.gachaSpinning = false;
        if (result.ok) {
          state.lastGachaResult = result;
          state.tickerMsg = `[${progression.profile.nickname}] vừa quay trúng [${result.weapon.name}] từ QCMM!`;
          sound.playGachaWin();
        } else {
          showToast(result.reason);
        }
        renderLobby();
      }, 900);
    });
  }

  els.lobby.querySelectorAll('.btn-claim-select').forEach((b) => {
    b.addEventListener('click', () => {
      const res = progression.claimSelectBoxWeapon(b.dataset.id);
      if (res.ok) {
        sound.playGachaWin();
        state.tickerMsg = `[${progression.profile.nickname}] vừa mở Hộp Tự Chọn nhận [${res.weapon.name}]!`;
        showToast(`🎉 Đã nhận & trang bị ${res.weapon.name}!`);
        renderLobby();
      } else {
        showToast(res.msg);
      }
    });
  });
}

async function loadLeaderboardData() {
  await cloud.pushProfile();
  const res = await cloud.fetchLeaderboard(20);
  state.leaderboard = res.rows || [];
  state.leaderboardLoaded = true;
  if (state.tab === 'rank') renderLobby();
}

function renderRankTab() {
  const syncCode = cloud.getSyncCode();
  const p = progression.profile;
  return `
    <div class="play-grid">
      <div class="panel">
        <div class="panel-title">
          <span>🏆 BẢNG XẾP HẠNG SÁT THỦ TOÀN CẦU (SUPABASE CLOUD)</span>
          <button id="btn-refresh-lb" class="btn-ghost" style="padding:4px 10px;font-size:11px;">↻ CẬP NHẬT</button>
        </div>
        <table class="sb-table">
          <thead>
            <tr><th>#</th><th>Chiến Binh</th><th>Hạ Gục</th><th>Headshot</th><th>Thắng</th></tr>
          </thead>
          <tbody>
            ${state.leaderboard.length === 0
              ? `<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:18px;">Đang đồng bộ Bảng Xếp Hạng Cloud...</td></tr>`
              : state.leaderboard.map((r, i) => `
                <tr class="${r.player_id === p.playerId ? 'me' : ''}">
                  <td style="font-weight:900;color:${i === 0 ? '#facc15' : i === 1 ? '#e2e8f0' : i === 2 ? '#fb923c' : '#94a3b8'};">${i + 1}</td>
                  <td style="font-weight:800;">${r.nickname}</td>
                  <td style="color:#38bdf8;font-weight:800;">${r.kills}</td>
                  <td style="color:#facc15;">${r.headshots}</td>
                  <td>${r.wins}</td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="panel">
          <div class="panel-title"><span>🎁 NHẬP GIFTCODE NHẬN GP & HỘP VVIP</span></div>
          <p style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
            Mã quà tặng đang mở: <strong style="color:#fde047;">DOTKICH</strong> • <strong style="color:#fde047;">VVIP2026</strong> • <strong style="color:#fde047;">SHADOWCF</strong> • <strong style="color:#fde047;">TANTHU</strong>
          </p>
          <div class="input-row">
            <input id="giftcode-input" class="text-input" placeholder="Nhập mã Giftcode (VD: VVIP2026)..." style="text-transform:uppercase;" />
            <button id="btn-redeem-gc" class="btn-primary" style="padding:10px 16px;">NHẬN QUÀ</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-title"><span>☁ ĐỒNG BỘ TÀI KHOẢN PC ↔ MOBILE (CLOUD SAVE)</span></div>
          <p style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">
            Mã đồng bộ của bạn: <strong style="font-family:Orbitron;color:#4ade80;font-size:15px;">${syncCode}</strong>
          </p>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button id="btn-cloud-push" class="btn-secondary" style="flex:1;padding:9px;font-size:12px;">⬆ LƯU LÊN CLOUD</button>
            <button id="btn-copy-sync" class="btn-ghost" style="padding:9px;font-size:12px;">📋 COPY MÃ</button>
          </div>
          <div class="input-row" style="margin-bottom:0;">
            <input id="sync-code-input" class="text-input" placeholder="Nhập mã từ thiết bị khác (CF-...)..." style="text-transform:uppercase;" />
            <button id="btn-cloud-pull" class="btn-primary" style="padding:9px 14px;font-size:12px;">⬇ TẢI VỀ</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindRankTab() {
  document.getElementById('btn-refresh-lb')?.addEventListener('click', () => {
    sound.playUIClick();
    loadLeaderboardData();
  });
  document.getElementById('btn-redeem-gc')?.addEventListener('click', async () => {
    const code = document.getElementById('giftcode-input').value;
    const res = await cloud.redeemGiftcode(code);
    if (res.ok) sound.playGachaWin();
    else sound.playEmptyClick();
    showToast(res.msg);
    renderLobby();
  });
  document.getElementById('btn-cloud-push')?.addEventListener('click', async () => {
    const res = await cloud.pushProfile();
    showToast(res.ok ? '☁ Đã lưu toàn bộ kho đồ & GP lên Cloud!' : 'Chưa kết nối Cloud!');
  });
  document.getElementById('btn-copy-sync')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(cloud.getSyncCode());
    showToast(`Đã sao chép mã đồng bộ ${cloud.getSyncCode()}!`);
  });
  document.getElementById('btn-cloud-pull')?.addEventListener('click', async () => {
    const code = document.getElementById('sync-code-input').value;
    const res = await cloud.pullBySyncCode(code);
    if (res.ok) sound.playGachaWin();
    showToast(res.msg);
    renderLobby();
  });
}

function renderSettingsTab() {
  const p = progression.profile;
  const s = p.settings;
  return `
    <div class="play-grid">
      <div class="panel">
        <div class="panel-title"><span>NHIỆM VỤ NGÀY — NHẬN GP MIỄN PHÍ</span></div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${p.dailyMissions.map((m) => {
            const done = m.progress >= m.target;
            return `
              <div class="room-item">
                <div>
                  <div style="font-weight:800;">${m.title}</div>
                  <div style="font-size:12px;color:#94a3b8;">Tiến độ: ${m.progress}/${m.target} • Thưởng: <strong style="color:#facc15;">+${m.rewardGP} GP</strong></div>
                </div>
                ${m.claimed
                  ? `<span style="color:#4ade80;font-weight:800;font-size:12px;">✓ ĐÃ NHẬN</span>`
                  : done
                    ? `<button class="btn-primary btn-claim-mission" data-id="${m.id}" style="padding:8px 12px;font-size:12px;">NHẬN GP</button>`
                    : `<span style="color:#64748b;font-size:12px;">Đang làm</span>`}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-title"><span>HỒ SƠ & CÀI ĐẶT ĐIỀU KHIỂN (PC & MOBILE)</span></div>
        <div style="display:flex;flex-direction:column;gap:12px;font-size:13px;">
          <div>
            <label style="display:block;margin-bottom:4px;color:#94a3b8;">Tên nhân vật trong game:</label>
            <div class="input-row" style="margin-bottom:0;">
              <input id="set-nickname" class="text-input" value="${p.nickname}" maxlength="18" />
              <button id="btn-save-name" class="btn-secondary" style="padding:8px 14px;">LƯU</button>
            </div>
          </div>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Độ nhạy ngắm (${s.sensitivity.toFixed(1)})</span>
            <input id="set-sens" type="range" min="0.3" max="2.5" step="0.1" value="${s.sensitivity}" />
          </label>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Âm lượng hiệu ứng (${Math.round(s.volume * 100)}%)</span>
            <input id="set-vol" type="range" min="0" max="1" step="0.05" value="${s.volume}" />
          </label>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Chất lượng đồ họa 3D (Tối ưu FPS)</span>
            <select id="set-graphics" class="text-input" style="max-width:190px;padding:6px 10px;">
              <option value="high" ${s.graphics === 'high' ? 'selected' : ''}>Cao (HDR Bloom + Bóng)</option>
              <option value="medium" ${s.graphics === 'medium' ? 'selected' : ''}>Trung Bình (Tắt Bloom)</option>
              <option value="low" ${s.graphics === 'low' ? 'selected' : ''}>Thấp (60FPS Máy Yếu)</option>
            </select>
          </label>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Chế độ nút cảm ứng Mobile</span>
            <select id="set-mobile" class="text-input" style="max-width:170px;padding:6px 10px;">
              <option value="auto" ${s.mobileControls === 'auto' ? 'selected' : ''}>Tự động nhận diện</option>
              <option value="on" ${s.mobileControls === 'on' ? 'selected' : ''}>Luôn bật (Test Mobile)</option>
              <option value="off" ${s.mobileControls === 'off' ? 'selected' : ''}>Tắt (Chỉ PC)</option>
            </select>
          </label>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Tự động bắn khi tâm vào địch (Mobile)</span>
            <input id="set-autofire" type="checkbox" ${s.autoFireMobile ? 'checked' : ''} />
          </label>

          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>Hỗ trợ ghìm tâm Aim Assist (Mobile)</span>
            <input id="set-aimassist" type="checkbox" ${s.aimAssist ? 'checked' : ''} />
          </label>
        </div>
      </div>
    </div>
  `;
}

function bindSettingsTab() {
  els.lobby.querySelectorAll('.btn-claim-mission').forEach((b) => {
    b.addEventListener('click', () => {
      const reward = progression.claimMission(b.dataset.id);
      if (reward > 0) {
        sound.playGachaWin();
        showToast(`Đã nhận +${reward} GP!`);
        renderLobby();
      }
    });
  });

  document.getElementById('btn-save-name').addEventListener('click', () => {
    const val = document.getElementById('set-nickname').value;
    progression.setNickname(val);
    showToast(`Đã đổi tên thành ${progression.profile.nickname}!`);
    renderLobby();
  });

  document.getElementById('set-sens').addEventListener('input', (e) => {
    progression.updateSetting('sensitivity', parseFloat(e.target.value));
    renderLobby();
  });
  document.getElementById('set-vol').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    progression.updateSetting('volume', v);
    sound.setVolume(v);
    renderLobby();
  });
  document.getElementById('set-graphics')?.addEventListener('change', (e) => {
    progression.updateSetting('graphics', e.target.value);
    engine.applyGraphicsQuality(e.target.value);
    showToast('Đã áp dụng cấu hình đồ họa 3D mới!');
  });
  document.getElementById('set-mobile').addEventListener('change', (e) => {
    progression.updateSetting('mobileControls', e.target.value);
    showToast('Đã cập nhật chế độ điều khiển Mobile!');
  });
  document.getElementById('set-autofire').addEventListener('change', (e) => {
    progression.updateSetting('autoFireMobile', e.target.checked);
  });
  document.getElementById('set-aimassist').addEventListener('change', (e) => {
    progression.updateSetting('aimAssist', e.target.checked);
  });
}

// Boot Application
initCore();
renderLobby();
