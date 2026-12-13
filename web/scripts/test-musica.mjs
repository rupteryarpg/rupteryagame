// Música 8 bits (src/audio/chip.js, trilhas.js, musica.js): leitura das vozes, as trilhas bem formadas (todo
// compasso com 16 passos, todas as vozes do mesmo tamanho, notas numa faixa audível), a escolha da trilha por
// ambiente e o volume guardado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { midi, freq, lerVoz, compassos, prepararFaixa } from '../src/audio/chip.js';
import { TRILHAS, MAPA_TRILHA, trilhaDoMapa } from '../src/audio/trilhas.js';

test('notas e leitura das vozes', () => {
  assert.equal(midi('A4'), 69); assert.equal(midi('C4'), 60); assert.equal(midi('C#5'), 73); assert.equal(midi('Bb3'), 58); assert.equal(midi('X9'), null);
  assert.equal(Math.round(freq(69)), 440);
  const v = lerVoz('A4 - - . | C5+E5 - k .');
  assert.equal(v.total, 8);
  assert.deepEqual(v.eventos, [{i:0, notas:[69], dur:3}, {i:4, notas:[72, 76], dur:2}, {i:6, bat:'k', dur:1}]);
  assert.throws(() => lerVoz('A4 H2'), /nota inválida "H2"/);
  assert.deepEqual(compassos('a b | c d e'), [2, 3]);
});

test('trilhas bem formadas: compassos de 16 passos, vozes do mesmo tamanho, notas audíveis', () => {
  for (const [nome, def] of Object.entries(TRILHAS)) {
    assert.equal(def.nome, nome);
    let tam = null;
    for (const [voz, v] of Object.entries(def.vozes)) {
      const c = compassos(v.notas);
      assert.ok(c.every(n => n === 16), `${nome}.${voz}: compassos com ${c.map((n, i) => n === 16 ? null : `#${i + 1}=${n}`).filter(Boolean).join(', ')} passos`);
      tam ??= c.length;
      assert.equal(c.length, tam, `${nome}.${voz}: ${c.length} compassos, as outras vozes ${tam}`);
      for (const ev of lerVoz(v.notas).eventos) for (const n of ev.notas || []) assert.ok(n >= 28 && n <= 96, `${nome}.${voz}: nota ${n} fora da faixa`);
      assert.ok(v.vol > 0 && v.vol <= .5, `${nome}.${voz}: volume`);
    }
    const f = prepararFaixa(def);
    assert.equal(f.total, tam * 16);
    const segundos = f.total * f.dtPasso;
    assert.ok(segundos >= 10 && segundos <= 60, `${nome}: o loop dura ${segundos.toFixed(1)} s`);
  }
  // todo mapa do jogo tem música (lista de src/main.js e dos patches, conferida no teste headless)
  for (const m of ['cidade', 'cemiterio', 'catacumba', 'andar3', 'andar4', 'andar5', 'andar6', 'andar7', 'andar8', 'floresta1', 'floresta2', 'floresta3', 'floresta4', 'floresta5', 'floresta6'])
    assert.ok(TRILHAS[trilhaDoMapa(m)], m);
  // as melodias não se repetem entre os ambientes
  const melodias = Object.values(TRILHAS).map(d => d.vozes.melodia.notas);
  assert.equal(new Set(melodias).size, melodias.length);
});

test('cada ambiente tem a sua trilha', async () => {
  globalThis.document ??= {addEventListener() {}, hidden:false};
  globalThis.addEventListener ??= () => {};
  const { escolherTrilha, lerSom, ganho, CHEFE_FICA } = await import('../src/audio/musica.js').catch(e => {
    // o módulo importa o CSS (só o vite entende); aqui as funções puras vêm pelo texto
    if (!/css/i.test(String(e))) throw e;
    return import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../src/audio/musica.js', import.meta.url), 'utf8')
      .replace("import './musica.css';", '').replace(/from '\.\/(chip|trilhas)\.js'/g, (m, f) => `from '${new URL(`../src/audio/${f}.js`, import.meta.url).href}'`)));
  });
  assert.equal(escolherTrilha({mapa:'cidade'}), 'guilda');
  assert.equal(escolherTrilha({mapa:'menu'}), 'guilda');
  assert.equal(escolherTrilha({mapa:'cemiterio'}), 'cemiterio');
  assert.equal(escolherTrilha({mapa:'floresta'}), 'floresta');
  assert.equal(escolherTrilha({mapa:'catacumba'}), 'catacumba');
  assert.equal(escolherTrilha({mapa:'floresta1'}), 'floresta', 'Grandes Estepes: área 1');
  assert.equal(escolherTrilha({mapa:'floresta6'}), 'floresta', 'Grandes Estepes: área 6');
  assert.equal(escolherTrilha({mapa:'andar3'}), 'catacumba');
  assert.equal(escolherTrilha({mapa:'andar4'}), 'cripta', 'Cripta Carmesim');
  assert.equal(escolherTrilha({mapa:'andar8'}), 'cripta', 'Trono do Lich');
  assert.equal(escolherTrilha({mapa:'andar9'}), 'catacumba', 'andar novo');
  assert.equal(escolherTrilha({mapa:'mapa_novo'}), 'guilda', 'mapa sem trilha própria');
  assert.equal(escolherTrilha({}), null, 'sem mapa (carregando): silêncio');
  assert.equal(escolherTrilha({mapa:'cemiterio', chefe:true}), 'chefe');
  assert.equal(escolherTrilha({mapa:'cemiterio'}, 10, 10 + CHEFE_FICA), 'chefe', 'o chefe some: a música dele segura um pouco');
  assert.equal(escolherTrilha({mapa:'cemiterio'}, 20, 16), 'cemiterio');
  for (const t of Object.values(MAPA_TRILHA)) assert.ok(TRILHAS[t]);
  const mem = {v:null, getItem() { return this.v; }, setItem(k, v) { this.v = v; }};
  assert.deepEqual(lerSom(mem), {vol:.5, mudo:false}, 'começa na metade');
  mem.v = JSON.stringify({vol:3, mudo:1}); assert.deepEqual(lerSom(mem), {vol:1, mudo:true});
  mem.v = '{quebrado'; assert.deepEqual(lerSom(mem), {vol:.5, mudo:false});
  assert.equal(ganho({vol:1, mudo:true}), 0); assert.ok(ganho({vol:.5, mudo:false}) > 0 && ganho({vol:.5, mudo:false}) < ganho({vol:1, mudo:false}));
});

test('patch: a música e o controle de volume estão ligados ao jogo', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /rpMusica = rpCriarMusica\(\{estado:/);
  assert.match(s, /rpMusica\.montarControle\(document\.getElementById\('modos'\)\)/);
  assert.match(s, /mapa:lobbyPersonagens\?\.visivel\(\) \? 'menu' : MAPA_ID/);
});
