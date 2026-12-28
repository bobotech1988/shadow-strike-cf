// ============================================================
// SHADOW STRIKE: ĐỘT KÍCH ONLINE — Real-Time Multiplayer Server
// Express static server + WebSocket Room & Combat Relay
// Playable over Localhost, LAN Wi-Fi (Mobile + PC), or Cloud!
// ============================================================
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

// In-memory rooms & clients
const rooms = new Map(); // code -> { code, name, mode, mapId, hostId, players: Map<id, playerObj>, createdAt }
const clients = new Map(); // ws -> { id, name, roomCode, team, weaponId }

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? makeCode() : code;
}

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function serializeRooms() {
  return [...rooms.values()].map((r) => ({
    code: r.code,
    name: r.name,
    mode: r.mode,
    mapId: r.mapId,
    playerCount: r.players.size,
    maxPlayers: 10
  }));
}

function broadcastRoom(room, payload, excludeId = null) {
  const raw = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.id !== excludeId && p.ws.readyState === 1) {
      p.ws.send(raw);
    }
  }
}

app.get('/api/info', (_req, res) => {
  res.json({
    online: true,
    playersOnline: clients.size,
    roomsCount: rooms.size,
    lanUrls: getLanIps().map((ip) => `http://${ip}:${PORT}`)
  });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: serializeRooms() });
});

// Serve built Vite SPA
app.use(express.static(DIST_DIR));
app.get('*', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const clientId = 'p_' + Math.random().toString(36).slice(2, 9);
  const client = {
    id: clientId,
    ws,
    name: 'Agent',
    roomCode: null,
    team: 'GR',
    weaponId: 'm4a1'
  };
  clients.set(ws, client);

  ws.send(JSON.stringify({
    type: 'welcome',
    id: clientId,
    onlineCount: clients.size,
    rooms: serializeRooms(),
    lanUrls: getLanIps().map((ip) => `http://${ip}:${PORT}`)
  }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', t: msg.t, onlineCount: clients.size }));
      return;
    }

    if (msg.type === 'list_rooms') {
      ws.send(JSON.stringify({ type: 'rooms_list', rooms: serializeRooms(), onlineCount: clients.size }));
      return;
    }

    if (msg.type === 'create_room') {
      leaveCurrentRoom(client);
      const code = makeCode();
      client.name = (msg.name || 'ChiếnBinh').slice(0, 18);
      client.team = msg.team === 'BL' ? 'BL' : 'GR';
      client.weaponId = msg.weaponId || 'm4a1';
      client.roomCode = code;

      const room = {
        code,
        name: (msg.roomName || `Phòng của ${client.name}`).slice(0, 28),
        mode: msg.mode || 'tdm',
        mapId: msg.mapId || 'crossroad',
        hostId: client.id,
        players: new Map([[client.id, client]]),
        createdAt: Date.now()
      };
      rooms.set(code, room);

      ws.send(JSON.stringify({
        type: 'room_joined',
        room: {
          code: room.code,
          name: room.name,
          mode: room.mode,
          mapId: room.mapId,
          players: [{ id: client.id, name: client.name, team: client.team, weaponId: client.weaponId }]
        }
      }));
      return;
    }

    if (msg.type === 'join_room') {
      const code = (msg.code || '').toUpperCase().trim();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: 'error', message: `Không tìm thấy phòng [${code}]!` }));
        return;
      }
      if (room.players.size >= 10) {
        ws.send(JSON.stringify({ type: 'error', message: 'Phòng đã đầy (10/10)!' }));
        return;
      }

      leaveCurrentRoom(client);
      client.name = (msg.name || 'ChiếnBinh').slice(0, 18);
      // Auto-balance team
      let gr = 0; let bl = 0;
      for (const p of room.players.values()) {
        if (p.team === 'GR') gr++;
        else bl++;
      }
      client.team = msg.team || (gr <= bl ? 'GR' : 'BL');
      client.weaponId = msg.weaponId || 'm4a1';
      client.roomCode = code;
      room.players.set(client.id, client);

      ws.send(JSON.stringify({
        type: 'room_joined',
        room: {
          code: room.code,
          name: room.name,
          mode: room.mode,
          mapId: room.mapId,
          players: [...room.players.values()].map((p) => ({
            id: p.id, name: p.name, team: p.team, weaponId: p.weaponId
          }))
        }
      }));

      broadcastRoom(room, {
        type: 'player_joined',
        player: { id: client.id, name: client.name, team: client.team, weaponId: client.weaponId }
      }, client.id);
      return;
    }

    if (msg.type === 'leave_room') {
      leaveCurrentRoom(client);
      return;
    }

    // In-room relays
    const room = client.roomCode ? rooms.get(client.roomCode) : null;
    if (!room) return;

    if (msg.type === 'state') {
      broadcastRoom(room, {
        type: 'state',
        id: client.id,
        x: msg.x, y: msg.y, z: msg.z,
        yaw: msg.yaw, hp: msg.hp, maxHp: msg.maxHp,
        alive: msg.alive, team: msg.team, weaponId: msg.weaponId
      }, client.id);
    } else if (msg.type === 'fire') {
      broadcastRoom(room, {
        type: 'fire',
        id: client.id,
        fx: msg.fx, fy: msg.fy, fz: msg.fz,
        tx: msg.tx, ty: msg.ty, tz: msg.tz,
        weaponId: msg.weaponId
      }, client.id);
    } else if (msg.type === 'hit') {
      const target = room.players.get(msg.victimId);
      if (target && target.ws.readyState === 1) {
        target.ws.send(JSON.stringify({
          type: 'hit',
          attackerId: client.id,
          attackerName: client.name,
          attackerTeam: client.team,
          victimId: msg.victimId,
          damage: msg.damage,
          isHeadshot: Boolean(msg.isHeadshot),
          weaponId: msg.weaponId
        }));
      }
    } else if (msg.type === 'chat') {
      const text = String(msg.text || '').trim().slice(0, 120);
      if (!text) return;
      broadcastRoom(room, {
        type: 'chat',
        sender: client.name,
        team: client.team,
        text
      });
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom(client);
    clients.delete(ws);
  });
});

function leaveCurrentRoom(client) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;
  room.players.delete(client.id);
  broadcastRoom(room, { type: 'player_left', id: client.id, name: client.name });
  if (room.players.size === 0) {
    rooms.delete(room.code);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIps();
  console.log('\n======================================================');
  console.log('  SHADOW STRIKE: ĐỘT KÍCH ONLINE SERVER RUNNING');
  console.log(`  PC Local : http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Mobile/LAN: http://${ip}:${PORT}`));
  console.log('======================================================\n');
});
