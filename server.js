const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const players = new Map();

app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/style.css', (_req, res) => res.sendFile(path.join(__dirname, 'style.css')));
app.get('/game.js', (_req, res) => res.sendFile(path.join(__dirname, 'game.js')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three')));
app.get('/health', (_req, res) => res.json({ ok: true, game: 'Guerra de Pipas', players: players.size }));

io.on('connection', socket => {
  socket.on('join-game', data => {
    const name = String(data?.name || 'Pipeiro').replace(/[<>]/g, '').slice(0, 16);
    const color = Number.isInteger(data?.color) ? data.color : 0xff5533;
    const p = { id: socket.id, name, color, x: Math.random()*12-6, y: 5+Math.random()*2, z: Math.random()*12-6, rot: 0, score: 0 };
    players.set(socket.id, p);
    socket.emit('joined', { id: socket.id });
    socket.emit('players', [...players.values()]);
    socket.broadcast.emit('player-joined', p);
  });

  socket.on('move', data => {
    const p = players.get(socket.id);
    if (!p || !data) return;
    p.x = clamp(data.x, -24, 24);
    p.y = clamp(data.y, 2, 16);
    p.z = clamp(data.z, -24, 24);
    p.rot = clamp(data.rot, -1.2, 1.2);
    socket.broadcast.emit('player-moved', p);
  });

  // O servidor confere a distância; o cliente não pode conceder pontos sozinho.
  socket.on('cut-request', () => {
    const attacker = players.get(socket.id);
    if (!attacker) return;
    let target = null;
    for (const other of players.values()) {
      if (other.id === socket.id) continue;
      const d = Math.hypot(attacker.x-other.x, attacker.y-other.y, attacker.z-other.z);
      if (d < 5.2) { target = other; break; }
    }
    if (!target) {
      socket.emit('cut-result', { ok: false, message: 'Chegue mais perto de outra pipa!' });
      return;
    }
    attacker.score += 1;
    io.emit('cut-success', { attackerId: socket.id, targetId: target.id, attackerName: attacker.name, score: attacker.score });
  });

  socket.on('disconnect', () => {
    players.delete(socket.id);
    io.emit('player-left', socket.id);
  });
});

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : 0;
}
server.listen(PORT, '0.0.0.0', () => console.log(`Guerra de Pipas rodando na porta ${PORT}`));
