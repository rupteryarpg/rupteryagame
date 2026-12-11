import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/andares/regras.js';

const dados = nome => JSON.parse(readFileSync(new URL(`../src/dados/${nome}.json`, import.meta.url), 'utf8'));

test('oito andares em sequência, níveis subindo até 50', () => {
  assert.equal(R.ANDARES.length, 8);
  R.ANDARES.forEach((a, i) => {
    assert.equal(a.n, i + 1);
    assert.ok(a.niveis[0] <= a.niveis[1] && a.niveis[1] <= 50, a.nome);
    if (i) assert.ok(a.niveis[0] >= R.ANDARES[i - 1].niveis[0], 'os andares de baixo não são mais fracos');
    assert.ok(a.chefe?.nome && a.chefe.tipo, 'todo andar tem chefe');
  });
  assert.equal(R.ANDARES[0].mapa, 'cemiterio');
});

test('necromante só a partir do andar 3; vampiros e necromantes no 4', () => {
  assert.ok(!R.andarN(2).monstros.includes('Necromante'));
  assert.ok(R.andarN(3).monstros.includes('Necromante'));
  assert.deepEqual([...R.andarN(4).monstros].sort(), ['Necromante', 'Vampiro']);
});

test('MAPAS: a floresta sai, as catacumbas viram o andar 2 e entram os andares 3 a 8', () => {
  const M = {cidade:{}, cemiterio:{inimigos:['Esqueleto']}, floresta:{}, catacumba:{inimigos:['Zumbi', 'Carnical', 'Necromante'], nivel:25}};
  R.configurarMapas(M);
  assert.equal(M.floresta, undefined);
  assert.deepEqual(M.catacumba.inimigos, ['Zumbi', 'Carnical']);
  assert.equal(M.catacumba.nivel, R.andarN(2).niveis[0]);
  for (let n = 3; n <= 8; n++) { const m = M['andar' + n]; assert.ok(m && m.titulo === 'Andar ' + n && m.kits.includes('CatacumbaKit')); }
});

test('portão abre quando o chefe cai e fica aberto', () => {
  const s = R.completarAndares(undefined);
  assert.equal(s.liberado, 1);
  assert.equal(R.portaoAberto(s, 'catacumba'), false);
  assert.equal(R.portaoAberto(s, 'cidade'), true, 'a porta de chegada nunca tranca');
  const r = R.chefeDerrotado(s, 1);
  assert.ok(r.primeira); assert.equal(r.abriu.n, 2); assert.equal(R.portaoAberto(s, 'catacumba'), true);
  assert.equal(R.chefeDerrotado(s, 1).primeira, false);
  assert.equal(R.chefeDerrotado(s, 1).abriu, null);
  R.chefeDerrotado(s, 8); assert.equal(s.liberado, 8, 'não passa do último andar');
});

test('prata: +20% contra vampiro e nada contra os outros', () => {
  assert.equal(R.fatorPropriedades(['prata'], 'Vampiro'), 1.2);
  assert.equal(R.fatorPropriedades(['prata'], 'Zumbi'), 1);
  assert.equal(R.fatorPropriedades([], 'Vampiro'), 1);
  assert.equal(R.fatorPropriedades(['prata', 'prata'], 'Vampiro'), 1.2, 'duas peças de prata não somam');
});

test('armas de prata para todas as classes e as de prata antigas ganham a propriedade', () => {
  const I = {peacemaker:{nome:'Peacemaker de Prata', txt:'x'}, bandoleira:{nome:'Bandoleira', txt:'y'}};
  R.itensDePrata(I);
  for (const c of ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja']) {
    const it = I[R.armaPrataDe(c)]; assert.ok(it && it.classe === c && it.prop.includes('prata'), c);
  }
  assert.deepEqual(I.peacemaker.prop, ['prata']);
});

test('chefe do último andar é o mais forte', () => {
  assert.ok(R.multChefe({final:true}).vida > R.multChefe({}).vida);
});

test('mapas dos andares: chegada para a guilda, portão do chefe e monstros da tabela', () => {
  for (let n = 3; n <= 8; n++) {
    const m = dados('mapa_andar' + n), a = R.andarN(n);
    assert.equal(m.andar, n);
    assert.ok(m.portais.some(p => p.destino === 'cidade'), 'chegada volta para a guilda');
    const g = m.portais.find(p => p.chefe);
    assert.ok(g, 'tem portão'); assert.equal(g.destino, n < 8 ? 'andar' + (n + 1) : null);
    assert.ok(m.tocas.length >= 10 && m.tocas.every(t => a.monstros.includes(t.tipo)), 'tocas com os monstros do andar');
    assert.ok(m.tocas.every(t => t.nivel[0] >= a.niveis[0] && t.nivel[1] <= a.niveis[1]), 'níveis dentro do andar');
    assert.ok(Number.isFinite(m.chefe.x) && Number.isFinite(m.chefe.z));
    assert.ok(m.grade && m.grade.s.length === m.grade.nx * m.grade.nz);
  }
  const c = dados('mapa_catacumba');
  assert.ok(!c.tocas.some(t => t.tipo === 'Necromante'), 'andar 2 sem necromante');
  assert.ok(c.portais.some(p => p.chefe && p.destino === 'andar3'));
  assert.ok(c.portais.some(p => p.destino === 'cidade'));
  assert.ok(!c.itens.some(i => i.p === 'SM_Prop_Cat_Altar_01'), 'o altar deu lugar ao portão');
  const k = dados('mapa_cemiterio');
  assert.ok(k.portais.some(p => p.chefe && p.destino === 'catacumba'), 'a cripta é o portão do andar 1');
  assert.ok(k.chefe);
});

test('patch dos andares liga os ganchos', () => {
  const p = readFileSync(new URL('../patch-andares.cjs', import.meta.url), 'utf8');
  for (const g of ['rpAndares?.aoCriar(', 'rpAndares?.aoMatar(', 'rpAndares?.fatorItem(', 'rpAndares?.drenar(', 'rpAndares.portaoAberto(', 'rpConfigurarMapas(MAPAS)', 'rpItensDePrata(ITENS)', 'INIMIGOS.Vampiro'])
    assert.ok(p.includes(g), g);
});
