// Itens de lucro e banho de prata: regras (src/itens), servidor (motor) e ganchos no jogo. Roda na cópia montada do
// build, depois de servidor/gerar-dados.mjs e do patch-lucro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as L from '../src/itens/lucro.js';
import * as F from '../src/itens/forja.js';
import * as AQ from '../src/itens/alquimia.js';
import { ANDARES } from '../src/andares/regras.js';
import * as M from '../servidor/motor.js';
import * as D from '../servidor/dados.gerados.js';

const MONSTROS = [...new Set(ANDARES.flatMap(a => a.monstros))];

test('catálogo: 30 itens de material, com preço, ícone no atlas próprio e texto', () => {
  const ids = Object.keys(L.ITENS_LUCRO);
  assert.equal(ids.length, 30);
  const atlas = JSON.parse(readFileSync(new URL('../src/dados/lucro.json', import.meta.url), 'utf8'));
  const mat = JSON.parse(readFileSync(new URL('../src/dados/materiais.json', import.meta.url), 'utf8'));
  assert.ok(existsSync(new URL('../src/lucro.webp', import.meta.url)));
  for (const id of ids) {
    const it = L.ITENS_LUCRO[id];
    assert.equal(it.tipo, 'material', id); assert.ok(it.pilha >= 10, id); assert.ok(it.txt.length > 20, id);
    assert.ok(['comum', 'incomum', 'raro', 'epico', 'lendario'].includes(it.rar), id);
    assert.ok(L.PRECO_LUCRO[id] > 0, id); assert.ok(atlas.idx[it.ic] != null || mat.idx[it.ic] != null, 'ícone fora do atlas: ' + it.ic);
  }
  assert.equal(Object.keys(atlas.idx).length, 32, 'material, elixires e Grandes Estepes'); assert.ok(atlas.cols * atlas.rows >= 32);
  for (const it of Object.values(AQ.ELIXIRES)) assert.ok(atlas.idx[it.ic] != null, 'elixir sem ícone: ' + it.ic);
  const I = L.itensDeLucro({}); assert.equal(I.dente_vampiro.nome, 'Dente de Vampiro'); assert.equal(I.dente_vampiro.preco, undefined, 'o preço fica fora do item');
});

test('saque: todo monstro dos andares tem tabela; cada chefe deixa o troféu do andar', () => {
  for (const m of MONSTROS) assert.ok(L.SAQUE_LUCRO[m]?.length, 'sem saque para ' + m);
  for (const a of ANDARES) assert.ok(L.ITENS_LUCRO[L.TROFEUS[a.n]], 'sem troféu no andar ' + a.n);
  assert.deepEqual(L.saqueDeLucro('Vampiro', {rng:() => 0}), ['dente_vampiro', 'frasco_sangue'], 'a prata não cai do vampiro');
  assert.deepEqual(L.saqueDeLucro('Vampiro', {rng:() => .999}), []);
  assert.deepEqual(L.saqueDeLucro('Esqueleto', {chefe:true, andar:1, rng:() => .999}), ['coroa_rei_esqueleto'], 'o troféu não depende da sorte');
  assert.deepEqual(L.saqueDeLucro('Vampiro', {chefe:true, andar:4, rng:() => .999}), ['calice_conde'], 'chefe vampiro: só o troféu');
  assert.deepEqual(L.saqueDeLucro('Vampiro', {chefe:true, andar:4, chance:0, rng:() => 0}), [], 'herói muito acima do nível não ganha nada');
  // materiais da forja: cada um cai na região que não é a do tipo de ataque que ele protege
  assert.deepEqual(L.saqueDeLucro('Goblin', {rng:() => 0}), ['barra_prata']);
  assert.deepEqual(L.saqueDeLucro('GoblinFacas', {rng:() => 0}), ['tinta_runica']);
  assert.deepEqual(L.saqueDeLucro('GoblinBruto', {rng:() => 0}), ['couro_orc']);
  assert.ok(L.saqueDeLucro('Esqueleto', {rng:() => 0}).includes('placa_osso'));
  assert.ok(L.saqueDeLucro('Carnical', {rng:() => 0}).includes('couro_carnical'));
  for (const m of MONSTROS) assert.ok(!L.saqueDeLucro(m, {rng:() => 0, chefe:true, andar:4}).includes('barra_prata'), 'prata no cemitério: ' + m);
  // média: 10 mil abates de goblin dão por volta de 6% de barras de prata
  let s = 1; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let barras = 0; for (let i = 0; i < 10000; i++) barras += L.saqueDeLucro('Goblin', {rng}).filter(x => x === 'barra_prata').length;
  assert.ok(barras > 500 && barras < 700, 'barras: ' + barras);
});

test('servidor: catálogo e preços gerados conhecem os itens novos; venda paga o preço deles', () => {
  for (const id of Object.keys(L.ITENS_LUCRO)) { assert.equal(D.ITENS[id]?.tipo, 'material', id); assert.equal(D.PRECO_ITEM[id], L.PRECO_LUCRO[id], id); }
  assert.equal(M.precoVenda('filacterio_lich'), 650);
  let E = M.novoEstado('Mago', 'Ana'); E.mochila[0] = {id:'dente_vampiro', n:3};
  const r = M.processar(E, {acoes:[{t:'vender', id:'dente_vampiro', n:3}]}, {agora:1e6, uid:'u', rng:() => .5});
  assert.equal(r.r[0].ok, true); assert.equal(r.estado.ouro, 84);
});

test('servidor: abate de vampiro e de chefe soltam o saque de lucro', () => {
  let relogio = 9_000_000;
  const rodar = (E, a, rng = () => 0) => M.processar(E, {acoes:[a]}, {agora:relogio, uid:'u', rng});
  let E = M.novoEstado('Mago', 'Ana'); E.nivel.Mago.lv = 30; E.andares.liberado = 4;
  E = rodar(E, {t:'viajar', mapa:'andar4'}).estado; relogio += 10_000;
  let r = rodar(E, {t:'abate', h:'Mago', tipo:'Vampiro', nv:28});
  assert.equal(r.r[0].ok, true);
  const ids = r.r[0].drops.map(d => d[1]);
  for (const x of ['dente_vampiro', 'frasco_sangue']) assert.ok(ids.includes(x), 'faltou ' + x + ' em ' + ids);
  assert.ok(!ids.includes('barra_prata'), 'a prata não cai do vampiro');
  r = rodar(r.estado, {t:'abate', h:'Mago', tipo:'Vampiro', nv:33, chefe:true}, () => .99);
  assert.equal(r.r[0].ok, true, JSON.stringify(r.r[0]));
  const ch = r.r[0].drops.map(d => d[1]);
  assert.ok(ch.includes('calice_conde') && !ch.includes('barra_prata'), 'chefe: ' + ch);
});

test('forja: regras do banho de prata', () => {
  const ITENS = {espada:{tipo:'arma', nome:'Espada', nivelItem:15}, ja:{tipo:'arma', prop:['prata']}, anel:{tipo:'anel'}, barra_prata:{tipo:'material'}};
  const est = () => ({ouro:500, mochila:[{id:'barra_prata', n:1}, {id:'espada', n:1}, {id:'anel', n:1}, {id:'ja', n:1}], equip:{Mago:{arma:'velha'}}, guilda:{bagSave:[{id:'guardada', n:1}]}, prata:[]});
  assert.equal(F.custoPrata(ITENS.espada), 125); assert.equal(F.custoPrata({}), 55);
  assert.equal(F.motivoPrata(ITENS, est(), 'espada'), null);
  assert.match(F.motivoPrata(ITENS, est(), 'anel'), /Só armas/);
  assert.match(F.motivoPrata(ITENS, est(), 'ja'), /já é de prata/);
  assert.match(F.motivoPrata(ITENS, {...est(), prata:['espada']}, 'espada'), /já é de prata/);
  assert.match(F.motivoPrata(ITENS, {...est(), mochila:[{id:'espada', n:1}]}, 'espada'), /Barra de Prata/);
  assert.match(F.motivoPrata(ITENS, {...est(), ouro:100}, 'espada'), /Faltam 25 de ouro/);
  assert.match(F.motivoPrata({...ITENS, outra:{tipo:'arma'}}, est(), 'outra'), /não tem/);
  assert.ok(F.possui(est(), 'velha') && F.possui(est(), 'guardada') && !F.possui(est(), 'nada'));
  assert.deepEqual(F.prataValida({...est(), prata:['espada', 'espada', 'velha', 'vendida', 7, 'guardada']}), ['espada', 'velha', 'guardada']);
  assert.deepEqual(F.prataValida({...est(), prata:['anel', 'espada']}, ITENS), ['espada'], 'só armas');
  assert.ok(F.ehDePrata(ITENS, [], 'ja') && F.ehDePrata(ITENS, ['espada'], 'espada') && !F.ehDePrata(ITENS, [], 'espada'));
});

test('forja: servidor cobra barra e ouro, só na guilda, e esquece a arma vendida', () => {
  const rodar = (E, a) => { const r = M.processar(E, {acoes:[a]}, {agora:1e6, uid:'u', rng:() => .5}); return [r.estado, r.r[0]]; };
  const arma = Object.keys(D.ITENS).find(id => D.ITENS[id].tipo === 'arma' && D.ITENS[id].classe === 'Mago' && D.ITENS[id].nivelItem === 15);
  let E = M.novoEstado('Mago', 'Ana'), r;
  assert.deepEqual(E.prata, []); assert.equal(M.publico(E).recursos.forja, true);
  E.ouro = 1000; E.mochila[0] = {id:'barra_prata', n:2}; E.mochila[1] = {id:arma, n:1};
  [E, r] = rodar(E, {t:'forja_prata', id:arma});
  assert.equal(r.ok, true); assert.equal(r.custo, 125); assert.equal(E.ouro, 875); assert.deepEqual(E.prata, [arma]); assert.equal(E.mochila[0].n, 1);
  [E, r] = rodar(E, {t:'forja_prata', id:arma}); assert.equal(r.ok, false, 'de novo não');
  [E, r] = rodar(E, {t:'forja_prata', id:'inicial_Mago'}); assert.equal(r.ok, true, 'a arma equipada também');
  assert.equal(E.mochila[0], null, 'a última barra foi usada');
  [E, r] = rodar(E, {t:'forja_prata', id:'pocao_vida'}); assert.equal(r.ok, false);
  // vendeu: sai da lista
  [E, r] = rodar(E, {t:'vender', id:arma, n:1}); assert.equal(r.ok, true);
  assert.deepEqual(M.completar(E).prata, ['inicial_Mago']);
  // fora da guilda não
  let F2 = M.novoEstado('Mago', 'Bia'); F2.ouro = 1000; F2.mochila[0] = {id:'barra_prata', n:1};
  F2 = M.processar(F2, {acoes:[{t:'viajar', mapa:'cemiterio'}]}, {agora:1e6, uid:'u'}).estado;
  [F2, r] = rodar(F2, {t:'forja_prata', id:'inicial_Mago'}); assert.equal(r.ok, false); assert.match(r.msg, /Salão da Guilda/);
  // lista adulterada no banco é limpa
  const G = M.novoEstado('Mago', 'Cai'); G.prata = ['nada', 'pocao_vida', 'inicial_Mago', 'inicial_Mago'];
  assert.deepEqual(M.completar(G).prata, ['inicial_Mago']);
});

test('alquimia: receitas, fazer e beber', () => {
  const ITENS = {...L.itensDeLucro({}), ...AQ.itensDeAlquimia({}), osso:{nome:'Osso', tipo:'material', pilha:99}, vela:{nome:'Vela', tipo:'material', pilha:30}, ectoplasma:{nome:'Ecto', tipo:'material', pilha:30}};
  for (const r of AQ.RECEITAS) { assert.ok(ITENS[r.id]?.usar?.efeito, r.id); assert.ok(r.ouro > 0); for (const m of Object.keys(r.de)) assert.ok(ITENS[m], 'ingrediente desconhecido ' + m); }
  // o elixir vende por menos do que custa fazer (não vira fábrica de ouro)
  const preco = id => L.PRECO_LUCRO[id] ?? {osso:3, vela:4, ectoplasma:30}[id];
  for (const r of AQ.RECEITAS) assert.ok(AQ.PRECO_ALQUIMIA[r.id] < r.ouro + Object.entries(r.de).reduce((t, [m, q]) => t + preco(m) * q, 0), r.id);
  assert.equal(ITENS.elixir_resistencia.usar.efeito.resMagica, 40);
  const est = () => ({ouro:100, mochila:[{id:'po_necromante', n:5}, {id:'osso', n:7}, {id:'vela', n:2}, null, {id:'elixir_resistencia', n:9}]});
  let e = est(); assert.equal(AQ.quantosDa(e, 'elixir_resistencia'), 2);
  let r = AQ.fazerReceita(e, ITENS, 'elixir_resistencia', 2);
  assert.equal(r.ok, true, r.msg); assert.equal(e.ouro, 70);
  assert.deepEqual(e.mochila, [{id:'po_necromante', n:1}, {id:'osso', n:1}, {id:'elixir_resistencia', n:1}, null, {id:'elixir_resistencia', n:10}], 'completa a pilha e usa o espaço que vagou');
  e = est(); const antes = JSON.stringify(e);
  assert.match(AQ.fazerReceita(e, ITENS, 'elixir_resistencia', 3).msg, /Falta 1 × Pó de Necromante/);
  assert.match(AQ.fazerReceita({...est(), ouro:10}, ITENS, 'elixir_resistencia', 1).msg, /Faltam 5 de ouro/);
  assert.equal(AQ.fazerReceita(e, ITENS, 'nada', 1).ok, false); assert.equal(AQ.fazerReceita(e, ITENS, 'elixir_resistencia', 0).ok, false);
  assert.equal(JSON.stringify(e), antes, 'falhou: nada muda');
  const cheia = {ouro:100, mochila:[{id:'osso', n:6}, {id:'cranio_rachado', n:2}]};
  assert.equal(AQ.fazerReceita(cheia, ITENS, 'elixir_osso', 1).ok, true, 'o material que sai abre espaço');
  // beber: dura 5 min, de novo renova, valores falsos somem
  let ef = AQ.beber({}, ITENS, 'elixir_resistencia', 1000);
  assert.deepEqual(ef, {elixir_resistencia:301000});
  assert.deepEqual(AQ.efeitosAtivos(ef, ITENS, 2000), [{resMagica:40}]);
  assert.deepEqual(AQ.efeitosAtivos(ef, ITENS, 301000), []);
  ef = AQ.beber(ef, ITENS, 'elixir_resistencia', 200000); assert.equal(ef.elixir_resistencia, 500000);
  ef = AQ.beber(ef, ITENS, 'elixir_sangue', 200000); assert.equal(AQ.efeitosAtivos(ef, ITENS, 210000).length, 2);
  assert.deepEqual(AQ.limparEfeitos({elixir_osso:9e15, pocao_vida:5e5, elixir_sangue:'x', nada:5e5}, ITENS, 1000), {}, 'longe demais, item errado ou lixo');
  assert.equal(AQ.restante(1000 + 125000, 1000), '2:05');
});

test('alquimia: servidor faz o elixir na guilda e guarda o efeito ao beber', () => {
  const rodar = (E, a, agora = 1e6) => { const r = M.processar(E, {acoes:[a]}, {agora, uid:'u', rng:() => .5}); return [r.estado, r.r[0]]; };
  for (const id of Object.keys(AQ.ELIXIRES)) { assert.deepEqual(D.ITENS[id]?.usar?.efeito, AQ.ELIXIRES[id].usar.efeito, id); assert.equal(D.PRECO_ITEM[id], AQ.PRECO_ALQUIMIA[id]); }
  let E = M.novoEstado('Mago', 'Ana'), r;
  assert.equal(M.publico(E).recursos.alquimia, true); assert.deepEqual(E.efeitos, {});
  E.ouro = 50; E.mochila[0] = {id:'po_necromante', n:2}; E.mochila[1] = {id:'osso', n:3}; E.mochila[2] = {id:'vela', n:1};
  [E, r] = rodar(E, {t:'alquimia', id:'elixir_resistencia', n:1});
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(E.ouro, 35); assert.equal(E.mochila.filter(Boolean).length, 1);
  const i = E.mochila.findIndex(s => s?.id === 'elixir_resistencia');
  [E, r] = rodar(E, {t:'alquimia', id:'elixir_resistencia', n:1}); assert.equal(r.ok, false);
  [E, r] = rodar(E, {t:'usar', id:'elixir_resistencia', i}, 2e6);
  assert.equal(r.ok, true); assert.deepEqual(E.efeitos, {elixir_resistencia:2e6 + 300000});
  let F2 = M.novoEstado('Mago', 'Bia'); F2.ouro = 50; F2.mochila[0] = {id:'olho_zumbi', n:2}; F2.mochila[1] = {id:'vela', n:1};
  F2 = M.processar(F2, {acoes:[{t:'viajar', mapa:'cemiterio'}]}, {agora:1e6, uid:'u'}).estado;
  [F2, r] = rodar(F2, {t:'alquimia', id:'colirio_olho', n:1}); assert.equal(r.ok, false); assert.match(r.msg, /Salão da Guilda/);
  const G = M.novoEstado('Mago', 'Cai'); G.efeitos = [1, 2]; assert.deepEqual(M.completar(G).efeitos, {});
});

test('saque: o necromante deixa pó de necromante', () => {
  assert.ok(L.saqueDeLucro('Necromante', {rng:() => 0}).includes('po_necromante'));
});

test('jogo: ganchos no main.js e a aba Forja na loja', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const x of ['rpItensDeLucro(ITENS);', 'rpAlquimia.itensDeAlquimia(ITENS);', 'Object.assign(PRECO_ITEM, rpPRECO_LUCRO, rpAlquimia.PRECO_ALQUIMIA);', 'function rpAlquimiaFazer(', 'rpAlquimia.efeitosAtivos(SAVE.efeitos', 'SAVE.efeitos = rpAlquimia.beber(', "'pvp', 'prata', ", 'alquimia:{receitas:', "RP_LUCRO.idx[nome] != null ? 'ic-lucro '", "--lucro-tam", 'rpSaqueDeLucro(this.tipo,', 'function rpForjaPrata(id)', 'forja:{prata:', "' prata' : ''", 'Cai de: ${it.de}', "SAVE.prata?.includes(id)?['prata']:[]"])
    assert.ok(s.includes(x), 'falta no main.js: ' + x);
  const l = readFileSync(new URL('../src/lojas.js', import.meta.url), 'utf8');
  assert.ok(l.includes('function renderForja()') && l.includes('data-aba="forja"') && l.includes('function renderAlquimia()'));
});
