import * as THREE from '/vendor/three/build/three.module.js';

const root = document.getElementById('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc8e8);
scene.fog = new THREE.Fog(0x9bc9df, 55, 155);

const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .1, 260);
camera.position.set(0, 3.8, 2);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff, 0x6b6048, 1.65));
const sun = new THREE.DirectionalLight(0xffe1b5, 2.45);
sun.position.set(-35, 55, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -48; sun.shadow.camera.right = 48;
sun.shadow.camera.top = 48; sun.shadow.camera.bottom = -48;
sun.shadow.bias = -.00025;
scene.add(sun);

const mats = {};
function mat(color, roughness=.88, metalness=0) {
  const key = `${color}-${roughness}-${metalness}`;
  return mats[key] || (mats[key] = new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}

// Texturas procedurais leves: reboco, asfalto, concreto e telhas.
function surfaceTexture(kind, base, accent, seed=1) {
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=256;
  const ctx=canvas.getContext('2d'); ctx.fillStyle=base; ctx.fillRect(0,0,256,256);
  let n=seed;
  const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
  if(kind==='asphalt' || kind==='wall' || kind==='concrete'){
    for(let i=0;i<2600;i++){
      const a=.025+rand()*.12; ctx.fillStyle=`rgba(20,20,20,${a})`;
      const x=rand()*256,y=rand()*256,r=kind==='asphalt'?1+rand()*2:1+rand()*1.4;
      ctx.fillRect(x,y,r,r);
    }
    if(kind==='wall'){
      ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=2;
      for(let y=18;y<256;y+=42){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();}
    }
  }
  if(kind==='roof'){
    ctx.strokeStyle=accent;ctx.lineWidth=5;
    for(let y=0;y<280;y+=22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();}
    ctx.strokeStyle='rgba(35,20,15,.28)';ctx.lineWidth=2;
    for(let y=0;y<280;y+=22)for(let x=(y%44?0:12);x<256;x+=24){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+22);ctx.stroke();}
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
}
const asphaltMat=new THREE.MeshStandardMaterial({map:surfaceTexture('asphalt','#34383a','#555'),roughness:1});
const grassMat=new THREE.MeshStandardMaterial({map:surfaceTexture('concrete','#71865a','#87956a'),roughness:1});
const concreteMat=new THREE.MeshStandardMaterial({map:surfaceTexture('concrete','#b7b2a4','#d0c9b8'),roughness:1});
const wallMats=['#c68f6a','#d9c49b','#b9c4b3','#c47f72','#d7d0b8','#9eafad','#d2a66f','#aeb6c9'].map((c,i)=>new THREE.MeshStandardMaterial({map:surfaceTexture('wall',c,'#fff',i+4),roughness:.96}));
const roofMats=['#754b3b','#8b5541','#5e5550','#9a674b'].map((c,i)=>new THREE.MeshStandardMaterial({map:surfaceTexture('roof',c,'rgba(40,20,10,.25)',i+11),roughness:1}));
function texturedBox(w,h,d,material,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),material,x,y,z,true);}
function mesh(geo, material, x=0, y=0, z=0, cast=true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; scene.add(m); return m;
}
function box(w,h,d,color,x,y,z, opts={}) {
  return mesh(new THREE.BoxGeometry(w,h,d), mat(color, opts.roughness ?? .9, opts.metalness ?? 0), x,y,z, opts.cast ?? true);
}
function cylinder(rt,rb,h,color,x,y,z,segments=8) {
  return mesh(new THREE.CylinderGeometry(rt,rb,h,segments), mat(color),x,y,z);
}

// Terreno, rua, sarjetas e calçadas
const groundMesh=mesh(new THREE.PlaneGeometry(240,240), grassMat, 0,-1.28,0,false); groundMesh.rotation.x=-Math.PI/2; groundMesh.material.map.repeat.set(18,18);
texturedBox(220,.12,13,asphaltMat,0,-1.16,-13);
texturedBox(220,.18,2.2,concreteMat,0,-1.08,-20.55);
texturedBox(220,.18,2.2,concreteMat,0,-1.08,-5.45);
box(220,.09,.18,0xd7d0bd,0,-.98,-19.35);
box(220,.09,.18,0xd7d0bd,0,-.98,-6.65);
for(let x=-105;x<110;x+=8) box(3.2,.025,.12,0xc9c3a8,x,-1.08,-13);
for(let z=-55;z<40;z+=4) {
  box(.16,.015,.16,0xaca99c,-24,-1.08,z);
  box(.16,.015,.16,0xaca99c,24,-1.08,z);
}
// Remendos e tampas de bueiro
for(let i=0;i<13;i++){
 const x=-55+i*9.2;
 const patch=mesh(new THREE.CircleGeometry(.55,16),mat(0x41464a),x,-1.085,-13,false);
 patch.rotation.x=-Math.PI/2; patch.scale.set(1.7,.7,1);
}
const drain=mesh(new THREE.CylinderGeometry(.48,.48,.035,24),mat(0x565b5c),-13,-1.06,-18.7,false);
drain.rotation.x=Math.PI/2;

// Casas brasileiras em duas fileiras, fachadas com variação
const houseColors=[0xc68f6a,0xd9c49b,0xb9c4b3,0xc47f72,0xd7d0b8,0x9eafad,0xd2a66f,0xaeb6c9];
const roofColors=[0x754b3b,0x8b5541,0x5e5550,0x9a674b];
function makeHouse(x,z,i,frontSign=1){
 const w=5.3+(i%3)*.55, d=5.2+(i%2)*.5, h=3.1+(i%4)*.22;
 const front=z+frontSign*(d/2+.055);
 // Corpo com rodapé, platibanda e reboco texturizado
 texturedBox(w,h,d,wallMats[i%wallMats.length],x,h/2-1.25,z);
 box(w+.16,.24,d+.16,0xe6ddca,x,h-1.2,z);
 box(w,.28,d+.08,0xb9aa92,x,-.88,z);
 // Telhado de duas águas: duas águas inclinadas, beiral e cumeeira
 const roofMat=roofMats[i%roofMats.length];
 const roofAngle=Math.atan2(1.25,d/2+.35), roofLen=Math.sqrt((d/2+.35)**2+1.25**2);
 for(const side of [-1,1]){
   const panel=new THREE.Mesh(new THREE.BoxGeometry(w+.85,.16,roofLen),roofMat);
   panel.position.set(x,h+.10,z+side*(d/4+.16));
   panel.rotation.x=side*roofAngle;panel.castShadow=true;panel.receiveShadow=true;scene.add(panel);
   // Linhas das telhas no beiral
   for(let k=0;k<Math.floor(w/.42);k++){
     const tileLine=new THREE.Mesh(new THREE.BoxGeometry(.025,.025,roofLen-.08),mat(0x4b3329));
     tileLine.position.set(x-w/2+.3+k*.42,h+.19,z+side*(d/4+.16));
     tileLine.rotation.x=side*roofAngle;scene.add(tileLine);
   }
 }
 box(w+.95,.16,.18,0x594337,x,h+1.34,z);
 // Fachada voltada para a rua: porta, batente, maçaneta e janelas
 const doorX=x-.98;
 box(1.08,2.12,.16,0x59402e,doorX,-.05,front);
 box(1.18,.12,.22,0xe8dfcf,doorX,1.04,front+.07);
 cylinder(.045,.045,.055,0xc5a45d,doorX+.34,-.12,front+.12,8).rotation.x=Math.PI/2;
 for(const wx of [x+.65,x+2.02]){
   box(1.08,1.05,.15,0xe9e0d0,wx,.48,front);
   box(.91,.86,.045,0x42616b,wx,.49,front+.09);
   box(.82,.77,.025,0x8dbbc2,wx,.50,front+.12);
   box(.07,.92,.07,0xece5d8,wx,.49,front+.15);
   box(.98,.07,.08,0xece5d8,wx,.49,front+.15);
   box(1.16,.10,.20,0xece5d8,wx,1.06,front+.08);
   box(1.16,.10,.20,0xece5d8,wx,-.08,front+.08);
 }
 // Garagem com portão ripado e muro frontal
 const wallZ=front+frontSign*.66;
 box(w+.75,1.25,.32,0xc8bba5,x,-.55,wallZ);
 box(2.8,1.48,.12,0x59615f,x+1.0,-.38,wallZ+frontSign*.19);
 for(let k=0;k<13;k++) box(.045,1.4,.13,k%2?0x9ca39d:0x747e7a,x-.32+k*.22,-.38,wallZ+frontSign*.27);
 // Pilares, grade de entrada e calçada
 for(const px of [x-w/2-.25,x+w/2+.25]){
   box(.42,1.65,.48,0xe1d7c5,px,-.33,wallZ+frontSign*.06);
   box(.5,.12,.55,0xf0e8d9,px,.55,wallZ+frontSign*.06);
 }
 box(w+1.5,.22,2.45,concreteMat,x,-1.03,front+frontSign*1.65);
 // Caixa de correio, luminária e ar-condicionado
 box(.42,.38,.3,0x65716d,x-2.08,-.28,wallZ+frontSign*.32);
 box(.16,.3,.12,0x252a2b,x+2.25,1.25,front+frontSign*.12);
 box(.42,.06,.32,0xffe7a8,x+2.25,1.08,front+frontSign*.16);
 if(i%3===0){box(.82,.4,.48,0xe2e3dc,x+2.12,1.72,front-frontSign*.18);box(.58,.06,.5,0x9fa6a4,x+2.12,1.5,front-frontSign*.18)}
 if(i%2===0){cylinder(.025,.025,1.8,0x555c5c,x-1.8,h+.7,z);cylinder(.02,.02,1.2,0x555c5c,x-1.8,h+1.3,z,6).rotation.z=Math.PI/2;}
}

for(let i=0;i<11;i++){
 const x=-46+i*9.2;
 makeHouse(x,-29,i,1);
 makeHouse(x,15,i+4,-1);
}
// Ruas laterais / vielas
for(const x of [-52,52]) {
 box(7,.08,115,0x4a5051,x,-1.17,-13);
 box(.7,.16,115,0xb9b3a4,x-3.8,-1.08,-13);
 box(.7,.16,115,0xb9b3a4,x+3.8,-1.08,-13);
}

// Postes, braços, isoladores e fios elétricos
const poles=[];
function makePole(x,z,h=9){
 cylinder(.18,.28,h,0x6e6659,x,h/2-1.15,z,8);
 box(2.4,.16,.18,0x554d43,x,h-.95,z);
 for(const dx of [-.85,0,.85]){
   cylinder(.07,.07,.48,0x333b3b,x+dx,h-.68,z,8);
   cylinder(.035,.035,.22,0x252e31,x+dx,h-.32,z,8);
 }
 poles.push(new THREE.Vector3(x,h-1.15,z));
}
for(let x=-48;x<=48;x+=16){makePole(x,-6.1,9.5);makePole(x,-20,9);}
function wire(points){
 const curve=new THREE.CatmullRomCurve3(points);
 const line=new THREE.Mesh(new THREE.TubeGeometry(curve,40,.025,5,false),mat(0x30383b, .7));
 scene.add(line);
}
for(let row of [-6.1,-20]){
 for(let j=-1;j<=1;j++){
  const pts=[];
  for(let x=-48;x<=48;x+=16) pts.push(new THREE.Vector3(x+j*.75,8.1-Math.cos((x+48)/96*Math.PI)*.7,row));
  wire(pts);
 }
}

// Árvores, arbustos e vegetação
function tree(x,z,s=1){
 cylinder(.16*s,.25*s,2.2*s,0x654832,x,-.05*s,z,7);
 const greens=[0x496f43,0x5c804a,0x6d8b50];
 for(let i=0;i<4;i++){
  const crown=mesh(new THREE.IcosahedronGeometry((1.05+(i%2)*.22)*s,1),mat(greens[i%3]),x+(i%2-.5)*.5*s,1.35*s+(i%3)*.38*s,z+(i%2-.5)*.4*s);
  crown.scale.y=1.1;
 }
}
for(let i=0;i<17;i++){tree(-45+i*5.5,-4.4,.75+(i%3)*.12);if(i%2===0)tree(-42+i*6.5,-23.5,.8)}
// Jardim / campinho ao fundo
box(18,.12,13,0x4c7849,34,-1.16,-32);
box(18,.08,.16,0xe1d9bd,34,-1.05,-38.4);
box(18,.08,.16,0xe1d9bd,34,-1.05,-25.6);
box(.08,.08,13,0xe1d9bd,25,-1.05,-32);
box(.08,.08,13,0xe1d9bd,43,-1.05,-32);
for(const x of [30,38]){box(.12,1.1,.12,0xe8e1ce,x,-.55,-32);box(2.3,.08,.12,0xe8e1ce,x,-.05,-32)}
// Carros estacionados simples, com volume e vidros
function car(x,z,color){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(3.5,.85,1.65),mat(color,.55));body.position.y=.1;g.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.9,.8,1.4),mat(0x34454d,.35));cabin.position.set(-.15,.78,0);g.add(cabin);
 for(const wx of [-1.1,1.1]) for(const zz of [-.86,.86]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.22,12),mat(0x202326));
  wheel.rotation.x=Math.PI/2;wheel.position.set(wx,-.32,zz);g.add(wheel);
 }
 g.position.set(x,-.85,z);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);
}
car(-18,-8,0x8d3730);car(16,-18,0xb8b8ad);car(42,-8,0x315b76);

// V7: pequenos elementos urbanos para dar escala e vida ao bairro.
function streetLamp(x,z){
 cylinder(.075,.11,5.8,0x454b4d,x,1.65,z,10);
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.35,8),mat(0x454b4d));
 arm.rotation.z=Math.PI/2;arm.position.set(x+.58,4.35,z);scene.add(arm);
 const head=box(.48,.14,.28,0x333b3d,x+1.12,4.3,z,{metalness:.25});
 const glow=mesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial({color:0xffe3a1}),x+1.12,4.17,z,false);
 glow.scale.set(1,.3,1);
}
for(const z of [-4.8,-21.3]) for(let x=-42;x<=42;x+=21) streetLamp(x,z);
function bin(x,z,color=0x3d6656){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.62,.9,.58),mat(color));body.position.y=-.55;g.add(body);
 const lid=new THREE.Mesh(new THREE.BoxGeometry(.68,.1,.62),mat(0x252b2c));lid.position.y=-.05;g.add(lid);
 for(const dx of [-.2,.2]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.08,8),mat(0x171b1c));wheel.rotation.z=Math.PI/2;wheel.position.set(dx,-1.02,.25);g.add(wheel)}
 g.position.set(x,0,z);scene.add(g);
}
bin(-9,-5.4);bin(27,-20.2,0x526b78);bin(-34,-20.2,0x8a6048);
function bench(x,z){
 for(let i=0;i<4;i++)box(1.8,.09,.13,0x76543b,x,-.1+i*.14,z-.25+i*.16);
 for(const dx of [-.7,.7]){box(.12,.85,.12,0x343a3b,x+dx,-.52,z);box(.12,.12,.85,0x343a3b,x+dx,-.82,z)}
}
bench(31,-5.4);bench(-39,-5.4);
function motorcycle(x,z,color=0x25292b){
 const g=new THREE.Group();
 for(const dx of [-.68,.68]){const w=new THREE.Mesh(new THREE.TorusGeometry(.29,.075,8,16),mat(0x17191a));w.rotation.y=Math.PI/2;w.position.set(dx,-.72,0);g.add(w)}
 const frame=new THREE.Mesh(new THREE.BoxGeometry(1.05,.18,.18),mat(0x55595a,.55,.35));frame.position.y=-.38;g.add(frame);
 const tank=new THREE.Mesh(new THREE.SphereGeometry(.3,12,9),mat(color,.48,.25));tank.scale.set(1,.62,.72);tank.position.set(-.08,-.2,0);g.add(tank);
 const seat=new THREE.Mesh(new THREE.BoxGeometry(.62,.13,.32),mat(0x202020));seat.position.set(.38,-.08,0);g.add(seat);
 const fork=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.75,8),mat(0x9ba1a1,.35,.65));fork.position.set(-.68,-.32,0);fork.rotation.z=-.2;g.add(fork);
 g.position.set(x,-.1,z);g.rotation.y=Math.PI/2;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);
}
motorcycle(-5,-5.1,0x9c332b);motorcycle(36,-20.1,0x315b76);
// Faixas de pedestres e lombada para reforçar a leitura da rua.
for(let i=0;i<7;i++)box(1.15,.025,3.4,0xd9d6ca,-4+i*1.35,-1.075,-13);
box(7,.12,.55,0xb6a995,12,-1.08,-13);
for(let i=0;i<6;i++)box(.9,.018,.22,0xe5dfcf,9+i*1.1,-1.005,-13);
// Pequeno ponto comercial com toldo e placa sem texto para evitar artefatos tipográficos.
box(4.8,2.7,.22,0xd5c6a8,-33,.05,-28.0);
box(5.1,.22,.65,0x8e3f32,-33,1.48,-27.75);
for(let i=0;i<5;i++)box(.12,.62,.7,i%2?0xe6d4b5:0x8e3f32,-35+i*.95,1.05,-27.7);
box(2.1,1.15,.12,0x42616b,-33,.3,-27.82);
box(2.3,.12,.2,0xe8ddc9,-33,.91,-27.72);
// Vasos e arbustos junto às fachadas.
function planter(x,z){
 const pot=new THREE.Mesh(new THREE.CylinderGeometry(.34,.26,.48,10),mat(0x9a6349));pot.position.set(x,-.86,z);scene.add(pot);
 for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.25,8,7),mat([0x456b3e,0x547c46,0x6c8b50][i%3]));leaf.position.set(x+Math.cos(i*1.25)*.2,-.42+Math.sin(i)*.1,z+Math.sin(i*1.25)*.2);leaf.scale.y=1.5;scene.add(leaf)}
}
for(const x of [-44,-25,-7,11,29,46])planter(x,-5.1);

// Nuvens volumétricas leves
const clouds=[];
for(let i=0;i<11;i++){
 const g=new THREE.Group();
 for(let j=0;j<5;j++){
  const c=new THREE.Mesh(new THREE.SphereGeometry(1.1+(j%3)*.35,12,9),mat(0xf8fbfc,.98));
  c.position.set(j*1.25,Math.sin(j)*.28,Math.cos(j)*.25);g.add(c);
 }
 g.position.set((i%4)*24-38,16+(i%3)*2,-38-Math.floor(i/4)*18);
 scene.add(g);clouds.push(g);
}

// Pipas com painel colorido, varetas e rabiola
function makeKite(color=0xff5533){
 const g=new THREE.Group();
 const cloth=mat(color,.62);
 const shape=new THREE.Shape();shape.moveTo(0,1.05);shape.lineTo(.76,0);shape.lineTo(0,-1.05);shape.lineTo(-.76,0);shape.closePath();
 const kiteMesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.7}));
 kiteMesh.position.z=.04;g.add(kiteMesh);
 const wood=mat(0x513d2c);
 const spine=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,2.15,6),wood);spine.position.z=.08;g.add(spine);
 const cross=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.55,6),wood);cross.rotation.z=Math.PI/2;cross.position.z=.08;g.add(cross);
 const tailMat=mat(0xf3e6c9);
 const tailGeo=new THREE.BufferGeometry();
 const tailCount=18, tailPositions=new Float32Array((tailCount+1)*3);
 tailGeo.setAttribute('position',new THREE.BufferAttribute(tailPositions,3));
 const tailLine=new THREE.Line(tailGeo,new THREE.LineBasicMaterial({color:0xf3e6c9,linewidth:2}));g.add(tailLine);
 const bows=[];
 for(let i=0;i<7;i++){
  const bow=new THREE.Mesh(new THREE.SphereGeometry(.105,8,6),mat(i%2?0xf4e7ce:color));
  bow.position.set(Math.sin(i*1.8)*.09,-1.2-i*.43,.02);g.add(bow);bows.push(bow);
 }
 g.userData.bows=bows;g.userData.tailLine=tailLine;g.scale.setScalar(.88);return g;
}
function makePerson(color=0x355c72){
 const g=new THREE.Group(), shirt=mat(color), skin=mat(0x986b50), pants=mat(0x252d35), shoe=mat(0x171b1e), hairMat=mat(0x211c19);
 const legs=[],arms=[];
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.62,5,10),shirt);torso.position.y=1.02;g.add(torso);
 // Gola, cintura e detalhes da roupa
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.18,10),skin);neck.position.y=1.43;g.add(neck);
 const belt=new THREE.Mesh(new THREE.BoxGeometry(.47,.09,.3),mat(0x303238));belt.position.y=.66;g.add(belt);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,18,16),skin);head.position.y=1.69;head.scale.set(.9,1.12,.92);g.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.245,16,12),hairMat);hair.position.set(0,1.82,-.025);hair.scale.set(1,.62,1);g.add(hair);
 // Orelhas, nariz e olhos voltados para a frente (-Z)
 for(const x of [-.225,.225]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),skin);ear.position.set(x,1.68,0);g.add(ear)}
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),skin);nose.position.set(0,1.67,-.22);nose.scale.set(.7,1,.8);g.add(nose);
 for(const x of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,8,8),mat(0x201b19));eye.position.set(x,1.72,-.214);g.add(eye)}
 for(const x of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.52,4,8),pants);leg.position.set(x*.15,.31,0);g.add(leg);legs.push(leg);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.38),shoe);foot.position.set(x*.15,.045,-.035);g.add(foot);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.48,4,8),skin);arm.position.set(x*.37,1.08,0);arm.rotation.z=x*.27;g.add(arm);arms.push(arm);
  const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.24,10),shirt);sleeve.position.set(x*.37,1.27,0);sleeve.rotation.z=x*.27;g.add(sleeve);
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.userData.legs=legs;g.userData.arms=arms;return g;
}

const player=makePerson();scene.add(player);player.position.set(0,-1.15,-10);
let walkPhase=0;
const cameraOffset=new THREE.Vector3(0,4.2,9.8);
const cameraLookOffset=new THREE.Vector3(0,1.45,-5.2);
const kite=makeKite(0xe65c3b);scene.add(kite);
const kiteVelocity=new THREE.Vector3(0,0,0);
let windAngle=-.42,windStrength=1.15,windChange=0;
const lineMat=new THREE.LineBasicMaterial({color:0xf7f0dd,transparent:true,opacity:.88});
let tether;
let lineTension=0;
function setLine(){
 const start=new THREE.Vector3(player.position.x,player.position.y+1.35,player.position.z);
 const end=new THREE.Vector3(kite.position.x,kite.position.y-.7,kite.position.z);
 const distance=start.distanceTo(end);
 lineTension=THREE.MathUtils.clamp((distance-7)/9+Math.abs(kiteVelocity.x)*.035,0,1);
 const mid=start.clone().lerp(end,.5);mid.y-=.12+(1-lineTension)*.5;
 const curve=new THREE.QuadraticBezierCurve3(start,mid,end);
 const points=curve.getPoints(20);
 if(!tether){tether=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),lineMat);scene.add(tether)}
 else {tether.geometry.dispose();tether.geometry=new THREE.BufferGeometry().setFromPoints(points)}
 lineMat.color.setHSL(.12-lineTension*.12,.22+lineTension*.65,.88-lineTension*.25);
}
const bots=[],remote=new Map();
function addBot(i){
 const k=makeKite([0x277fb1,0xe3b548,0x8b6ba8,0x4e987d][i%4]);scene.add(k);
 k.position.set(Math.random()*14-7,5+Math.random()*4,-8-Math.random()*10);
 bots.push({kite:k,phase:Math.random()*6,alive:true});
}
for(let i=0;i<4;i++)addBot(i);
let socket=null,online=false,playing=false,score=0;
const keys={},touch={up:false,down:false,left:false,right:false};
const menu=document.getElementById('menu'),hud=document.getElementById('hud'),toastEl=document.getElementById('toast');
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');setTimeout(()=>toastEl.classList.remove('show'),1800)}
function updateScore(){document.getElementById('score').textContent=score}
function updateCount(){document.getElementById('players').textContent=online?remote.size+1:1}
function upsertRemote(p){
 let r=remote.get(p.id);
 if(!r){r={kite:makeKite(p.color||0x277fb1),person:makePerson(0x527b8a),name:p.name};scene.add(r.kite,r.person);remote.set(p.id,r)}
 r.kite.position.set(p.x,p.y,p.z);r.person.position.set(p.x,-1.15,p.z+2);r.person.rotation.y=p.rot||0;updateCount();
}
function start(isOnline){
 online=isOnline;playing=true;menu.classList.add('hidden');hud.classList.remove('hidden');
 document.getElementById('modeLabel').textContent=online?'MULTIPLAYER':'MODO LIVRE';
 document.getElementById('hint').textContent=innerWidth<700?'Setas: andar e controlar pipa • Cortar':'WASD: andar • Setas: controlar pipa • Espaço: cortar linha';
 if(online){
  socket=io();
  socket.on('connect',()=>socket.emit('join-game',{name:document.getElementById('playerName').value||'Pipeiro',color:0xe65c3b}));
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
 let target=null,dist=5.2;
 for(const b of bots){if(!b.alive)continue;const d=kite.position.distanceTo(b.kite.position);if(d<dist){dist=d;target=b}}
 if(target){score++;updateScore();toast('LINHA CORTADA! +1 ponto');target.alive=false;target.kite.visible=false;
  setTimeout(()=>{target.kite.position.set(Math.random()*16-8,5+Math.random()*7,-7-Math.random()*12);target.alive=true;target.kite.visible=true},1800)
 }else toast('Aproxime sua pipa de outra!');
}
document.getElementById('offlineBtn').onclick=()=>start(false);
document.getElementById('onlineBtn').onclick=()=>start(true);
document.getElementById('cutBtn').onclick=cut;document.getElementById('mobileCut').onclick=cut;
document.getElementById('exitBtn').onclick=()=>{
 playing=false;socket?.disconnect();socket=null;online=false;
 remote.forEach(r=>scene.remove(r.kite,r.person));remote.clear();
 hud.classList.add('hidden');menu.classList.remove('hidden');updateCount();
};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();cut()}});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(btn=>{
 const k=btn.dataset.key;
 const on=e=>{e.preventDefault();touch[k]=true;btn.classList.add('active')};
 const off=e=>{e.preventDefault();touch[k]=false;btn.classList.remove('active')};
 btn.addEventListener('pointerdown',on);btn.addEventListener('pointerup',off);btn.addEventListener('pointerleave',off);btn.addEventListener('pointercancel',off);
});
let lastSend=0;
function animate(t){
 requestAnimationFrame(animate);
 const dt=Math.min(.04,(t-(animate.last||t))/1000);animate.last=t;
 clouds.forEach((c,i)=>{c.position.x+=dt*(.18+i*.018);if(c.position.x>58)c.position.x=-58});
 if(playing){
  const l=keys.a,r=keys.d;
  const f=keys.w,b=keys.s;
  const moveX=((r?1:0)-(l?1:0)), moveZ=((b?1:0)-(f?1:0));
  player.position.x+=moveX*dt*4.7;
  player.position.z+=moveZ*dt*4.7;
  const moving=Math.abs(moveX)+Math.abs(moveZ)>0;
  if(moving){
   player.rotation.y=Math.atan2(moveX,-moveZ);
   walkPhase+=dt*9;
  }
  const swing=moving?Math.sin(walkPhase)*.48:0;
  player.userData.legs.forEach((leg,i)=>{leg.rotation.x=i===0?swing:-swing});
  // Braços levantados segurando a linha; oscilam suavemente com a caminhada.
  player.userData.arms.forEach((arm,i)=>{arm.rotation.x=(i===0?-.72:-.88)+(i===0?-swing*.18:swing*.18);arm.rotation.z=(i===0?-.18:.18)});
  player.position.x=THREE.MathUtils.clamp(player.position.x,-48,48);
  player.position.z=THREE.MathUtils.clamp(player.position.z,-40,15);
  // Física simplificada: a pipa ganha inércia, reage ao vento e perde estabilidade em rajadas.
  windChange+=dt;
  if(windChange>8){windChange=0;windAngle+=(Math.random()-.5)*.65;windStrength=THREE.MathUtils.clamp(windStrength+(Math.random()-.5)*.55,.55,1.9)}
  const kiteLeft=keys.arrowleft||touch.left,kiteRight=keys.arrowright||touch.right;
  const kiteUp=keys.arrowup||touch.up,kiteDown=keys.arrowdown||touch.down;
  const windX=Math.cos(windAngle)*windStrength, windZ=Math.sin(windAngle)*windStrength;
  kiteVelocity.x+=(windX+(kiteRight?5:0)-(kiteLeft?5:0)-(kite.position.x-player.position.x)*.34)*dt;
  kiteVelocity.y+=((kiteUp?5.8:0)-(kiteDown?5.8:0)+.8*windStrength-(kite.position.y-8)*.12)*dt;
  kiteVelocity.z+=(windZ*1.4-(kite.position.z-(player.position.z-7))*.42)*dt;
  kiteVelocity.multiplyScalar(Math.pow(.91,dt*60));
  kite.position.addScaledVector(kiteVelocity,dt*2.2);
  kite.position.y=THREE.MathUtils.clamp(kite.position.y,2.5,19);
  kite.position.x=THREE.MathUtils.clamp(kite.position.x,player.position.x-15,player.position.x+15);
  kite.rotation.z=THREE.MathUtils.lerp(kite.rotation.z,-kiteVelocity.x*.075,.12);
  kite.rotation.x=THREE.MathUtils.lerp(kite.rotation.x,kiteVelocity.y*.035,.1);
  kite.userData.bows.forEach((b,i)=>{b.position.x=Math.sin(t*.004+i*1.7)*(.1+Math.abs(kiteVelocity.x)*.025);b.rotation.z=Math.sin(t*.006+i)*.22});
  // Rabiola segmentada: cada laço acompanha a rajada com atraso, como tecido leve.
  bots.forEach(()=>{});
  const tail=kite.userData.tailLine;
  if(tail){const a=tail.geometry.attributes.position;for(let j=0;j<=18;j++){const u=j/18;const sway=Math.sin(t*.004-u*5)*(.08+windStrength*.055)*u; a.setXYZ(j,sway,-1.12-u*2.15,Math.cos(t*.003-u*4)*.08*u)}a.needsUpdate=true;tail.geometry.computeBoundingSphere()}
  const tensionEl=document.getElementById('lineTension');if(tensionEl)tensionEl.textContent=Math.round(lineTension*100)+'%';
  const tensionBar=document.getElementById('tensionFill');if(tensionBar)tensionBar.style.width=Math.round(lineTension*100)+'%';
  document.getElementById('kiteHeight').textContent=Math.round(kite.position.y+1)+' m';
  document.getElementById('windValue').textContent=Math.round(windStrength*10+3)+' km/h';
  document.getElementById('windArrow').style.transform=`rotate(${windAngle*57.2958}deg)`;
  bots.forEach((o,i)=>{if(!o.alive||online)return;o.phase+=dt;o.kite.position.x=Math.sin(o.phase*.65+i)*8;o.kite.position.y=5+Math.sin(o.phase*1.3+i)*2;o.kite.position.z=-8-i*2+Math.cos(o.phase*.4)*2;o.kite.rotation.z=Math.sin(o.phase)*.2});
  // Câmera em terceira pessoa: acompanha por trás e mantém o personagem visível.
  const desiredCamera=player.position.clone().add(cameraOffset);
  camera.position.lerp(desiredCamera,.095);
  const lookTarget=player.position.clone().add(cameraLookOffset);
  camera.lookAt(lookTarget);
  setLine();
  if(online&&socket&&t-lastSend>70){socket.emit('move',{x:kite.position.x,y:kite.position.y,z:kite.position.z,rot:kite.rotation.z});lastSend=t}
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
});
