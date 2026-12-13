// Testes do poder do personagem e das propriedades da forja (src/combate/poder.js, src/itens/forja.js, servidor).
// Roda na cópia montada do build, depois de servidor/gerar-dados.mjs e do patch-poder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/combate/poder.js';
import { calcularAtributos } from '../src/combate/atributos.js';
import { readFileSync } from 'node:fs';
import * as F from '../src/itens/forja.js';
import * as L from '../src/itens/lucro.js';
import * as M from '../servidor/motor.js';
import * as D from '../servidor/dados.gerados.js';

test('poder: nível sozinho e item somando', () => {
  assert.equal(P.poder(calcularAtributos('Mago', 1), 'Mago'), 30);
  assert.equal(P.poder(calcularAtributos('Mago', 20), 'Mago'), 600);
  assert.equal(P.poderItem({st:{dano:10, defesa:5}}), 60);
  assert.equal(P.poderItem({st:{}}), 0);
  const d = P.poderDetalhe(calcularAtributos('Ninja', 12, {vida:100}), 'Ninja');
  assert.deepEqual(d, {total:360 + 50, nivel:360, equipamento:50});
});

const ITENS = {elmo:{nome:'Elmo', tipo:'cabeca', nivelItem:15}, peito:{nome:'Peito', tipo:'peito', nivelItem:1}, calca:{nome:'Calça', tipo:'pernas'},
  bota:{nome:'Bota', tipo:'pes'}, espada:{nome:'Espada', tipo:'arma'}, anel:{nome:'Anel', tipo:'anel'}, ...L.itensDeLucro({})};
const PECAS = ['elmo', 'peito', 'calca', 'bota'];

test('propriedades: cada nível tira 10% pesado pela peça; as 4 no nível 3 tiram 30%', () => {
  const tres = Object.fromEntries(PECAS.map(id => [id, {Blood:3}]));
  assert.deepEqual(P.resistencias(PECAS, tres, ITENS), {Blood:.3});
  assert.deepEqual(P.resistencias(['peito'], {peito:{Blood:1, Slash:2}}, ITENS), {Blood:.04, Slash:.08});
  assert.deepEqual(P.resistencias(['bota'], {bota:{Pierce:9}}, ITENS), {Pierce:.045}, 'nível acima de 3 vale 3');
  assert.deepEqual(P.resistencias(['espada', 'anel'], {espada:{Blood:3}, anel:{Blood:3}}, ITENS), {}, 'só cabeça, peito, pernas e pés');
  assert.deepEqual(P.resistencias(['peito'], {peito:{Nada:3}}, ITENS), {});
  assert.ok(P.temQuatro(PECAS, tres, ITENS, 'Blood')); assert.ok(!P.temQuatro(PECAS.slice(1), tres, ITENS, 'Blood'));
  assert.equal(P.pecasComProp(PECAS, {elmo:{Necro:1}, bota:{Necro:2}}, ITENS, 'Necro'), 2);
  assert.equal(P.textoProps({Blood:2, Slash:1, Nada:3}), 'Prata 2 · Anticorte 1');
  // os 5 materiais existem e caem de monstros
  for (const [t, def] of Object.entries(P.PROPRIEDADES_FORJA)) {
    assert.ok(P.TIPOS_ATAQUE[t], t); assert.ok(L.ITENS_LUCRO[def.mat], def.mat);
    assert.ok(Object.values(L.SAQUE_LUCRO).some(l => l.some(([id]) => id === def.mat)), 'não cai: ' + def.mat);
  }
});

test('dano por tipo de monstro e combinação com o andar', () => {
  const r = {Blood:.3, Slash:.12};
  assert.equal(P.danoComMaterial(100, r, 'Vampiro'), 70);
  assert.equal(P.danoComMaterial(100, r, 'Carnical'), 88);
  assert.equal(P.danoComMaterial(100, r, 'Necromante'), 100);
  assert.equal(P.danoComMaterial(100, r, 'TipoDesconhecido'), 100);
  assert.equal(P.danoComMaterial(1, {Blood:.5}, 'Vampiro'), 1, 'nunca zera');
  assert.equal(P.combinacaoAndar(r, ['Vampiro', 'Vampiro']), 30);
  assert.equal(P.combinacaoAndar(r, ['Vampiro', 'Necromante']), 15);
  assert.equal(P.combinacaoAndar(r, []), 0);
  assert.equal(P.textoResistencias({Blood:.3, Pierce:.045}), 'Sangue −30% · Perfuração −4.5%');
});

test('forja: subir propriedade cobra material e ouro, um nível por vez, em peça vestida ou na mochila', () => {
  const est = () => ({ouro:1000, mochila:[{id:'barra_prata', n:4}, {id:'elmo', n:1}, null, {id:'barra_prata', n:3}, {id:'espada', n:1}], equip:{Mago:{peito:'peito'}}, guilda:{bagSave:[]}, props:{}});
  let e = est();
  assert.deepEqual(F.custoProp(ITENS, {}, 'elmo', 'Blood'), {nivel:1, mat:'barra_prata', qtd:1, ouro:100});
  let r = F.subirProp(ITENS, e, 'elmo', 'Blood');
  assert.equal(r.ok, true, r.msg); assert.equal(e.ouro, 900); assert.deepEqual(e.props, {elmo:{Blood:1}});
  assert.deepEqual(e.mochila[3], {id:'barra_prata', n:2}, 'tira do fim da mochila');
  r = F.subirProp(ITENS, e, 'elmo', 'Blood'); assert.equal(r.ok, true); assert.equal(e.ouro, 700, 'nível 2: 3 barras e o dobro de ouro');
  assert.equal(e.mochila[3], null); assert.deepEqual(e.mochila[0], {id:'barra_prata', n:3});
  assert.match(F.motivoProp(ITENS, e, 'elmo', 'Blood'), /Faltam 3 × Barra de Prata/);
  r = F.subirProp(ITENS, e, 'peito', 'Blood'); assert.equal(r.ok, true, 'a peça vestida também'); assert.deepEqual(e.props.peito, {Blood:1});
  assert.equal(F.subirProp(ITENS, e, 'peito', 'Slash').ok, false, 'sem placa de osso');
  e.mochila[2] = {id:'placa_osso', n:1}; assert.equal(F.subirProp(ITENS, e, 'peito', 'Slash').ok, true, 'várias propriedades na mesma peça');
  assert.deepEqual(e.props.peito, {Blood:1, Slash:1});
  const antes = JSON.stringify(e);
  assert.match(F.subirProp(ITENS, e, 'espada', 'Blood').msg, /Só peças de cabeça/);
  assert.match(F.subirProp(ITENS, e, 'calca', 'Blood').msg, /não tem essa peça/);
  assert.match(F.subirProp(ITENS, e, 'elmo', 'Nada').msg, /desconhecida/);
  assert.match(F.subirProp(ITENS, {...est(), ouro:5}, 'elmo', 'Blood').msg, /ouro/);
  assert.equal(JSON.stringify(e), antes, 'falhou: nada muda');
  const max = {...est(), props:{elmo:{Blood:3}}}; assert.match(F.motivoProp(ITENS, max, 'elmo', 'Blood'), /já está no nível 3/);
  // limpeza: peça vendida, propriedade falsa, nível fora da faixa
  assert.deepEqual(F.propsValidas({...est(), props:{elmo:{Blood:2.7, Nada:3, Slash:-1}, calca:{Blood:1}, espada:{Blood:1}, peito:'x'}}, ITENS), {elmo:{Blood:2}});
  assert.deepEqual(F.propsValidas({props:[1]}, ITENS), {});
});

test('forja: servidor guarda as propriedades, cobra de novo e só na guilda', () => {
  const rodar = (E, a) => { const r = M.processar(E, {acoes:[a]}, {agora:1e6, uid:'u', rng:() => .5}); return [r.estado, r.r[0]]; };
  for (const def of Object.values(P.PROPRIEDADES_FORJA)) { assert.ok(D.ITENS[def.mat], 'catálogo do servidor: ' + def.mat); assert.ok(D.PRECO_ITEM[def.mat] > 0); }
  const peca = Object.keys(D.ITENS).find(id => D.ITENS[id].tipo === 'peito');
  assert.ok(peca, 'uma peça de peito no catálogo');
  let E = M.novoEstado('Mago', 'Ana'), r;
  assert.equal(M.publico(E).recursos.propriedades, true); assert.deepEqual(E.props, {});
  E.ouro = 1000; E.mochila[0] = {id:'couro_orc', n:4}; E.mochila[1] = {id:peca, n:1};
  [E, r] = rodar(E, {t:'forja_prop', id:peca, p:'Pierce'});
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.nivel, 1); assert.deepEqual(E.props, {[peca]:{Pierce:1}}); assert.equal(E.mochila[0].n, 3);
  [E, r] = rodar(E, {t:'forja_prop', id:peca, p:'Pierce'}); assert.equal(r.ok, true); assert.equal(E.mochila[0], null);
  [E, r] = rodar(E, {t:'forja_prop', id:peca, p:'Pierce'}); assert.equal(r.ok, false, 'faltam 6');
  [E, r] = rodar(E, {t:'forja_prop', id:'inicial_Mago', p:'Pierce'}); assert.equal(r.ok, false, 'arma não');
  E.mochila[1] = null; assert.deepEqual(M.completar(E).props, {}, 'vendeu: some');
  let G = M.novoEstado('Mago', 'Bia'); G.ouro = 1000; G.mochila[0] = {id:'couro_orc', n:4}; G.mochila[1] = {id:peca, n:1};
  G = M.processar(G, {acoes:[{t:'viajar', mapa:'cemiterio'}]}, {agora:1e6, uid:'u'}).estado;
  [G, r] = rodar(G, {t:'forja_prop', id:peca, p:'Pierce'}); assert.equal(r.ok, false); assert.match(r.msg, /Salão da Guilda/);
});

test('jogo: ganchos no main.js e a forja na loja', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const x of ["'prata', 'props', 'efeitos',", 'function rpForjaProp(id, t)', "rpOtim({t:'forja_prop', id, p:t})", 'rpSrvProps = !!e.recursos?.propriedades;',
    "SAVE.props = rpForja.propsValidas(SAVE, ITENS);", "rpQuatro(rpPecas,'Necro')", "rpQuatro(rpPecas,'Blood')", "rpQuatro(rpPecasVestidas(),'Pierce')",
    'rpPoder.resistencias(rpPecas, SAVE.props, ITENS)', '${rpHtmlProps(id)}', '${rpPerfilPoder()}', 'subirProp:rpForjaProp', "RP_MAT.idx[nome] != null ? 'ic-mat '"])
    assert.ok(s.includes(x), 'falta no main.js: ' + x);
  assert.ok(!s.includes('itensDeMaterial'), 'as 12 peças fixas saíram');
  const l = readFileSync(new URL('../src/lojas.js', import.meta.url), 'utf8');
  assert.ok(l.includes('rp-fund-bancada') && l.includes('f.subirProp(fundItem,pv.acao.p)') && l.includes('f.banhar(fundItem)'));
});
