/* FIELD ZERO — private 2-player relay server (no dependencies, Node 18+).
 *
 *  - Speaks plain RFC 6455 WebSocket (text frames only) on the same port as a tiny static file server,
 *    so ONE free Render/Fly/Railway web service can serve both the game page and the multiplayer link.
 *  - Rooms are identified by a 5-character code. A room holds exactly 2 players: slot 0 = host, slot 1 = guest.
 *  - The server owns the LOBBY (names, teams, ready flags, mode, rounds, start) and RELAYS in-match messages
 *    between the two players. Match rules run in the host's browser (host-authoritative), see src/09_net.js.
 *  - Room state lives in memory only: restarting the server closes all rooms.
 */
'use strict';
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = parseInt(process.env.PORT, 10) || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD = 64 * 1024;          // a single message from a client may not exceed 64 KB
const MAX_ROOMS = 300;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const MODES = ['retrieval', 'duel', 'arsenal'];
const MSG_PER_SEC = 160;                // flood guard per client (game sends ~45/s)
const rooms = new Map();
const clients = new Set();
let nextId = 1;

/* ------------------------------------------------------------ static file server */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
const httpServer = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: clients.size, uptime: Math.round(process.uptime()) })); return;
  }
  let rel = url === '/' ? '/index.html' : url;
  let file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (file.indexOf(PUBLIC_DIR) !== 0) { res.writeHead(403); res.end('forbidden'); return; }
  // flat layout (phone-friendly): if there is no public/ folder, serve index.html that sits next to server.js
  if (rel === '/index.html' && !fs.existsSync(file) && fs.existsSync(path.join(__dirname, 'index.html'))) file = path.join(__dirname, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('FIELD ZERO relay server is running.\nPut the game file next to server.js as index.html to serve it from here, or open the game from anywhere and paste this server\'s wss:// address into MULTIPLAYER > SERVER.\n'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

/* ------------------------------------------------------------ WebSocket plumbing */
httpServer.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true); socket.setKeepAlive(true, 20000);
  const c = { id: nextId++, socket, buf: Buffer.alloc(0), frag: null, room: null, slot: -1, name: 'PLAYER', alive: true, lastSeen: Date.now(), win: Date.now(), count: 0 };
  clients.add(c);
  socket.on('data', (d) => { try { onData(c, d); } catch (e) { drop(c); } });
  socket.on('close', () => drop(c));
  socket.on('error', () => drop(c));
});

function onData(c, chunk) {
  c.buf = c.buf.length ? Buffer.concat([c.buf, chunk]) : chunk;
  for (;;) {
    const b = c.buf; if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0, op = b[0] & 0x0f, masked = (b[1] & 0x80) !== 0; let len = b[1] & 0x7f, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; if (b.readUInt32BE(2) !== 0) { drop(c); return; } len = b.readUInt32BE(6); off = 10; }
    if (len > MAX_PAYLOAD) { drop(c); return; }
    if (!masked) { drop(c); return; } // clients must mask (RFC 6455)
    if (b.length < off + 4 + len) return;
    const mask = b.slice(off, off + 4), data = Buffer.from(b.slice(off + 4, off + 4 + len));
    for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
    c.buf = b.slice(off + 4 + len);
    c.lastSeen = Date.now();
    if (op === 0x8) { drop(c); return; }
    if (op === 0x9) { frame(c, 0xA, data); continue; }  // ping -> pong
    if (op === 0xA) continue;                            // pong
    if (op === 0x1 || op === 0x0) {
      if (op === 0x1) c.frag = { parts: [data], fin };
      else if (c.frag) c.frag.parts.push(data);
      if (!c.frag) continue;
      if (fin) { const text = Buffer.concat(c.frag.parts).toString('utf8'); c.frag = null; handle(c, text); }
    }
  }
}
function frame(c, op, payload) {
  if (!c.alive) return;
  const n = payload.length; let head;
  if (n < 126) head = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeUInt32BE(n, 6); }
  try { c.socket.write(Buffer.concat([head, payload])); } catch (e) { drop(c); }
}
function send(c, obj) { if (c && c.alive) frame(c, 0x1, Buffer.from(JSON.stringify(obj), 'utf8')); }

/* ------------------------------------------------------------ rooms / lobby */
const cleanName = (s) => String(s || 'PLAYER').replace(/[^\w \-.]/g, '').trim().slice(0, 14).toUpperCase() || 'PLAYER';
function makeCode() { for (let t = 0; t < 200; t++) { let s = ''; for (let i = 0; i < 5; i++) s += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(s)) return s; } return null; }
function lobbyFor(room, who) {
  return { t: 'lobby', code: room.code, mode: room.mode, rounds: room.rounds, started: room.started, you: who,
    players: room.players.map((p, i) => p ? { slot: i, name: p.name, team: p.team, ready: i === 0 ? true : !!p.ready } : null) };
}
function lobbyAll(room) { room.players.forEach((p, i) => { if (p) send(p, lobbyFor(room, i)); }); }
function leaveRoom(c, why) {
  const room = c.room; if (!room) return; c.room = null; const slot = c.slot; c.slot = -1;
  if (room.players[slot] === c) room.players[slot] = null;
  const other = room.players[1 - slot];
  if (slot === 0) { // host gone -> room is closed
    if (other) { send(other, { t: 'closed', why: 'The host left the room.' }); other.room = null; other.slot = -1; }
    rooms.delete(room.code);
  } else {
    if (other) { if (room.started) send(other, { t: 'peer_left', why: why || 'Opponent left.' }); room.started = false; lobbyAll(room); }
    room.players[1] = null;
  }
  if (!room.players[0] && !room.players[1]) rooms.delete(room.code);
}
function drop(c) {
  if (!c.alive) return; c.alive = false; clients.delete(c);
  try { leaveRoom(c, 'Opponent disconnected.'); } catch (e) { /* ignore */ }
  try { c.socket.destroy(); } catch (e) { /* ignore */ }
}

function handle(c, text) {
  const now = Date.now(); if (now - c.win > 1000) { c.win = now; c.count = 0; } if (++c.count > MSG_PER_SEC) return; // flood guard: drop excess
  let m; try { m = JSON.parse(text); } catch (e) { return; } if (!m || typeof m.t !== 'string') return;
  switch (m.t) {
    case 'ping': send(c, { t: 'pong', ts: m.ts }); return;
    case 'create': {
      if (c.room) leaveRoom(c); if (rooms.size >= MAX_ROOMS) { send(c, { t: 'err', msg: 'Server is full, try again later.' }); return; }
      const code = makeCode(); if (!code) { send(c, { t: 'err', msg: 'Could not create a room code.' }); return; }
      c.name = cleanName(m.name); const room = { code, players: [c, null], mode: 'retrieval', rounds: 4, started: false, made: now };
      c.room = room; c.slot = 0; c.team = 'B'; c.ready = true; rooms.set(code, room); lobbyAll(room); return;
    }
    case 'join': {
      const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), room = rooms.get(code);
      if (!room) { send(c, { t: 'err', msg: 'No room with code ' + (code || '?') + '. Check the code and try again.' }); return; }
      if (room.players[1]) { send(c, { t: 'err', msg: 'That room is already full (2 players max).' }); return; }
      if (room.started) { send(c, { t: 'err', msg: 'That match has already started.' }); return; }
      if (c.room) leaveRoom(c);
      c.name = cleanName(m.name); if (room.players[0] && room.players[0].name === c.name) c.name = (c.name + '2').slice(0, 14);
      c.room = room; c.slot = 1; c.team = room.players[0].team === 'B' ? 'R' : 'B'; c.ready = false; room.players[1] = c; lobbyAll(room); return;
    }
    case 'set': {
      const room = c.room; if (!room || room.started) return; const other = room.players[1 - c.slot];
      if (m.team === 'B' || m.team === 'R') { c.team = m.team; if (other) other.team = m.team === 'B' ? 'R' : 'B'; }
      if (typeof m.ready === 'boolean' && c.slot === 1) c.ready = m.ready;
      if (c.slot === 0) {
        let changed = false;
        if (MODES.indexOf(m.mode) >= 0 && m.mode !== room.mode) { room.mode = m.mode; changed = true; }
        if (Number.isInteger(m.rounds) && m.rounds >= 1 && m.rounds <= 10 && m.rounds !== room.rounds) { room.rounds = m.rounds; changed = true; }
        if (changed && other) other.ready = false; // the guest re-confirms after the host changes the rules
      }
      lobbyAll(room); return;
    }
    case 'start': {
      const room = c.room; if (!room || c.slot !== 0 || room.started) return; const g = room.players[1];
      if (!g) { send(c, { t: 'err', msg: 'Waiting for a second player.' }); return; }
      if (!g.ready) { send(c, { t: 'err', msg: g.name + ' is not ready yet.' }); return; }
      if (room.players[0].team === g.team) { send(c, { t: 'err', msg: 'Players must be on different teams.' }); return; }
      room.started = true;
      room.players.forEach((p, i) => send(p, { t: 'start', you: i, mode: room.mode, rounds: room.rounds, players: room.players.map((q, j) => ({ slot: j, name: q.name, team: q.team })) }));
      return;
    }
    case 'back': { // back to the lobby after a match (either player)
      const room = c.room; if (!room || !room.started) return; room.started = false; room.players.forEach((p) => { if (p && p.slot === 1) p.ready = false; }); lobbyAll(room); return;
    }
    case 'leave': leaveRoom(c, 'Opponent left the match.'); return;
    case 'msg': { // in-match relay
      const room = c.room; if (!room) return; const other = room.players[1 - c.slot]; if (other && m.d !== undefined) send(other, { t: 'msg', d: m.d }); return;
    }
    default: return;
  }
}

/* ------------------------------------------------------------ housekeeping */
setInterval(() => { // ping idle sockets (keeps free hosts from timing the socket out) and reap dead ones
  const now = Date.now();
  clients.forEach((c) => { if (now - c.lastSeen > 70000) { drop(c); return; } frame(c, 0x9, Buffer.alloc(0)); });
}, 20000);
setInterval(() => { // reap empty/abandoned rooms older than 6 h
  const now = Date.now(); rooms.forEach((r, code) => { if (now - r.made > 6 * 3600 * 1000) { r.players.forEach((p) => p && drop(p)); rooms.delete(code); } });
}, 600000);

if (require.main === module) {
  httpServer.listen(PORT, () => { console.log('FIELD ZERO relay listening on :' + PORT); });
}
module.exports = { httpServer, rooms };
