
import test from 'node:test';import assert from 'node:assert/strict';
import {posicaoCajado,duracaoBola,passoRemoto,executarEfeitoSeguro} from '../src/online/combat-stability.js';
const vec=(x=0,y=0,z=0)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;return this;}});
test('Q/E preservam origem real do cajado quando existe',()=>{const a=posicaoCajado({sock:()=>({getWorldPosition:o=>o.set(1,2,3)})},vec(4,0,5),0,vec());assert.deepEqual([a.x,a.y,a.z],[1,2,3]);});
test('Q/E funcionam sem OrbSocket, inclusive modelo remoto',()=>{for(const h of [{sock:()=>null},{sock:()=>({getWorldPosition(){throw Error('incompleto')}})},{sock:()=>({getWorldPosition:o=>o.set(NaN,2,3)})}]){const a=posicaoCajado(h,vec(4,0,5),0,vec());assert.deepEqual([a.x,a.y,a.z],[4,1.35,5.5]);}});
test('bola de fogo nunca tem duracao zero ou coordenadas invalidas',()=>{assert.equal(duracaoBola(vec(),vec()),.06);assert.equal(duracaoBola(vec(),vec(13,0,0)),1);assert.equal(duracaoBola(vec(NaN,0,0),vec()),null)});
test('falha de VFX nao impede proximo evento',()=>{let errors=0,ok=false;executarEfeitoSeguro('Q',()=>{throw Error('visual')},()=>errors++);executarEfeitoSeguro('E',()=>{ok=true},()=>errors++);assert.equal(errors,1);assert.equal(ok,true)});
test('movimento original sem espera e sem teleporte',()=>{let p=vec();const alvo=vec(10,0,0);for(let i=0;i<150;i++){const n=passoRemoto(p,alvo,1/60);assert.ok(n.x>=p.x&&n.x<=10);assert.ok(n.x-p.x<=9/60+1e-9);if(i===0)assert.ok(n.x>0);p.set(n.x,0,n.z);}assert.ok(p.x>9.99)});
test('alvo invalido nao corrompe posicao',()=>{assert.equal(passoRemoto(vec(1,0,2),vec(NaN,0,3),1/60).x,1)});
