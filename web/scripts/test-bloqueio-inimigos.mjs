import test from 'node:test';
import assert from 'node:assert/strict';
import {bloquearPassagemPorCorpos as b} from '../src/combate/colisao-corpos.js';
const mob=(x=0,z=0,opts={})=>({g:{position:{x,z}},T:{raio:.4},estado:'andando',...opts});
test('Monstro vivo bloqueia e nao e empurrado',()=>{
 const m=mob(),p={x:2,z:0};assert.equal(b({x:-2,z:0},p,[m]),true);assert.ok(p.x<-.8);assert.equal(m.g.position.x,0);
});
test('Bloqueia atravessar um inimigo mesmo num quadro longo',()=>{
 const p={x:5,z:0};assert.equal(b({x:-5,z:0},p,[mob()]),true);assert.ok(p.x<0);
});
test('Pode recuar, contornar e andar tangente',()=>{
 for(const [a,d] of [[{x:-1,z:0},{x:-2,z:0}],[{x:-1,z:0},{x:-1,z:2}],[{x:-.6,z:0},{x:-1,z:0}]]){
  assert.equal(b(a,d,[mob()]),false);
 }
});
test('Mortos e inimigos surgindo nao bloqueiam',()=>{
 for(const opts of [{morto:true},{estado:'subindo'},{sumir:true}]){const p={x:1,z:0};assert.equal(b({x:-1,z:0},p,[mob(0,0,opts)]),false);}
});
test('O primeiro monstro segura uma passagem com varios inimigos',()=>{
 const p={x:4,z:0};assert.equal(b({x:-4,z:0},p,[mob(1,0),mob(-1,0)]),true);assert.ok(p.x < -1.7);
});