const express=require('express');const http=require('http');const WebSocket=require('ws');const path=require('path');
const app=express();const server=http.createServer(app);const wss=new WebSocket.Server({server});app.use(express.static(__dirname));
const players=new Map();let seq=1;
wss.on('connection',ws=>{const id=String(seq++);players.set(id,{id,x:0,z:0,kiteX:0,kiteY:7,kiteZ:-14});ws.send(JSON.stringify({type:'welcome',id}));
const timer=setInterval(()=>{if(ws.readyState===1)ws.send(JSON.stringify({type:'players',players:[...players.values()].filter(p=>p.id!==id)}));},150);
ws.on('message',raw=>{try{const d=JSON.parse(raw);if(d.type==='move'){const p=players.get(id);if(p)Object.assign(p,{x:+d.x||0,z:+d.z||0,kiteX:+d.kiteX||0,kiteY:+d.kiteY||7,kiteZ:+d.kiteZ||-14});}}catch{}});
ws.on('close',()=>{clearInterval(timer);players.delete(id);});});
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Guerra de Pipas online'));