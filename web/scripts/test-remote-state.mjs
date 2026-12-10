
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import * as THREE from 'three';
import {SEND_MS,lerEstadoRemoto,lerPoseRemota,passoPoseRemota,pontoRemoto} from '../src/online/remote-state.js';
const msg=(q,x,vx=3,ml='Run')=>({ep:'A',q,x:x*100,z:0,r:0,mp:'cemiterio',vx,vz:0,ml,ms:1.1});
test('velocidade continua sem buffer entre pacotes e locomocao do emissor',()=>{
 let p={x:0,z:0},pose=lerPoseRemota(null,msg(1,0),0),steps=[];
 for(let i=1;i<=60;i++){const at=i*1000/60;if(i%4===0)pose=lerPoseRemota(pose,msg(i,3*at/1000),at);const a=passoPoseRemota(p,pose,at,1/60);steps.push(a.x-p.x);p=a;assert.equal(a.mode,'Run');assert.ok(a.x>=0);}
 assert.ok(Math.abs(p.x-3)<.15);assert.ok(steps.every(d=>d>=0&&d<.16));assert.equal(SEND_MS,1000/15);
});
test('pausa e perda de conexao nao geram deriva infinita',()=>{
 const p=lerPoseRemota(null,msg(1,0),0);let a={x:0,z:0};for(let i=1;i<120;i++)a=passoPoseRemota(a,p,i*1000/60,1/60);assert.ok(a.x<.45&&a.x>.38);assert.equal(a.mode,'Idle');
 const stop=lerPoseRemota(p,msg(2,.42,0,'Idle'),2100);assert.equal(stop.vx,0);assert.equal(lerPoseRemota(stop,msg(1,0),2200),null);
});
test('buff de fogo dura 60 segundos e entrada tardia preserva tempo restante',()=>{
 let e=lerEstadoRemoto({}, {fire:60,gold:12,guard:6,poison:10,heal:5},10);assert.deepEqual(e.fire,{start:10,end:70});
 e=lerEstadoRemoto(e,{fire:45},25);assert.deepEqual(e.fire,{start:10,end:70});assert.deepEqual(lerEstadoRemoto({}, {fire:15},55).fire,{start:10,end:70});assert.deepEqual(lerEstadoRemoto(e,{fire:0},70),{});assert.deepEqual(lerEstadoRemoto(e,{fire:20},50,false),{});
});
test('socket remoto incompleto usa ponto valido para cada arma',()=>{const p=pontoRemoto({sock:()=>null},['LeftHand','PalmL'],new THREE.Vector3(2,0,3),0,new THREE.Vector3(),1.15,.22);assert.ok(p.isVector3&&[p.x,p.y,p.z].every(Number.isFinite));});
const src=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const meta=JSON.parse(fs.readFileSync(new URL('../src/dados/meta.json',import.meta.url),'utf8'));
const trecho=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test('render real de orbes remotos inclusive quando jogador local nao e Mago',()=>{
 const draws=[],r={obj:{g:{visible:true}},heroi:'Mago',mapa:'cemiterio',vivo:true,pos:new THREE.Vector3(3,0,5),rot:0,status:{fire:{start:10,end:70}}};
 const ctx={T:30,MAPA_ID:'cemiterio',origemFogo:()=>new THREE.Vector3(3,1,5),vfx:{ignicao:(...a)=>draws.push(['start',...a]),meteoros:(...a)=>draws.push(['orbit',...a])}};
 vm.createContext(ctx);vm.runInContext(trecho('function rpFogoRemoto(r)','function efeitoRemoto(m)'),ctx);ctx.rpFogoRemoto(r);assert.equal(draws[1][0],'orbit');assert.equal(draws[1][5],70);ctx.T=70;ctx.rpFogoRemoto(r);assert.equal(draws.length,2);
});
const classes={Mago:['Cast','CastArea','CastBuff','CastUltimate'],Cowboy:['Shoot','Dodge','Throw','DeadEye'],Monge:['Palm1','Flurry','Leap','Golden'],Guerreiro:['Slash1','Taunt','Charge','Spin'],Arqueira:['Shoot','Recuo','Leque','Chuva'],Druida:['Cast','Raizes','Cura','Ira'],Ninja:['Stab1','Dash','Poison','Vanish']};
for(const [name,clips] of Object.entries(classes))for(let k=0;k<4;k++)test('replay visual '+name+' '+['Q','W','E','R'][k],()=>{
 const calls=[],tasks=[],g=new THREE.Group(),o={g,sock:()=>null,anim:{a:{},dur:{},full:null,cima:null,tocar(n){calls.push(n);this.full=n;this.a[n]={time:0,timeScale:1};this.dur[n]=meta[name].clips[n]?.seconds||1;},cortar(){}}};
 const e={id:1,g:{position:new THREE.Vector3(2,0,2)},T:{raio:.35},morto:false};
 const r={id:'b',obj:o,heroi:name,mapa:'cemiterio',vivo:true,pos:new THREE.Vector3(0,0,0),rot:0,alvoRot:0,ouro:false,status:{}};
 const ctx={THREE,META:meta,MAPA_ID:'cemiterio',T:10,REMOTOS:new Map([['b',r]]),esqs:[e],Y:new THREE.Vector3(0,1,0),SOMBRA_N:6,ALCANCE:{Cowboy:{basico:11,habilidades:[22,4.3,18,22]},Arqueira:{basico:11,habilidades:[22,22,20,20]},Druida:{basico:7}},
  d2:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),frente:r=>new THREE.Vector3(Math.sin(r),0,Math.cos(r)),rr:(a,b)=>(a+b)/2,noAlcanceDe:(de,p)=>p.clone(),alvosEmboscada:()=>[e],origemFogo:()=>new THREE.Vector3(0,1,0),rpPonto:(r,n,y=1.3,l=0)=>pontoRemoto(r.obj,n,r.pos,r.rot,new THREE.Vector3(),y,l),agendar:(t,f)=>tasks.push(f),rpEfeito:(n,f)=>f(),FX:new Proxy({},{get:(_,k)=>(...args)=>calls.push(k)})};
 for(const name of ['bolaMago','buffFX','geloVisual','meteoroVisual','tracer','flash','dinamiteVisual','arcoEspada','rugido','ondaChao','dispararFlecha','marcaChuva','flechaAoCeu','cairFlecha','alvoMeteoro','raizesVisual','curaVisual','espinhosAnel','cortesNinja','fantasma','rastroSombra','corteAdaga','venenoFX','poca','fumacaSombra','sombraAtaca','palmaFantasma','marcaPalma','poeiraEm','saltoFX','pilarOuro','faiscasOuro','douradoFX'])ctx[name]=()=>calls.push(name);
 vm.createContext(ctx);vm.runInContext(trecho('function efeitoRemoto(m)','// ---- monstros:'),ctx);ctx.efeitoRemoto({i:'b',n:name,mp:'cemiterio',k,x:200,z:200,rr:0,c:0,av:1,ids:[1],real:true,vfx:1});
 for(let i=0;tasks.length&&i<200;i++)tasks.shift()();assert.equal(tasks.length,0);assert.equal(calls[0],clips[k]);if(!(name==='Cowboy'&&k===0))assert.ok(calls.length>1);
});
