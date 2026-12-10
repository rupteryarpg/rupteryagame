import test from 'node:test';import assert from 'node:assert/strict';import {salvarESair} from '../src/online/account-logout.js';
test('salva antes de encerrar sessao',async()=>{const a=[];assert.equal(await salvarESair({persistir:()=>a.push('local'),sincronizar:async()=>{a.push('nuvem');return true;},sair:async()=>a.push('logout')}),true);assert.deepEqual(a,['local','nuvem','logout'])});
test('falha de sincronizacao preserva sessao',async()=>{let logout=false;assert.equal(await salvarESair({persistir:()=>{},sincronizar:async()=>false,sair:()=>{logout=true}}),false);assert.equal(logout,false)});
test('falha de logout nao e ocultada',async()=>{await assert.rejects(salvarESair({persistir:()=>{},sincronizar:async()=>true,sair:async()=>{throw Error('offline')}}),/offline/)});
