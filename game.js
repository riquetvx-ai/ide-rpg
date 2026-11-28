// ==========================================
// PIPA 3D: BAIRROS REALISTAS & RELO
// ==========================================

let scene, camera, renderer;
let mode = 'offline'; // 'offline' | 'online'
let socket = null;
let myName = 'Pipeiro';
let myColor = '#ff2e4c';
let myLineType = 'chilena';
let score = 0;

// Estado do Jogador na Laje
const playerHand = new THREE.Vector3(0, 6.4, 0);
const keys = { left: false, right: false, pull: false, release: false };

// Física da Pipa do Jogador
const myKite = {
  mesh: null,
  lineMesh: null,
  tailPoints: [],
  tailMeshes: [],
  pos: new THREE.Vector3(0, 26, -35),
  vel: new THREE.Vector3(0, 0, 0),
  yaw: 0,
  roll: 0,
  pitch: 0.35,
  lineLength: 55,
  pulling: false,
  cut: false
};

// Bots (Modo Offline) & Outros Jogadores (Online)
const bots = [];
const remotePlayers = {};
const powerLines = []; // Segmentos de fios elétricos para colisão

const LINE_POWER = {
  pura: 1.0,
  cerol: 1.5,
  chilena: 2.2
};

// ==========================================
// 1. INICIALIZAÇÃO DA CENA 3D & TEXTURAS PROCEDURAIS
// ==========================================
function createProceduralTexture(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (type === 'brick') {
    ctx.fillStyle = '#9c4a33';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#7d3825';
    for (let y = 0; y < 256; y += 16) {
      const offset = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = 0; x < 256; x += 32) {
        ctx.fillRect(x + offset, y, 28, 12);
      }
    }
  } else if (type === 'plaster') {
    const colors = ['#d9cbb8', '#c8d6e5', '#f5cd79', '#e77f67', '#dfe4ea'];
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
    }
  } else if (type === 'asphalt') {
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(122, 0, 12, 110);
    ctx.fillRect(122, 146, 12, 110);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function initThree() {
  const canvas = document.getElementById('game-canvas');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x74b9ff);
  scene.fog = new THREE.FogExp2(0x8ecae6, 0.0022);

  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 600);
  camera.position.set(0, 9.5, 11);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  // Iluminação Solar Realista
  const hemiLight = new THREE.HemisphereLight(0xdff9fb, 0x576574, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.1);
  dirLight.position.set(80, 140, 60);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  scene.add(dirLight);

  buildNeighborhood();
  buildPlayerKite();
  setupCameraControls();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// ==========================================
// 2. CONSTRUÇÃO DO BAIRRO REALISTA (LAJES, POSTES, FIOS, CAIXAS D'ÁGUA)
// ==========================================
function buildNeighborhood() {
  const asphaltTex = createProceduralTexture('asphalt');
  asphaltTex.repeat.set(24, 24);
  const groundMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const brickTex = createProceduralTexture('brick');
  const plasterTex = createProceduralTexture('plaster');

  const waterTankMat = new THREE.MeshStandardMaterial({ color: 0x0984e3, roughness: 0.4 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, roughness: 0.85 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x636e72, roughness: 0.9 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1e272e });

  // Laje Principal do Jogador (Centro 0, 0, 0)
  const mainHouse = new THREE.Mesh(
    new THREE.BoxGeometry(14, 5.2, 14),
    new THREE.MeshStandardMaterial({ map: brickTex })
  );
  mainHouse.position.set(0, 2.6, 0);
  mainHouse.castShadow = true;
  mainHouse.receiveShadow = true;
  scene.add(mainHouse);

  // Mureta da laje
  const wallGeo = new THREE.BoxGeometry(14, 0.9, 0.4);
  const frontWall = new THREE.Mesh(wallGeo, concreteMat);
  frontWall.position.set(0, 5.65, -6.8);
  scene.add(frontWall);

  // Quarteirões ao redor
  const blockCoords = [];
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -4; gz <= 2; gz++) {
      if (gx === 0 && gz === 0) continue;
      blockCoords.push({ x: gx * 34, z: gz * 34 });
    }
  }

  blockCoords.forEach((b) => {
    // 2 a 3 casas por quarteirão
    for (let i = 0; i < 2; i++) {
      const w = 9 + Math.random() * 6;
      const h = 4 + Math.random() * 7;
      const d = 9 + Math.random() * 6;
      const ox = b.x + (i === 0 ? -6 : 6);
      const oz = b.z + (Math.random() * 6 - 3);

      const mat = new THREE.MeshStandardMaterial({
        map: Math.random() > 0.45 ? plasterTex : brickTex,
        color: new THREE.Color().setHSL(Math.random(), 0.25, 0.75)
      });

      const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      house.position.set(ox, h / 2, oz);
      house.castShadow = true;
      house.receiveShadow = true;
      scene.add(house);

      // Laje superior
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), concreteMat);
      slab.position.set(ox, h + 0.15, oz);
      scene.add(slab);

      // Caixa d'água azul típica
      if (Math.random() > 0.35) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 1.5, 12), waterTankMat);
        tank.position.set(ox + w * 0.25, h + 1.0, oz - d * 0.2);
        scene.add(tank);
      }
    }
  });

  // Postes e Fios Elétricos nas ruas
  const polePositions = [];
  for (let x = -85; x <= 85; x += 34) {
    for (let z = -119; z <= 51; z += 34) {
      const px = x + 17;
      const pz = z + 17;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 11, 8), poleMat);
      pole.position.set(px, 5.5, pz);
      scene.add(pole);

      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), poleMat);
      crossArm.position.set(px, 10.6, pz);
      scene.add(crossArm);

      polePositions.push(new THREE.Vector3(px, 10.5, pz));
    }
  }

  // Conectar postes próximos com fios
  for (let i = 0; i < polePositions.length; i++) {
    for (let j = i + 1; j < polePositions.length; j++) {
      const p1 = polePositions[i];
      const p2 = polePositions[j];
      const dist = p1.distanceTo(p2);
      if (dist < 36) {
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.y -= 1.2; // Barriga do fio
        const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
        const points = curve.getPoints(10);
        const wireGeo = new THREE.BufferGeometry().setFromPoints(points);
        scene.add(new THREE.Line(wireGeo, wireMat));
        powerLines.push({ a: p1, b: p2 });
      }
    }
  }
}

// ==========================================
// 3. MODELO 3D DA PIPA + RABIOLA + LINHA
// ==========================================
function createKiteMesh(colorHex) {
  const group = new THREE.Group();

  // Geometria estilo Raia / Pipa tradicional
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.3);     // Bico superior
  shape.lineTo(0.95, 0.2);  // Asa direita
  shape.lineTo(0, -1.2);    // Rabo inferior
  shape.lineTo(-0.95, 0.2); // Asa esquerda
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    side: THREE.DoubleSide,
    roughness: 0.4
  });
  const body = new THREE.Mesh(geo, mat);
  group.add(body);

  // Varetas de bambu
  const stickMat = new THREE.MeshBasicMaterial({ color: 0x5d4037 });
  const vStick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.45, 0.04), stickMat);
  vStick.position.z = 0.02;
  group.add(vStick);

  const hStick = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.04), stickMat);
  hStick.position.set(0, 0.2, 0.02);
  group.add(hStick);

  return group;
}

function buildPlayerKite() {
  myKite.mesh = createKiteMesh(myColor);
  scene.add(myKite.mesh);

  // Rabiola (8 fitinhas)
  const ribbonGeo = new THREE.BoxGeometry(0.28, 0.08, 0.02);
  const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(ribbonGeo, ribbonMat);
    scene.add(seg);
    myKite.tailMeshes.push(seg);
    myKite.tailPoints.push(myKite.pos.clone().add(new THREE.Vector3(0, -i * 0.5, 0)));
  }

  // Linha entre a mão na laje e a pipa
  const lineGeo = new THREE.BufferGeometry().setFromPoints([playerHand, myKite.pos]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  myKite.lineMesh = new THREE.Line(lineGeo, lineMat);
  scene.add(myKite.lineMesh);
}

function respawnMyKite() {
  myKite.cut = false;
  myKite.pos.set(0, 24, -28);
  myKite.vel.set(0, 0, 0);
  myKite.yaw = 0;
  myKite.roll = 0;
  myKite.lineLength = 50;

  scene.remove(myKite.mesh);
  myKite.mesh = createKiteMesh(myColor);
  scene.add(myKite.mesh);
  myKite.lineMesh.visible = true;

  document.getElementById('btn-respawn').classList.add('hidden');
  document.getElementById('alert-banner').classList.add('hidden');

  if (mode === 'online' && socket) {
    socket.emit('respawn', { color: myColor, lineType: myLineType });
  }
}

// ==========================================
// 4. BOTS OFFLINE & MULTIPLAYER ONLINE
// ==========================================
function spawnBots(count = 7) {
  const botColors = ['#ff9f43', '#ee5253', '#0abde3', '#10ac84', '#f368e0', '#ffdd59'];
  for (let i = 0; i < count; i++) {
    const color = botColors[i % botColors.length];
    const mesh = createKiteMesh(color);
    const anchor = new THREE.Vector3(
      (Math.random() - 0.5) * 110,
      6,
      -20 - Math.random() * 90
    );
    const pos = anchor.clone().add(new THREE.Vector3(0, 22 + Math.random() * 18, -15));
    const lineGeo = new THREE.BufferGeometry().setFromPoints([anchor, pos]);
    const lineMesh = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.6 })
    );

    scene.add(mesh);
    scene.add(lineMesh);

    bots.push({
      id: 'bot_' + i,
      name: 'Bot_' + (i + 1),
      mesh,
      lineMesh,
      anchor,
      pos,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.7,
      pulling: false,
      cut: false,
      linePower: 1.2 + Math.random() * 0.8
    });
  }
}

function setupOnline() {
  socket = io();
  socket.emit('join', {
    name: myName,
    color: myColor,
    lineType: myLineType,
    playerPos: { x: playerHand.x, y: playerHand.y, z: playerHand.z },
    kitePos: { x: myKite.pos.x, y: myKite.pos.y, z: myKite.pos.z }
  });

  socket.on('init_players', (allPlayers) => {
    Object.values(allPlayers).forEach((p) => {
      if (p.id !== socket.id) addRemotePlayer(p);
    });
  });

  socket.on('player_joined', (p) => {
    if (p.id !== socket.id) {
      addRemotePlayer(p);
      addFeed(`🌐 ${p.name} subiu na laje!`);
    }
  });

  socket.on('player_moved', (data) => {
    const rp = remotePlayers[data.id];
    if (!rp) return;
    rp.targetPos.set(data.kitePos.x, data.kitePos.y, data.kitePos.z);
    rp.targetRot.set(data.kiteRot.x, data.kiteRot.y, data.kiteRot.z);
    rp.pulling = data.pulling;
  });

  socket.on('player_cut', ({ victimId, attackerName, victimName }) => {
    addFeed(`✂️ ${attackerName} cortou ${victimName}!`);
    if (victimId === socket.id) {
      triggerMyKiteCut(`Você foi cortado por ${attackerName}!`);
    } else if (remotePlayers[victimId]) {
      remotePlayers[victimId].cut = true;
      remotePlayers[victimId].lineMesh.visible = false;
    }
  });

  socket.on('player_respawned', (p) => {
    if (remotePlayers[p.id]) {
      remotePlayers[p.id].cut = false;
      remotePlayers[p.id].lineMesh.visible = true;
    }
  });

  socket.on('player_left', (id) => {
    if (remotePlayers[id]) {
      scene.remove(remotePlayers[id].mesh);
      scene.remove(remotePlayers[id].lineMesh);
      delete remotePlayers[id];
    }
  });
}

function addRemotePlayer(p) {
  if (remotePlayers[p.id]) return;
  const mesh = createKiteMesh(p.color);
  const anchor = new THREE.Vector3(p.playerPos.x, p.playerPos.y, p.playerPos.z);
  const pos = new THREE.Vector3(p.kitePos.x, p.kitePos.y, p.kitePos.z);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([anchor, pos]);
  const lineMesh = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
  );

  scene.add(mesh);
  scene.add(lineMesh);

  remotePlayers[p.id] = {
    id: p.id,
    name: p.name,
    mesh,
    lineMesh,
    anchor,
    targetPos: pos.clone(),
    targetRot: new THREE.Vector3(),
    pulling: false,
    cut: p.cut || false,
    linePower: LINE_POWER[p.lineType] || 1.3
  };
}

// ==========================================
// 5. FÍSICA DA PIPA & DETECÇÃO DE RELO (CORTE)
// ==========================================
function segmentDistance(p1, q1, p2, q2) {
  let minD = Infinity;
  for (let i = 0.15; i <= 0.95; i += 0.1) {
    const a = new THREE.Vector3().lerpVectors(p1, q1, i);
    for (let j = 0.15; j <= 0.95; j += 0.1) {
      const b = new THREE.Vector3().lerpVectors(p2, q2, j);
      const d = a.distanceToSquared(b);
      if (d < minD) minD = d;
    }
  }
  return Math.sqrt(minD);
}

function triggerMyKiteCut(reason) {
  if (myKite.cut) return;
  myKite.cut = true;
  myKite.lineMesh.visible = false;
  const banner = document.getElementById('alert-banner');
  banner.textContent = `✂️ AVOOU! ${reason}`;
  banner.classList.remove('hidden');
  document.getElementById('btn-respawn').classList.remove('hidden');
}

function addFeed(text) {
  const feed = document.getElementById('kill-feed');
  const item = document.createElement('div');
  item.className = 'feed-item';
  item.textContent = text;
  feed.prepend(item);
  setTimeout(() => item.remove(), 5000);
}

function updatePhysics(dt, time) {
  const wind = new THREE.Vector3(Math.sin(time * 0.4) * 2.5, 4.5, -9.0);

  if (myKite.cut) {
    myKite.pos.addScaledVector(wind, dt * 0.7);
    myKite.pos.y -= 1.8 * dt;
    myKite.mesh.rotation.z += 2.5 * dt;
    myKite.mesh.rotation.x += 1.2 * dt;
    myKite.mesh.position.copy(myKite.pos);
    updateTail(dt);
    return;
  }

  const turnSpeed = 2.4;
  if (keys.left) myKite.yaw += turnSpeed * dt;
  if (keys.right) myKite.yaw -= turnSpeed * dt;

  myKite.pulling = keys.pull;

  if (keys.pull) {
    myKite.lineLength = Math.max(18, myKite.lineLength - 14 * dt);
    const climbDir = new THREE.Vector3(-Math.sin(myKite.yaw), 0.85, -Math.cos(myKite.yaw)).normalize();
    myKite.vel.lerp(climbDir.multiplyScalar(22), 5 * dt);
  } else if (keys.release) {
    myKite.lineLength = Math.min(180, myKite.lineLength + 22 * dt);
    const diveDir = new THREE.Vector3(-Math.sin(myKite.yaw) * 1.4, -0.5, -Math.cos(myKite.yaw)).normalize();
    myKite.vel.lerp(diveDir.multiplyScalar(18), 4 * dt);
  } else {
    myKite.vel.lerp(wind, 2.5 * dt);
  }

  myKite.pos.addScaledVector(myKite.vel, dt);

  const offset = myKite.pos.clone().sub(playerHand);
  if (offset.length() > myKite.lineLength) {
    offset.setLength(myKite.lineLength);
    myKite.pos.copy(playerHand).add(offset);
  }

  if (myKite.pos.y < 6.5) {
    myKite.pos.y = 6.5;
  }

  myKite.mesh.position.copy(myKite.pos);
  myKite.mesh.rotation.set(
    myKite.pulling ? -0.45 : -0.2,
    myKite.yaw,
    (keys.left ? 0.45 : keys.right ? -0.45 : Math.sin(time * 3) * 0.08)
  );

  myKite.lineMesh.geometry.setFromPoints([playerHand, myKite.pos]);
  document.getElementById('tension-display').textContent = `Linha: ${Math.round(offset.length())}m`;

  updateTail(dt);
  checkCollisions();
}

function updateTail(dt) {
  let prev = myKite.pos.clone().add(new THREE.Vector3(0, -1.1, 0));
  for (let i = 0; i < myKite.tailPoints.length; i++) {
    const pt = myKite.tailPoints[i];
    pt.y -= 4.5 * dt;
    pt.z -= 3.5 * dt;
    const diff = pt.clone().sub(prev);
    if (diff.length() > 0.55) {
      diff.setLength(0.55);
      pt.copy(prev).add(diff);
    }
    myKite.tailMeshes[i].position.copy(pt);
    myKite.tailMeshes[i].rotation.z = Math.sin(performance.now() * 0.01 + i) * 0.5;
    prev = pt;
  }
}

function checkCollisions() {
  const myPower = (LINE_POWER[myLineType] || 1.2) * (myKite.pulling ? 1.45 : 0.85);

  for (const wire of powerLines) {
    const d = segmentDistance(playerHand, myKite.pos, wire.a, wire.b);
    if (d < 0.75) {
      triggerMyKiteCut('Enroscou no fio de alta tensão!');
      return;
    }
  }

  if (mode === 'offline') {
    for (const bot of bots) {
      if (bot.cut) continue;
      const dist = segmentDistance(playerHand, myKite.pos, bot.anchor, bot.pos);
      if (dist < 1.1) {
        const botPower = bot.linePower * (bot.pulling ? 1.3 : 0.9);
        if (myPower >= botPower) {
          bot.cut = true;
          bot.lineMesh.visible = false;
          score++;
          document.getElementById('score-display').textContent = `Cortes: ${score}`;
          addFeed(`✂️ Você cortou ${bot.name}!`);
        } else {
          triggerMyKiteCut(`${bot.name} te cortou no relo!`);
          return;
        }
      }
    }
  }

  if (mode === 'online' && socket) {
    for (const id in remotePlayers) {
      const rp = remotePlayers[id];
      if (rp.cut) continue;
      const dist = segmentDistance(playerHand, myKite.pos, rp.anchor, rp.targetPos);
      if (dist < 1.15) {
        const enemyPower = rp.linePower * (rp.pulling ? 1.4 : 0.85);
        if (myPower > enemyPower) {
          rp.cut = true;
          rp.lineMesh.visible = false;
          score++;
          document.getElementById('score-display').textContent = `Cortes: ${score}`;
          socket.emit('kite_cut', rp.id);
        }
      }
    }
  }
}

function updateBotsAndRemotes(dt, time) {
  bots.forEach((bot) => {
    if (bot.cut) {
      bot.pos.y -= 1.6 * dt;
      bot.pos.z -= 4.0 * dt;
      bot.mesh.rotation.z += 2.2 * dt;
      bot.mesh.position.copy(bot.pos);
      if (bot.pos.y < 5) {
        bot.cut = false;
        bot.lineMesh.visible = true;
        bot.pos.copy(bot.anchor).add(new THREE.Vector3(0, 26, -18));
        bot.mesh.rotation.set(-0.25, 0, 0);
      }
      return;
    }

    bot.phase += bot.speed * dt;
    bot.pulling = Math.sin(bot.phase * 2) > 0.3;
    bot.pos.x = bot.anchor.x + Math.sin(bot.phase) * 16;
    bot.pos.y = bot.anchor.y + 24 + Math.cos(bot.phase * 1.3) * 8;
    bot.pos.z = bot.anchor.z - 22 + Math.sin(bot.phase * 0.7) * 10;

    bot.mesh.position.copy(bot.pos);
    bot.mesh.rotation.z = Math.cos(bot.phase) * 0.35;
    bot.lineMesh.geometry.setFromPoints([bot.anchor, bot.pos]);
  });

  for (const id in remotePlayers) {
    const rp = remotePlayers[id];
    rp.mesh.position.lerp(rp.targetPos, 10 * dt);
    rp.mesh.rotation.set(rp.targetRot.x, rp.targetRot.y, rp.targetRot.z);
    rp.lineMesh.geometry.setFromPoints([rp.anchor, rp.mesh.position]);
  }
}

// ==========================================
// 6. CÂMERA & CONTROLES
// ==========================================
let camYaw = 0;
let camPitch = 0.28;
let isDragging = false;
let prevMouse = { x: 0, y: 0 };

function setupCameraControls() {
  window.addEventListener('mousedown', (e) => {
    isDragging = true;
    prevMouse = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('mouseup', () => (isDragging = false));
  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    camYaw -= (e.clientX - prevMouse.x) * 0.005;
    camPitch = Math.max(-0.2, Math.min(1.1, camPitch + (e.clientY - prevMouse.y) * 0.005));
    prevMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.pull = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.release = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.pull = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.release = false;
  });

  const bindTouch = (id, key) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[key] = true; });
    el.addEventListener('pointerup', (e) => { e.preventDefault(); keys[key] = false; });
    el.addEventListener('pointerleave', () => { keys[key] = false; });
  };
  bindTouch('m-left', 'left');
  bindTouch('m-right', 'right');
  bindTouch('m-pull', 'pull');
  bindTouch('m-release', 'release');
}

function updateCamera() {
  const lookTarget = myKite.pos.clone().lerp(playerHand, 0.35);
  camera.position.set(
    playerHand.x + Math.sin(camYaw) * 6,
    playerHand.y + 1.8,
    playerHand.z + Math.cos(camYaw) * 6
  );
  lookTarget.y += camPitch * 12;
  camera.lookAt(lookTarget);
}

// ==========================================
// 7. LOOP PRINCIPAL & UI
// ==========================================
let lastTime = performance.now();
let netTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const time = now * 0.001;

  updatePhysics(dt, time);
  updateBotsAndRemotes(dt, time);
  updateCamera();

  if (mode === 'online' && socket) {
    netTimer += dt;
    if (netTimer >= 0.05) {
      netTimer = 0;
      socket.emit('update', {
        kitePos: { x: myKite.pos.x, y: myKite.pos.y, z: myKite.pos.z },
        kiteRot: { x: myKite.mesh.rotation.x, y: myKite.mesh.rotation.y, z: myKite.mesh.rotation.z },
        pulling: myKite.pulling
      });
    }
  }

  renderer.render(scene, camera);
}

function startGame(selectedMode) {
  mode = selectedMode;
  myName = document.getElementById('player-name').value.trim() || 'Pipeiro';
  myColor = document.getElementById('kite-color').value;
  myLineType = document.getElementById('line-type').value;

  document.getElementById('menu-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');

  const badge = document.getElementById('mode-badge');
  badge.textContent = mode.toUpperCase();
  if (mode === 'online') badge.classList.add('online');

  initThree();

  if (mode === 'offline') {
    spawnBots(8);
  } else {
    setupOnline();
  }

  requestAnimationFrame(animate);
}

document.getElementById('btn-offline').addEventListener('click', () => startGame('offline'));
document.getElementById('btn-online').addEventListener('click', () => startGame('online'));
document.getElementById('btn-respawn').addEventListener('click', respawnMyKite);
