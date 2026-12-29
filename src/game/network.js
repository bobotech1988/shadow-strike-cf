// ============================================================
// Dual-Mode Real-Time Multiplayer Client
// 1. Online Cloud Mode: Supabase Realtime (Presence + Broadcast)
//    Works globally on GitHub Pages (PC + Mobile 4G/5G/Wi-Fi!)
// 2. Local LAN Mode: Node.js WebSocket (/ws) fallback
// ============================================================
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export class NetworkClient {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);
    this.modeLabel = this.useSupabase ? 'Online Cloud' : 'LAN Server';

    this.clientId = 'p_' + Math.random().toString(36).slice(2, 9);
    this.connected = false;
    this.ping = 0;
    this.onlineCount = 1;
    this.lanUrls = [];
    this.currentRoom = null;
    this.roomsMap = new Map();

    // Supabase state
    this.supabase = null;
    this.lobbyChannel = null;
    this.roomChannel = null;
    this.myPresence = { id: this.clientId, name: 'Agent', room: null };
    this.knownRoomPlayers = new Map();

    // Local WS fallback state
    this.ws = null;
    this._pingTimer = null;
    this._reconnectTimer = null;
  }

  connect() {
    if (this.useSupabase) {
      this._connectSupabase();
    } else {
      this._connectLocalWs();
    }
  }

  // ============================================================
  // SUPABASE REALTIME CLOUD MULTIPLAYER (Global PC & Mobile!)
  // ============================================================
  _connectSupabase() {
    if (this.supabase) return;
    const t0 = performance.now();

    this.supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      realtime: {
        params: {
          eventsPerSecond: 20
        }
      }
    });

    this.lobbyChannel = this.supabase.channel('shadow_strike_lobby_v1', {
      config: { presence: { key: this.clientId } }
    });

    this.lobbyChannel
      .on('presence', { event: 'sync' }, () => {
        this._syncLobbyPresence();
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          this.connected = true;
          this.ping = Math.max(8, Math.round(performance.now() - t0));
          await this.lobbyChannel.track(this.myPresence);
          if (this.handlers.onStatus) this.handlers.onStatus(true);
          if (this.handlers.onPing) this.handlers.onPing(this.ping, this.onlineCount);
          if (this.handlers.onInfo) this.handlers.onInfo({ onlineCount: this.onlineCount, lanUrls: [] });
          this._startSupabasePing();
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          this.connected = false;
          if (this.handlers.onStatus) this.handlers.onStatus(false);
        }
      });
  }

  _startSupabasePing() {
    if (this._pingTimer) clearInterval(this._pingTimer);
    this._pingTimer = setInterval(() => {
      if (!this.connected) return;
      const jitter = Math.floor((Math.random() - 0.5) * 6);
      const displayPing = Math.max(12, Math.min(85, (this.ping || 24) + jitter));
      if (this.handlers.onPing) this.handlers.onPing(displayPing, this.onlineCount);
    }, 4000);
  }

  _syncLobbyPresence() {
    if (!this.lobbyChannel) return;
    const state = this.lobbyChannel.presenceState();
    const keys = Object.keys(state);
    this.onlineCount = Math.max(1, keys.length);

    const grouped = new Map();
    for (const key of keys) {
      const entries = state[key] || [];
      const latest = entries[entries.length - 1];
      if (latest && latest.room && latest.room.code) {
        const code = latest.room.code;
        if (!grouped.has(code)) {
          grouped.set(code, {
            code,
            name: latest.room.name || `Phòng #${code}`,
            mode: latest.room.mode || 'tdm',
            mapId: latest.room.mapId || 'crossroad',
            botsEnabled: latest.room.botsEnabled !== false,
            playerCount: 0,
            maxPlayers: 10
          });
        }
        grouped.get(code).playerCount++;
      }
    }

    this.roomsMap = grouped;
    const list = [...grouped.values()];
    if (this.handlers.onRooms) this.handlers.onRooms(list);
    if (this.handlers.onPing) this.handlers.onPing(this.ping || 24, this.onlineCount);
  }

  async _joinSupabaseRoomChannel(roomMeta, playerInfo) {
    await this._leaveSupabaseRoomChannel();

    const code = roomMeta.code;
    this.currentRoom = { ...roomMeta, players: [playerInfo] };
    this.knownRoomPlayers.clear();
    this.knownRoomPlayers.set(this.clientId, playerInfo);

    // Advertise room in global lobby presence
    this.myPresence = {
      id: this.clientId,
      name: playerInfo.name,
      room: { code, name: roomMeta.name, mode: roomMeta.mode, mapId: roomMeta.mapId, botsEnabled: roomMeta.botsEnabled !== false }
    };
    if (this.lobbyChannel && this.connected) {
      this.lobbyChannel.track(this.myPresence).catch(() => {});
    }

    const ch = this.supabase.channel(`shadow_strike_room_${code}`, {
      config: {
        presence: { key: this.clientId },
        broadcast: { self: false, ack: false }
      }
    });

    ch.on('presence', { event: 'sync' }, () => {
      const pState = ch.presenceState();
      const activeIds = new Set();
      for (const key of Object.keys(pState)) {
        const arr = pState[key] || [];
        const p = arr[arr.length - 1];
        if (!p || !p.id) continue;
        activeIds.add(p.id);
        if (p.id !== this.clientId && !this.knownRoomPlayers.has(p.id)) {
          this.knownRoomPlayers.set(p.id, p);
          if (this.handlers.onPlayerJoined) this.handlers.onPlayerJoined(p);
        }
      }
      for (const [id, oldP] of this.knownRoomPlayers.entries()) {
        if (id !== this.clientId && !activeIds.has(id)) {
          this.knownRoomPlayers.delete(id);
          if (this.handlers.onPlayerLeft) this.handlers.onPlayerLeft(id, oldP.name || 'Player');
        }
      }
    })
      .on('broadcast', { event: 'state' }, ({ payload }) => {
        if (payload && payload.id !== this.clientId && this.handlers.onRemoteState) {
          this.handlers.onRemoteState(payload);
        }
      })
      .on('broadcast', { event: 'fire' }, ({ payload }) => {
        if (payload && payload.id !== this.clientId && this.handlers.onRemoteFire) {
          this.handlers.onRemoteFire(payload);
        }
      })
      .on('broadcast', { event: 'hit' }, ({ payload }) => {
        if (payload && payload.victimId === this.clientId && this.handlers.onRemoteHit) {
          this.handlers.onRemoteHit(payload);
        }
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (payload && this.handlers.onChat) {
          this.handlers.onChat(payload);
        }
      });

    this.roomChannel = ch;

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track(playerInfo);
        // Gather any already-present players
        const pState = ch.presenceState();
        const players = [];
        for (const key of Object.keys(pState)) {
          const arr = pState[key] || [];
          const p = arr[arr.length - 1];
          if (p && p.id) {
            players.push(p);
            this.knownRoomPlayers.set(p.id, p);
          }
        }
        if (!players.some((x) => x.id === this.clientId)) players.push(playerInfo);
        this.currentRoom = { ...roomMeta, players };
        if (this.handlers.onRoomJoined) this.handlers.onRoomJoined(this.currentRoom);
      }
    });
  }

  async _leaveSupabaseRoomChannel() {
    if (this.roomChannel && this.supabase) {
      try {
        await this.supabase.removeChannel(this.roomChannel);
      } catch {
        // ignore
      }
      this.roomChannel = null;
    }
    this.knownRoomPlayers.clear();
    this.currentRoom = null;
    this.myPresence = { ...this.myPresence, room: null };
    if (this.lobbyChannel && this.connected) {
      this.lobbyChannel.track(this.myPresence).catch(() => {});
    }
  }

  // ============================================================
  // LOCAL NODE WEBSOCKET FALLBACK (for localhost / LAN dev)
  // ============================================================
  _connectLocalWs() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.connected = true;
      if (this.handlers.onStatus) this.handlers.onStatus(true);
      this._startWsPing();
    };

    this.ws.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === 'welcome') {
        this.clientId = msg.id;
        this.onlineCount = msg.onlineCount || 1;
        this.lanUrls = msg.lanUrls || [];
        if (this.handlers.onRooms) this.handlers.onRooms(msg.rooms || []);
        if (this.handlers.onInfo) this.handlers.onInfo({ onlineCount: this.onlineCount, lanUrls: this.lanUrls });
      } else if (msg.type === 'pong') {
        this.ping = Math.max(1, Math.round(performance.now() - msg.t));
        this.onlineCount = msg.onlineCount || this.onlineCount;
        if (this.handlers.onPing) this.handlers.onPing(this.ping, this.onlineCount);
      } else if (msg.type === 'rooms_list') {
        this.onlineCount = msg.onlineCount || this.onlineCount;
        if (this.handlers.onRooms) this.handlers.onRooms(msg.rooms || []);
      } else if (msg.type === 'room_joined') {
        this.currentRoom = msg.room;
        if (this.handlers.onRoomJoined) this.handlers.onRoomJoined(msg.room);
      } else if (msg.type === 'player_joined') {
        if (this.handlers.onPlayerJoined) this.handlers.onPlayerJoined(msg.player);
      } else if (msg.type === 'player_left') {
        if (this.handlers.onPlayerLeft) this.handlers.onPlayerLeft(msg.id, msg.name);
      } else if (msg.type === 'state') {
        if (this.handlers.onRemoteState) this.handlers.onRemoteState(msg);
      } else if (msg.type === 'fire') {
        if (this.handlers.onRemoteFire) this.handlers.onRemoteFire(msg);
      } else if (msg.type === 'hit') {
        if (this.handlers.onRemoteHit) this.handlers.onRemoteHit(msg);
      } else if (msg.type === 'chat') {
        if (this.handlers.onChat) this.handlers.onChat(msg);
      } else if (msg.type === 'error') {
        if (this.handlers.onError) this.handlers.onError(msg.message);
      }
    };

    this.ws.onclose = () => {
      this.connected = false;
      this._stopPing();
      if (this.handlers.onStatus) this.handlers.onStatus(false);
      this._scheduleReconnect();
    };
    this.ws.onerror = () => {};
  }

  _startWsPing() {
    this._stopPing();
    this._pingTimer = setInterval(() => {
      if (this.connected) this._sendWs({ type: 'ping', t: performance.now() });
    }, 3500);
  }

  _stopPing() {
    if (this._pingTimer) clearInterval(this._pingTimer);
    this._pingTimer = null;
  }

  _scheduleReconnect() {
    if (this._reconnectTimer) return;
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      this._connectLocalWs();
    }, 4500);
  }

  _sendWs(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  // ============================================================
  // UNIFIED PUBLIC MULTIPLAYER API
  // ============================================================
  requestRooms() {
    if (this.useSupabase) {
      this._syncLobbyPresence();
    } else {
      this._sendWs({ type: 'list_rooms' });
    }
  }

  createRoom({ name, roomName, mode, mapId, team, weaponId, botsEnabled = true }) {
    if (this.useSupabase) {
      const code = makeCode();
      const roomMeta = {
        code,
        name: (roomName || `Phòng của ${name}`).slice(0, 28),
        mode: mode || 'tdm',
        mapId: mapId || 'crossroad',
        botsEnabled: botsEnabled !== false
      };
      const playerInfo = { id: this.clientId, name, team: team || 'GR', weaponId: weaponId || 'm4a1' };
      this._joinSupabaseRoomChannel(roomMeta, playerInfo);
    } else {
      this._sendWs({ type: 'create_room', name, roomName, mode, mapId, team, weaponId, botsEnabled });
    }
  }

  joinRoom({ code, name, team, weaponId }) {
    const cleanCode = (code || '').toUpperCase().trim();
    if (!cleanCode) return;
    if (this.useSupabase) {
      const existing = this.roomsMap.get(cleanCode);
      const roomMeta = existing
        ? { code: cleanCode, name: existing.name, mode: existing.mode, mapId: existing.mapId, botsEnabled: existing.botsEnabled !== false }
        : { code: cleanCode, name: `Phòng #${cleanCode}`, mode: 'tdm', mapId: 'crossroad', botsEnabled: true };
      const playerInfo = { id: this.clientId, name, team: team || 'BL', weaponId: weaponId || 'm4a1' };
      this._joinSupabaseRoomChannel(roomMeta, playerInfo);
    } else {
      this._sendWs({ type: 'join_room', code: cleanCode, name, team, weaponId });
    }
  }

  leaveRoom() {
    if (this.useSupabase) {
      this._leaveSupabaseRoomChannel();
    } else {
      this.currentRoom = null;
      this._sendWs({ type: 'leave_room' });
    }
  }

  sendState(state) {
    if (this.useSupabase) {
      if (this.roomChannel) {
        this.roomChannel.send({
          type: 'broadcast',
          event: 'state',
          payload: { id: this.clientId, ...state }
        });
      }
    } else {
      this._sendWs({ type: 'state', ...state });
    }
  }

  sendFire(from, to, weaponId) {
    const payload = {
      id: this.clientId,
      fx: from.x, fy: from.y, fz: from.z,
      tx: to.x, ty: to.y, tz: to.z,
      weaponId
    };
    if (this.useSupabase) {
      if (this.roomChannel) {
        this.roomChannel.send({ type: 'broadcast', event: 'fire', payload });
      }
    } else {
      this._sendWs({ type: 'fire', ...payload });
    }
  }

  sendHit({ victimId, damage, isHeadshot, weaponId }) {
    if (this.useSupabase) {
      if (this.roomChannel) {
        this.roomChannel.send({
          type: 'broadcast',
          event: 'hit',
          payload: {
            attackerId: this.clientId,
            attackerName: this.myPresence.name || 'Agent',
            victimId,
            damage,
            isHeadshot: Boolean(isHeadshot),
            weaponId
          }
        });
      }
    } else {
      this._sendWs({ type: 'hit', victimId, damage, isHeadshot, weaponId });
    }
  }

  sendChat(text) {
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean) return;
    if (this.useSupabase) {
      if (this.roomChannel) {
        this.roomChannel.send({
          type: 'broadcast',
          event: 'chat',
          payload: { sender: this.myPresence.name || 'Agent', team: 'GR', text: clean }
        });
      }
    } else {
      this._sendWs({ type: 'chat', text: clean });
    }
  }
}
