// Tilesets de horror e chão de textura fina: o desenho do capim (src/cenario/chao.js), os ganchos no jogo e a
// conferência dos mapas contra os kits. Roda na cópia montada do build, depois do patch-chao.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../src/cenario/chao.js';

const ler = f => JSON.parse(readFileSync(new URL('../src/dados/' + f, import.meta.url), 'utf8'));
const META = ler('meta.json');
const mapa = id => ler(`mapa_${id}.json`);
const MASMORRAS = ['catacumba', 'andar3', 'andar4', 'andar5', 'andar6', 'andar7', 'andar8'];

test('grão do chão: mesmo desenho sempre, cores dentro da faixa e variação larga no alfa', () => {
  for (const [nome, cor] of Object.entries(C.CHAO_CORES)) {
    const a = C.gerarGraos(cor), b = C.gerarGraos(cor), n = C.CHAO_TAM * C.CHAO_TAM;
    assert.equal(a.length, n * 4, nome); assert.deepEqual(a, b, nome + ': o desenho mudou entre duas chamadas');
    const soma = [0, 0, 0]; let aMin = 255, aMax = 0;
    for (let i = 0; i < a.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        const lo = Math.min(cor.escuro[k], cor.salpico[k]) - 1, hi = Math.max(cor.claro[k], cor.salpico[k]) + 1;
        assert.ok(a[i + k] >= lo && a[i + k] <= hi, `${nome}: canal ${k} fora da faixa (${a[i + k]})`);
        soma[k] += a[i + k];
      }
      aMin = Math.min(aMin, a[i + 3]); aMax = Math.max(aMax, a[i + 3]);
    }
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(soma[k] / n - cor.base[k]) < 6, `${nome}: média longe da cor de fundo (${(soma[k] / n).toFixed(1)} × ${cor.base[k]})`);
    assert.ok(aMax - aMin > 90, nome + ': alfa sem variação');
  }
  assert.notDeepEqual(C.gerarGraos(C.CHAO_CORES.M_Grama), C.gerarGraos(C.CHAO_CORES.M_Terra));
});

test('grão do chão: a variação larga emenda nas bordas (a textura repete sem costura)', () => {
  const t = C.CHAO_TAM, a = C.gerarGraos(C.CHAO_CORES.M_Grama);
  let borda = 0, dentro = 0;
  for (let i = 0; i < t; i++) {
    borda += Math.abs(a[(i * t) * 4 + 3] - a[(i * t + t - 1) * 4 + 3]) + Math.abs(a[i * 4 + 3] - a[((t - 1) * t + i) * 4 + 3]);
    dentro += Math.abs(a[(i * t + 100) * 4 + 3] - a[(i * t + 101) * 4 + 3]) + Math.abs(a[(100 * t + i) * 4 + 3] - a[(101 * t + i) * 4 + 3]);
  }
  assert.ok(borda / (2 * t) < 6, 'degrau na borda: ' + (borda / (2 * t)).toFixed(2));
  assert.ok(borda < dentro * 3 + 2 * t, 'a borda varia muito mais que o miolo');
});

test('materiais do chão: Lambert com textura repetida, recuo de profundidade e coordenadas pelo mundo', () => {
  class Tex { constructor(d, w, h, f) { Object.assign(this, {data:d, w, h, format:f}); } }
  class Mat { constructor(o) { Object.assign(this, o); } }
  const T = {DataTexture:Tex, MeshLambertMaterial:Mat, RGBAFormat:1, SRGBColorSpace:'srgb', RepeatWrapping:2, LinearFilter:3, LinearMipmapLinearFilter:4};
  const m = C.materiaisDoChao(T, 16);
  assert.deepEqual(Object.keys(m).sort(), ['M_Grama', 'M_Terra']);
  for (const [nome, mat] of Object.entries(m)) {
    assert.equal(mat.name, nome); assert.equal(mat.polygonOffset, true);
    assert.equal(mat.map.w, C.CHAO_TAM); assert.equal(mat.map.wrapS, 2); assert.equal(mat.map.wrapT, 2);
    assert.equal(mat.map.colorSpace, 'srgb'); assert.equal(mat.map.generateMipmaps, true); assert.equal(mat.map.anisotropy, 4);
    const sh = {vertexShader:'void main() {\n#include <begin_vertex>\n#include <project_vertex>\n}', fragmentShader:'void main() {\n#include <map_fragment>\n}'};
    mat.onBeforeCompile(sh);
    assert.match(sh.vertexShader, /#include <project_vertex>[\s\S]*instanceMatrix \* rpNoMundo[\s\S]*vMapUv = rpNoMundo\.xz \* 0\.195313;/);
    assert.ok(!sh.fragmentShader.includes('#include <map_fragment>')); assert.match(sh.fragmentShader, /texture2D\( map, vMapUv \)/);
    assert.equal(mat.customProgramCacheKey(), 'rp-chao');
  }
  // a terra fica na frente do capim (mancha de terra em cima do gramado), e as peças comuns na frente dos dois
  assert.ok(m.M_Grama.polygonOffsetFactor > m.M_Terra.polygonOffsetFactor && m.M_Terra.polygonOffsetFactor > 0);
});

test('jogo: os materiais do chão entram na tabela de materiais dos kits', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /import \{ materiaisDoChao as rpMateriaisDoChao \} from '\.\/cenario\/chao\.js';/);
  assert.match(s, /Object\.assign\(MATS, rpMateriaisDoChao\(THREE, renderer\.capabilities\.getMaxAnisotropy\(\)\)\);/);
  assert.ok(s.indexOf('Object.assign(MATS, rpMateriaisDoChao') > s.indexOf('const MATS = {'));
});

test('kit do cemitério: o chão vem nos materiais M_Grama e M_Terra, e cada tile de capim é leve', () => {
  const b = readFileSync(new URL('../src/modelos/CemiterioKit.glb', import.meta.url));
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const nomes = j.materials.map(m => m.name);
  for (const m of ['M_Grama', 'M_Terra']) assert.ok(nomes.includes(m), 'material ausente no GLB: ' + m);
  const tris = nome => {
    let n = 0; const mats = new Set();
    const andar = i => { const no = j.nodes[i]; if (no.mesh !== undefined) for (const p of j.meshes[no.mesh].primitives) { n += j.accessors[p.indices].count / 3; mats.add(nomes[p.material]); } (no.children || []).forEach(andar); };
    andar(j.nodes.findIndex(no => no.name === nome)); return {n, mats};
  };
  for (let v = 1; v <= 5; v++) {
    const t = tris('SM_Env_Ground_Grass_0' + v);
    assert.ok(t.mats.has('M_Grama'), `Grass_0${v} sem o material do capim`); assert.ok(t.n <= 160, `Grass_0${v} pesado: ${t.n} triângulos`);
  }
  assert.ok(tris('SM_Env_Ground_Dirt_01').mats.has('M_Terra'));
  assert.ok(tris('SM_Env_Path_Straight_01').mats.has('M_Grama'));
});

test('mapas: toda peça usada existe no kit do mapa', () => {
  const kits = {cemiterio:['CemiterioKit'], cidade:['GuildaKit'], floresta:['FlorestaKit', 'CemiterioKit', 'CidadeKit'], estepes:['FlorestaKit', 'CidadeKit']};
  for (const f of readdirSync(new URL('../src/dados/', import.meta.url)).filter(f => /^mapa_.*\.json$/.test(f))) {
    const id = f.slice(5, -5), d = ler(f), pecas = {};
    // o ComumKit (portais) vale para todos os mapas
    for (const k of [...(kits[id] || (/^floresta\d+$/.test(id) ? kits.estepes : ['CatacumbaKit', 'CemiterioKit'])), 'ComumKit']) { assert.ok(META[k], 'kit sem meta: ' + k); Object.assign(pecas, META[k].pieces); }
    for (const e of [...d.tiles, ...d.itens, ...(d.covas || [])]) assert.ok(pecas[e.p], `${id}: peça ausente no kit: ${e.p}`);
  }
});

test('masmorras: trono de ossos na sala do chefe, peças de horror espalhadas e nada em cima de toca, portal ou chegada', () => {
  for (const id of MASMORRAS) {
    const d = mapa(id), meus = d.itens.filter(e => e.h);
    assert.equal(d.itens.filter(e => e.p === 'SM_Prop_Cat_Bone_Throne_01').length, 1, id + ': trono');
    assert.ok(meus.length >= 12, `${id}: poucas peças de horror (${meus.length})`);
    assert.ok(d.itens.some(e => /Wall_(Blood|Eyes)_01|Wall_Shackles/.test(e.p)), id + ': paredes');
    const g = d.grade;
    for (const e of meus.filter(e => /^SM_Prop_/.test(e.p))) {
      const i = Math.floor((e.x - g.x0) / g.cel), j = Math.floor((e.z - g.z0) / g.cel);
      assert.equal(g.s[j * g.nx + i], '0', `${id}: ${e.p} fora do piso em ${e.x},${e.z}`);
      for (const t of d.tocas) assert.ok(Math.hypot(t.x - e.x, t.z - e.z) > 1.2, `${id}: ${e.p} em cima de uma toca`);
      for (const p of d.portais) assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > 2, `${id}: ${e.p} em cima de um portal`);
      assert.ok(Math.hypot(d.inicio[0] - e.x, d.inicio[1] - e.z) > 2, `${id}: ${e.p} na chegada`);
    }
    // toda colisão que o enfeite acrescentou está na lista de colisão do mapa
    const chave = c => JSON.stringify(c), circ = new Set(d.colisao.circulos.map(chave));
    for (const c of d.decor.circulos) assert.ok(circ.has(chave(c)), id + ': colisão do enfeite fora do mapa');
  }
});

test('cemitério: capela em ruínas com a porta livre, e o caminho de chegada sem enfeite em cima', () => {
  const d = mapa('cemiterio'), capela = d.itens.filter(e => e.p === 'SM_Bld_Chapel_Ruin_01');
  assert.equal(capela.length, 1);
  const [c] = capela, arvores = d.itens.filter(e => /Tree_/.test(e.p) && Math.abs(e.x - c.x) < 3 && e.z > c.z + .5 && e.z < c.z + 6);
  assert.equal(arvores.length, 0, 'árvore na frente da porta da capela');
  for (const p of ['SM_Prop_Hearse_01', 'SM_Env_Tree_Hanged_01', 'SM_Prop_Statue_Reaper_01', 'SM_Prop_Well_01', 'SM_Prop_Wisp_01', 'SM_Prop_Mushrooms_01'])
    assert.ok(d.itens.some(e => e.p === p), 'falta ' + p);
  const tipos = new Set(d.tiles.map(t => t.p).filter(p => p.includes('Ground_Grass')));
  assert.ok(tipos.size >= 4, 'pouca variedade de chão');
  for (const e of d.itens.filter(e => e.h)) {
    assert.ok(Math.hypot(d.inicio[0] - e.x, d.inicio[1] - e.z) > 1.5, e.p + ' na chegada');
    for (const p of d.portais) assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > 2, e.p + ' em cima de um portal');
  }
});
