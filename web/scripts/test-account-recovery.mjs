
import test from 'node:test';import assert from 'node:assert/strict';import {escolherSalvamento} from '../src/online/account-recovery.js';
test('nuvem sem pendencias e carregada diretamente',()=>assert.deepEqual(escolherSalvamento({state:{p:'Mago'},revision:2},null),{state:{p:'Mago'},dirty:false,action:'ignore'}));
test('recupera pendencia da mesma revisao automaticamente',()=>assert.deepEqual(escolherSalvamento({state:{p:'Mago'},revision:2},{state:{p:'Mago lv2'},revision:2}),{state:{p:'Mago lv2'},dirty:true,action:'recover'}));
test('nunca sobrescreve revisao mais recente da nuvem',()=>assert.deepEqual(escolherSalvamento({state:{p:'Mago lv3'},revision:3},{state:{p:'Mago lv2'},revision:2}),{state:{p:'Mago lv3'},dirty:false,action:'archive'}));
test('remove pendencia ja sincronizada sem salvar de novo',()=>assert.equal(escolherSalvamento({state:{a:'1',b:'2'},revision:3},{state:{b:'2',a:'1'},revision:2}).action,'clear'));
test('rejeita dados invalidos e revisao ausente',()=>{const r={state:{p:'Mago'},revision:3};for(const d of [{state:[],revision:3},{state:{p:5},revision:3},{state:{p:'x'}}])assert.equal(escolherSalvamento(r,d).action,'ignore')});
