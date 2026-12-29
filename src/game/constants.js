// ============================================================
// SHADOW STRIKE: ĐỘT KÍCH ONLINE V4.0
// Full Categorized Arsenal (Rifle, Sniper, SMG, Shotgun, MG,
// Pistol, Melee, Grenades), Shop Prices, VVIP Characters & Gear
// ============================================================

export const GAME_MODES = {
  tdm: {
    id: 'tdm',
    name: 'ĐẤU ĐỘI 5v5',
    enName: 'TEAM DEATHMATCH',
    desc: 'Giao tranh tốc độ cao. Đội đạt 40 mạng đầu tiên chiến thắng!',
    targetKills: 40,
    durationSec: 420,
    respawnSec: 2.5,
    badge: 'CLASSIC',
    color: '#f59e0b'
  },
  c4: {
    id: 'c4',
    name: 'ĐẶT BOM C4',
    enName: 'SEARCH & DESTROY',
    desc: 'Black List đặt C4 tại Site A/B — Global Risk gỡ bom trước khi nổ (35s)!',
    targetRounds: 5,
    roundDurationSec: 105,
    c4FuseSec: 35,
    plantSec: 3.0,
    defuseSec: 4.0,
    badge: 'TACTICAL',
    color: '#ef4444'
  },
  zombie: {
    id: 'zombie',
    name: 'ZOMBIE TỐI THƯỢNG',
    enName: 'SUPREME MUTATION',
    desc: 'Hòm Tiếp Tế + Chúa Quỷ Huyết Ma! Chiến binh cuối hóa HERO cầm Song Kiếm Quang Năng & Railgun!',
    targetRounds: 3,
    roundDurationSec: 120,
    infectionDelaySec: 7,
    badge: 'TỐI THƯỢNG',
    color: '#a855f7'
  },
  ghost: {
    id: 'ghost',
    name: 'GHOST BÓNG MA',
    enName: 'GHOST MODE',
    desc: 'Huyền thoại Đột Kích! Black List đứng yên tàng hình 96% cầm dao đi đặt C4 — Global Risk nghe tiếng thở săn lùng!',
    targetRounds: 5,
    roundDurationSec: 110,
    c4FuseSec: 35,
    plantSec: 3.0,
    defuseSec: 4.0,
    badge: 'STEALTH',
    color: '#22d3ee'
  },
  sniper: {
    id: 'sniper',
    name: 'ĐẤU TỈA (SNIPER)',
    enName: 'SNIPER ONLY',
    desc: 'Chỉ dùng Súng Bắn Tỉa (AWM / Barrett / M200) & Cận chiến — Vẩy tâm 1 phát 1 mạng!',
    targetKills: 30,
    durationSec: 360,
    respawnSec: 2.0,
    badge: '1-SHOT',
    color: '#38bdf8'
  },
  melee: {
    id: 'melee',
    name: 'ĐẤU DAO (MELEE)',
    enName: 'KNIFE ARENA',
    desc: 'Đấu trường Cận Chiến thuần túy — Kukri, Katana Gold Dragon & Rìu chiến B.C Axe!',
    targetKills: 25,
    durationSec: 300,
    respawnSec: 1.8,
    badge: 'CẬN CHIẾN',
    color: '#f43f5e'
  }
};

export const MAPS = {
  crossroad: {
    id: 'crossroad',
    name: 'NGÃ TƯ TỬ THẦN',
    enName: 'CROSSROAD ARENA',
    desc: 'Bản đồ huyền thoại Đột Kích — đối xứng cực nhanh, đấu súng liên hồi!',
    theme: 'desert-industrial',
    size: { w: 62, d: 62 },
    skyTop: 0x1a2842,
    skyBottom: 0xd49b6a,
    fogColor: 0x2a3345,
    fogDensity: 0.009,
    sunColor: 0xffd7a1,
    ambientColor: 0x6b7c93,
    modes: ['tdm', 'c4', 'zombie']
  },
  depot: {
    id: 'depot',
    name: 'KHO HÀNG 09',
    enName: 'CARGO DEPOT 09',
    desc: 'Boong tàu container GLOBAL RISK xếp chồng, cầu thang bắn tỉa & CQB kịch tính.',
    theme: 'industrial-depot',
    size: { w: 72, d: 56 },
    skyTop: 0x101c2e,
    skyBottom: 0x456080,
    fogColor: 0x1b2838,
    fogDensity: 0.0085,
    sunColor: 0xdbeafe,
    ambientColor: 0x60748a,
    modes: ['tdm', 'c4', 'zombie']
  },
  citadel: {
    id: 'citadel',
    name: 'PHÁO ĐÀI BÓNG ĐÊM',
    enName: 'NEON CITADEL',
    desc: 'Căn cứ công nghệ cao về đêm với Site A/B rực sáng neon và tháp radar.',
    theme: 'cyber-night',
    size: { w: 74, d: 74 },
    skyTop: 0x050814,
    skyBottom: 0x162447,
    fogColor: 0x0c1324,
    fogDensity: 0.01,
    sunColor: 0x818cf8,
    ambientColor: 0x3b4d70,
    modes: ['tdm', 'c4', 'zombie']
  }
};

export const FACTIONS = {
  GR: {
    id: 'GR',
    name: 'GLOBAL RISK',
    short: 'GR',
    color: '#38bdf8',
    hex: 0x2563eb,
    visorHex: 0x38bdf8,
    armorHex: 0x1e3a5f
  },
  BL: {
    id: 'BL',
    name: 'BLACK LIST',
    short: 'BL',
    color: '#f97316',
    hex: 0xd97706,
    visorHex: 0xfb923c,
    armorHex: 0x432b1c
  },
  MUTANT: {
    id: 'MUTANT',
    name: 'HUYẾT MA TỐI THƯỢNG',
    short: 'BOSS',
    color: '#e879f9',
    hex: 0xa21caf,
    visorHex: 0xf43f5e,
    armorHex: 0x3b0764
  },
  HERO: {
    id: 'HERO',
    name: 'CHIẾN BINH TỐI THƯỢNG',
    short: 'HERO',
    color: '#facc15',
    hex: 0xeab308,
    visorHex: 0x22d3ee,
    armorHex: 0x1e293b
  }
};

export const WEAPON_CATEGORIES = [
  { id: 'all', label: 'Tất Cả' },
  { id: 'rifle', label: 'Súng Trường (Rifle)' },
  { id: 'sniper', label: 'Bắn Tỉa (Sniper)' },
  { id: 'smg', label: 'Tiểu Liên (SMG)' },
  { id: 'shotgun', label: 'Shotgun' },
  { id: 'mg', label: 'Súng Máy (MG)' },
  { id: 'pistol', label: 'Súng Lục' },
  { id: 'melee', label: 'Cận Chiến' },
  { id: 'grenade', label: 'Lựu Đạn' }
];

export const CHARACTERS = {
  swat: {
    id: 'swat',
    name: 'SWAT Vanguard',
    title: 'Đặc Nhiệm Mặc Định',
    rarity: 'common',
    priceGP: 0,
    speedBonus: 1.0,
    jumpBonus: 1.0,
    reloadBonus: 1.0,
    armorBonus: 0,
    gpBonus: 1.0,
    gloveStyle: 'tactical',
    accent: '#38bdf8',
    perk: 'Cân bằng toàn diện cho mọi chiến trường.'
  },
  hera: {
    id: 'hera',
    name: 'Hera VVIP',
    title: 'Nữ Đặc Nhiệm Hoàng Gia',
    rarity: 'vvip',
    priceGP: 2200,
    speedBonus: 1.1,
    jumpBonus: 1.05,
    reloadBonus: 1.08,
    armorBonus: 10,
    gpBonus: 1.2,
    gloveStyle: 'hera',
    accent: '#f43f5e',
    perk: '+10% tốc chạy, +8% nạp đạn, +10 AC & +20% GP mỗi trận!'
  },
  wildwest: {
    id: 'wildwest',
    name: 'Wild West VVIP',
    title: 'Xạ Thủ Viễn Tây',
    rarity: 'vvip',
    priceGP: 2200,
    speedBonus: 1.05,
    jumpBonus: 1.0,
    reloadBonus: 1.18,
    armorBonus: 15,
    gpBonus: 1.25,
    gloveStyle: 'leather',
    accent: '#f59e0b',
    perk: '+18% tốc độ nạp đạn siêu tốc, +15 AC & +25% GP!'
  },
  ciripunk: {
    id: 'ciripunk',
    name: 'Ciripunk VVIP',
    title: 'Sát Thủ Cyberpunk',
    rarity: 'vvip',
    priceGP: 2600,
    speedBonus: 1.08,
    jumpBonus: 1.08,
    reloadBonus: 1.1,
    armorBonus: 30,
    gpBonus: 1.25,
    gloveStyle: 'cyber',
    accent: '#c084fc',
    perk: '+30 Giáp tối đa (130 AC), tay găng công nghệ neon & +8% tốc chạy!'
  },
  aeromancer: {
    id: 'aeromancer',
    name: 'Aeromancer VVIP',
    title: 'Chiến Binh Phong Linh',
    rarity: 'vvip',
    priceGP: 2600,
    speedBonus: 1.12,
    jumpBonus: 1.18,
    reloadBonus: 1.12,
    armorBonus: 15,
    gpBonus: 1.2,
    gloveStyle: 'aero',
    accent: '#22d3ee',
    perk: 'Nhảy cao +18% (trùm leo thùng Zombie!), +12% tốc chạy & nạp đạn!'
  }
};

export const TACTICAL_GEAR = {
  vvip_armor: {
    id: 'vvip_armor',
    name: 'Giáp & Mũ Chống Đạn VVIP',
    icon: '🛡',
    priceGP: 900,
    desc: '+25 Giáp tối đa (AC) và giảm 30% sát thương Headshot địch bắn vào.'
  },
  awakening_elixir: {
    id: 'awakening_elixir',
    name: 'Nước Thức Tỉnh (Hồi Máu [H])',
    icon: '🧪',
    priceGP: 1100,
    desc: 'Bấm phím [H] hoặc nút 🧪 để hồi ngay +55 HP & +35 AC giữa giao tranh (hồi chiêu 20s)!'
  },
  red_dragon_doll: {
    id: 'red_dragon_doll',
    name: 'Búp Bê Red Dragon Doll',
    icon: '🐉',
    priceGP: 1000,
    desc: '+20% sát thương lên Huyết Ma Zombie & +25% GP thưởng sau trận!'
  },
  hit_effect_bam: {
    id: 'hit_effect_bam',
    name: 'Hit Effect "BAM! WOAH!"',
    icon: '💥',
    priceGP: 800,
    desc: 'Bật hiệu ứng nổ chữ comic BAM! / CRIT! / HEADSHOT! cực cháy khi bắn trúng địch!'
  },
  anti_flash_goggles: {
    id: 'anti_flash_goggles',
    name: 'Kính Tàng Hình & Radar Mở Rộng',
    icon: '🕶',
    priceGP: 850,
    desc: 'Tăng 40% tầm quét kẻ địch trên Radar chiến thuật và giảm rung màn hình khi trúng đạn.'
  }
};

export const WEAPONS = {
  // ================= RIFLES =================
  m4a1: {
    id: 'm4a1', slot: 1, type: 'rifle', category: 'rifle',
    name: 'M4A1-S Tactical', damage: 31, headMult: 3.1, fireRate: 640,
    magSize: 35, reserve: 140, reloadTime: 1.9,
    spreadBase: 0.008, spreadMove: 0.025, spreadAds: 0.0025,
    recoilPitch: 0.015, recoilYaw: 0.006, range: 145, auto: true, adsFov: 52, silenced: true,
    priceGP: 0, rarity: 'common', skinStyle: 'tactical',
    desc: 'Giảm thanh siêu ổn định, giật nhẹ, chuẩn xác tầm trung.'
  },
  ak47: {
    id: 'ak47', slot: 1, type: 'rifle', category: 'rifle',
    name: 'AK-47 Classic', damage: 40, headMult: 3.4, fireRate: 560,
    magSize: 30, reserve: 120, reloadTime: 2.15,
    spreadBase: 0.012, spreadMove: 0.032, spreadAds: 0.0038,
    recoilPitch: 0.024, recoilYaw: 0.011, range: 150, auto: true, adsFov: 54, silenced: false,
    priceGP: 0, rarity: 'common', skinStyle: 'wood',
    desc: 'Huyền thoại 1 viên vỡ mũ — sát thương cực cao!'
  },
  m4a1_transformer: {
    id: 'm4a1_transformer', slot: 1, type: 'rifle', category: 'rifle',
    name: 'M4A1-S Transformer VVIP', damage: 38, headMult: 3.4, fireRate: 700,
    magSize: 42, reserve: 168, reloadTime: 1.45,
    spreadBase: 0.0055, spreadMove: 0.017, spreadAds: 0.0015,
    recoilPitch: 0.011, recoilYaw: 0.0045, range: 160, auto: true, adsFov: 50, silenced: true,
    vip: true, morphable: true, priceGP: 2800, rarity: 'vvip', skinStyle: 'transformer_fire',
    desc: 'Bấm [F] BIẾN HÌNH trực tiếp: Hỏa Ngục Đỏ (+12% DMG) ↔ Hologram Băng Xanh (+15% RPM)!'
  },
  qbz03_demonic: {
    id: 'qbz03_demonic', slot: 1, type: 'rifle', category: 'rifle',
    name: 'QBZ-03 Demonic Beast VVIP', damage: 41, headMult: 3.5, fireRate: 670,
    magSize: 40, reserve: 160, reloadTime: 1.5,
    spreadBase: 0.006, spreadMove: 0.018, spreadAds: 0.0016,
    recoilPitch: 0.012, recoilYaw: 0.005, range: 160, auto: true, adsFov: 50, silenced: false,
    vip: true, morphable: true, priceGP: 3200, rarity: 'vvip', skinStyle: 'demonic',
    desc: 'Siêu phẩm quốc dân Đột Kích VN — sấy như laser, sát thương cực gắt!'
  },
  scar_white_tiger: {
    id: 'scar_white_tiger', slot: 1, type: 'rifle', category: 'rifle',
    name: 'Scar Light-S Bạch Hổ VVIP', damage: 39, headMult: 3.45, fireRate: 660,
    magSize: 38, reserve: 152, reloadTime: 1.48,
    spreadBase: 0.005, spreadMove: 0.016, spreadAds: 0.0014,
    recoilPitch: 0.010, recoilYaw: 0.004, range: 165, auto: true, adsFov: 48, silenced: true,
    vip: true, morphable: true, priceGP: 3000, rarity: 'vvip', skinStyle: 'white_tiger',
    desc: 'Bạch Hổ Trắng-Vàng cực đầm, giật gần như bằng 0 khi ngắm!'
  },
  g36c_cyber: {
    id: 'g36c_cyber', slot: 1, type: 'rifle', category: 'rifle',
    name: 'G36C Cyber Mirage VVIP', damage: 36, headMult: 3.3, fireRate: 730,
    magSize: 40, reserve: 160, reloadTime: 1.42,
    spreadBase: 0.0065, spreadMove: 0.018, spreadAds: 0.0018,
    recoilPitch: 0.011, recoilYaw: 0.005, range: 150, auto: true, adsFov: 46, silenced: true,
    vip: true, morphable: true, priceGP: 2600, rarity: 'vvip', skinStyle: 'cyber_mirage',
    desc: 'Súng công nghệ Cyber Mirage sắc màu neon — tốc độ xả đạn 730 RPM!'
  },
  hk417_phoenix: {
    id: 'hk417_phoenix', slot: 1, type: 'rifle', category: 'rifle',
    name: 'HK417 Phoenix Dragon VVIP', damage: 46, headMult: 3.8, fireRate: 540,
    magSize: 34, reserve: 136, reloadTime: 1.6,
    spreadBase: 0.005, spreadMove: 0.02, spreadAds: 0.0012,
    recoilPitch: 0.018, recoilYaw: 0.006, range: 175, auto: true, adsFov: 48, silenced: false,
    vip: true, priceGP: 2900, rarity: 'vvip', skinStyle: 'phoenix',
    desc: 'Vua Tap 1 viên vỡ mũ — sát thương cơ bản cao nhất dòng Rifle!'
  },
  ak47_inferno: {
    id: 'ak47_inferno', slot: 1, type: 'rifle', category: 'rifle',
    name: 'AK-47-K Fury Beast VVIP', damage: 44, headMult: 3.65, fireRate: 600,
    magSize: 38, reserve: 152, reloadTime: 1.55,
    spreadBase: 0.0085, spreadMove: 0.022, spreadAds: 0.002,
    recoilPitch: 0.018, recoilYaw: 0.007, range: 160, auto: true, adsFov: 52, silenced: false,
    vip: true, morphable: true, priceGP: 3100, rarity: 'vvip', skinStyle: 'inferno',
    desc: 'AK-47 Fury Beast kèm lưỡi lê VVIP, thay đạn siêu tốc & biến hình [F]!'
  },
  m4a1_beast: {
    id: 'm4a1_beast', slot: 1, type: 'rifle', category: 'rifle',
    name: 'M4A1-S Born Beast Crystal', damage: 36, headMult: 3.3, fireRate: 690,
    magSize: 40, reserve: 160, reloadTime: 1.5,
    spreadBase: 0.006, spreadMove: 0.019, spreadAds: 0.0018,
    recoilPitch: 0.012, recoilYaw: 0.005, range: 155, auto: true, adsFov: 50, silenced: true,
    vip: true, morphable: true, priceGP: 2500, rarity: 'legendary', skinStyle: 'beast',
    desc: 'Pha lê xanh lam xuyên thấu — sấy cực đầm, liên thanh siêu nhanh!'
  },

  // ================= SNIPERS =================
  awm: {
    id: 'awm', slot: 1, type: 'sniper', category: 'sniper',
    name: 'AWM Tactical', damage: 112, headMult: 3.0, fireRate: 52,
    magSize: 10, reserve: 40, reloadTime: 2.5,
    spreadBase: 0.06, spreadMove: 0.09, spreadAds: 0.0004,
    recoilPitch: 0.06, recoilYaw: 0.015, range: 240, auto: false, adsFov: 22, scopeOverlay: true,
    priceGP: 0, rarity: 'rare', skinStyle: 'olive',
    desc: 'Súng bắn tỉa 1 phát đo ván — mở tâm ngắm chuột phải / nút Scope!'
  },
  m200_cheytac: {
    id: 'm200_cheytac', slot: 1, type: 'sniper', category: 'sniper',
    name: 'M200 CheyTac SpecOps', damage: 122, headMult: 3.2, fireRate: 58,
    magSize: 12, reserve: 48, reloadTime: 2.1,
    spreadBase: 0.045, spreadMove: 0.075, spreadAds: 0.00025,
    recoilPitch: 0.052, recoilYaw: 0.012, range: 260, auto: false, adsFov: 20, scopeOverlay: true, silenced: true,
    priceGP: 1800, rarity: 'epic', skinStyle: 'tactical',
    desc: 'Bắn tỉa giảm thanh siêu êm, nhẹ và linh hoạt hơn AWM!'
  },
  awm_dragon: {
    id: 'awm_dragon', slot: 1, type: 'sniper', category: 'sniper',
    name: 'AWM Gold Dragon VVIP', damage: 132, headMult: 3.5, fireRate: 64,
    magSize: 15, reserve: 60, reloadTime: 1.9,
    spreadBase: 0.04, spreadMove: 0.07, spreadAds: 0.0002,
    recoilPitch: 0.048, recoilYaw: 0.01, range: 260, auto: false, adsFov: 20, scopeOverlay: true,
    vip: true, priceGP: 3000, rarity: 'vvip', skinStyle: 'gold',
    desc: 'Rồng Vàng Hoàng Kim — lên đạn siêu nhanh, băng đạn 15 viên!'
  },
  barrett_m82a1: {
    id: 'barrett_m82a1', slot: 1, type: 'sniper', category: 'sniper',
    name: 'Barrett M82A1 Born Beast VVIP', damage: 168, headMult: 3.6, fireRate: 46,
    magSize: 12, reserve: 48, reloadTime: 2.3,
    spreadBase: 0.05, spreadMove: 0.085, spreadAds: 0.00015,
    recoilPitch: 0.072, recoilYaw: 0.016, range: 280, auto: false, adsFov: 18, scopeOverlay: true,
    vip: true, priceGP: 3600, rarity: 'vvip', skinStyle: 'inferno',
    desc: 'ĐẠI BÁC BẮN TỈA 168 SÁT THƯƠNG — 1 viên xuyên giáp & hạ gục cả Huyết Ma!'
  },

  // ================= SMGs =================
  mp5_specops: {
    id: 'mp5_specops', slot: 1, type: 'smg', category: 'smg',
    name: 'MP5-S SpecOps', damage: 25, headMult: 2.6, fireRate: 800,
    magSize: 40, reserve: 160, reloadTime: 1.55,
    spreadBase: 0.01, spreadMove: 0.018, spreadAds: 0.004,
    recoilPitch: 0.009, recoilYaw: 0.005, range: 105, auto: true, adsFov: 56, silenced: true, speedMult: 1.07,
    priceGP: 1200, rarity: 'rare', skinStyle: 'tactical',
    desc: 'Tiểu liên giảm thanh chạy nhanh +7%, sấy di chuyển cực chính xác!'
  },
  thompson: {
    id: 'thompson', slot: 1, type: 'smg', category: 'smg',
    name: 'Thompson Infernal VIP', damage: 27, headMult: 2.6, fireRate: 830,
    magSize: 60, reserve: 240, reloadTime: 1.8,
    spreadBase: 0.014, spreadMove: 0.022, spreadAds: 0.006,
    recoilPitch: 0.011, recoilYaw: 0.008, range: 110, auto: true, adsFov: 58, speedMult: 1.04,
    vip: true, priceGP: 2200, rarity: 'epic', skinStyle: 'inferno',
    desc: 'Khắc tinh Zombie Tối Thượng! Băng đạn tròn 60 viên đẩy lùi cực mạnh.'
  },
  kriss_vector: {
    id: 'kriss_vector', slot: 1, type: 'smg', category: 'smg',
    name: 'Kriss Super V Cyber VVIP', damage: 24, headMult: 2.7, fireRate: 1020,
    magSize: 45, reserve: 225, reloadTime: 1.4,
    spreadBase: 0.011, spreadMove: 0.016, spreadAds: 0.0045,
    recoilPitch: 0.008, recoilYaw: 0.006, range: 98, auto: true, adsFov: 56, speedMult: 1.1,
    vip: true, morphable: true, priceGP: 2700, rarity: 'vvip', skinStyle: 'cyber_mirage',
    desc: 'TỐC ĐỘ BẮN 1,020 RPM — Xé tan mục tiêu tầm gần trong 0.25 giây!'
  },

  // ================= SHOTGUNS (MULTI-PELLET!) =================
  spas12: {
    id: 'spas12', slot: 1, type: 'shotgun', category: 'shotgun',
    name: 'SPAS-12 Tactical', damage: 22, pellets: 8, headMult: 2.0, fireRate: 95,
    magSize: 8, reserve: 40, reloadTime: 2.0,
    spreadBase: 0.058, spreadMove: 0.072, spreadAds: 0.042,
    recoilPitch: 0.048, recoilYaw: 0.016, range: 48, auto: false, adsFov: 64, speedMult: 1.04,
    priceGP: 1500, rarity: 'rare', skinStyle: 'tactical',
    desc: 'Shotgun 8 viên đạn ria/phát (tối đa 176 DMG) — bá chủ góc hẹp CQB!'
  },
  aa12_buster: {
    id: 'aa12_buster', slot: 1, type: 'shotgun', category: 'shotgun',
    name: 'AA-12 Buster VVIP', damage: 24, pellets: 8, headMult: 2.1, fireRate: 240,
    magSize: 20, reserve: 80, reloadTime: 1.85,
    spreadBase: 0.055, spreadMove: 0.068, spreadAds: 0.038,
    recoilPitch: 0.036, recoilYaw: 0.014, range: 52, auto: true, adsFov: 62, speedMult: 1.02,
    vip: true, priceGP: 2900, rarity: 'vvip', skinStyle: 'phoenix',
    desc: 'SHOTGUN TỰ ĐỘNG BĂNG ĐẠN TRỐNG 20 VIÊN — Bão đạn ria thổi bay Zombie!'
  },

  // ================= MACHINE GUNS (MGs) =================
  m249_gold: {
    id: 'm249_gold', slot: 1, type: 'mg', category: 'mg',
    name: 'M249 Minimi Gold', damage: 32, headMult: 2.5, fireRate: 740,
    magSize: 100, reserve: 300, reloadTime: 2.9,
    spreadBase: 0.015, spreadMove: 0.03, spreadAds: 0.007,
    recoilPitch: 0.014, recoilYaw: 0.009, range: 135, auto: true, adsFov: 56, speedMult: 0.92,
    vip: true, priceGP: 2300, rarity: 'epic', skinStyle: 'gold',
    desc: 'Súng máy hạng nặng 100 viên/băng — giữ chốt thủ thành bất khả xâm phạm!'
  },
  gatling_inferno: {
    id: 'gatling_inferno', slot: 1, type: 'mg', category: 'mg',
    name: 'Gatling Gun Inferno VVIP', damage: 30, headMult: 2.5, fireRate: 960,
    magSize: 150, reserve: 450, reloadTime: 2.6,
    spreadBase: 0.016, spreadMove: 0.028, spreadAds: 0.008,
    recoilPitch: 0.011, recoilYaw: 0.009, range: 130, auto: true, adsFov: 58, speedMult: 0.9,
    vip: true, priceGP: 3500, rarity: 'vvip', skinStyle: 'inferno',
    desc: '6 NÒNG XOAY 150 VIÊN/BĂNG — Vua chế độ Zombie Tối Thượng!'
  },

  // ================= PISTOLS =================
  usp_tactical: {
    id: 'usp_tactical', slot: 2, type: 'pistol', category: 'pistol',
    name: 'USP-S Tactical', damage: 38, headMult: 2.9, fireRate: 340,
    magSize: 12, reserve: 60, reloadTime: 1.3,
    spreadBase: 0.007, spreadMove: 0.016, spreadAds: 0.002,
    recoilPitch: 0.018, recoilYaw: 0.005, range: 105, auto: false, adsFov: 60, silenced: true,
    priceGP: 800, rarity: 'common', skinStyle: 'tactical',
    desc: 'Lục giảm thanh siêu êm, 12 viên chuẩn xác!'
  },
  deagle: {
    id: 'deagle', slot: 2, type: 'pistol', category: 'pistol',
    name: 'Desert Eagle', damage: 54, headMult: 2.8, fireRate: 240,
    magSize: 7, reserve: 35, reloadTime: 1.5,
    spreadBase: 0.011, spreadMove: 0.025, spreadAds: 0.003,
    recoilPitch: 0.032, recoilYaw: 0.01, range: 110, auto: false, adsFov: 60,
    priceGP: 0, rarity: 'common', skinStyle: 'chrome',
    desc: 'Lục bạc sát thương khủng — combo tuyệt hảo cùng AWM!'
  },
  deagle_gold: {
    id: 'deagle_gold', slot: 2, type: 'pistol', category: 'pistol',
    name: 'D.E-Born Beast Gold VIP', damage: 62, headMult: 3.1, fireRate: 280,
    magSize: 10, reserve: 50, reloadTime: 1.25,
    spreadBase: 0.008, spreadMove: 0.018, spreadAds: 0.002,
    recoilPitch: 0.025, recoilYaw: 0.007, range: 120, auto: false, adsFov: 58,
    vip: true, priceGP: 1800, rarity: 'legendary', skinStyle: 'gold',
    desc: 'Lục vàng VIP băng đạn 10 viên, rút súng tức thì!'
  },
  cop357_dragon: {
    id: 'cop357_dragon', slot: 2, type: 'pistol', category: 'pistol',
    name: 'COP .357 Huyền Long VVIP', damage: 74, headMult: 3.2, fireRate: 360,
    magSize: 6, reserve: 42, reloadTime: 1.1,
    spreadBase: 0.009, spreadMove: 0.018, spreadAds: 0.0025,
    recoilPitch: 0.028, recoilYaw: 0.008, range: 115, auto: false, adsFov: 58,
    vip: true, priceGP: 2400, rarity: 'vvip', skinStyle: 'beast',
    desc: 'Lục 4 nòng huyền thoại Đột Kích — xả đạn siêu nhanh, kết liễu tức thì!'
  },

  // ================= MELEE =================
  kukri: {
    id: 'kukri', slot: 3, type: 'melee', category: 'melee',
    name: 'Kukri Tactical', damage: 78, headMult: 2.0, fireRate: 95,
    magSize: 1, reserve: 0, reloadTime: 0, range: 3.6, auto: false, adsFov: 74, speedMult: 1.15,
    priceGP: 0, rarity: 'common', skinStyle: 'chrome',
    desc: 'Quắm huyền thoại Đột Kích — chạy nhanh hơn 15%!'
  },
  kukri_beast: {
    id: 'kukri_beast', slot: 3, type: 'melee', category: 'melee',
    name: 'Kukri Royal Beast VIP', damage: 115, headMult: 2.2, fireRate: 115,
    magSize: 1, reserve: 0, reloadTime: 0, range: 4.1, auto: false, adsFov: 74, speedMult: 1.22,
    vip: true, priceGP: 1800, rarity: 'legendary', skinStyle: 'beast',
    desc: 'Quắm VIP phát sáng năng lượng — chém 1 nhát hạ gục, chạy siêu nhanh!'
  },
  bc_axe_beast: {
    id: 'bc_axe_beast', slot: 3, type: 'melee', category: 'melee',
    name: 'B.C Axe Born Beast2 VVIP', damage: 135, headMult: 2.4, fireRate: 110,
    magSize: 1, reserve: 0, reloadTime: 0, range: 4.2, auto: false, adsFov: 74, speedMult: 1.24,
    vip: true, priceGP: 2200, rarity: 'vvip', skinStyle: 'gold',
    desc: 'Rìu chiến Hoàng Kim VVIP — tầm chém xa, bổ 1 nhát vỡ giáp!'
  },
  katana_gold: {
    id: 'katana_gold', slot: 3, type: 'melee', category: 'melee',
    name: 'Katana Gold Dragon VVIP', damage: 145, headMult: 2.5, fireRate: 120,
    magSize: 1, reserve: 0, reloadTime: 0, range: 4.5, auto: false, adsFov: 74, speedMult: 1.26,
    vip: true, priceGP: 2500, rarity: 'vvip', skinStyle: 'gold',
    desc: 'Kiếm Nhật Hoàng Kim tầm chém siêu xa 4.5m & tốc chạy +26%!'
  },

  // ================= GRENADES =================
  grenade: {
    id: 'grenade', slot: 4, type: 'grenade', category: 'grenade', grenadeKind: 'he',
    name: 'HE-Grenade X2', damage: 115, radius: 8.5, magSize: 2, reserve: 0, fireRate: 60, speedMult: 1.05,
    priceGP: 0, rarity: 'common', skinStyle: 'olive',
    desc: 'Lựu đạn nổ mảnh phá vỡ phòng tuyến địch!'
  },
  smoke_grenade: {
    id: 'smoke_grenade', slot: 4, type: 'grenade', category: 'grenade', grenadeKind: 'smoke',
    name: 'Lựu Đạn Khói (Smoke X2)', damage: 0, radius: 7.5, magSize: 2, reserve: 0, fireRate: 60, speedMult: 1.06,
    priceGP: 950, rarity: 'rare', skinStyle: 'tactical',
    desc: 'Tạo màn khói chiến thuật 3D che tầm nhìn để đặt/gỡ C4 an toàn!'
  },

  // ================= SUPREME ZOMBIE & HERO EXCLUSIVES =================
  mutant_claws: {
    id: 'mutant_claws', slot: 3, type: 'melee', category: 'special',
    name: 'Vuốt Chúa Quỷ Huyết Ma', damage: 135, headMult: 1.5, fireRate: 140,
    magSize: 1, reserve: 0, reloadTime: 0, range: 4.4, auto: true, adsFov: 78, speedMult: 1.34,
    skinStyle: 'mutant', desc: 'Cào lây nhiễm Chiến Binh thành Huyết Ma!'
  },
  hero_railgun: {
    id: 'hero_railgun', slot: 1, type: 'rifle', category: 'special',
    name: 'HERO HYPER-RAILGUN', damage: 155, headMult: 2.5, fireRate: 440,
    magSize: 55, reserve: 275, reloadTime: 1.2,
    spreadBase: 0.004, spreadMove: 0.01, spreadAds: 0.001,
    recoilPitch: 0.01, recoilYaw: 0.004, range: 185, auto: true, adsFov: 50, vip: true,
    skinStyle: 'gold', desc: 'Siêu vũ khí Chiến Binh Tối Thượng — xuyên phá Huyết Ma!'
  },
  hero_dual_blades: {
    id: 'hero_dual_blades', slot: 3, type: 'melee', category: 'special',
    name: 'SONG KIẾM QUANG NĂNG HERO', damage: 460, headMult: 2.0, fireRate: 135,
    magSize: 1, reserve: 0, reloadTime: 0, range: 5.0, auto: true, adsFov: 78, speedMult: 1.32, vip: true,
    skinStyle: 'hero_blades', desc: 'Song Kiếm Tối Thượng chém 460 sát thương — kết liễu Huyết Ma cực mãn nhãn!'
  }
};

export const VVIP_SELECT_WEAPONS = [
  'm4a1_transformer',
  'qbz03_demonic',
  'ak47_inferno',
  'scar_white_tiger',
  'barrett_m82a1',
  'aa12_buster',
  'gatling_inferno',
  'kriss_vector',
  'cop357_dragon',
  'katana_gold'
];

export const GACHA_POOL = [
  { weaponId: 'm4a1_transformer', weight: 10, label: 'M4A1-S Transformer VVIP', rarity: 'vvip' },
  { weaponId: 'qbz03_demonic', weight: 10, label: 'QBZ-03 Demonic Beast VVIP', rarity: 'vvip' },
  { weaponId: 'scar_white_tiger', weight: 10, label: 'Scar Light-S Bạch Hổ VVIP', rarity: 'vvip' },
  { weaponId: 'ak47_inferno', weight: 10, label: 'AK-47-K Fury Beast VVIP', rarity: 'vvip' },
  { weaponId: 'barrett_m82a1', weight: 9, label: 'Barrett M82A1 Born Beast VVIP', rarity: 'vvip' },
  { weaponId: 'aa12_buster', weight: 10, label: 'AA-12 Buster VVIP', rarity: 'vvip' },
  { weaponId: 'gatling_inferno', weight: 9, label: 'Gatling Gun Inferno VVIP', rarity: 'vvip' },
  { weaponId: 'kriss_vector', weight: 10, label: 'Kriss Super V Cyber VVIP', rarity: 'vvip' },
  { weaponId: 'g36c_cyber', weight: 10, label: 'G36C Cyber Mirage VVIP', rarity: 'vvip' },
  { weaponId: 'hk417_phoenix', weight: 10, label: 'HK417 Phoenix Dragon VVIP', rarity: 'vvip' },
  { weaponId: 'awm_dragon', weight: 9, label: 'AWM Gold Dragon VVIP', rarity: 'vvip' },
  { weaponId: 'cop357_dragon', weight: 11, label: 'COP .357 Huyền Long VVIP', rarity: 'vvip' },
  { weaponId: 'bc_axe_beast', weight: 11, label: 'B.C Axe Born Beast2 VVIP', rarity: 'vvip' },
  { weaponId: 'katana_gold', weight: 10, label: 'Katana Gold Dragon VVIP', rarity: 'vvip' },
  { weaponId: 'm4a1_beast', weight: 11, label: 'M4A1-S Born Beast Crystal', rarity: 'legendary' },
  { weaponId: 'deagle_gold', weight: 11, label: 'D.E-Born Beast Gold VIP', rarity: 'legendary' },
  { weaponId: 'thompson', weight: 14, label: 'Thompson Infernal VIP', rarity: 'epic' }
];

export const RANKS = [
  { level: 1, name: 'Binh Nhì', xp: 0, icon: '▪' },
  { level: 2, name: 'Binh Nhất', xp: 250, icon: '▫' },
  { level: 3, name: 'Hạ Sĩ', xp: 600, icon: '⌃' },
  { level: 4, name: 'Trung Sĩ', xp: 1100, icon: '⌄' },
  { level: 5, name: 'Thượng Sĩ', xp: 1800, icon: '❖' },
  { level: 6, name: 'Thiếu Úy', xp: 2800, icon: '★' },
  { level: 7, name: 'Trung Úy', xp: 4200, icon: '★★' },
  { level: 8, name: 'Đại Úy', xp: 6000, icon: '★★★' },
  { level: 9, name: 'Đại Tá', xp: 8500, icon: '✦' },
  { level: 10, name: 'TỔNG TƯ LỆNH', xp: 12000, icon: '♛' }
];

export const BOT_NAMES = [
  'Ghost_VN99', 'SniperKing_CF', 'RongVang_88', 'HuyetMa_Pro',
  'M4A1_BornBeast', 'Ace_SaiGon', 'Headshot_HN', 'Shadow_X',
  'KukriMaster', 'BinhMinh_99', 'Vanguard_07', 'Phantom_K',
  'AWM_OneShot', 'QuaHayZiny', 'DarkWolf_VN', 'CyberHawk'
];

export const KILL_STREAK_LABELS = [
  null,
  { text: 'FIRST BLOOD', sub: 'CHIẾN CÔNG ĐẦU!', color: '#f97316' },
  { text: 'DOUBLE KILL', sub: 'HẠ GỤC ĐÔI!', color: '#facc15' },
  { text: 'MULTI KILL', sub: 'LIÊN HOÀN SÁT!', color: '#38bdf8' },
  { text: 'ULTRA KILL', sub: 'SIÊU SÁT THỦ!', color: '#c084fc' },
  { text: 'UNBREAKABLE', sub: 'BẤT KHẢ CHIẾN BẠI!', color: '#f43f5e' },
  { text: 'GODLIKE ACE', sub: 'THẦN ĐỘT KÍCH!', color: '#fde047' }
];
