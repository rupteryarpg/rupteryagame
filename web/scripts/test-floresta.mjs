// Floresta em áreas (src/floresta/tabela.js, regras em src/andares/regras.js, mapas mapa_floresta1..6.json e
// patch-floresta-areas.cjs). Roda na cópia montada do build, depois do patch-floresta-areas e do servidor/gerar-dados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import FLORESTA from '../src/floresta/tabela.js';
import * as R from '../src/andares/regras.js';
import * as G from '../src/guilda/regras.js';
import * as L from '../src/itens/lucro.js';
import { FAIXAS_MAPAS, FAIXAS_INIMIGOS, nivelDeInimigo, calcularInimigo } from '../src/combate/progressao.js';
import { ESPECIAIS } from '../src/combate/balanceamento.js';
import { FAMILIA, AFINIDADE_MONSTROS } from '../src/combate/tipos-dano.js';
import { RAIO_SEGURO } from '../src/guilda/regras.js';
import { ataqueDe } from '../src/combate/poder.js';

const AREAS = FLORESTA.areas;
const mapa = id => JSON.parse(readFileSync(new URL(`../src/dados/mapa_${id}.json`, import.meta.url), 'utf8'));
const NOVOS = ['GoblinXama', 'Orc', 'OrcMarreta', 'Troll', 'GoblinArqueiro', 'FeralLeopardo', 'FeralGorila', 'Chitara'];

test('tabela: 6 áreas em sequência, níveis subindo de 10 a 50, cada uma com chefe', () => {
  assert.equal(AREAS.length, 6);
  assert.deepEqual(AREAS.map(a => a.mapa), ['floresta1', 'floresta2', 'floresta3', 'floresta4', 'floresta5', 'floresta6']);
  assert.equal(AREAS[0].niveis[0], 10); assert.equal(AREAS.at(-1).niveis[1], 50);
  for (let i = 1; i < AREAS.length; i++) assert.equal(AREAS[i].niveis[0], AREAS[i - 1].niveis[1] + 1, 'faixas encostadas');
  assert.deepEqual(AREAS[0].monstros, ['Goblin', 'GoblinFacas', 'GoblinArqueiro'], 'a entrada é a estepe dos goblins');
  assert.equal(AREAS[3].chefe.tipo, 'Chitara', 'a chefe da Selva Funda é a Chitara');
  assert.ok(AREAS.at(-1).chefe.final);
  for (const a of AREAS) {
    assert.deepEqual([...FAIXAS_MAPAS[a.mapa]], a.niveis, 'faixa do mapa ' + a.mapa);
    for (const t of a.monstros) {
      assert.ok(FAIXAS_INIMIGOS[t], 'monstro sem faixa: ' + t);
      assert.doesNotThrow(() => nivelDeInimigo(FAIXAS_INIMIGOS[t], a.niveis), `${t} pode aparecer em ${a.mapa}`);
    }
    const c = a.chefe, f = FAIXAS_INIMIGOS[c.tipo];
    assert.ok(c.nivel >= f[0] && c.nivel <= f[1], 'nível do chefe dentro da faixa do monstro: ' + c.nome);
    assert.ok(c.nivel > a.niveis[1] || (c.final && c.nivel === 50), 'o chefe é mais forte que a área: ' + c.nome);
  }
});

test('monstros novos: perfil, especial, família e afinidades; orc e troll mais fortes que o goblin', () => {
  for (const t of NOVOS) {
    assert.ok(ESPECIAIS[t], 'especial de ' + t); assert.ok(FAMILIA[t], 'família de ' + t); assert.ok(AFINIDADE_MONSTROS[t], 'afinidades de ' + t);
    assert.ok(calcularInimigo(t, FAIXAS_INIMIGOS[t][0]).vida > 0);
  }
  const n = 40, vida = t => calcularInimigo(t, n).vida;
  assert.ok(vida('Troll') > vida('OrcMarreta') && vida('OrcMarreta') > vida('Orc') && vida('Orc') > vida('GoblinXama'));
  assert.ok(vida('FeralGorila') > vida('FeralLeopardo') && vida('GoblinArqueiro') < vida('Goblin') * 1.2, 'o gorila é o tanque; o arqueiro é frágil');
  assert.equal(ESPECIAIS.GoblinArqueiro.tipo, 'bleed'); assert.equal(ESPECIAIS.FeralLeopardo.tipo, 'leap'); assert.equal(ESPECIAIS.Chitara.tipo, 'bleed');
});

test('mapas: portais pelas laterais, chegada segura, pontos de monstro da área e chefe no covil', () => {
  for (const a of AREAS) {
    const m = mapa(a.mapa), L2 = m.limites, dentro = (x, z) => Math.abs(x) <= L2.x && Math.abs(z) <= L2.z;
    const p = id => m.portais.find(k => k.id === id);
    assert.equal(p('cidade')?.destino, 'cidade', 'porta de volta ao salão em ' + a.mapa);
    if (a.n > 1) assert.equal(p('volta')?.destino, `floresta${a.n - 1}`, 'volta pela lateral oeste'); else assert.ok(!p('volta'));
    if (a.n < 6) { assert.equal(p('portao')?.destino, `floresta${a.n + 1}`); assert.equal(p('portao').chefe, true, 'portão trancado até o chefe'); }
    else assert.ok(!p('portao'), 'a última área não tem saída');
    if (p('volta')) assert.ok(p('volta').x < -20, 'oeste');
    if (p('portao')) assert.ok(p('portao').x > 20, 'leste');
    assert.ok(dentro(m.inicio[0], m.inicio[1]));
    assert.equal(m.chefe.tipo, a.chefe.tipo); assert.equal(m.chefe.nivel, a.chefe.nivel); assert.ok(dentro(m.chefe.x, m.chefe.z));
    assert.ok(m.tendas.length >= 12, 'pontos de monstro suficientes em ' + a.mapa);
    for (const t of m.tendas) { assert.ok(t.bando.length >= 1 && t.bando.length <= 2, 'bando de 2 ou 3'); for (const b of t.bando) assert.ok(a.monstros.includes(b), `${b} no bando em ${a.mapa}`); }
    if (p('portao')) assert.ok(p('portao').gatilho && !m.itens.some(e => e.p === 'SM_Bld_Portal_01' && e.x > 20), 'trilha aberta para a próxima área, sem arco');
    const cidade = p('cidade');
    for (const t of m.tendas) {
      assert.ok(a.monstros.includes(t.tipo), `${t.tipo} não mora em ${a.mapa}`);
      assert.ok(t.nivel[0] >= a.niveis[0] && t.nivel[1] <= a.niveis[1], 'nível do ponto dentro da área');
      assert.doesNotThrow(() => nivelDeInimigo(FAIXAS_INIMIGOS[t.tipo], t.nivel));
      assert.ok(dentro(t.sx, t.sz), 'ponto dentro do mapa');
      assert.ok(Math.hypot(t.sx - cidade.x, t.sz - cidade.z) > RAIO_SEGURO + 3, 'nenhum monstro nasce na chegada');
      for (const [x, z, r] of m.colisao.circulos) assert.ok(Math.hypot(t.sx - x, t.sz - z) > r * .9, `ponto ${t.id} de ${a.mapa} dentro de um obstáculo`);
    }
    for (const t of a.monstros) assert.ok(m.tendas.some(k => k.tipo === t), `${t} aparece em ${a.mapa}`);
    // mais fundo (leste e norte), mais forte
    const prof = t => t.sx * .55 - t.sz * .45, ord = [...m.tendas].sort((x, y) => prof(x) - prof(y));
    assert.ok(ord.at(-1).nivel[0] > ord[0].nivel[0], 'o fundo é mais forte que a entrada em ' + a.mapa);
  }
});

test('progresso da Floresta separado do Cemitério; o chefe abre a próxima área', () => {
  const s = R.completarAndares(null);
  assert.equal(s.liberado, 1); assert.equal(s.floresta.liberado, 1);
  assert.equal(R.portaoAberto(s, 'floresta1'), true); assert.equal(R.portaoAberto(s, 'floresta2'), false);
  const r = R.chefeDerrotadoArea(s, R.areaDoMapa('floresta1'));
  assert.equal(r.primeira, true); assert.equal(r.abriu.mapa, 'floresta2'); assert.equal(r.abriu.regiao, 'floresta');
  assert.equal(R.portaoAberto(s, 'floresta2'), true); assert.equal(R.portaoAberto(s, 'catacumba'), false, 'o Cemitério não anda junto');
  assert.equal(R.chefeDerrotadoArea(s, R.areaDoMapa('floresta1')).abriu, null);
  R.chefeDerrotadoArea(s, R.areaDoMapa('cemiterio'));
  assert.equal(s.liberado, 2); assert.equal(s.floresta.liberado, 2);
  assert.equal(R.completarAndares({liberado:3, floresta:{liberado:99}}).floresta.liberado, 6);
  assert.equal(R.andarDoMapa('floresta1'), null, 'andares continuam só do Cemitério');
  const M = R.configurarMapas({floresta:{}, catacumba:{}});
  assert.equal(M.floresta, undefined, 'a Floresta pequena antiga sai');
  for (const a of AREAS) { assert.deepEqual(M[a.mapa].kits, ['FlorestaKit', 'CemiterioKit', 'CidadeKit']); assert.deepEqual(M[a.mapa].inimigos, a.monstros); }
});

test('guilda: caçadas da Floresta no balcão, trancadas até o chefe da área anterior', () => {
  const flor = G.CACADAS.filter(c => c.regiao === 'floresta');
  assert.equal(flor.length, 6);
  assert.equal(G.cacadaLiberada(flor[0], 1, 1), true); assert.equal(G.cacadaLiberada(flor[1], 8, 1), false); assert.equal(G.cacadaLiberada(flor[1], 1, 2), true);
  const mapas = Object.fromEntries([...R.ANDARES, ...AREAS].map(a => [a.mapa, {nivel:a.niveis[0]}]));
  for (let i = 0; i < 40; i++) {
    const g = G.completarGuilda(null);
    for (const o of G.gerarOfertas(g, {nivel:50, mapas, liberado:1, liberadoFloresta:1})) assert.ok(['cemiterio', 'floresta1'].includes(o.mapa), o.mapa);
  }
  for (const t of NOVOS) assert.ok(G.NOME_MONSTRO[t], 'nome no mural: ' + t);
});

test('saque: a Floresta solta barra de prata; tinta rúnica e couro de orc esperam a forja', () => {
  for (const a of AREAS) for (const t of a.monstros) assert.ok(L.SAQUE_LUCRO[t]?.length, 'saque de ' + t);
  assert.ok(L.saqueDeLucro('Troll', {rng:() => 0}).includes('barra_prata'));
  assert.ok(L.saqueDeLucro('GoblinXama', {rng:() => 0}).includes('tinta_runica')); assert.ok(L.saqueDeLucro('Orc', {rng:() => 0}).includes('couro_orc'));
  assert.deepEqual(L.saqueDeLucro('Troll', {chefe:true, andar:0, rng:() => .999}), [], 'chefe da Floresta não leva troféu de andar');
});

test('jogo montado: mapas, monstros e modelo provisório no main.js', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const a of AREAS) assert.ok(main.includes(`${a.mapa}:() => import('./dados/mapa_${a.mapa}.json')`));
  for (const t of NOVOS) assert.ok(main.includes(`INIMIGOS.${t} = {`));
  assert.ok(main.includes('tipo || t.tipo || sortearGoblin()'));
  assert.ok(main.includes('for (const b of t.bando || [])'), 'o ponto solta o bando');
  assert.ok(main.includes('rpAreaDoMapa(id).chefe.tipo]'), 'o modelo do chefe da área é carregado');
});

test('servidor: viaja para a estepe, a área 2 abre com o chefe e o saque segue a área', async () => {
  const M = await import('../servidor/motor.js');
  let agora = 5_000_000;
  const um = (E, a) => { const r = M.processar(E, {acoes:[a]}, {agora, uid:'11111111-1111-4111-8111-111111111111', slot:0, rng:() => .01}); return [r.estado, r.r[0]]; };
  let E = M.novoEstado('Guerreiro', 'Teste'), r;
  [E, r] = um(E, {t:'viajar', mapa:'floresta2'}); assert.equal(r.ok, false, 'área 2 fechada');
  [E, r] = um(E, {t:'viajar', mapa:'floresta1'}); assert.equal(r.ok, true);
  agora += 9000;
  [E, r] = um(E, {t:'abate', h:'Guerreiro', tipo:'Orc', nv:12}); assert.equal(r.ok, false, 'orc não mora na estepe');
  [E, r] = um(E, {t:'abate', h:'Guerreiro', tipo:'Goblin', nv:12}); assert.equal(r.ok, true);
  E.nivel.Guerreiro.lv = 18; agora += 600_000; // o chefe pede herói perto do nível dele e tempo de luta possível
  [E, r] = um(E, {t:'abate', h:'Guerreiro', tipo:'GoblinBruto', nv:18, chefe:true}); assert.equal(r.ok, true, r.msg); assert.equal(r.chefe.abriu, 2);
  assert.equal(E.andares.floresta.liberado, 2); assert.equal(E.andares.liberado, 1, 'o Cemitério não abriu junto');
  [E, r] = um(E, {t:'viajar', mapa:'floresta2'}); assert.equal(r.ok, true);
});

test('os monstros da Floresta atacam com Corte ou Impacto; o arqueiro, com Perfuração', () => {
  for (const a of AREAS) for (const t of [...a.monstros, a.chefe.tipo]) assert.ok((t === 'GoblinArqueiro' ? ['Pierce'] : ['Slash', 'Impact']).includes(ataqueDe(t)), 'ataque de ' + t);
});
