
import test from 'node:test';import assert from 'node:assert/strict';
import {custoMana,podeGastarMana,gastarMana,regenerarMana,ATRASO_REGEN_MANA} from '../src/combate/mana.js';
const custos={Mago:[10,15,25,45]};
test('todas as magias tem custo positivo',()=>{for(let i=0;i<4;i++)assert.ok(custoMana(custos,'Mago',i)>0);assert.equal(custoMana(custos,'Mago',0),10)});
test('gasto imediato e regen pausada na cidade e na caca',()=>{const h={mana:100,manaMax:100,vivo:true};assert.equal(gastarMana(h,10,5),true);assert.equal(h.mana,90);assert.equal(h.regenManaApos,5+ATRASO_REGEN_MANA);regenerarMana(h,6,1,5,true);assert.equal(h.mana,90);regenerarMana(h,8,1,5,false);assert.equal(h.mana,95);regenerarMana(h,9,1,5,true);assert.equal(h.mana,100)});
test('sem mana: nao permite gastar e nao deixa negativo',()=>{const h={mana:9,manaMax:100,vivo:true};assert.equal(podeGastarMana(h,10),false);assert.equal(gastarMana(h,10,0),false);assert.equal(h.mana,9);assert.equal(gastarMana(h,9,0),true);assert.equal(h.mana,0)});
test('regeneracao nao recupera mortos',()=>{const h={mana:0,manaMax:100,vivo:false};regenerarMana(h,99,1,5,true);assert.equal(h.mana,0)});
