const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Serve os arquivos estáticos diretamente da pasta raiz
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const players = {};

io.on('connection', (socket) => {
  console.log(`Jogador conectado: ${socket.id}`);

  socket.on('join', (data) => {
    players[socket.id] = {
      id: socket.id,
      name: (data.name || 'Pipeiro').substring(0, 16),
      color: data.color || '#ff3b30',
      lineType: data.lineType || 'chilena',
      playerPos: data.playerPos || { x: 0, y: 5.2, z: 0 },
      kitePos: data.kitePos || { x: 0, y: 25, z: -30 },
      kiteRot: data.kiteRot || { x: 0, y: 0, z: 0 },
      pulling: false,
      cut: false
    };
    socket.emit('init_players', players);
    socket.broadcast.emit('player_joined', players[socket.id]);
  });

  socket.on('update', (state) => {
    if (!players[socket.id]) return;
    Object.assign(players[socket.id], state);
    socket.broadcast.emit('player_moved', {
      id: socket.id,
      ...state
    });
  });

  socket.on('kite_cut', (targetId) => {
    if (players[targetId]) {
      players[targetId].cut = true;
      io.emit('player_cut', {
        victimId: targetId,
        attackerId: socket.id,
        attackerName: players[socket.id]?.name || 'Alguém',
        victimName: players[targetId]?.name || 'Alguém'
      });
    }
  });

  socket.on('respawn', (data) => {
    if (players[socket.id]) {
      players[socket.id].cut = false;
      players[socket.id].color = data.color || players[socket.id].color;
      players[socket.id].lineType = data.lineType || players[socket.id].lineType;
      io.emit('player_respawned', players[socket.id]);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Jogador saiu: ${socket.id}`);
    delete players[socket.id];
    io.emit('player_left', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor Pipa 3D rodando na porta ${PORT}`);
});
