// Testes da bancada da fundição (src/itens/fundicao.js): receitas peça + material = resultado, usando as regras da forja.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as U from '../src/itens/fundicao.js';
import * as F from '../src/itens/forja.js';
import * as L from '../src/itens/lucro.js';

const ITENS = {elmo:{nome:'Elmo', tipo:'cabeca', nivelItem:10, rar:'comum'}, peito:{nome:'Peitoral', tipo:'peito', nivelItem:1, rar:'comum'},
  espada:{nome:'Espada', tipo:'arma', nivelItem:5, rar:'comum'}, anel:{nome:'Anel', tipo:'anel'}, ...L.itensDeLucro({})};
const est = (mochila, extra = {}) => ({mochila, ouro:1000, equip:{Guerreiro:{cabeca:'elmo', peito:'peito', arma:'espada'}}, props:{}, prata:[], ...extra});

test('receitas: uma por material, o banho de prata vai só na arma', () => {
  assert.equal(U.RECEITAS.length, 6);
  assert.deepEqual([...U.MATERIAIS].sort(), ['barra_prata', 'couro_carnical', 'couro_orc', 'placa_osso', 'tinta_runica']);
  assert.deepEqual(U.receitasDe(ITENS, 'espada').map(r => r.id), ['banho']);
  assert.equal(U.receitasDe(ITENS, 'elmo').length, 5);
  assert.equal(U.receitasDe(ITENS, null).length, 6, 'sem peça mostra todas');
  assert.equal(U.receitaPara(ITENS, 'elmo', 'barra_prata').prop, 'Blood');
  assert.equal(U.receitaPara(ITENS, 'espada', 'barra_prata').id, 'banho');
  assert.equal(U.receitaPara(ITENS, 'espada', 'placa_osso'), null);
});

test('prévia: peça + material mostra antes, depois e custo, com as regras da forja', () => {
  const e = est([{id:'barra_prata', n:2}]);
  const p = U.previa(ITENS, e, 'peito', 'barra_prata');
  assert.equal(p.ok, true); assert.equal(p.acao.p, 'Blood');
  assert.equal(p.antes, 'Prata 0 · −0% Sangue'); assert.equal(p.depois, 'Prata 1 · −4% Sangue');
  assert.deepEqual(p.custo, {mat:'barra_prata', qtd:1, tem:2, ouro:F.custoProp(ITENS, {}, 'peito', 'Blood').ouro});
  // nível 2 pede 3 barras: falta
  const p2 = U.previa(ITENS, est([{id:'barra_prata', n:2}], {props:{peito:{Blood:1}}}), 'peito', 'barra_prata');
  assert.equal(p2.ok, false); assert.match(p2.motivo, /Faltam 1/); assert.equal(p2.custo.qtd, 3);
  // nível máximo
  const p3 = U.previa(ITENS, est([{id:'barra_prata', n:9}], {props:{peito:{Blood:3}}}), 'peito', 'barra_prata');
  assert.equal(p3.ok, false); assert.equal(p3.fim, true); assert.equal(p3.custo, null);
});

test('prévia: banho de prata na arma, material errado e bancada vazia', () => {
  const p = U.previa(ITENS, est([{id:'barra_prata', n:1}]), 'espada', 'barra_prata');
  assert.equal(p.ok, true); assert.deepEqual(p.acao, {t:'prata'}); assert.equal(p.custo.ouro, F.custoPrata(ITENS.espada));
  assert.equal(U.previa(ITENS, est([{id:'barra_prata', n:1}], {prata:['espada']}), 'espada', 'barra_prata').fim, true);
  const errado = U.previa(ITENS, est([]), 'espada', 'couro_orc');
  assert.ok(errado.vazio && errado.erro); assert.match(errado.vazio, /Barra de Prata/);
  assert.ok(U.previa(ITENS, est([]), null, null).vazio);
  assert.ok(U.previa(ITENS, est([]), 'anel', 'couro_orc').vazio, 'anel não vai para a bancada');
});

test('bancada: peças vestidas primeiro, sem repetir, sem anel', () => {
  const l = U.pecasDaBancada(ITENS, est([{id:'peito', n:1}, {id:'anel', n:1}, {id:'elmo', n:1}]), ['elmo', 'espada', 'anel']);
  assert.deepEqual(l, [{id:'elmo', vestida:true}, {id:'espada', vestida:true}, {id:'peito', vestida:false}]);
  assert.equal(U.podeFazer(ITENS, est([{id:'couro_orc', n:1}]), 'elmo', U.RECEITAS.find(r => r.id === 'Pierce')), true);
  assert.equal(U.podeFazer(ITENS, est([]), 'elmo', U.RECEITAS.find(r => r.id === 'Pierce')), false);
});

test('tela: a loja usa a bancada e manda forjar pelas ações que o servidor confere', () => {
  const l = readFileSync(new URL('../src/lojas.js', import.meta.url), 'utf8');
  for (const x of ["import * as Fund from './itens/fundicao.js';", 'rp-fund-receitas', 'rp-fund-bancada', 'rp-fund-inv', 'f.subirProp(fundItem,pv.acao.p)', 'f.banhar(fundItem)', "'dragstart'", "'drop'"])
    assert.ok(l.includes(x), 'falta em lojas.js: ' + x);
});
