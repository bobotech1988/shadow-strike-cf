// ============================================================
// Supabase Cloud Save (PC <-> Mobile Sync), Global Leaderboard
// & Server-Validated Giftcode System (with seamless fallback)
// ============================================================
import { createClient } from '@supabase/supabase-js';
import { progression } from './progression.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const FALLBACK_GIFTCODES = {
  DOTKICH: { reward_gp: 3000, reward_tokens: 0, description: 'Quà Tân Thủ Đột Kích Online (+3,000 GP)' },
  VVIP2026: { reward_gp: 5000, reward_tokens: 1, description: 'Siêu Quà VVIP 2026 (+5,000 GP & +1 Hộp Tự Chọn VVIP!)' },
  SHADOWCF: { reward_gp: 2500, reward_tokens: 0, description: 'Mã Quà Cộng Đồng Shadow Strike (+2,500 GP)' },
  TANTHU: { reward_gp: 2000, reward_tokens: 0, description: 'Quà Khởi Nghiệp Xạ Thủ (+2,000 GP)' }
};

class CloudManager {
  constructor() {
    this.enabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
    this.client = this.enabled ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
    this.lastSyncAt = null;
    this.cloudReady = false;
  }

  _ensureIdentity() {
    const p = progression.profile;
    let changed = false;
    if (!p.playerId) {
      p.playerId = 'cf_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      changed = true;
    }
    if (!p.syncCode) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = 'CF-';
      for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
      p.syncCode = code;
      changed = true;
    }
    if (!p.claimedCodes) {
      p.claimedCodes = [];
      changed = true;
    }
    if (changed) progression.save();
    return { playerId: p.playerId, syncCode: p.syncCode };
  }

  getSyncCode() {
    return this._ensureIdentity().syncCode;
  }

  async pushProfile() {
    const { playerId, syncCode } = this._ensureIdentity();
    if (!this.client) return { ok: false, offline: true };
    const p = progression.profile;
    const rank = progression.getRank();

    try {
      const { error } = await this.client.from('cf_players').upsert(
        {
          player_id: playerId,
          sync_code: syncCode,
          nickname: p.nickname,
          rank_level: rank.current.level,
          xp: p.xp,
          gp: p.gp,
          kills: p.kills,
          deaths: p.deaths,
          headshots: p.headshots,
          wins: p.wins,
          matches: p.matches,
          profile_json: p,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'player_id' }
      );
      if (error) return { ok: false, error: error.message };
      this.cloudReady = true;
      this.lastSyncAt = new Date();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  async pullBySyncCode(codeInput) {
    const clean = (codeInput || '').trim().toUpperCase();
    if (clean.length < 4) return { ok: false, msg: 'Mã đồng bộ không hợp lệ (VD: CF-X7K9M2)!' };
    if (!this.client) return { ok: false, msg: 'Chưa kết nối Supabase Cloud!' };

    try {
      const { data, error } = await this.client
        .from('cf_players')
        .select('*')
        .eq('sync_code', clean)
        .maybeSingle();

      if (error) return { ok: false, msg: 'Lỗi kết nối Cloud Save!' };
      if (!data) return { ok: false, msg: `Không tìm thấy hồ sơ với mã [${clean}]!` };

      const cloudProfile = data.profile_json || {};
      progression.profile = {
        ...progression.profile,
        ...cloudProfile,
        playerId: data.player_id,
        syncCode: data.sync_code,
        nickname: data.nickname,
        xp: data.xp,
        gp: data.gp,
        kills: data.kills,
        deaths: data.deaths,
        headshots: data.headshots,
        wins: data.wins,
        matches: data.matches
      };
      progression.save();
      this.cloudReady = true;
      this.lastSyncAt = new Date();
      return { ok: true, msg: `🎉 Đã đồng bộ tài khoản [${data.nickname}] từ Cloud thành công!` };
    } catch {
      return { ok: false, msg: 'Không thể kết nối Cloud lúc này.' };
    }
  }

  async fetchLeaderboard(limit = 20) {
    if (!this.client) return { ok: false, rows: [] };
    try {
      const { data, error } = await this.client
        .from('cf_players')
        .select('player_id, nickname, rank_level, xp, kills, deaths, headshots, wins, matches')
        .order('kills', { ascending: false })
        .order('headshots', { ascending: false })
        .limit(limit);
      if (error) return { ok: false, rows: [] };
      this.cloudReady = true;
      return { ok: true, rows: data || [] };
    } catch {
      return { ok: false, rows: [] };
    }
  }

  async redeemGiftcode(rawCode) {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) return { ok: false, msg: 'Vui lòng nhập mã Giftcode!' };
    const { playerId } = this._ensureIdentity();
    const p = progression.profile;

    if ((p.claimedCodes || []).includes(code)) {
      return { ok: false, msg: `Bạn đã nhập mã [${code}] trước đó rồi!` };
    }

    // Try server-validated Supabase Giftcode table first
    if (this.client) {
      try {
        const { data: gc, error: gcErr } = await this.client
          .from('cf_giftcodes')
          .select('*')
          .eq('code', code)
          .eq('active', true)
          .maybeSingle();

        if (!gcErr && gc) {
          const { error: claimErr } = await this.client
            .from('cf_giftcode_claims')
            .insert({ player_id: playerId, code });
          if (claimErr) {
            if (claimErr.code === '23505') {
              p.claimedCodes.push(code);
              progression.save();
              return { ok: false, msg: `Mã [${code}] đã được tài khoản này sử dụng!` };
            }
          } else {
            return this._applyGiftReward(code, gc.reward_gp, gc.reward_tokens, gc.description);
          }
        } else if (!gcErr && !gc) {
          return { ok: false, msg: `Mã Giftcode [${code}] không tồn tại hoặc đã hết hạn!` };
        }
      } catch {
        // Fallback below if table unavailable
      }
    }

    // Local fallback when offline
    const localGc = FALLBACK_GIFTCODES[code];
    if (!localGc) return { ok: false, msg: `Mã Giftcode [${code}] không hợp lệ!` };
    return this._applyGiftReward(code, localGc.reward_gp, localGc.reward_tokens, localGc.description);
  }

  _applyGiftReward(code, gp = 0, tokens = 0, desc = '') {
    const p = progression.profile;
    p.gp += gp;
    p.vvipSelectTokens = (p.vvipSelectTokens || 0) + tokens;
    if (!p.claimedCodes) p.claimedCodes = [];
    if (!p.claimedCodes.includes(code)) p.claimedCodes.push(code);
    progression.save();
    this.pushProfile();
    return {
      ok: true,
      msg: `🎁 Nhận thành công [${code}]: ${desc || `+${gp.toLocaleString()} GP`}`
    };
  }
}

export const cloud = new CloudManager();
