
import test from 'node:test';import assert from 'node:assert/strict';import {criarArmazemConta} from '../src/online/account-storage.js';
test('contas isoladas e alteracoes independentes',()=>{let changes=0;const a=criarArmazemConta({slot1:'Mago'},()=>changes++),b=criarArmazemConta({slot1:'Ninja'});a.setItem('slot1','Druida');assert.equal(b.getItem('slot1'),'Ninja');assert.equal(changes,1);a.removeItem('slot1');assert.equal(a.getItem('slot1'),null);assert.equal(b.getItem('slot1'),'Ninja')});
test('snapshots nao mutam o armazenamento',()=>{const a=criarArmazemConta({slot1:'Mago'}),s=a.snapshot();s.slot1='Outro';assert.equal(a.getItem('slot1'),'Mago');assert.equal(a.length,1);assert.equal(a.key(0),'slot1');a.clear();assert.equal(a.length,0)});
test('saves identicos nao disparam nova escrita',()=>{let n=0;const s=criarArmazemConta({a:'1'},()=>n++);s.setItem('a',1);s.removeItem('inexistente');assert.equal(n,0);s.setItem('a',2);assert.equal(n,1)});
