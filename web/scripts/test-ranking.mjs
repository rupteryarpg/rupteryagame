// Ranking de Poder e de Nível: regras (src/ranking/regras.js), a soma do poder a partir do estado do servidor
// (src/ranking/poder-estado.js) e o motor empacotado da Edge Function (supabase/functions/rp-ranking/ranking.js).
// Roda na cópia montada do build, depois de servidor/gerar-ranking.mjs e servidor/empacotar-ranking.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIPOS, LIMITE, categorias, pedidoRanking, ordenar, comparar, numero, medalha } from '../src/ranking/regras.js';
import { statsDoEstado, poderDoEstado, heroisDoEstado, linhasDoEstado } from '../src/ranking/poder-estado.js';
import { poderDetalhe, PODER_POR_NIVEL } from '../src/combate/poder.js';
import { BASE_HEROI } from '../src/combate/atributos.js';
import * as D from '../servidor/dados-ranking.gerados.js';
import * as M from '../supabase/functions/rp-ranking/ranking.js';

const HEROIS = Object.keys(BASE_HEROI);
const FUNCOES = [{nome:'Todas'}, {nome:'Suporte'}, {nome:'Lutador'}, {nome:'Atirador'}, {nome:'Assassino'}, {nome:'Mago'}, {nome:'Guerreiro'}, {nome:'Bardo'}];
const PERSONAGENS = [['Druida', 'Suporte'], ['Monge', 'Lutador'], ['Arqueira', 'Atirador'], ['Cowboy', 'Atirador'], ['Ninja', 'Assassino'], ['Mago', 'Mago'], ['Guerreiro', 'Guerreiro']]
  .map(([nome, funcao]) => ({nome, funcao}));
const nivel = (o = {}) => Object.fromEntries(HEROIS.map(h => [h, {lv:o[h] || 1, xp:0}]));

test('classes do filtro: Geral + as funções que têm herói (Lutador = Monge, Atirador = Arqueira e Cowboy)', () => {
  const c = categorias(PERSONAGENS, FUNCOES);
  assert.deepEqual(c.map(x => x.nome), ['Geral', 'Suporte', 'Lutador', 'Atirador', 'Assassino', 'Mago', 'Guerreiro'], 'sem "Todas" e sem função vazia');
  assert.equal(c[0].herois, null);
  assert.deepEqual(c.find(x => x.nome === 'Lutador').herois, ['Monge']);
  assert.deepEqual(c.find(x => x.nome === 'Atirador').herois, ['Arqueira', 'Cowboy']);
  // as funções e os heróis de verdade (src/lobby/personagens.js, já com o patch do Atirador)
  const txt = readFileSync(new URL('../src/lobby/personagens.js', import.meta.url), 'utf8');
  for (const p of PERSONAGENS) assert.match(txt, new RegExp(`nome:'${p.nome}', funcao:'${p.funcao}'`), `${p.nome} é ${p.funcao} no jogo`);
  assert.deepEqual(Object.keys(TIPOS), ['poder', 'nivel']);
});

test('o pedido do navegador é conferido: tipo, heróis conhecidos e limite', () => {
  assert.deepEqual(pedidoRanking({tipo:'poder'}, HEROIS), {tipo:'poder', herois:null, limite:LIMITE});
  assert.deepEqual(pedidoRanking({tipo:'nivel', herois:['Monge'], limite:10}, HEROIS), {tipo:'nivel', herois:['Monge'], limite:10});
  assert.deepEqual(pedidoRanking({tipo:'poder', herois:['Cowboy', 'Arqueira', 'Cowboy']}, HEROIS).herois, ['Cowboy', 'Arqueira']);
  assert.equal(pedidoRanking({tipo:'poder', limite:5000}, HEROIS).limite, LIMITE);
  assert.equal(pedidoRanking({tipo:'xp'}, HEROIS), null);
  assert.equal(pedidoRanking({tipo:'poder', herois:['Hacker']}, HEROIS), null);
  assert.equal(pedidoRanking({tipo:'poder', herois:[]}, HEROIS), null);
  assert.equal(pedidoRanking({tipo:'poder', herois:'Monge'}, HEROIS), null);
  assert.equal(pedidoRanking(null, HEROIS), null);
});

test('ordenar: cada personagem uma vez, com o melhor herói; no filtro, só os heróis da classe', () => {
  const ps = [
    {id:1, nome:'Ana', linhas:[{heroi:'Cowboy', nivel:50, xp:10, poder:2400}, {heroi:'Monge', nivel:20, xp:5, poder:700}]},
    {id:2, nome:'Bia', linhas:[{heroi:'Monge', nivel:30, xp:0, poder:1100}]},
    {id:3, nome:'Caio', linhas:[{heroi:'Mago', nivel:50, xp:99, poder:2000}]},
  ];
  const geralPoder = ordenar(ps, 'poder');
  assert.deepEqual(geralPoder.map(l => [l.pos, l.nome, l.heroi]), [[1, 'Ana', 'Cowboy'], [2, 'Caio', 'Mago'], [3, 'Bia', 'Monge']]);
  const geralNivel = ordenar(ps, 'nivel');
  assert.deepEqual(geralNivel.map(l => l.nome), ['Caio', 'Ana', 'Bia'], 'nível empatado: mais xp na frente');
  const lutador = ordenar(ps, 'poder', ['Monge']);
  assert.deepEqual(lutador.map(l => [l.pos, l.nome, l.heroi, l.poder]), [[1, 'Bia', 'Monge', 1100], [2, 'Ana', 'Monge', 700]], 'Ana aparece em Lutador com o Monge dela');
  assert.equal(ordenar(ps, 'poder', ['Druida']).length, 0);
  assert.ok(comparar({poder:10, nivel:2, nome:'a'}, {poder:10, nivel:3, nome:'b'}, 'poder') > 0, 'poder empatado: maior nível na frente');
  assert.equal(numero(12345.4), (12345).toLocaleString('pt-BR'));
  assert.deepEqual([1, 2, 3, 4].map(medalha), ['ouro', 'prata', 'bronze', '']);
});

// itens de mentira para conferir a soma, peça por peça
const IT = {
  espada:{st:{danoBase:10}}, peito:{st:{defesa:20}}, anel:{st:{critico:80}}, pet:{st:{vida:100}}, cavalo:{st:{vel:5, vida:20}},
  elmo_c:{st:{}, conj:'c', nivelItem:1}, botas_c:{st:{}, conj:'c', nivelItem:1},
};
const CJ = {c:{bonus:{2:{recarga:10}}}};
const estado = (equip, extra = {}) => ({heroi:'Guerreiro', nivel:nivel(), equip:{Guerreiro:equip}, durabilidade:{}, pet:null, montaria:null, _s:{nome:'Ana'}, ...extra});

test('poder do estado: a mesma conta da ficha (30 por nível + atributos de itens, conjunto e pet)', () => {
  assert.equal(poderDoEstado(estado({}), 'Guerreiro', IT, CJ), PODER_POR_NIVEL, 'nível 1 sem nada: 30');
  assert.equal(poderDoEstado(estado({arma:'espada'}), 'Guerreiro', IT, CJ), 30 + 120, 'poder de ataque vale 12');
  assert.equal(poderDoEstado(estado({peito:'peito'}), 'Guerreiro', IT, CJ), 30 + 40, 'defesa (física + mágica) vale 2');
  assert.equal(poderDoEstado(estado({peito:'peito'}, {durabilidade:{peito:0}}), 'Guerreiro', IT, CJ), 30, 'armadura quebrada não dá defesa');
  assert.equal(poderDoEstado(estado({anel1:'anel'}), 'Guerreiro', IT, CJ), 30 + 75 * 4, 'crítico passa do teto (75%): conta só até o teto');
  assert.equal(poderDoEstado(estado({}, {pet:'pet'}), 'Guerreiro', IT, CJ), 30 + 50, 'pet conta');
  assert.equal(poderDoEstado(estado({}, {montaria:'cavalo'}), 'Guerreiro', IT, CJ), 30, 'as montarias saíram do jogo: não contam');
  assert.equal(poderDoEstado(estado({}, {montaria:'cavalo'}), 'Guerreiro', IT, CJ, {montaria:true}), 30 + 10, 'se pedir: conta, menos a velocidade');
  assert.equal(poderDoEstado(estado({cabeca:'elmo_c'}), 'Guerreiro', IT, CJ), 30, 'conjunto incompleto');
  assert.equal(poderDoEstado(estado({cabeca:'elmo_c', pes:'botas_c'}), 'Guerreiro', IT, CJ), 30 + 40, 'conjunto de 2: +10% de recarga (vale 4)');
  assert.equal(poderDoEstado(estado({}, {nivel:nivel({Guerreiro:10})}), 'Guerreiro', IT, CJ), 300);
  assert.equal(poderDoEstado(estado({arma:'sumiu'}), 'Guerreiro', IT, CJ), 30, 'item que o servidor não conhece: ignorado');
  // é o mesmo poderDetalhe da ficha
  const s = statsDoEstado(estado({arma:'espada', peito:'peito'}), 'Guerreiro', IT, CJ);
  assert.equal(poderDetalhe(s, 'Guerreiro').total, 30 + 120 + 40);
  assert.ok(s.armaduraFisica > 0 && s.resistenciaMagica >= 0, 'defesa completada (física e mágica)');
});

test('linhas do personagem: o herói atual e os que passaram do nível 1; nome conferido', () => {
  const E = estado({arma:'espada'}, {heroi:'Cowboy', nivel:nivel({Guerreiro:12, Monge:2}), _s:{nome:'  Zé   da  Silva '}});
  assert.deepEqual(heroisDoEstado(E).sort(), ['Cowboy', 'Guerreiro', 'Monge']);
  const l = linhasDoEstado(E, IT, CJ);
  assert.equal(l.nome, 'Zé da Silva');
  const g = l.linhas.find(x => x.heroi === 'Guerreiro');
  assert.deepEqual(g, {heroi:'Guerreiro', nivel:12, xp:0, poder:12 * 30 + 120, atual:false});
  assert.equal(l.linhas.find(x => x.heroi === 'Cowboy').atual, true);
  assert.equal(linhasDoEstado({...E, _s:{nome:'x'}}, IT, CJ).nome, 'Aventureiro', 'nome inválido vira Aventureiro');
  assert.equal(linhasDoEstado({...E, nivel:{...E.nivel, Hacker:{lv:99}}}, IT, CJ).linhas.some(x => x.heroi === 'Hacker'), false, 'herói desconhecido fica fora');
});

test('dados do servidor: itens com atributos e conjuntos saíram do jogo montado', () => {
  assert.ok(Object.keys(D.ITENS).length > 300, 'itens: ' + Object.keys(D.ITENS).length);
  assert.ok(Object.keys(D.CONJUNTOS).length > 0);
  assert.ok(D.ITENS.anel_osso_nv5 && D.ITENS.botas_montaria_nv35, 'peças com nível (_nvN) estão no catálogo');
  for (const [id, it] of Object.entries(D.ITENS)) for (const v of Object.values(it.st)) assert.ok(Number.isFinite(v), id);
  // um personagem de verdade (como os do banco): Cowboy 47 com botas, anel e bandoleira
  const E = {heroi:'Cowboy', nivel:nivel({Cowboy:47}), equip:{Cowboy:{pes:'botas_montaria_nv35', arma:'inicial_Cowboy', anel1:'anel_osso_nv5', secundaria:'bandoleira_nv15'}}, _s:{nome:'DeadEYE'}};
  const p = poderDoEstado(E, 'Cowboy', D.ITENS, D.CONJUNTOS);
  assert.ok(p > 47 * 30, 'o equipamento soma: ' + p);
});

test('motor empacotado da Edge Function: mesma conta e mesmo pedido', () => {
  const E = {heroi:'Cowboy', nivel:nivel({Cowboy:47, Ninja:3}), equip:{Cowboy:{pes:'botas_montaria_nv35', anel1:'anel_osso_nv5'}}, _s:{nome:'DeadEYE'}, pet:null, montaria:null, durabilidade:{}};
  assert.deepEqual(M.linhasDoEstado(E), linhasDoEstado(E, D.ITENS, D.CONJUNTOS));
  assert.deepEqual(M.pedido({tipo:'nivel', herois:['Ninja']}), {tipo:'nivel', herois:['Ninja'], limite:LIMITE});
  assert.equal(M.pedido({tipo:'nivel', herois:['Zumbi']}), null);
  assert.deepEqual([...M.HEROIS].sort(), [...HEROIS].sort());
  const tam = readFileSync(new URL('../supabase/functions/rp-ranking/ranking.js', import.meta.url)).length;
  assert.ok(tam < 400_000, 'motor do ranking pequeno: ' + Math.round(tam / 1024) + ' KB');
});
