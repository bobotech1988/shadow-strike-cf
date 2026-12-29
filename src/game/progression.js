// ============================================================
// Player Profile, Progression, VVIP Characters, Tactical Gear,
// QCMM Gacha + Pity VVIP Select Box & Daily Missions
// ============================================================
import { RANKS, GACHA_POOL, WEAPONS, CHARACTERS, TACTICAL_GEAR } from './constants.js';

const STORAGE_KEY = 'shadow_strike_cf_profile_v1';

const DEFAULT_PROFILE = {
  nickname: 'ChiếnBinh_' + Math.floor(100 + Math.random() * 899),
  xp: 0,
  gp: 6500, // Generous starter GP so players can buy new Rifles/Snipers/Shotguns/MGs in the Shop!
  kills: 0,
  deaths: 0,
  headshots: 0,
  wins: 0,
  matches: 0,
  gachaSpins: 0,
  vvipSelectTokens: 1, // Starter 1 VVIP Weapon Select Box gift!
  ownedWeapons: ['m4a1', 'm4a1_transformer', 'ak47', 'awm', 'deagle', 'kukri', 'grenade'],
  ownedCharacters: ['swat', 'hera'],
  equippedCharacter: 'swat',
  ownedGear: ['awakening_elixir', 'hit_effect_bam'],
  equippedGear: ['awakening_elixir', 'hit_effect_bam'],
  loadout: {
    primary: 'm4a1_transformer',
    secondary: 'deagle',
    melee: 'kukri',
    grenade: 'grenade'
  },
  settings: {
    sensitivity: 1.0,
    mobileControls: 'auto',
    autoFireMobile: true,
    aimAssist: true,
    volume: 0.75,
    fov: 75,
    graphics: 'medium'
  },
  dailyMissions: [
    { id: 'm_kills', title: 'Hạ gục 15 mục tiêu', target: 15, progress: 0, rewardGP: 1500, claimed: false },
    { id: 'm_hs', title: 'Thực hiện 5 cú HEADSHOT', target: 5, progress: 0, rewardGP: 1800, claimed: false },
    { id: 'm_match', title: 'Hoàn thành 1 trận đấu', target: 1, progress: 0, rewardGP: 1200, claimed: false }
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
      // Merge new V3 fields seamlessly for existing players!
      const merged = {
        ...structuredClone(DEFAULT_PROFILE),
        ...parsed,
        loadout: { ...DEFAULT_PROFILE.loadout, ...(parsed.loadout || {}) },
        settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings || {}) },
        dailyMissions: parsed.dailyMissions || structuredClone(DEFAULT_PROFILE.dailyMissions)
      };
      // Gift starter M4A1-S Transformer & Elixir to returning players too so they can test Morphing immediately!
      if (!merged.ownedWeapons.includes('m4a1_transformer')) {
        merged.ownedWeapons.push('m4a1_transformer');
      }
      if (!merged.ownedCharacters || merged.ownedCharacters.length === 0) {
        merged.ownedCharacters = ['swat', 'hera'];
      }
      if (!merged.ownedGear) {
        merged.ownedGear = ['awakening_elixir', 'hit_effect_bam'];
        merged.equippedGear = ['awakening_elixir', 'hit_effect_bam'];
      }
      if (merged.vvipSelectTokens === undefined) {
        merged.vvipSelectTokens = 1;
      }
      return merged;
    } catch {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch {
      // ignore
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

  getCharacter() {
    return CHARACTERS[this.profile.equippedCharacter] || CHARACTERS.swat;
  }

  hasGear(gearId) {
    return (this.profile.equippedGear || []).includes(gearId);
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
    else if (w.slot === 4) this.profile.loadout.grenade = weaponId;
    this.save();
    return true;
  }

  buyWeapon(weaponId) {
    const w = WEAPONS[weaponId];
    if (!w) return { ok: false, msg: 'Không tìm thấy vũ khí!' };
    if (this.profile.ownedWeapons.includes(weaponId)) {
      this.equipWeapon(weaponId);
      return { ok: true, alreadyOwned: true, msg: `Đã trang bị ${w.name}!` };
    }
    const cost = w.priceGP || 0;
    if (this.profile.gp < cost) {
      return { ok: false, msg: `Cần ${cost.toLocaleString()} GP để mua ${w.name}!` };
    }
    this.profile.gp -= cost;
    this.profile.ownedWeapons.push(weaponId);
    this.equipWeapon(weaponId);
    this.save();
    return { ok: true, bought: true, weapon: w, msg: `🎉 Đã mua & trang bị ${w.name}!` };
  }

  buyOrEquipCharacter(charId) {
    const c = CHARACTERS[charId];
    if (!c) return { ok: false, msg: 'Không tìm thấy nhân vật!' };
    if (this.profile.ownedCharacters.includes(charId)) {
      this.profile.equippedCharacter = charId;
      this.save();
      return { ok: true, msg: `Đã chọn nhân vật ${c.name}!` };
    }
    if (this.profile.gp < c.priceGP) {
      return { ok: false, msg: `Cần ${c.priceGP.toLocaleString()} GP để mở khóa ${c.name}!` };
    }
    this.profile.gp -= c.priceGP;
    this.profile.ownedCharacters.push(charId);
    this.profile.equippedCharacter = charId;
    this.save();
    return { ok: true, unlocked: true, msg: `Chúc mừng sở hữu VVIP ${c.name}!` };
  }

  buyOrToggleGear(gearId) {
    const g = TACTICAL_GEAR[gearId];
    if (!g) return { ok: false, msg: 'Không tìm thấy trang bị!' };
    if (this.profile.ownedGear.includes(gearId)) {
      const idx = this.profile.equippedGear.indexOf(gearId);
      if (idx >= 0) {
        this.profile.equippedGear.splice(idx, 1);
        this.save();
        return { ok: true, msg: `Đã tháo ${g.name}` };
      }
      this.profile.equippedGear.push(gearId);
      this.save();
      return { ok: true, msg: `Đã trang bị ${g.name}!` };
    }
    if (this.profile.gp < g.priceGP) {
      return { ok: false, msg: `Cần ${g.priceGP.toLocaleString()} GP để mua ${g.name}!` };
    }
    this.profile.gp -= g.priceGP;
    this.profile.ownedGear.push(gearId);
    this.profile.equippedGear.push(gearId);
    this.save();
    return { ok: true, unlocked: true, msg: `Đã mua & trang bị ${g.name}!` };
  }

  claimSelectBoxWeapon(weaponId) {
    if ((this.profile.vvipSelectTokens || 0) <= 0) {
      return { ok: false, msg: 'Bạn chưa có Hộp Tự Chọn VVIP (quay 5 lần QCMM để nhận)!' };
    }
    const w = WEAPONS[weaponId];
    if (!w) return { ok: false, msg: 'Vũ khí không hợp lệ!' };
    this.profile.vvipSelectTokens -= 1;
    if (!this.profile.ownedWeapons.includes(weaponId)) {
      this.profile.ownedWeapons.push(weaponId);
    }
    this.equipWeapon(weaponId);
    this.save();
    return { ok: true, weapon: w };
  }

  recordMatch({ kills = 0, deaths = 0, headshots = 0, won = false }) {
    const ch = this.getCharacter();
    const dollMult = this.hasGear('red_dragon_doll') ? 1.25 : 1.0;
    const xpGain = Math.round((kills * 30 + headshots * 28 + (won ? 240 : 100)) * ch.gpBonus);
    const gpGain = Math.round((kills * 50 + headshots * 45 + (won ? 500 : 200)) * ch.gpBonus * dollMult);

    this.profile.kills += kills;
    this.profile.deaths += deaths;
    this.profile.headshots += headshots;
    this.profile.matches += 1;
    if (won) this.profile.wins += 1;
    this.profile.xp += xpGain;
    this.profile.gp += gpGain;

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
    this.profile.gachaSpins = (this.profile.gachaSpins || 0) + 1;

    // Every 5 spins awards 1 VVIP Select Box Token!
    let bonusToken = false;
    if (this.profile.gachaSpins % 5 === 0) {
      this.profile.vvipSelectTokens = (this.profile.vvipSelectTokens || 0) + 1;
      bonusToken = true;
    }

    const weighted = GACHA_POOL.map((item) => ({
      ...item,
      effWeight: this.profile.ownedWeapons.includes(item.weaponId)
        ? item.weight * 0.35
        : item.weight * 1.55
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
      refundGP,
      bonusToken
    };
  }
}

export const progression = new ProgressionManager();
