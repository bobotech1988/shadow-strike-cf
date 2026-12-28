// ============================================================
// Player Profile, Progression, Ranks, Armory Loadout & Gacha
// Persisted in localStorage
// ============================================================
import { RANKS, GACHA_POOL, WEAPONS } from './constants.js';

const STORAGE_KEY = 'shadow_strike_cf_profile_v1';

const DEFAULT_PROFILE = {
  nickname: 'ChiếnBinh_' + Math.floor(100 + Math.random() * 899),
  xp: 0,
  gp: 2500, // Starting bonus so players can try Gacha right away!
  kills: 0,
  deaths: 0,
  headshots: 0,
  wins: 0,
  matches: 0,
  ownedWeapons: ['m4a1', 'ak47', 'awm', 'deagle', 'kukri', 'grenade'],
  loadout: {
    primary: 'm4a1',
    secondary: 'deagle',
    melee: 'kukri',
    grenade: 'grenade'
  },
  settings: {
    sensitivity: 1.0,
    mobileControls: 'auto', // 'auto' | 'on' | 'off'
    autoFireMobile: true,
    aimAssist: true,
    volume: 0.75,
    fov: 75,
    graphics: 'high'
  },
  dailyMissions: [
    { id: 'm_kills', title: 'Hạ gục 15 mục tiêu', target: 15, progress: 0, rewardGP: 1200, claimed: false },
    { id: 'm_hs', title: 'Thực hiện 5 cú HEADSHOT', target: 5, progress: 0, rewardGP: 1500, claimed: false },
    { id: 'm_match', title: 'Hoàn thành 1 trận đấu', target: 1, progress: 0, rewardGP: 1000, claimed: false }
  ]
};

class ProgressionManager {
  constructor() {
    this.profile = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_PROFILE),
        ...parsed,
        loadout: { ...DEFAULT_PROFILE.loadout, ...(parsed.loadout || {}) },
        settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings || {}) },
        dailyMissions: parsed.dailyMissions || structuredClone(DEFAULT_PROFILE.dailyMissions)
      };
    } catch {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch {
      // ignore storage quota errors
    }
  }

  getRank() {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (this.profile.xp >= RANKS[i].xp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const progress = next
      ? Math.min(1, (this.profile.xp - current.xp) / (next.xp - current.xp))
      : 1;
    return { current, next, progress };
  }

  setNickname(name) {
    const clean = (name || '').trim().slice(0, 18);
    if (clean.length >= 2) {
      this.profile.nickname = clean;
      this.save();
    }
  }

  updateSetting(key, value) {
    this.profile.settings[key] = value;
    this.save();
  }

  equipWeapon(weaponId) {
    const w = WEAPONS[weaponId];
    if (!w || !this.profile.ownedWeapons.includes(weaponId)) return false;
    if (w.slot === 1) this.profile.loadout.primary = weaponId;
    else if (w.slot === 2) this.profile.loadout.secondary = weaponId;
    else if (w.slot === 3) this.profile.loadout.melee = weaponId;
    this.save();
    return true;
  }

  recordMatch({ kills = 0, deaths = 0, headshots = 0, won = false }) {
    const xpGain = kills * 28 + headshots * 25 + (won ? 220 : 90);
    const gpGain = kills * 45 + headshots * 40 + (won ? 450 : 180);

    this.profile.kills += kills;
    this.profile.deaths += deaths;
    this.profile.headshots += headshots;
    this.profile.matches += 1;
    if (won) this.profile.wins += 1;
    this.profile.xp += xpGain;
    this.profile.gp += gpGain;

    // Update missions
    for (const m of this.profile.dailyMissions) {
      if (m.id === 'm_kills') m.progress = Math.min(m.target, m.progress + kills);
      if (m.id === 'm_hs') m.progress = Math.min(m.target, m.progress + headshots);
      if (m.id === 'm_match') m.progress = Math.min(m.target, m.progress + 1);
    }

    this.save();
    return { xpGain, gpGain };
  }

  claimMission(missionId) {
    const m = this.profile.dailyMissions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    this.profile.gp += m.rewardGP;
    this.save();
    return m.rewardGP;
  }

  spinGacha(cost = 1000) {
    if (this.profile.gp < cost) {
      return { ok: false, reason: 'Không đủ GP! Hãy chơi thêm trận để nhận thưởng.' };
    }
    this.profile.gp -= cost;

    // Weighted roll, slightly boosting unowned VIP items for satisfying progression
    const weighted = GACHA_POOL.map((item) => ({
      ...item,
      effWeight: this.profile.ownedWeapons.includes(item.weaponId)
        ? item.weight * 0.45
        : item.weight * 1.4
    }));
    const total = weighted.reduce((s, x) => s + x.effWeight, 0);
    let r = Math.random() * total;
    let picked = weighted[0];
    for (const item of weighted) {
      r -= item.effWeight;
      if (r <= 0) {
        picked = item;
        break;
      }
    }

    const isDuplicate = this.profile.ownedWeapons.includes(picked.weaponId);
    let refundGP = 0;
    if (!isDuplicate) {
      this.profile.ownedWeapons.push(picked.weaponId);
      // Auto-equip newly unlocked VIP!
      this.equipWeapon(picked.weaponId);
    } else {
      refundGP = 550;
      this.profile.gp += refundGP;
    }

    this.save();
    return {
      ok: true,
      weaponId: picked.weaponId,
      weapon: WEAPONS[picked.weaponId],
      isDuplicate,
      refundGP
    };
  }
}

export const progression = new ProgressionManager();
