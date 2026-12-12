// Melhorias das habilidades: regras puras, ações do servidor e ganchos no jogo (roda na cópia montada do build).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/combate/melhorias.js';
import * as M from '../servidor/motor.js';

const HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'];

test('pontos: um a cada 3 níveis, do 12 ao 45 (12 no total)', () => {
  assert.deepEqual([1, 11, 12, 14, 15, 18, 44, 45, 50].map(R.pontosGanhos), [0, 0, 1, 1, 2, 3, 11, 12, 12]);
  assert.deepEqual([1, 11, 12, 13, 44, 45, 50].map(R.proximoPonto), [12, 12, 15, 15, 45, null, null]);
  assert.deepEqual(R.NIVEL_HABILIDADE, [2, 4, 7, 10]);
  assert.equal(R.TOTAL_PONTOS, R.pontosGanhos(50)); assert.equal(R.TOTAL_PONTOS, 4 * R.MAX_MELHORIA);
});

test('comprar: precisa da habilidade aberta, de ponto livre e respeita o máximo de 3', () => {
  const m = R.completarMelhorias(null, HEROIS);
  assert.deepEqual(m.Mago, [0, 0, 0, 0]);
  assert.match(R.motivoMelhorar(m, 'Mago', 3, 9), /abre no nível 10/);
  assert.match(R.motivoMelhorar(m, 'Mago', 0, 11), /próximo vem no nível 12/);
  assert.equal(R.motivoMelhorar(m, 'Mago', 0, 12), null);
  m.Mago[0] = 1; assert.match(R.motivoMelhorar(m, 'Mago', 0, 12), /Sem pontos/);
  m.Mago = [3, 0, 0, 0]; assert.match(R.motivoMelhorar(m, 'Mago', 0, 50), /máximo/);
  assert.equal(R.livres(m, 'Mago', 50), 9); assert.equal(R.livres(m, 'Ninja', 50), 12);
  assert.equal(R.motivoMelhorar(m, 'Mago', 4, 50), 'Habilidade inválida.');
});

test('estado guardado: valores fora da faixa são corrigidos; com o nível, gasto a mais zera o herói', () => {
  const m = R.completarMelhorias({Mago:[9, -2, 'x', 2.7], Ninja:'lixo'}, HEROIS);
  assert.deepEqual(m.Mago, [3, 0, 0, 2]); assert.deepEqual(m.Ninja, [0, 0, 0, 0]);
  const n = R.completarMelhorias({Mago:[3, 3, 0, 0]}, HEROIS, {Mago:{lv:20}});
  assert.deepEqual(n.Mago, [0, 0, 0, 0], '6 pontos gastos no nível 20 (3 ganhos) não valem');
});

test('redistribuir: a primeira é de graça, depois o ouro sobe até o teto', () => {
  assert.deepEqual([0, 1, 2, 3, 50].map(R.custoRespec), [0, 500, 1000, 1500, 5000]);
});

test('textos: 7 heróis x 4 habilidades x (base + 3 melhorias)', () => {
  for (const h of HEROIS) {
    assert.equal(R.MELHORIAS[h].length, 4, h);
    for (const t of R.MELHORIAS[h]) { assert.equal(t.length, 4); for (const x of t) assert.ok(typeof x === 'string' && x.length > 8, h + ': ' + x); }
  }
  assert.equal(R.descricao('Mago', 0, 0), R.MELHORIAS.Mago[0][0]);
  assert.ok(R.descricao('Mago', 0, 2).includes('Explode em área') && !R.descricao('Mago', 0, 2).includes('queima'));
});

test('servidor: gasta ponto conforme o nível e cobra a redistribuição na Guilda', () => {
  const rodar = (E, a) => { const r = M.processar(E, {acoes:[a]}, {agora:1e6, uid:'u', slot:0, rng:() => .5}); return [r.estado, r.r[0]]; };
  let E = M.novoEstado('Mago', 'Teste'), r;
  assert.deepEqual(E.melhorias.Mago, [0, 0, 0, 0]); assert.equal(E.respecs.Mago, 0);
  assert.deepEqual(M.publico(E).melhorias.Ninja, [0, 0, 0, 0], 'o navegador recebe as melhorias');
  [E, r] = rodar(E, {t:'melhorar', h:'Mago', i:0}); assert.equal(r.ok, false, 'nível 1 não tem ponto');
  E.nivel.Mago.lv = 15;
  [E, r] = rodar(E, {t:'melhorar', h:'Mago', i:0}); assert.equal(r.ok, true);
  [E, r] = rodar(E, {t:'melhorar', h:'Mago', i:0}); assert.equal(r.ok, true);
  [E, r] = rodar(E, {t:'melhorar', h:'Mago', i:1}); assert.equal(r.ok, false, 'só 2 pontos no nível 15');
  assert.deepEqual(E.melhorias.Mago, [2, 0, 0, 0]);
  [E, r] = rodar(E, {t:'melhorar', h:'Mago', i:'x'}); assert.equal(r.ok, false);
  [E, r] = rodar(E, {t:'respec', h:'Mago'}); assert.equal(r.ok, true); assert.equal(r.custo, 0, 'a primeira é de graça');
  assert.deepEqual(E.melhorias.Mago, [0, 0, 0, 0]); assert.equal(E.respecs.Mago, 1);
  [E, r] = rodar(E, {t:'respec', h:'Mago'}); assert.equal(r.ok, false, 'sem ponto gasto não há o que devolver');
  [E] = rodar(E, {t:'melhorar', h:'Mago', i:2});
  [E, r] = rodar(E, {t:'respec', h:'Mago'}); assert.equal(r.ok, false, 'a segunda custa 500 de ouro');
  E.ouro = 700;
  [E, r] = rodar(E, {t:'respec', h:'Mago'}); assert.equal(r.ok, true); assert.equal(E.ouro, 200); assert.equal(E.respecs.Mago, 2);
  [E] = rodar(E, {t:'melhorar', h:'Mago', i:2});
  E._s.mapa = 'cemiterio';
  [E, r] = rodar(E, {t:'respec', h:'Mago'}); assert.equal(r.ok, false, 'só na Guilda'); assert.deepEqual(E.melhorias.Mago, [0, 0, 1, 0]);
  // estado antigo (sem os campos) ganha a estrutura; gasto acima do nível é zerado
  const velho = M.novoEstado('Ninja', 'V'); delete velho.melhorias; delete velho.respecs;
  assert.deepEqual(M.completar(velho).melhorias.Ninja, [0, 0, 0, 0]);
  const trapaca = M.novoEstado('Ninja', 'V'); trapaca.melhorias.Ninja = [3, 3, 3, 3];
  assert.deepEqual(M.completar(trapaca).melhorias.Ninja, [0, 0, 0, 0]);
});

test('jogo: níveis de desbloqueio novos e ganchos das melhorias no main.js', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(s.includes('const DESBLOQUEIO = [...rpMelRegras.NIVEL_HABILIDADE];'));
  assert.ok(!s.includes('const DESBLOQUEIO = [5, 15, 25, 35];'));
  for (const x of ['function melZona(', 'function melComprar(', 'function melRespec(', 'melAtualizar();', "'melhorias', 'respecs'];", 'melLinhas(n, i)', 'function melEstilhaco(', 'function melSurgirAtras(', 'function melRachadura(', 'function melPousoCowboy(', 'function melOndaMonge(', "meteoro:'giga'"])
    assert.ok(s.includes(x), 'falta: ' + x);
  // cada habilidade consulta o seu nível de melhoria
  for (let i = 0; i < 4; i++) assert.ok(s.split('mel(' + i).length > 6, 'poucas consultas a mel(' + i + ')');
});
