import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createContext, Script} from 'node:vm';
import * as THREE from 'three';
import {RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador} from '../src/inimigos/ativacao.js';

// Executa o código de produção sem renderer, DOM, rede ou GPU. Apenas a apresentação
// do NPC é substituída: seleção, relógio, morte, fila, capacidade, grade e mapas são reais.
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
function trecho(inicio, fim) {
  const a = main.indexOf(inicio), b = main.indexOf(fim, a + inicio.length);
  if (a < 0 || b < 0) throw new Error(`Bloco de produção não encontrado: ${inicio}`);
  return main.slice(a, b);
}

const inicioLaco = trecho('function atualizar(dt) {', '  for (let i = pend.length - 1;')
  .replace('function atualizar(dt)', 'function passoEncontros(dt)');
const gatilhoLaco = trecho(
  "  if (CFG.inimigos.length && ONLINE.papel !== 'convidado' && T >= proxSpawn",
  '  for (let i = esqs.length - 1; i >= 0; i--) if (esqs[i].update(dt))');
const codigo = new Script([
  trecho('const GRADE = {on:false', '// até onde dá para ir'),
  trecho('function abrirCova(c) {', '// ---- ativação de encontros'),
  trecho('function origemPercebe(origem) {', '// Tipos variados'),
  trecho('function sortearGoblin() {', '// um inimigo;'),
  trecho('function escolherToca(tipo)', '// ocupado numa habilidade'),
  trecho('function montarMapa() {', '// ---- portais:'),
  trecho('function limparEsqueletos() {', 'function copiarConvite()'),
  trecho('async function abrirMapa(id, aviso) {', '// põe o herói'),
  `globalThis.morrerReal = ({${trecho('  morrer() {', '  atacar() {')}}).morrer;`,
  `${inicioLaco}${gatilhoLaco}\n}`,
].join('\n'), {filename: 'main.js (funções reais dos encontros)'});

const noop = () => {};
const lerMapa = nome => JSON.parse(readFileSync(new URL(`../src/dados/mapa_${nome}.json`, import.meta.url), 'utf8'));
const semCenario = mapa => ({...mapa, tiles: [], itens: [], portais: []});
const mapas = Object.fromEntries(['cidade', 'cemiterio', 'floresta', 'catacumba'].map(id => [id, semCenario(lerMapa(id))]));
const vazio = (extras = {}) => ({tiles: [], itens: [], covas: [], tendas: [], tocas: [], patrulhas: [], portais: [], ...extras});
const cova = (id, x = 0, z = 0) => ({id, x, z, r: 0, p: 'CovaTeste'});
const toca = (id, x = 0, z = 0) => ({id, x, z, r: 0, tipo: 'Zumbi'});
const tenda = (id, x = 0, z = 0, sx = x, sz = z) => ({id, x, z, sx, sz, r: 0});
const remoto = (id, x, z, extras = {}) => ({id, pos: {x, z}, vivo: true, obj: {}, mapa: 'cemiterio', ...extras});

function fixture({mapa = vazio(), mapaId = 'cemiterio', papel = null, maxVivos = 12} = {}) {
  const registros = {criados: [], disposicoes: 0, limpezasAuto: 0};
  const kit = {}, clips = [];
  for (const dados of [...Object.values(mapas), mapa]) for (const c of dados.covas) {
    if (kit[c.p]) continue;
    kit[c.p] = {no: new THREE.Group(), info: {clips: {Open: {burst_s: .4}}}};
    clips.push(new THREE.AnimationClip(c.p + '_Open', 1, []));
  }
  const cfgs = Object.fromEntries(Object.keys(mapas).map(id => [id, {
    kits: [], inimigos: id === 'cidade' ? [] : [id === 'floresta' ? 'Goblin' : id === 'catacumba' ? 'Zumbi' : 'Esqueleto'],
    maxVivos,
  }]));
  const w = {
    THREE, RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador,
    SkeletonUtils: {clone: obj => obj.clone(true)}, kit, tpl: {CemiterioKit: {clips}},
    MAPA: mapa, MAPA_ID: mapaId, MAPAS: cfgs, CFG: cfgs[mapaId],
    DADOS_MAPA: Object.fromEntries(Object.entries(mapas).map(([id, dados]) => [id, async () => ({default: dados})])),
    H: {vivo: true, pos: new THREE.Vector3(0, 0, 0)}, REMOTOS: new Map(),
    ONLINE: {papel}, VIAGEM: {ativa: false}, T: 0, proxSpawn: .25, tremor: 0,
    esqs: [], renascimentos: [], covas: [], tendas: [], tocas: [], luzesMapa: [], corvos: [], portais: [], marcas: [],
    mapaG: new THREE.Group(), scene: new THREE.Group(),
    AUTO: {alvo: null}, ALVO: {}, AA: {}, ZONA: {}, COL: null, LIM: null,
    SAVE: {stats: {abatidos: {Guerreiro: 0}, tipos: {}}}, heroi: {nome: 'Guerreiro'}, abatidos: 0,
    usarKits: noop, luzDoKit: noop, criarPortal: noop, zerarLuzes: noop,
    agendar: noop, poeiraEm: noop, almas: noop, ganharXP: noop, soltarLoot: noop,
    limparRaios: noop, limparTiros: noop, limparOrdem: noop,
    limparExploracaoAuto: () => registros.limpezasAuto++,
    carregar: async () => {}, kitsDe: () => [], itensDoKit: noop, recolherSaque: noop,
    aplicarClima: noop, prepararNav: noop, fecharMira: noop,
  };
  w.Esq = class EsqSemRender {
    constructor(origem, op = {}) {
      this.tipo = op.tipo || 'Esqueleto'; this.boneco = !!op.boneco; this.patrulha = !!op.patrulha;
      this.cova = origem?.ac ? origem : null;
      this.toca = origem?.toca ? origem : null;
      this.tenda = origem && !this.cova && !this.toca ? origem : null;
      this.morto = false; this.sumir = false; this.T = {xp: 1};
      this.g = new THREE.Group(); this.g.position.set(origem?.x || 0, 0, origem?.z || 0);
      this.mat = {dispose: () => registros.disposicoes++}; this.barra = {remove: noop};
      this.anim = {tocar: noop};
      if (origem) origem.ocupante = this;
      if (this.tenda) this.tenda.livre = Math.max(this.tenda.livre || 0, w.T + 1.1);
      if (this.cova) w.abrirCova(this.cova);
      w.scene.add(this.g); registros.criados.push({origem, tempo: w.T, npc: this});
    }
  };
  const contexto = createContext(w);
  codigo.runInContext(contexto);
  w.Esq.prototype.morrer = w.morrerReal;
  w.prepararGrade(mapa.grade);
  w.montarMapa();
  const avancarAte = tempo => {
    assert.ok(tempo >= w.T, 'o relógio da simulação só avança');
    w.passoEncontros(tempo - w.T);
  };
  const vivos = () => w.esqs.filter(e => !e.morto && !e.sumir);
  const mover = (x, z) => w.H.pos.set(x, 0, z);
  return {w, registros, avancarAte, vivos, mover};
}

test('montagem real deixa as patrulhas do cemitério e das catacumbas dormentes', () => {
  for (const mapaId of ['cemiterio', 'catacumba']) {
    const mapa = mapas[mapaId];
    assert.ok(mapa.patrulhas.length > 0, 'a fixture inclui as patrulhas do mapa publicado');
    const f = fixture({mapa, mapaId});
    assert.equal(f.w.esqs.length, 0);
    assert.equal(f.registros.criados.length, 0);
    assert.ok([...f.w.covas, ...f.w.tocas].every(o => o.ocupante === null));
    assert.ok(f.w.covas.every(c => c.estado === 'fechada'));
  }
});

test('tempo e distância sozinhos não abrem covas; entrar no raio abre uma única vez', () => {
  const f = fixture({mapa: vazio({covas: [cova(1)]})});
  f.mover(RAIO_ATIVACAO + .01, 0);
  for (const tempo of [1, 60, 600, 3600]) f.avancarAte(tempo);
  assert.equal(f.w.covas[0].estado, 'fechada');
  assert.equal(f.registros.criados.length, 0);
  f.mover(RAIO_ATIVACAO, 0); f.avancarAte(3600.25);
  assert.equal(f.w.covas[0].estado, 'abrindo');
  assert.equal(f.w.covas[0].ocupante, f.vivos()[0]);
  for (const tempo of [3600.5, 3601, 7200]) f.avancarAte(tempo);
  assert.equal(f.registros.criados.length, 1);
  assert.equal(f.vivos().length, 1);
});

test('o laço real verifica os encontros a cada 0,25 s sem repetir uma origem ocupada', () => {
  const f = fixture({mapa: vazio({covas: [cova(1), cova(2, 2)]})});
  f.avancarAte(.249); assert.equal(f.vivos().length, 0);
  f.avancarAte(.25); assert.equal(f.vivos().length, 1);
  f.avancarAte(.499); assert.equal(f.vivos().length, 1);
  f.avancarAte(.5); assert.equal(f.vivos().length, 2);
  assert.equal(new Set(f.registros.criados.map(c => c.origem)).size, 2);
});

test('tenda ativa pela porta e mantém um ocupante mesmo após seu intervalo de saída', () => {
  const f = fixture({mapa: vazio({tendas: [tenda(1, 10, 0, 0, 0)]}), mapaId: 'floresta'});
  f.mover(10, 0); f.avancarAte(1);
  assert.equal(f.vivos().length, 0, 'estar no centro, longe da porta, não ativa');
  f.mover(0, 4.9); f.avancarAte(1.25);
  assert.equal(f.vivos().length, 1);
  assert.equal(f.w.tendas[0].ocupante, f.vivos()[0]);
  f.avancarAte(20);
  assert.equal(f.vivos().length, 1, 'o fim do intervalo não libera a tenda ocupada');
});

test('convidado não cria NPCs nem processa respawns, inclusive por chamadas diretas', () => {
  const f = fixture({mapa: vazio({covas: [cova(1), cova(2, 2)]}), papel: 'convidado'});
  const origem = f.w.covas[0];
  f.w.renascimentos.push({origem, tipo: 'Esqueleto', patrulha: true, em: 0});
  f.avancarAte(60);
  assert.equal(f.w.erguer(), false);
  assert.equal(f.w.erguerEm(2), false);
  f.w.processarRenascimentos();
  assert.equal(f.registros.criados.length, 0);
  assert.equal(f.w.renascimentos.length, 1);
  assert.ok(f.w.covas.every(c => c.estado === 'fechada'));
});

test('anfitrião distante ou morto permite ativação pelo parceiro vivo no mesmo mapa', () => {
  for (const vivo of [true, false]) {
    const f = fixture({mapa: vazio({covas: [cova(1)]}), papel: 'anfitriao'});
    f.mover(100, 0); f.w.H.vivo = vivo;
    f.w.REMOTOS.set('parceiro', remoto('parceiro', 2, 0));
    f.avancarAte(1);
    assert.equal(f.vivos().length, 1);
    assert.equal(f.w.origemPercebe(f.w.covas[0]).id, 'parceiro');
  }
});

test('mortos, convidados em outro mapa e modelos ainda não carregados não ativam', () => {
  const f = fixture({mapa: vazio({covas: [cova(1)]}), papel: 'anfitriao'});
  f.w.H.vivo = false;
  for (const [id, extras] of [['morto', {vivo: false}], ['viajando', {mapa: 'floresta'}], ['carregando', {obj: null}]]) {
    f.w.REMOTOS.set(id, remoto(id, 0, 0, extras));
  }
  f.avancarAte(120);
  assert.equal(f.vivos().length, 0);
  assert.equal(f.w.origemPercebe(f.w.covas[0]), null);
});

test('remoto recebido morto continua sem ativar após carregar o modelo, até um pacote vivo', async () => {
  const f = fixture({mapa: vazio({covas: [cova(1)]}), papel: 'anfitriao'});
  const {w} = f;
  f.mover(100, 0);
  let liberarModelo;
  const carregamento = new Promise(resolve => {
    liberarModelo = () => { w.tpl.Guerreiro = {clips: []}; resolve(); };
  });
  Object.assign(w, {
    document: {createElement: () => ({remove: noop})}, popEl: {appendChild: noop},
    HEROIS: ['Guerreiro'], CAMADAS: new Set(['Guerreiro']), mensagem: noop, renderGrupo: noop,
    carregar: () => carregamento,
    criar: () => { const g = new THREE.Group(); return {g, root: g}; },
    Anim: class AnimSemRender {
      tocar(clip) { this.ultimo = clip; }
      setLoco(clip) { this.loco = clip; }
      cortar() {}
      alvos() {}
    },
  });
  // Inclui também trocarRemoto real: ele precisa aplicar a morte que chegou antes do modelo.
  new Script(trecho('function heroiRemoto(m) {', 'function removerRemoto(id, avisar) {'),
    {filename: 'main.js (recepção e carregamento reais do remoto)'}).runInContext(w);
  const pacote = {i: 'parceiro', nm: 'Parceiro', n: 'Guerreiro', mp: 'cemiterio',
    x: 100, z: 0, r: 0, vi: 0, vm: 100, d: 1};
  w.heroiRemoto(pacote);
  const parceiro = w.REMOTOS.get(pacote.i);
  assert.equal(parceiro.obj, null, 'o modelo continua aguardando o carregamento controlado');
  assert.equal(parceiro.vivo, false, 'a morte é registrada antes de existir um modelo');
  f.avancarAte(1);
  assert.equal(f.vivos().length, 0);

  liberarModelo();
  await carregamento;
  assert.ok(parceiro.obj, 'o callback real instalou o modelo');
  assert.equal(parceiro.vivo, false);
  assert.equal(parceiro.obj.anim.ultimo, 'Die');
  f.avancarAte(2);
  assert.equal(f.vivos().length, 0, 'carregar a apresentação não ressuscita nem ativa a cova');
  assert.equal(w.covas[0].estado, 'fechada');

  w.heroiRemoto({...pacote, d: 0, vi: 100});
  assert.equal(parceiro.vivo, true);
  assert.equal(parceiro.obj.anim.loco, 'Idle');
  f.avancarAte(2.25);
  assert.equal(f.vivos().length, 1);
  assert.equal(w.covas[0].ocupante, f.vivos()[0]);
});

test('morte real reserva a origem por 20 s e o spawn comum não contorna a fila', () => {
  const f = fixture({mapa: vazio({covas: [cova(1)]})});
  f.avancarAte(1);
  const primeiro = f.vivos()[0], origem = primeiro.cova;
  primeiro.morrer();
  assert.equal(origem.ocupante, null);
  assert.equal(f.w.renascimentos.length, 1);
  assert.equal(f.w.renascimentos[0].em, 21);
  assert.equal(origem.livre, 7);
  f.w.fecharCova(origem);
  f.avancarAte(8);
  assert.equal(f.w.erguer(), false);
  assert.equal(f.w.erguerEm(1), false);
  assert.equal(f.w.origensDormentes().length, 0);
  f.avancarAte(20.99);
  assert.equal(f.vivos().length, 0);
  f.avancarAte(21.25);
  assert.equal(f.vivos().length, 1);
  assert.equal(f.w.renascimentos.length, 0);
  assert.notEqual(origem.ocupante, primeiro);
  assert.equal(f.registros.criados.length, 2);
});

test('respawn vencido distante aguarda a aproximação sem perder sua reserva', () => {
  const f = fixture({mapa: vazio({tocas: [toca(1)]}), mapaId: 'catacumba'});
  f.avancarAte(1); f.vivos()[0].morrer(); f.mover(100, 0);
  for (const tempo of [21, 60, 600]) f.avancarAte(tempo);
  assert.equal(f.vivos().length, 0);
  assert.equal(f.w.renascimentos.length, 1);
  assert.equal(f.w.origensDormentes()[0], f.w.tocas[0]);
  f.mover(1, 0); f.avancarAte(600.25);
  assert.equal(f.vivos().length, 1, 'pode renascer próximo sem a antiga exclusão de 6 m');
  assert.equal(f.w.renascimentos.length, 0);
  assert.equal(f.w.tocas[0].ocupante, f.vivos()[0]);
});

test('fila distante não ocupa maxVivos nem impede um encontro próximo novo', () => {
  const f = fixture({mapa: vazio({covas: [cova(1, 50), cova(2, 60), cova(3)]}), maxVivos: 2});
  for (const origem of f.w.covas.slice(0, 2)) f.w.renascimentos.push({origem, tipo: 'Esqueleto', em: 20});
  f.avancarAte(60);
  assert.equal(f.vivos().length, 1);
  assert.equal(f.vivos()[0].cova, f.w.covas[2]);
  assert.equal(f.w.renascimentos.length, 2);
  assert.equal(f.w.vagasInimigos(), 1);
});

test('maxVivos limita também vários respawns vencidos no mesmo passo', () => {
  const f = fixture({mapa: vazio({covas: [cova(1), cova(2, 1), cova(3, 2), cova(4, 3)]}), maxVivos: 2});
  assert.equal(f.w.erguerEm(1), true);
  for (const origem of f.w.covas.slice(1)) f.w.renascimentos.push({origem, tipo: 'Esqueleto', em: 0});
  f.avancarAte(1);
  assert.equal(f.vivos().length, 2);
  assert.equal(f.w.renascimentos.length, 2);
  assert.equal(f.w.erguer(), false);
  f.avancarAte(60);
  assert.equal(f.vivos().length, 2);
  const antigo = f.vivos()[0]; antigo.morrer();
  f.avancarAte(60.25);
  assert.equal(f.vivos().length, 2, 'uma morte libera só uma vaga, sem contar o cadáver');
  assert.ok(f.w.renascimentos.some(r => r.origem === antigo.cova));
});

test('a linha de visão real na grade bloqueia a toca próxima atrás da parede', () => {
  const grade = {x0: -3, z0: -2, cel: 1, nx: 7, nz: 5, s: '0001000'.repeat(5)};
  const f = fixture({mapa: vazio({tocas: [toca(1, -1.5, .5)], grade}), mapaId: 'catacumba'});
  f.mover(1.5, .5);
  assert.equal(f.w.linhaLivre(f.w.tocas[0], f.w.H.pos), false);
  f.avancarAte(120);
  assert.equal(f.vivos().length, 0);
  f.mover(-1.5, 1.5);
  assert.equal(f.w.linhaLivre(f.w.tocas[0], f.w.H.pos), true);
  f.avancarAte(120.25);
  assert.equal(f.vivos().length, 1);
});

test('limpeza real libera covas, tocas e tendas, apaga filas e permite voltar ao solo', () => {
  const f = fixture({mapa: vazio({covas: [cova(1)], tendas: [tenda(2)], tocas: [toca(3)]})});
  const origens = [...f.w.covas, ...f.w.tendas, ...f.w.tocas];
  for (const origem of origens) f.w.esqs.push(new f.w.Esq(origem));
  f.w.esqs[0].morrer();
  f.w.AUTO.alvo = f.w.esqs[1]; f.w.ALVO.fixo = f.w.esqs[2];
  f.w.ONLINE.papel = 'convidado'; f.w.limparEsqueletos();
  assert.equal(f.w.esqs.length, 0);
  assert.equal(f.w.renascimentos.length, 0);
  assert.ok(origens.every(o => o.ocupante === null && o.livre === 0));
  assert.equal(f.w.covas[0].estado, 'fechada');
  assert.equal(f.w.AUTO.alvo, null); assert.equal(f.w.ALVO.fixo, null);
  assert.equal(f.registros.disposicoes, 3);
  assert.ok(f.registros.limpezasAuto > 0);
  f.w.ONLINE.papel = null; f.avancarAte(1);
  assert.equal(f.vivos().length, 1, 'retorno ao solo funciona sem remontar o mapa');
});

test('troca real de mapa descarta as filas e ocupações antigas; viagem bloqueia criação', async () => {
  const f = fixture({mapa: vazio({covas: [cova(1), cova(2, 2)]})});
  f.avancarAte(1); f.vivos()[0].morrer(); f.avancarAte(1.25);
  const antigas = [...f.w.covas];
  assert.equal(f.w.renascimentos.length, 1);
  assert.equal(f.vivos().length, 1);
  f.w.VIAGEM.ativa = true;
  const antes = f.w.T;
  f.w.passoEncontros(60);
  assert.equal(f.w.T, antes);
  assert.equal(f.w.erguer(), false);
  await f.w.abrirMapa('floresta');
  assert.equal(f.w.MAPA_ID, 'floresta');
  assert.equal(f.w.esqs.length, 0);
  assert.equal(f.w.renascimentos.length, 0);
  assert.equal(f.w.covas.length, 0);
  assert.equal(f.w.tendas.length, mapas.floresta.tendas.length);
  assert.ok(antigas.every(o => o.ocupante === null && o.livre === 0));
  assert.ok(f.w.tendas.every(o => o.ocupante === null));
  f.w.VIAGEM.ativa = false;
  const porta = posicaoOrigem(f.w.tendas[0]); f.mover(porta.x, porta.z);
  f.avancarAte(antes + .25);
  assert.equal(f.vivos().length, 1);
  assert.ok(f.w.tendas.includes(f.vivos()[0].tenda));
  assert.equal(f.w.renascimentos.length, 0);
});
