// Hunts cheias e corridas (src/combate/ritmo-hunt.js + patch-hunts.cjs). Roda no build, depois do patch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RITMO_HUNT, maxVivosHunt, extrasDoPonto, podeRenascer } from '../src/combate/ritmo-hunt.js';
import { calcularInimigo } from '../src/combate/progressao.js';

test('mais monstros vivos nos mapas de caça, e nunca menos que o mapa já pedia', () => {
  assert.equal(maxVivosHunt('floresta3', 20), 32);
  assert.equal(maxVivosHunt('andar5', 14), 24);
  assert.equal(maxVivosHunt('catacumba', 16), 24);
  assert.equal(maxVivosHunt('cemiterio', 12), 20);
  assert.equal(maxVivosHunt('cidade', 12), 12);
  assert.equal(maxVivosHunt('floresta1', 40), 40);
});

test('bando da floresta ganha um da mesma turma; toca do andar solta dois; cova não muda', () => {
  const tenda = {tipo:'Orc', bando:['GoblinArqueiro']};
  const extra = extrasDoPonto(tenda, 'floresta3', () => .99);
  assert.equal(extra.length, RITMO_HUNT.extraBando);
  assert.ok(extra.every(t => ['Orc', 'GoblinArqueiro'].includes(t)));
  assert.deepEqual(extrasDoPonto({tipo:'Zumbi', toca:true}, 'andar4', () => 0), ['Zumbi']);
  assert.deepEqual(extrasDoPonto({x:0, z:0}, 'cemiterio'), []);
  assert.deepEqual(extrasDoPonto({tipo:'Goblin'}, 'cidade'), []);
});

test('renasce só longe de quem caça (7 m) e com alguém na caçada por perto (30 m)', () => {
  assert.equal(podeRenascer(3), false);
  assert.equal(podeRenascer(6.9), false);
  assert.equal(podeRenascer(7), true);
  assert.equal(podeRenascer(25), true);
  assert.equal(podeRenascer(31), false);
  assert.equal(podeRenascer(undefined), false);
});

test('cada monstro com menos vida, dano e XP (as contas do jogo e do servidor)', () => {
  const g = calcularInimigo('Goblin', 10), base = {vida:(110 + 13 * 9 + .1 * 81) * 1.05, dano:9 + 1.9 * 9, xp:18 + 36};
  assert.equal(g.vida, Math.round(base.vida * RITMO_HUNT.vida));
  assert.equal(g.dano, Math.round(base.dano * RITMO_HUNT.dano));
  assert.equal(g.xp, Math.round(base.xp * RITMO_HUNT.xp));
  assert.ok(calcularInimigo('Esqueleto', 1).xp >= 1);
});

test('o jogo usa o ritmo novo (patch aplicado)', () => {
  const s = fs.readFileSync('src/main.js', 'utf8');
  assert.ok(s.includes('rpRITMO.raioSurgir'), 'pontos acordam de longe');
  assert.ok(s.includes('rpGuardarRenascer(origem, this)'), 'o bando volta inteiro');
  assert.ok(s.includes('rpPodeRenascer(perto?.distancia)'), 'renasce longe de quem caça');
  assert.ok(s.includes('rpMaxVivosHunt(MAPA_ID'), 'mais monstros vivos');
  assert.ok(!s.includes("renascimentos.push({origem, tipo:this.tipo, patrulha:this.patrulha, em:T + 20})"), 'o renascer antigo saiu');
});
