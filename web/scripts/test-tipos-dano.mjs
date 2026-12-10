
import test from 'node:test';import assert from 'node:assert/strict';import {danoTipado,afinidade,penetracao,fatorDesafio,recompensaAcima,atualizarQueima,extrairTicks} from '../src/combate/tipos-dano.js';
test('holy e poison em mortos vivos',()=>{assert.equal(danoTipado(100,0,30,30,'Monge','Holy','Carnical'),140);assert.equal(danoTipado(100,0,30,30,'Ninja','Poison','Carnical'),30)});
test('fogo contra Natureza e gelo separado',()=>{assert.equal(afinidade('Fire','Nature'),.35);assert.equal(afinidade('Ice','Nature'),.1);assert.equal(danoTipado(100,0,20,20,'Mago','Fire','Nature'),135)});
test('penetracao cowboy e arqueira',()=>{assert.equal(penetracao('Pierce','Arqueira'),.35);assert.equal(penetracao('Pierce','Cowboy'),.3);assert.ok(danoTipado(100,150,25,25,'Arqueira','Pierce','GoblinBruto')>danoTipado(100,150,25,25,'Monge','Pierce','GoblinBruto'))});
test('desafio preserva 5 niveis acima e penaliza 1 contra 40',()=>{assert.equal(fatorDesafio(1,6),1);assert.ok(fatorDesafio(1,40)<.25);assert.ok(recompensaAcima(40,1)<=.1+1e-9);assert.equal(recompensaAcima(25,25),1)});
test('queimadura: 250 da 6 ticks de 25',()=>{const q=atualizarQueima(null,250,0),r=extrairTicks(q,6);assert.deepEqual(r.ticks,[25,25,25,25,25,25]);assert.equal(r.resto,null)});
test('renovacao sem multiplicar ticks nem reiniciar cadencia',()=>{const q=atualizarQueima(null,250,0),r=atualizarQueima(q,100,.8);assert.equal(r.tick,25);assert.equal(r.prox,1);assert.deepEqual(extrairTicks(r,1).ticks,[25]);assert.equal(extrairTicks(r,20).ticks.length,6)});
