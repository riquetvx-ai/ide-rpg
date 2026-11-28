import * as THREE from '/vendor/three/build/three.module.js';

const root=document.getElementById('game');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x83d0f4);scene.fog=new THREE.Fog(0x83d0f4,38,100);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,180);camera.position.set(0,8,17);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff6ff,0x71835e,2));
const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-10,22,12);sun.castShadow=true;scene.add(sun);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshLambertMaterial({color:0x7cba68}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.2;ground.receiveShadow=true;scene.add(ground);
function box(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
box(160,.08,9,0x666d75,0,-1.14,-13);
for(let i=0;i<30;i++){
 const x=(i%15-7)*8.8,z=i<15?-25:1,w=4+Math.random()*2,h=2.5+Math.random()*4,d=4+Math.random()*2;
 box(w,h,d,[0xf2b36b,0xf1dfaa,0xd88f82,0x9ac5b2,0xc3b4dc][i%5],x,h/2-1.2,z);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.78,1.7,4),new THREE.MeshStandardMaterial({color:0x995344}));roof.position.set(x,h-.15,z);roof.rotation.y=Math.PI/4;scene.add(roof);
 // portas e janelas coloridas
 box(.9,1.4,.08,0x654936,x,h*.18-1.15,z+d/2+.05);
 for(let j of [-1,1])box(.75,.7,.09,0x8bd8ee,x+j*w*.22,h*.62-1.2,z+d/2+.06);
}
const clouds=[];for(let i=0;i<10;i++){const g=new THREE.Group();for(let j=0;j<4;j++){const c=new THREE.Mesh(new THREE.SphereGeometry(1.1+Math.random()*.6,10,8),new THREE.MeshLambertMaterial({color:0xffffff}));c.position.set(j*1.2,Math.random()*.5,0);g.add(c)}g.position.set(Math.random()*70-35,13+Math.random()*8,-25-Math.random()*25);scene.add(g);clouds.push(g)}

function makeKite(color=0xff5533){
 const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.8});
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,1,0,.72,0,0,0,-1,0,-.72,0,0]),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();g.add(new THREE.Mesh(geo,mat));
 const wood=new THREE.MeshStandardMaterial({color:0x493225});
 const spine=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,2.05,6),wood);spine.position.z=.035;g.add(spine);
 const cross=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.5,6),wood);cross.rotation.z=Math.PI/2;g.add(cross);
 const tail=new THREE.Mesh(new THREE.CylinderGeometry(.018,.012,2.3,5),new THREE.MeshStandardMaterial({color:0xffffff}));tail.position.y=-2.05;g.add(tail);
 for(let i=0;i<4;i++){const bow=new THREE.Mesh(new THREE.SphereGeometry(.13,7,5),new THREE.MeshStandardMaterial({color:i%2?0xffffff:color}));bow.position.set(0,-1.2-i*.5,.02);g.add(bow)}
 g.scale.setScalar(.85);return g;
}
function makePerson(color=0x245b9a){
 const g=new THREE.Group(),shirt=new THREE.MeshStandardMaterial({color}),skin=new THREE.MeshStandardMaterial({color:0xd69b72}),pants=new THREE.MeshStandardMaterial({color:0x27384c});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,4,8),shirt);torso.position.y=.95;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),skin);head.position.y=1.65;g.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.28,10,7),new THREE.MeshStandardMaterial({color:0x30251f}));hair.position.set(0,1.78,0);hair.scale.y=.55;g.add(hair);
 for(const x of [-.16,.16]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,3,6),pants);leg.position.set(x,.25,0);g.add(leg)}
 const arm1=new THREE.Mesh(new THREE.CapsuleGeometry(.10,.55,3,6),skin);arm1.position.set(-.42,1.05,0);arm1.rotation.z=-.35;g.add(arm1);
 const arm2=arm1.clone();arm2.position.x=.42;arm2.rotation.z=.35;g.add(arm2);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
const player=makePerson();scene.add(player);player.position.set(0,-1.15,5);
const kite=makeKite(0xff5a36);scene.add(kite);
const lineMat=new THREE.LineBasicMaterial({color:0xffffff});let tether;
function setLine(){if(tether){scene.remove(tether);tether.geometry.dispose()}const pts=[new THREE.Vector3(player.position.x,player.position.y+1.35,player.position.z),new THREE.Vector3(kite.position.x,kite.position.y-.7,kite.position.z)];tether=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),lineMat);scene.add(tether)}
const bots=[],remote=new Map();
function addBot(i){const k=makeKite([0x28a9ff,0xffd12e,0xb66cff,0x36d69a][i%4]);scene.add(k);k.position.set(Math.random()*14-7,5+Math.random()*4,-8-Math.random()*10);bots.push({kite:k,phase:Math.random()*6,alive:true})}
for(let i=0;i<4;i++)addBot(i);
let socket=null,online=false,playing=false,score=0;const keys={},touch={up:false,down:false,left:false,right:false};
const menu=document.getElementById('menu'),hud=document.getElementById('hud'),toastEl=document.getElementById('toast');
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');setTimeout(()=>toastEl.classList.remove('show'),1800)}
function updateScore(){document.getElementById('score').textContent=score}
function updateCount(){document.getElementById('players').textContent=online?remote.size+1:1}
function upsertRemote(p){let r=remote.get(p.id);if(!r){r={kite:makeKite(p.color||0x28a9ff),person:makePerson(0x3977aa),name:p.name};scene.add(r.kite,r.person);remote.set(p.id,r)}r.kite.position.set(p.x,p.y,p.z);r.person.position.set(p.x,-1.15,p.z+2);r.person.rotation.y=p.rot||0;updateCount()}
function start(isOnline){
 online=isOnline;playing=true;menu.classList.add('hidden');hud.classList.remove('hidden');document.getElementById('modeLabel').textContent=online?'MULTIPLAYER':'MODO LIVRE';
 document.getElementById('hint').textContent=innerWidth<700?'Setas: andar • ▲▼: controlar altura da pipa • Cortar':'WASD: andar • Setas: controlar pipa • Espaço: cortar linha';
 if(online){
  socket=io();socket.on('connect',()=>socket.emit('join-game',{name:document.getElementById('playerName').value||'Pipeiro',color:0xff5a36}));
  socket.on('players',list=>list.forEach(p=>{if(p.id!==socket.id)upsertRemote(p)}));
  socket.on('player-joined',p=>{upsertRemote(p);toast(p.name+' entrou no céu!')});
  socket.on('player-moved',upsertRemote);
  socket.on('player-left',id=>{const r=remote.get(id);if(r){scene.remove(r.kite,r.person);remote.delete(id)}updateCount()});
  socket.on('cut-result',d=>{if(!d.ok)toast(d.message)});
  socket.on('cut-success',d=>{
   if(d.attackerId===socket.id){score=d.score;updateScore();toast('LINHA CORTADA! +1 ponto')}
   else if(d.targetId===socket.id)toast('SUA PIPA FOI CORTADA!');
   else toast(d.attackerName+' cortou uma pipa!');
   if(d.targetId!==socket.id){const r=remote.get(d.targetId);if(r){r.kite.visible=false;setTimeout(()=>{if(r.kite)r.kite.visible=true},1800)}}
  });
 }else toast('Treino iniciado! Ande pelo bairro e alcance as pipas.');
}
function cut(){
 if(!playing)return;
 if(online){socket?.emit('cut-request');return}
 let target=null,dist=5.2;for(const b of bots){if(!b.alive)continue;const d=kite.position.distanceTo(b.kite.position);if(d<dist){dist=d;target=b}}
 if(target){score++;updateScore();toast('LINHA CORTADA! +1 ponto');target.alive=false;target.kite.visible=false;setTimeout(()=>{target.kite.position.set(Math.random()*16-8,5+Math.random()*7,-7-Math.random()*12);target.alive=true;target.kite.visible=true},1800)}else toast('Aproxime sua pipa de outra!');
}
document.getElementById('offlineBtn').onclick=()=>start(false);document.getElementById('onlineBtn').onclick=()=>start(true);
document.getElementById('cutBtn').onclick=cut;document.getElementById('mobileCut').onclick=cut;
document.getElementById('exitBtn').onclick=()=>{playing=false;socket?.disconnect();socket=null;online=false;remote.forEach(r=>scene.remove(r.kite,r.person));remote.clear();hud.classList.add('hidden');menu.classList.remove('hidden');updateCount()};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();cut()}});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;const on=e=>{e.preventDefault();touch[k]=true;btn.classList.add('active')};const off=e=>{e.preventDefault();touch[k]=false;btn.classList.remove('active')};btn.addEventListener('pointerdown',on);btn.addEventListener('pointerup',off);btn.addEventListener('pointerleave',off);btn.addEventListener('pointercancel',off)});
let lastSend=0;
function animate(t){
 requestAnimationFrame(animate);const dt=Math.min(.04,(t-(animate.last||t))/1000);animate.last=t;
 clouds.forEach((c,i)=>{c.position.x+=dt*(.25+i*.025);if(c.position.x>45)c.position.x=-45});
 if(playing){
  const l=keys.a||keys.arrowleft||touch.left,r=keys.d||keys.arrowright||touch.right,f=keys.w||keys.arrowup||touch.up,b=keys.s||keys.arrowdown||touch.down;
  // WASD move o pipeiro no chão; setas direcionam a pipa
  player.position.x+=((r?1:0)-(l?1:0))*dt*5;player.position.z+=((b?1:0)-(f?1:0))*dt*5;
  player.position.x=THREE.MathUtils.clamp(player.position.x,-22,22);player.position.z=THREE.MathUtils.clamp(player.position.z,-22,12);
  const kiteLeft=keys.arrowleft||touch.left,kiteRight=keys.arrowright||touch.right;
  kite.position.x=THREE.MathUtils.lerp(kite.position.x,player.position.x+(kiteRight?3:kiteLeft?-3:Math.sin(t*.0007)*1.5),.035);
  kite.position.y=THREE.MathUtils.clamp(kite.position.y+((keys.arrowup||touch.up)?dt*4:0)-((keys.arrowdown||touch.down)?dt*4:0),2.5,15);
  kite.position.z=THREE.MathUtils.lerp(kite.position.z,player.position.z-7,.025);
  kite.rotation.z=THREE.MathUtils.lerp(kite.rotation.z,(kiteLeft?.25:0)+(kiteRight?-.25:0),.08);
  bots.forEach((o,i)=>{if(!o.alive||online)return;o.phase+=dt;o.kite.position.x=Math.sin(o.phase*.65+i)*8;o.kite.position.y=5+Math.sin(o.phase*1.3+i)*2;o.kite.position.z=-8-i*2+Math.cos(o.phase*.4)*2;o.kite.rotation.z=Math.sin(o.phase)*.2});
  camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x*.35,.035);camera.position.z=THREE.MathUtils.lerp(camera.position.z,player.position.z+14,.035);camera.position.y=8;camera.lookAt(player.position.x,3,player.position.z-5);
  setLine();
  if(online&&socket&&t-lastSend>70){socket.emit('move',{x:kite.position.x,y:kite.position.y,z:kite.position.z,rot:kite.rotation.z});lastSend=t}
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
