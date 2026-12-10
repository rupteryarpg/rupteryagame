
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {AFINIDADE_MONSTROS,afinidade,afinidadesMonstro,danoTipado,penetracao} from '../src/combate/tipos-dano.js';
import {separarDano,CORES_BONUS} from '../src/combate/feedback-dano.js';
test('sete especies possuem tabela propria e tipos omitidos sao neutros',()=>{
 const especies=['Esqueleto','Goblin','GoblinFacas','GoblinBruto','Zumbi','Carnical','Necromante'];
 assert.deepEqual(Object.keys(AFINIDADE_MONSTROS),especies);
 for(const e of especies)for(const t of Object.keys(CORES_BONUS))assert.equal(afinidade(t,e),AFINIDADE_MONSTROS[e][t]??0);
 assert.equal(afinidade('Fire','Esqueleto'),0);assert.equal(afinidade('Fire','Zumbi'),.25);assert.equal(afinidade('Fire','Nature'),.35);assert.equal(afinidade('Holy','Goblin'),0);
 assert.equal(afinidadesMonstro('Desconhecido').length,0);assert.equal(afinidade('Holy','toString'),0);
});
test('dano neutro tem zero bonus, fraqueza aumenta e resistencia reduz',()=>{
 assert.deepEqual(separarDano(100,0,20,20,'Mago','Fire','Esqueleto'),{base:100,bonus:0,total:100,tipo:'Fire'});
 assert.deepEqual(separarDano(100,0,20,20,'Mago','Fire','Zumbi'),{base:100,bonus:25,total:125,tipo:'Fire'});
 assert.deepEqual(separarDano(100,0,20,20,'Ninja','Poison','Esqueleto'),{base:100,bonus:-80,total:20,tipo:'Poison'});
 assert.equal(penetracao('Pierce','Arqueira'),.35);assert.ok(danoTipado(100,120,25,25,'Arqueira','Pierce','GoblinBruto')>danoTipado(100,120,25,25,'Monge','Pierce','GoblinBruto'));
});
test('numeros em combate: neutro nao cria elemento de bonus; fraqueza/resistencia criam somente um bonus',()=>{
 const main=fs.readFileSync('src/main.js','utf8');const a=main.indexOf('function rpPopDano('),b=main.indexOf('let msgT = 0;',a);assert.ok(a>=0&&b>a);
 const normal=[],pops=[],elements=[];const elem=(tag)=>({tag,style:{},children:[],appendChild(e){this.children.push(e)},append(e){this.children.push(e)}});
 const ctx={semTela:false,document:{hidden:false,createElement:elem,createTextNode:t=>t},CORES_BONUS,THREE:{Vector3:class{}},pop:(...args)=>normal.push(args),popEl:{appendChild:e=>elements.push(e)},pops};
 vm.createContext(ctx);vm.runInContext(main.slice(a,b),ctx);const p={clone:()=>({add:()=>({})})};
 ctx.rpPopDano(100,p,false,false,'#000',{base:100,bonus:0,total:100,tipo:'Fire'});
 assert.equal(normal.length,1);assert.equal(normal[0][0],'100');assert.equal(normal[0][2],'#fff5dc');assert.equal(elements.length,0);
 ctx.rpPopDano(140,p,false,false,null,{base:100,bonus:40,total:140,tipo:'Holy'});
 assert.equal(elements.length,1);assert.equal(elements[0].children.length,2);assert.equal(elements[0].children[1].children[0],'+40');
 ctx.rpPopDano(20,p,false,false,null,{base:100,bonus:-80,total:20,tipo:'Poison'});
 assert.equal(elements[1].children[1].children[0],'−80');assert.equal(elements[1].children[1].style.color,'#ba68ff');
 assert.ok(main.includes('afinidadesMonstro(tipoAtual)'));
});
