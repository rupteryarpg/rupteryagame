// Ritmo do combate, anti-trap e HUD ajustável. Roda depois do patch-ritmo-hud.cjs, sobre o jogo montado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LIMITES_RITMO, RITMO_BASICO, CATEGORIA_RITMO, ataquesPorSegundo, limitarMovimento } from '../src/combate/ritmo.js';
import { BASE_HEROI, calcularAtributos } from '../src/combate/atributos.js';
import { AJUSTES_BASICOS } from '../src/combate/balanceamento.js';
import { velocidadeHeroi, velocidadePerseguicao } from '../src/combate/movimento.js';
import { deslizarEntreCorpos, criarAntiTrap, ANTI_TRAP } from '../src/combate/anti-trap.js';
import { PAINEIS_HUD, ESCALA_HUD, normalizarHud, limitarDeslocamento } from '../src/ui/hud-layout.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const pers = readFileSync(new URL('../src/lobby/personagens.js', import.meta.url), 'utf8');

test('atiradores atacam mais rápido que o corpo a corpo, e todos mais rápido que antes', () => {
  const aps = n => calcularAtributos(n, 1).ataquesPorSegundo;
  const atiradores = Object.keys(CATEGORIA_RITMO).filter(n => CATEGORIA_RITMO[n] === 'atirador');
  const corpo = Object.keys(CATEGORIA_RITMO).filter(n => CATEGORIA_RITMO[n] === 'corpo');
  assert.deepEqual(atiradores.sort(), ['Arqueira', 'Cowboy']);
  assert.deepEqual(corpo.sort(), ['Guerreiro', 'Monge', 'Ninja']);
  for (const a of atiradores) for (const c of corpo) assert.ok(aps(a) > aps(c), `${a} ${aps(a)} > ${c} ${aps(c)}`);
  for (const n of Object.keys(BASE_HEROI)) assert.ok(aps(n) >= .7, `${n} ataca ${aps(n)}/s`);
  assert.ok(aps('Arqueira') >= .9);
});

test('o coeficiente do básico é o mesmo nos atributos e no balanceamento', () => {
  for (const [n, r] of Object.entries(RITMO_BASICO)) {
    assert.equal(BASE_HEROI[n].ataquesBase, r.ataquesBase);
    assert.equal(BASE_HEROI[n].coefBasico, r.coefBasico);
    assert.equal(AJUSTES_BASICOS[n], r.coefBasico);
  }
});

test('teto de ataques por segundo e de bônus vale para qualquer soma de itens', () => {
  for (const n of Object.keys(BASE_HEROI)) {
    const st = calcularAtributos(n, 100, {velAtq:900});
    assert.ok(st.ataquesPorSegundo <= LIMITES_RITMO.ataquesPorSegundoMax + 1e-9);
    assert.equal(st.velAtq, LIMITES_RITMO.velAtqBonusMax);
    assert.ok(Math.abs(st.intervaloBasico - 1 / st.ataquesPorSegundo) < 1e-9);
  }
  assert.equal(ataquesPorSegundo(5, 0), LIMITES_RITMO.ataquesPorSegundoMax);
  assert.equal(ataquesPorSegundo(.9, -50), .9);
});

test('teto de movimento vale para herói a pé, montado, com efeito e para monstro', () => {
  const st = calcularAtributos('Ninja', 50, {vel:999, velMontaria:300});
  for (const op of [{}, {montado:true}, {buff:3}, {montado:true, buff:2}, {combate:true, buff:4}])
    assert.ok(velocidadeHeroi(st, op) <= LIMITES_RITMO.movimentoMax + 1e-9, JSON.stringify(op));
  for (const t of ['Esqueleto', 'Carnical', 'Vampiro', 'Desconhecido']) assert.ok(velocidadePerseguicao(t) <= LIMITES_RITMO.movimentoMax);
  assert.equal(limitarMovimento(12), LIMITES_RITMO.movimentoMax);
});

const mob = (x, z) => ({g:{position:{x, z}}, T:{raio:.4}, estado:'andando'});
test('encostado num monstro, o herói escorrega pela lateral em vez de parar seco', () => {
  const origem = {x:-.8, z:0}, destino = {x:-.3, z:.5};
  assert.equal(deslizarEntreCorpos(origem, destino, [mob(0, 0)]), true);
  assert.ok(destino.z > .2, 'andou de lado: ' + JSON.stringify(destino));
  assert.ok(Math.hypot(destino.x, destino.z) >= .78 - .01, 'não entrou no corpo');
});

test('dois monstros prendendo: depois de um instante os corpos soltam o herói', () => {
  const corpos = [mob(0, .8), mob(0, -.8)];       // um na frente e um atrás, encostados
  const relogio = criarAntiTrap();
  let t = 0, livre = false;
  for (let k = 0; k < 60 && !livre; k++) {
    const destino = {x:0, z:.05};
    deslizarEntreCorpos({x:0, z:0}, destino, corpos);
    const andou = Math.hypot(destino.x, destino.z);
    relogio.passo(t, 1 / 60, .05, andou); t += 1 / 60; livre = relogio.livre(t);
  }
  assert.ok(livre, 'foi liberado');
  assert.ok(t <= ANTI_TRAP.espera + .1, 'em menos de meio segundo: ' + t);
  assert.ok(!relogio.livre(t + ANTI_TRAP.fantasma + .01), 'a liberação acaba');
  // andar livre não aciona
  const r2 = criarAntiTrap(); for (let k = 0; k < 120; k++) r2.passo(k / 60, 1 / 60, .05, .05); assert.ok(!r2.livre(2));
  // com uma saída livre (não está cercado) os corpos continuam segurando: é para contornar
  const r4 = criarAntiTrap(); for (let k = 0; k < 120; k++) r4.passo(k / 60, 1 / 60, .05, 0, () => false); assert.ok(!r4.livre(2));
  // parede (o cenário segura, não os corpos): quer andar zero, não aciona
  const r3 = criarAntiTrap(); for (let k = 0; k < 120; k++) r3.passo(k / 60, 1 / 60, 0, 0); assert.ok(!r3.livre(2));
});

test('HUD: só painéis conhecidos, escala limitada e painel sempre com um pedaço na tela', () => {
  const n = normalizarHud({paineis:{rpCombatHud:{x:10.4, y:-20, s:9, lock:1}, inventado:{x:1}, card:'x'}});
  assert.deepEqual(Object.keys(n.paineis), ['rpCombatHud']);
  assert.deepEqual(n.paineis.rpCombatHud, {x:10, y:-20, s:ESCALA_HUD.max, lock:true});
  assert.deepEqual(normalizarHud(null), {paineis:{}});
  const ret = {left:100, right:400, top:700, bottom:780, width:300, height:80};
  const q = limitarDeslocamento(ret, 5000, 5000, 1600, 800);
  assert.ok(ret.left + q.x <= 1600 - 48 && ret.top + q.y <= 800 - 48);
  const w = limitarDeslocamento(ret, -5000, -5000, 1600, 800);
  assert.ok(ret.right + w.x >= 48 && ret.bottom + w.y >= 48);
  assert.deepEqual(limitarDeslocamento(ret, 30, -40, 1600, 800), {x:30, y:-40});
  for (const id of ['rpCombatHud', 'rpGAnalisador', 'alvoBox', 'card']) assert.ok(PAINEIS_HUD.some(p => p.id === id), id);
});

test('jogo montado: Atirador, Q do Mago, kite, anti-trap, itens e HUD ligados', () => {
  assert.match(pers, /\{nome:'Atirador'/);
  assert.match(pers, /\{nome:'Arqueira', funcao:'Atirador'/);
  assert.match(pers, /\{nome:'Cowboy', funcao:'Atirador'/);
  assert.match(pers, /\{nome:'Monge', funcao:'Lutador'/);
  assert.match(readFileSync(new URL('../src/lobby/lobby.js', import.meta.url), 'utf8'), /6 ESTILOS/);
  assert.match(main, /Mago:\{basico:BASE_HEROI\.Mago\.alcanceBasico, habilidades:\[8\.5,/);
  assert.match(main, /function rpKiteAuto\(vivos, alcance\)/);
  assert.match(main, /rpAntiTrap\.passo\(T, dt,/);
  assert.match(main, /rpHudAjuste\.iniciar\(\)/);
  const comVelAtq = (main.match(/\n  [a-z_0-9]+:\{[^\n]*st:\{[^}]*velAtq:/g) || []).length;
  assert.ok(comVelAtq >= 40, 'itens com velocidade de ataque: ' + comVelAtq);
  for (const classe of ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'])
    assert.ok(new RegExp(`tipo:'arma', classe:'${classe}'[^\\n]*velAtq`).test(main), 'arma com velocidade de ataque: ' + classe);
});
