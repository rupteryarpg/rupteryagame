
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {ELEMENTOS,prepararArmasElementais,aplicarAfinidade,potenciaArma} from '../src/combate/elementos-arma.js';
import {danoEquipado,buildEquipamento,prepararItensCombate} from '../src/combate/equipamento-combate.js';
import {prepararEquipamentos} from '../src/combate/equipamentos.js';
import {afinidade} from '../src/combate/tipos-dano.js';
import {itensPorAba} from '../src/mod-menu.js';
test('exemplo exato: 30 +3, 30 neutro, 30 -3, arma Fire 10%',()=>{
 const b={canal:'Magic',elemento:'Fire',potenciaElemental:.10};
 for(const [especie,bonus,total] of [['Zumbi',3,33],['Esqueleto',0,30],['Necromante',-3,27]]){
  const d=danoEquipado(30,0,20,20,especie,b);assert.deepEqual([d.base,d.bonus,d.total,d.tipo],[30,bonus,total,'Fire']);
 }
});
test('potencia vem do item e magnitude antiga da fraqueza nao multiplica dano',()=>{
 for(const v of [.1,.4,1])assert.equal(aplicarAfinidade(100,v,.15).total,115);
 for(const v of [-.1,-.8,-1])assert.equal(aplicarAfinidade(100,v,.15).total,85);
 assert.equal(aplicarAfinidade(100,0,.5).total,100);assert.equal(aplicarAfinidade(100,1,0).total,100);
 assert.equal(aplicarAfinidade(100,1,.1,.15).total,112);
 assert.equal(aplicarAfinidade(100,-1,.1,.15).total,90);
});
test('bonus corresponde a variacao real de vida, inclusive arredondamentos e mitigacao',()=>{
 for(const n of [1,7,30,101,250])for(const arm of [0,20,120])for(const alvo of [1,20,40])for(const e of ELEMENTOS)for(const mon of ['Esqueleto','Zumbi','Carnical','Necromante','GoblinFacas','GoblinBruto']){
  const d=danoEquipado(n,arm,20,alvo,mon,{canal:'Physical',elemento:e,potenciaElemental:.1,penetracao:.25});
  assert.ok(d.total>=1);assert.equal(d.total,d.base+d.bonus);assert.ok(d.bonus===0||Math.sign(d.bonus)===Math.sign(afinidade(e,mon)));
 }
});
test('catalogo real possui todos os 378 itens por classe, elemento e tier; nenhum mitico injetado',()=>{
 const s=fs.readFileSync('src/main.js','utf8');const a=s.indexOf('const ITENS = {'),b=s.indexOf('\n};',a);assert.ok(a>=0&&b>a);
 const ctx=vm.createContext({});vm.runInContext(s.slice(a,b+3)+'\nglobalThis.catalogo=ITENS;',ctx);
 const itens=ctx.catalogo;
 prepararEquipamentos(itens);prepararItensCombate(itens);
 const bases=prepararArmasElementais(itens);assert.equal(bases.length,63);assert.equal(new Set(bases).size,63);
 const novas=Object.entries(itens).filter(([id])=>id.startsWith('arma_elemental_'));assert.equal(novas.length,378);
 for(const classe of ['Mago','Cowboy','Monge','Guerreiro','Arqueira','Druida','Ninja']){
  const ids=itensPorAba(itens,classe,{tipo:'arma',nivel:'25'}).filter(id=>id.startsWith('arma_elemental_'));
  assert.equal(ids.length,9,classe);
  assert.deepEqual(ids.map(id=>itens[id].elemento).sort(),[...ELEMENTOS].sort());
  for(const id of ids){const it=itens[id];assert.equal(it.potenciaElemental,.1);assert.equal(it.nivelMin,25);assert.equal(buildEquipamento(itens,{arma:id}).elemento,it.elemento);assert.equal(it.canal,['Mago','Druida'].includes(classe)?'Magic':'Physical');}
 }
 assert.equal(itens.arma_elemental_mago_holy.elemento,'Holy');assert.match(itens.arma_elemental_mago_holy.nome,/Cajado/);
 assert.ok(s.includes('EQUIPAVEIS.push(...prepararArmasElementais(ITENS))'));
});
test('arma neutra nao recebe elemento de anel; mantem Holy e bonus de equipamento',()=>{
 const itens={a:{canal:'Magic',elemento:null},b:{canal:'Magic',elemento:'Holy',potenciaElemental:.2},r:{amplifica:'Holy',amplificacao:.15}};
 assert.equal(potenciaArma(itens.a),0);assert.equal(buildEquipamento(itens,{arma:'a',anel1:'r'}).elemento,null);
 const b=buildEquipamento(itens,{arma:'b',anel1:'r'});assert.equal(b.potenciaElemental,.2);assert.equal(danoEquipado(100,0,20,20,'Esqueleto',b).total,123);
});
