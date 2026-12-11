import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as THREE from 'three';
import {RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador} from '../src/inimigos/ativacao.js';

// Exercise the production decisions and navigation without constructing a WebGL
// scene. Collision, A*, distance fields, origin eligibility and AUTO all come
// from main.js; only presentation and the execution of combat skills are stubs.
const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `Trecho de produção não encontrado: ${start}`);
  return source.slice(a, b);
}
const production = [
  section('function empurrarCaixa(', '// ---------------------------------------------------------------- HUD'),
  section('const NAV =', '// ---------------------------------------------------------------- indicadores no chão'),
  section('function origemPercebe(', 'function escolherOrigem('),
  section('const PERFIL_AUTO =', '// ---------------------------------------------------------------- alvo selecionado'),
  section('function limparEsqueletos()', 'function copiarConvite()'),
  section('function chegar(origem)', 'async function viajar('),
].join('\n');
const readMap = name => JSON.parse(readFileSync(new URL(`../src/dados/mapa_${name}.json`, import.meta.url), 'utf8'));
const vector = (x, z) => new THREE.Vector3(x, 0, z);
const grave = (id, x, z) => ({id, x, z, r: 0, ac: {}, estado: 'fechada', livre: 0, ocupante: null});
const emptyMap = () => ({inicio: [0, 0, 0], limites: {x: 30, z: 30}, colisao: {circulos: [], caixas: []},
  covas: [], tendas: [], tocas: [], portais: []});

function world() {
  const attacks = [], forbiddenSpawns = [];
  const forbidSpawn = name => () => { forbiddenSpawns.push(name); assert.fail(`AUTO tentou criar inimigo via ${name}`); };
  const noop = () => {};
  const ctx = vm.createContext({
    THREE, RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador,
    T: 10, MAPA_ID: 'cemiterio', MAPA: emptyMap(), VIAGEM: {ativa: false},
    CFG: {inimigos: ['Esqueleto']}, COL: {circulos: [], caixas: []}, LIM: {x: 30, z: 30},
    H: {vivo: true, pos: vector(0, 0), mira: vector(0, 4), rot: 0, alvoRot: 0, vel: 0, vida: 100, vidaMax: 100},
    heroi: {nome: 'Monge', g: {position: vector(0, 0), rotation: {y: 0}}},
    esqs: [], covas: [], tendas: [], tocas: [], renascimentos: [], drops: [], marcas: [], portais: [],
    REMOTOS: new Map(), MALDICOES: [], ALVO: {fixo: null, ultimo: null, sel: null},
    AA: {fase: 'livre'}, Mo: {preso: 0, salto: null}, Gu: {preso: 0, postura: 0}, Nj: {preso: 0, ult: null},
    ALCANCE: {Monge: {basico: 1.9}}, montado: false, petAtual: null, portalPronto: 0,
    alvoCam: vector(0, 0), vTmp: vector(0, 0), scene: {remove: noop},
    $: () => ({classList: {toggle: noop}, setAttribute: noop}),
    mensagem: noop, esconderDica: noop, montar: noop, cancelarBasico: noop, reviver: noop,
    limparRaios: noop, limparTiros: noop, limparOrdem: noop,
    fecharCova: c => { c.estado = 'fechada'; c.ocupante = null; },
    ouroAtivo: () => false, frente: r => vector(Math.sin(r), Math.cos(r)),
    difAng: (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)),
    erguer: forbidSpawn('erguer'), erguerEm: forbidSpawn('erguerEm'), Esq: forbidSpawn('Esq'),
  });
  vm.runInContext(production, ctx, {filename: 'main.js:encontros-auto'});
  // Combat effects are outside this test's scope. Keep target selection and all
  // movement in pensarAuto real, and record which opponent receives the action.
  ctx.atacarAuto = enemy => attacks.push(enemy);
  ctx.pocaoAuto = noop;
  const api = vm.runInContext('({AUTO, GRADE, NAV, pensarAuto, explorarAuto, origemPercebe, origensDormentes, prepararGrade, prepararNav, resolver, limparEsqueletos, chegar, alternarAuto})', ctx);
  function loadMap(map, name = 'cemiterio') {
    ctx.MAPA = map; ctx.MAPA_ID = name; ctx.COL = map.colisao; ctx.LIM = map.limites;
    ctx.covas.splice(0, ctx.covas.length, ...(map.covas || []).map(c => ({...grave(c.id, c.x, c.z), ...c})));
    ctx.tendas.splice(0, ctx.tendas.length, ...(map.tendas || []).map(t => ({...t, livre: 0, ocupante: null})));
    ctx.tocas.splice(0, ctx.tocas.length, ...(map.tocas || []).map(t => ({...t, toca: true, livre: 0, ocupante: null})));
    api.prepararGrade(map.grade);
    api.prepararNav();
    api.chegar('cidade');
  }
  function think(seconds = .2) {
    ctx.T += seconds;
    return api.pensarAuto()?.clone() || null;
  }
  loadMap(emptyMap());
  api.alternarAuto(true);
  return {ctx, api, loadMap, think, attacks, forbiddenSpawns};
}

function enemyAt(x, z, extra = {}) {
  return {morto: false, quase: false, estado: 'andando', g: {position: vector(x, z)},
    T: {raio: .34}, mat: {dispose() {}}, barra: {remove() {}}, ...extra};
}

for (const name of ['cemiterio', 'floresta', 'catacumba']) {
  test(`chegada real em ${name}: anda por NAV até uma origem e espera sem criar inimigos à distância`, () => {
    const w = world();
    w.loadMap(readMap(name), name);
    const start = w.ctx.H.pos.clone();
    let reached = null;
    for (let i = 0; i < 800; i++) {
      const direction = w.think(.1), exploration = w.api.AUTO.exploracao;
      if (!direction && exploration && w.api.origemPercebe(exploration.origem)) {
        reached = exploration.origem;
        break;
      }
      if (direction) {
        w.ctx.H.pos.addScaledVector(direction, .32);
        w.api.resolver(w.ctx.H.pos, .36);
      }
    }
    assert.ok(reached, `Não alcançou nenhuma origem a partir da entrada real de ${name}; posição final ${w.ctx.H.pos.toArray()}`);
    assert.ok(start.distanceTo(w.ctx.H.pos) > .1, 'A exploração deve mover o personagem, não ativar o mapa remotamente');
    const p = posicaoOrigem(reached);
    assert.ok(Math.hypot(p.x - w.ctx.H.pos.x, p.z - w.ctx.H.pos.z) <= RAIO_ATIVACAO - .75 + .01);
    for (let i = 0; i < 4; i++) assert.equal(w.think(.2), null, 'Dentro do raio, aguarda a ativação central');
    assert.equal(w.ctx.esqs.length, 0);
    assert.deepEqual(w.forbiddenSpawns, []);
    assert.equal(reached.ocupante, null);
    if (reached.ac) assert.equal(reached.estado, 'fechada');
  });
}

test('combate e saque interrompem a exploração e têm prioridade sobre o ponto dormente', () => {
  for (const priority of ['combate', 'saque']) {
    const w = world(), map = emptyMap();
    map.covas = [grave('longe', 18, 0)]; w.loadMap(map);
    assert.ok(w.think()?.x > .7);
    assert.ok(w.api.AUTO.exploracao);
    if (priority === 'combate') {
      const enemy = enemyAt(0, -3); w.ctx.esqs.push(enemy);
      const direction = w.think(.3);
      assert.equal(w.api.AUTO.alvo, enemy);
      assert.equal(w.attacks.at(-1), enemy);
      assert.ok(direction && direction.z < -.7);
    } else {
      w.ctx.drops.push({aberta: false, t0: w.ctx.T - 2, g: {position: vector(0, 3)}});
      const direction = w.think(.3);
      assert.ok(direction && direction.z > .7);
      assert.equal(w.attacks.length, 0);
    }
    assert.equal(w.api.AUTO.exploracao, null);
    assert.deepEqual(w.forbiddenSpawns, []);
  }
});

test('espera o inimigo terminar de sair da origem antes de retomar o combate', () => {
  const w = world(), map = emptyMap();
  map.covas = [grave('primeira', 10, 0), grave('segunda', -16, 0)]; w.loadMap(map);
  w.think(); const origin = w.api.AUTO.exploracao.origem;
  w.ctx.H.pos.set(6, 0, 0);
  assert.equal(w.think(), null, 'Chegou perto da origem e deve aguardar');
  const enemy = enemyAt(10, 0, {estado: 'subindo', cova: origin});
  origin.ocupante = enemy; w.ctx.esqs.push(enemy);
  for (let i = 0; i < 4; i++) {
    assert.equal(w.think(.3), null);
    assert.equal(w.api.AUTO.exploracao.origem, origin, 'Não sai andando para a segunda origem durante a abertura');
  }
  assert.equal(w.attacks.length, 0);
  enemy.estado = 'andando';
  w.think();
  assert.equal(w.attacks.at(-1), enemy);
  assert.equal(w.api.AUTO.exploracao, null);
  assert.deepEqual(w.forbiddenSpawns, []);
});

function blockedWorld() {
  const w = world(), map = emptyMap();
  map.colisao.caixas = [{x0: 4, x1: 6, z0: -30, z1: 30}];
  map.covas = [grave('inacessivel', 10, 0), grave('acessivel', -16, 0)];
  w.loadMap(map);
  return w;
}

test('rejeita a reta de fallback do A* bloqueado, usa outra origem e permite nova tentativa depois', () => {
  const w = blockedWorld();
  const direction = w.think();
  assert.ok(direction && direction.x < -.7, 'A parede separa a origem mais perto; deve ir para o lado acessível');
  assert.equal(w.api.AUTO.exploracao.origem.id, 'acessivel');
  const accessible = w.ctx.covas.find(c => c.id === 'acessivel');
  accessible.livre = w.ctx.T + 120;
  w.ctx.COL.caixas = []; w.api.prepararNav();
  assert.equal(w.think(1), null, 'Não retorna imediatamente à origem que acabou de falhar');
  const retried = w.think(30);
  assert.ok(retried && retried.x > .7, 'Com a passagem livre e após o intervalo, a origem pode ser tentada novamente');
  assert.equal(w.api.AUTO.exploracao.origem.id, 'inacessivel');
  assert.deepEqual(w.forbiddenSpawns, []);
});

test('sem avanço físico, troca o destino em vez de insistir indefinidamente', () => {
  const w = world(), map = emptyMap();
  map.covas = [grave('travada', 10, 0), grave('alternativa', -16, 0)]; w.loadMap(map);
  w.think();
  assert.equal(w.api.AUTO.exploracao.origem.id, 'travada');
  for (let i = 0; i < 10 && w.api.AUTO.exploracao?.origem.id !== 'alternativa'; i++) w.think(1);
  assert.equal(w.api.AUTO.exploracao?.origem.id, 'alternativa');
  assert.equal(w.ctx.H.pos.length(), 0, 'O teste mantém a posição bloqueada apesar das ordens de movimento');
  assert.deepEqual(w.forbiddenSpawns, []);
});

test('limpeza, chegada em outro mapa e troca de modo descartam destinos e impedimentos antigos', () => {
  const w = blockedWorld(); w.think();
  assert.ok(w.api.AUTO.exploracao);
  assert.ok(w.api.AUTO.exploracaoEvitadas.size > 0);
  w.api.limparEsqueletos();
  assert.equal(w.api.AUTO.exploracao, null);
  assert.equal(w.api.AUTO.exploracaoEvitadas.size, 0);

  w.loadMap(readMap('floresta'), 'floresta'); w.think();
  assert.ok(w.api.AUTO.exploracao);
  assert.ok(w.ctx.tendas.includes(w.api.AUTO.exploracao.origem), 'Usa origens do novo mapa');
  w.api.chegar('cidade');
  assert.equal(w.api.AUTO.exploracao, null, 'A chegada também limpa um trajeto ainda ativo');
  w.think(); assert.ok(w.api.AUTO.exploracao);
  w.api.alternarAuto(false);
  assert.equal(w.api.AUTO.exploracao, null);
  assert.equal(w.api.AUTO.exploracaoEvitadas.size, 0);
  assert.equal(w.api.AUTO.on, false);
});
