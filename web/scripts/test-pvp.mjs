import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularAtributos } from '../src/combate/atributos.js';
import * as P from '../src/pvp/regras.js';

test('poder cresce com nível e equipamento e decide o duelo', () => {
  const g10 = P.poder(calcularAtributos('Guerreiro', 10), 'Guerreiro'), g15 = P.poder(calcularAtributos('Guerreiro', 15), 'Guerreiro');
  const g10eq = P.poder(calcularAtributos('Guerreiro', 10, {dano:25, defesa:20, vida:60}), 'Guerreiro');
  for (const c of ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja']) assert.equal(P.poder(calcularAtributos(c, 1), c), 100, c + ' começa com 100');
  const m10 = P.poder(calcularAtributos('Mago', 10), 'Mago');
  assert.ok(Math.abs(m10 - g10) / g10 < .1, `classes diferentes no mesmo nível ficam parecidas (${m10} × ${g10})`);
  assert.ok(g15 > g10, 'nível 15 > nível 10 com o mesmo equipamento');
  assert.ok(g10eq > g10, 'equipamento aumenta o poder');
  assert.ok(g15 / g10 < 1.35, `5 níveis não devem passar de 35% (${g10} → ${g15})`);
  assert.ok(P.poder(calcularAtributos('Guerreiro', 10, {velAtq:30}), 'Guerreiro') > g10, 'velocidade de ataque conta');
});

test('caçada: fila, nível e poder', () => {
  const c = {c:'AAA', mapa:'andar3', fila:'solo', grupos:2, nv:[18, 20], pd:[700, 760]};
  assert.ok(P.cabe(c, {fila:'solo', mapa:'andar3', nivelMin:22, nivelMax:22, poder:720}));
  assert.ok(!P.cabe(c, {fila:'solo', mapa:'andar3', nivelMin:24, nivelMax:24, poder:720}), 'mais de 5 níveis');
  assert.ok(!P.cabe(c, {fila:'solo', mapa:'andar3', nivelMin:19, nivelMax:19, poder:1000}), 'poder fora da faixa');
  assert.ok(!P.cabe(c, {fila:'dupla', mapa:'andar3', nivelMin:19, nivelMax:19, poder:1460}), 'fila diferente');
  assert.ok(!P.cabe({...c, grupos:9}, {fila:'solo', mapa:'andar3', nivelMin:19, nivelMax:19, poder:720}), 'cheia');
  const d = {c:'BBB', mapa:'andar3', fila:'solo', grupos:1, nv:[19, 19], pd:[736]};
  assert.equal(P.escolherCacada([c, d], {fila:'solo', mapa:'andar3', nivelMin:19, nivelMax:19, poder:735}).c, 'BBB');
  assert.equal(P.escolherCacada([c, d], {fila:'solo', mapa:'andar4', nivelMin:19, nivelMax:19, poder:735}), null);
  // enche antes de abrir outra: fora da faixa de nível e poder ainda entra na que tem vaga (a mais cheia)
  const novato = {fila:'solo', mapa:'andar3', nivelMin:3, nivelMax:3, poder:120};
  assert.ok(!P.cabe(c, novato) && P.temVaga(c, novato));
  assert.equal(P.escolherCacada([c, d], novato).c, 'AAA', 'sem nenhuma na faixa, a mais cheia com vaga');
  assert.equal(P.escolherCacada([{...c, grupos:9}, d], novato).c, 'BBB', 'a cheia não recebe mais ninguém');
  assert.equal(P.escolherCacada([{...c, grupos:9}, {...d, grupos:9}], novato), null, 'todas cheias: abre uma nova');
  assert.equal(P.escolherCacada([c, d], {fila:'dupla', mapa:'andar3', nivelMin:19, nivelMax:19, poder:1460}), null, 'outra fila não conta');
  // havendo uma na faixa, ela ganha da mais cheia fora da faixa
  assert.equal(P.escolherCacada([{...c, grupos:8, pd:[3000]}, d], {fila:'solo', mapa:'andar3', nivelMin:19, nivelMax:19, poder:735}).c, 'BBB');
  assert.equal(P.filaDoTamanho(1).id, 'solo'); assert.equal(P.filaDoTamanho(2).id, 'dupla'); assert.equal(P.filaDoTamanho(3).id, 'trio');
});

test('modo pacífico, agressivo e legítima defesa', () => {
  const h = new Map(), t = 100;
  const A = {id:'a', grupo:'a', agressivo:false, vivo:true}, B = {id:'b', grupo:'b', agressivo:false, vivo:true};
  assert.ok(!P.podeAcertar(A, B, h, t), 'pacífico não começa luta');
  A.agressivo = true;
  assert.ok(P.podeAcertar(A, B, h, t));
  assert.ok(!P.podeAcertar(A, {...B, seguro:true}, h, t), 'área segura');
  assert.ok(!P.podeAcertar(A, {...B, protegido:true}, h, t), 'proteção da entrada');
  P.registrarGolpe(h, 'a', 'b', t);
  assert.ok(P.podeAcertar(B, A, h, t + 1), 'defesa automática');
  assert.equal(P.quemIniciou(h, 'b', 'a', t + 1), 'a');
  assert.ok(!P.podeAcertar(B, A, h, t + 61), 'hostilidade acaba em 60 s');
  const A2 = {id:'a2', grupo:'a', agressivo:true, vivo:true};
  assert.ok(!P.podeAcertar(A, A2, h, t), 'mesmo grupo');
  P.registrarGolpe(h, 'a', 'b', t + 70);
  assert.ok(P.podeAcertar({id:'b2', grupo:'b', vivo:true}, A2, h, t + 71), 'a hostilidade vale para o grupo inteiro');
});

test('trocar de modo: 5 s para armar, 60 s sem PvP para voltar', () => {
  const m = P.novoModo();
  assert.ok(P.pedirAgressivo(m, 0).ok); assert.ok(!m.agressivo);
  P.passoModo(m, 4); assert.ok(!m.agressivo); P.passoModo(m, 5); assert.ok(m.agressivo);
  m.ultimoPvP = 10;
  const r = P.pedirPacifico(m, 30); assert.ok(!r.ok); assert.equal(Math.round(r.falta), 40);
  assert.ok(P.pedirPacifico(m, 71).ok); assert.ok(!m.agressivo);
});

test('pontos de PK e Hero, caveira e fraude', () => {
  assert.equal(P.tipoAbate({grupoMatou:'a', iniciou:'a', vitimaAgressiva:false, vitimaCaveira:false}), 'pk');
  assert.equal(P.tipoAbate({grupoMatou:'b', iniciou:'a', vitimaAgressiva:false, vitimaCaveira:false}), 'hero');
  assert.equal(P.tipoAbate({grupoMatou:'a', iniciou:'a', vitimaAgressiva:true, vitimaCaveira:false}), 'hero');
  assert.equal(P.tipoAbate({grupoMatou:'a', iniciou:'a', vitimaAgressiva:false, vitimaCaveira:true}), 'hero');
  const p = P.novoPvP(), c = {}, ms = Date.parse('2026-12-11T15:00:00Z');
  assert.ok(P.contarAbate(p, c, {vitima:'v1', tipo:'pk'}, ms).contou);
  assert.ok(!P.contarAbate(p, c, {vitima:'v1', tipo:'pk'}, ms).contou, 'a mesma vítima só conta uma vez por dia');
  assert.ok(!P.contarAbate(p, c, {vitima:'v9', tipo:'pk', mesmoAparelho:true}, ms).contou, 'mesmo aparelho');
  P.contarAbate(p, c, {vitima:'v2', tipo:'pk'}, ms);
  assert.ok(!P.temCaveira(p, ms));
  assert.ok(P.contarAbate(p, c, {vitima:'v3', tipo:'pk'}, ms).caveira, 'terceiro abate injusto dá caveira');
  assert.ok(P.temCaveira(p, ms + 2.9 * 3600e3) && !P.temCaveira(p, ms + 3.1 * 3600e3));
  assert.equal(p.pk, 3);
  P.contarAbate(p, c, {vitima:'v1', tipo:'hero'}, ms); assert.equal(p.hero, 1);
  assert.deepEqual(P.ranking([{id:'x', nome:'X', pk:2}, {id:'y', nome:'Y', pk:5}, {id:'z', nome:'Z', pk:0}], 'pk').map(j => j.id), ['y', 'x']);
});
