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
      .replace("import './musica.css';", '').replace(/from '\.\/(chip|trilhas|efeitos|creditos)\.js'/g, (m, f) => `from '${new URL(`../src/audio/${f}.js`, import.meta.url).href}'`)));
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
  assert.deepEqual(lerSom(mem), {vol:.5, efe:.7, mudo:false}, 'música na metade, efeitos em 70%');
  mem.v = JSON.stringify({vol:3, efe:-1, mudo:1}); assert.deepEqual(lerSom(mem), {vol:1, efe:0, mudo:true});
  mem.v = JSON.stringify({vol:.4}); assert.deepEqual(lerSom(mem), {vol:.4, efe:.7, mudo:false}, 'save antigo, sem efeitos: 70%');
  mem.v = '{quebrado'; assert.deepEqual(lerSom(mem), {vol:.5, efe:.7, mudo:false});
  assert.equal(ganho({vol:1, mudo:true}), 0); assert.ok(ganho({vol:.5, mudo:false}) > 0 && ganho({vol:.5, mudo:false}) < ganho({vol:1, mudo:false}));
});

test('patch: a música e o controle de volume estão ligados ao jogo', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /rpMusica = rpCriarMusica\(\{estado:/);
  assert.match(s, /rpMusica\.montarControle\(document\.getElementById\('modos'\)\)/);
  assert.match(s, /mapa:lobbyPersonagens\?\.visivel\(\) \? 'menu' : MAPA_ID/);
  assert.match(s, /registrarCombate\(\);\n {4}rpMusica\?\.efeito\(n, i\);/, 'som ao usar a habilidade');
  assert.match(s, /dentroDoBasico\(AA\.alvo\)\) return;\n {2}rpMusica\?\.efeito\(heroi\.nome, 'b'\);/, 'som do ataque básico, só quando o golpe sai');
  assert.equal((s.match(/rpSomRemoto\(r, ('b'|m\.k)\);/g) || []).length, 2, 'som dos outros jogadores (básico e habilidade)');
});

test('sons das habilidades: todo herói tem básico e as 4 habilidades, e cada receita toca sem erro', async () => {
  const { RECEITAS, tocarEfeito } = await import('../src/audio/efeitos.js');
  const HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'];
  assert.deepEqual(Object.keys(RECEITAS).sort(), [...HEROIS].sort());
  // um contexto de áudio de mentira que só conta os nós criados
  let nos = 0;
  const param = () => ({value:0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}});
  const no = extra => { nos++; return {connect(d) { return d; }, start() {}, stop() {}, ...extra}; };
  const ctx = {currentTime:1, sampleRate:8000,
    createBuffer:(c, n) => ({getChannelData:() => new Float32Array(n)}),
    createBufferSource:() => no({buffer:null, loop:false}), createBiquadFilter:() => no({type:'', Q:param(), frequency:param()}),
    createGain:() => no({gain:param()}), createOscillator:() => no({type:'', frequency:param(), detune:param()})};
  for (const h of HEROIS) for (const q of ['b', 0, 1, 2, 3]) {
    const antes = nos;
    assert.equal(tocarEfeito(ctx, {}, h, q, 1), true, `${h} ${q}`);
    assert.ok(nos - antes >= 2 && nos - antes < 400, `${h} ${q}: ${nos - antes} nós`);
  }
  assert.equal(tocarEfeito(ctx, {}, 'Mago', 9), false, 'habilidade que não existe');
  assert.equal(tocarEfeito(ctx, {}, 'Mago', 0, 0), false, 'longe demais (volume 0): não toca');
});

// ---- sons gravados (src/audio/sons/efeitos.mp3 + banco.gerado.js) e créditos
test('banco de sons: cortes dentro do arquivo, sem sobreposição, MP3 leve', async () => {
  const { BANCO } = await import('../src/audio/sons/banco.gerado.js');
  const cortes = Object.entries(BANCO.sons).sort((a, b) => a[1][0] - b[1][0]);
  assert.ok(cortes.length >= 40, `${cortes.length} sons`);
  let fim = 0;
  for (const [n, [ini, dur]] of cortes) {
    assert.ok(dur > .1 && dur < 3.2, `${n}: ${dur}s`);
    assert.ok(ini >= fim + .1, `${n} encosta no anterior`);   // sobra silêncio entre um e outro
    fim = ini + dur;
  }
  assert.ok(fim <= BANCO.duracao, 'o último som cabe no arquivo');
  assert.ok(BANCO.marca > .09 && BANCO.marca < .2, 'marca do primeiro som (tiro) logo no começo');
  const mp3 = readFileSync(new URL('../src/audio/sons/efeitos.mp3', import.meta.url));
  assert.ok(mp3.length > 100e3 && mp3.length < 450e3, `efeitos.mp3 com ${Math.round(mp3.length / 1024)} KB`);
  assert.ok((mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0) || mp3.subarray(0, 3).toString() === 'ID3', 'cabeçalho de MP3');
});

test('receitas gravadas: todo herói tem básico e 4 habilidades, e só usa sons que existem no banco', async () => {
  const { RECEITAS, IMPACTOS } = await import('../src/audio/efeitos.js');
  const { BANCO } = await import('../src/audio/sons/banco.gerado.js');
  const usados = new Set();
  const ver = (rot, lista) => {
    assert.ok(Array.isArray(lista) && lista.length, rot);
    for (const [som, em, vol, tom] of lista) {
      for (const n of [].concat(som)) { assert.ok(BANCO.sons[n], `${rot}: som '${n}' não existe`); usados.add(n); }
      assert.ok(em >= 0 && em < 4, `${rot}: atraso ${em}`);
      assert.ok(vol > 0 && vol <= 1.2, `${rot}: volume ${vol}`);
      assert.ok(tom >= .5 && tom <= 2, `${rot}: tom ${tom}`);
    }
  };
  for (const [h, r] of Object.entries(RECEITAS)) {
    for (const q of ['b', 0, 1, 2, 3]) ver(`${h} ${q}`, r[q]);
    for (const [k, l] of Object.entries(r)) ver(`${h} ${k}`, l);
  }
  for (const t of ['bolaFogo', 'meteoro', 'dinamite']) ver('impacto ' + t, IMPACTOS[t]);
  const { NPC, NPC_PADRAO } = await import('../src/audio/efeitos.js');
  for (const [t, def] of Object.entries(NPC)) for (const [k, l] of Object.entries(def)) if (k !== 'chance') ver(`${t} ${k}`, l);
  for (const [k, l] of Object.entries(NPC_PADRAO)) ver('padrão ' + k, l);
  const sobra = Object.keys(BANCO.sons).filter(n => !usados.has(n));
  assert.deepEqual(sobra, [], 'nenhum som no arquivo sem uso (peso à toa)');
  // os tiros do revólver são gravação de verdade, nos dois jeitos de atirar
  assert.ok(RECEITAS.Cowboy.b[0][0].includes('tiro38a') && RECEITAS.Cowboy[0][0][0].includes('tiro38b'));
  assert.equal(RECEITAS.Cowboy['3r'].filter(p => [].concat(p[0]).includes('tiro38a')).length, 6, 'Olho morto de longe: 6 tiros');
});

function ctxFalso() {
  const log = {fontes:[], ganhos:[]};
  const param = () => ({value:0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}});
  const no = extra => ({connect(d) { return d; }, disconnect() {}, start() {}, stop() {}, ...extra});
  const ctx = {currentTime:2, sampleRate:8000, log,
    createBuffer:(c, n) => ({getChannelData:() => new Float32Array(n)}),
    createBufferSource() { const f = no({buffer:null, loop:false, playbackRate:param(), start(...a) { f.inicio = a; }}); log.fontes.push(f); return f; },
    createBiquadFilter:() => no({type:'', Q:param(), frequency:param()}),
    createGain() { const g = no({gain:param()}); log.ganhos.push(g); return g; }, createOscillator:() => no({type:'', frequency:param(), detune:param()})};
  return ctx;
}

test('com o arquivo carregado, cada golpe toca o trecho certo do MP3, no instante certo, e há limite de vozes', async () => {
  const { tocarEfeito, tocarImpacto, _definirBanco, MAX_VOZES, vozesAtivas, RECEITAS } = await import('../src/audio/efeitos.js');
  const { BANCO } = await import('../src/audio/sons/banco.gerado.js');
  _definirBanco({buf:{tipo:'banco'}, desvio:.01});
  const ctx = ctxFalso();
  assert.equal(tocarEfeito(ctx, {}, 'Guerreiro', 1, 1), true);
  const passos = RECEITAS.Guerreiro[1];
  assert.equal(ctx.log.fontes.length, passos.length, 'um trecho por passo');
  ctx.log.fontes.forEach((f, i) => {
    const [quando, ini, dur] = f.inicio, [som, em] = passos[i], corte = BANCO.sons[som];
    assert.equal(f.buffer.tipo, 'banco');
    assert.ok(Math.abs(quando - (2.005 + em)) < 1e-9, 'escudo e grito no tempo da animação');
    assert.ok(Math.abs(ini - (corte[0] + .01)) < 1e-9 && dur === corte[1], `trecho de '${som}' (com o desvio do decodificador)`);
    assert.ok(f.playbackRate.value > .9 && f.playbackRate.value < 1.1, 'tom varia só um pouco');
  });
  assert.equal(tocarImpacto(ctx, {}, 'dinamite', .5), true);
  assert.equal(tocarImpacto(ctx, {}, 'nada', 1), false);
  assert.equal(tocarEfeito(ctx, {}, 'Cowboy', 3, 1, true), true);
  const tiros = ctx.log.fontes.slice(-RECEITAS.Cowboy['3r'].length);
  assert.equal(tiros.length, 7, 'de longe: engatilha e 6 tiros');
  // muitos golpes juntos: para no limite e volta quando os sons acabam
  for (let k = 0; k < 40; k++) tocarEfeito(ctx, {}, 'Monge', 1, 1);
  assert.equal(vozesAtivas(), MAX_VOZES);
  ctx.log.fontes.forEach(f => f.onended?.());
  assert.equal(vozesAtivas(), 0);
  _definirBanco(null);
});

test('carregar o arquivo: promessa ou callback do navegador; se falhar, ficam os sons sintetizados', async () => {
  const m = await import('../src/audio/efeitos.js');
  const { BANCO } = await import('../src/audio/sons/banco.gerado.js');
  m._definirBanco(null);
  const sr = 8000, d = new Float32Array(sr * 2); d[Math.round((BANCO.marca + .03) * sr)] = .5;   // o MP3 chegou 30 ms atrasado
  const buf = {sampleRate:sr, getChannelData:() => d};
  assert.ok(Math.abs(m.medirDesvio(buf) - .03) < 1 / sr + 1e-9);
  // fetch falhou: continua sem banco e os golpes usam a síntese
  const ctx = ctxFalso();
  assert.equal(await m.carregarSons(ctx, 'x.mp3', async () => ({ok:false, status:404})), false);
  assert.equal(m.sonsProntos(), false);
  assert.equal(m.tocarEfeito(ctx, {}, 'Mago', 1, 1), true, 'síntese enquanto isso');
  assert.equal(ctx.log.fontes.every(f => f.buffer?.tipo !== 'banco'), true);
  // Safari antigo: só callback
  const buscar = async () => ({ok:true, arrayBuffer:async () => new ArrayBuffer(8)});
  ctx.decodeAudioData = (dados, ok) => { setTimeout(() => ok(buf), 1); };
  assert.equal(await m.carregarSons(ctx, 'x.mp3', buscar), true);
  assert.equal(m.sonsProntos(), true);
  m._definirBanco(null);
  // navegador atual: promessa
  ctx.decodeAudioData = () => Promise.resolve(buf);
  assert.equal(await m.carregarSons(ctx, 'x.mp3', buscar), true);
  m._definirBanco(null);
});

test('patch: explosões soam onde caem, cada tiro do Olho morto, e a suprema dos outros na versão de longe', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /function explodir\(p, forte, meteoro, soVisual = false\) \{\n {2}rpSomEm\(p, meteoro \? 'meteoro' : 'bolaFogo'\);/);
  assert.match(s, /rpSomEm\(p, 'dinamite'\);\n {6}FX\.explosao\(p, \{r:1\.1, terra:true,/);
  assert.match(s, /rpMusica\?\.efeito\('Cowboy', 'olho'\); tracer\(o, fim\); flash\(o\);(rpTiroVisual\(o,fim,true\);)? ?alvo\.dano\(160, true\);/, 'cada tiro do Olho morto');
  assert.match(s, /rpMusica\?\.efeito\(r\.heroi, qual, v, true\)/);
  assert.match(s, /function rpSomEm\(p, tipo\) \{[^}]*rpMusica\?\.impacto\(tipo, v\)/);
});

test('créditos: cada fonte com autor, licença e link; o crédito obrigatório (CC BY 4.0) está completo', async () => {
  const { CREDITOS_SONS, htmlCreditos } = await import('../src/audio/creditos.js');
  assert.ok(CREDITOS_SONS.length >= 8);
  for (const c of CREDITOS_SONS) {
    for (const k of ['obra', 'autor', 'licenca', 'licencaUrl', 'url', 'uso']) assert.ok(c[k], `${c.obra}: falta ${k}`);
    assert.match(c.url, /^https:\/\//); assert.match(c.licenca, /^(CC0|CC BY 4\.0)$/);
  }
  const oculus = CREDITOS_SONS.find(c => c.licenca === 'CC BY 4.0');
  assert.match(oculus.nota, /"Oculus Audio Pack 01" by Oculus VR, LLC \(https:\/\/developers\.meta\.com\/vr\/downloads\/package\/oculus-audio-pack-1\/\), licensed under CC BY 4\.0/);
  const h = htmlCreditos();
  assert.match(h, /<h2 id="rpCredTitulo">Créditos<\/h2>/);
  assert.equal((h.match(/<li>/g) || []).length, CREDITOS_SONS.length);
  assert.doesNotMatch(h, /<script/i);
  assert.match(h, /Smith &amp; Wesson 642/, 'texto escapado');
});

test('monstros: todo tipo do jogo tem golpe (e os que gritam, grito); garras para zumbi e carniçal, espada para esqueleto', async () => {
  const { NPC, NPC_PADRAO } = await import('../src/audio/efeitos.js');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const bloco = main.slice(main.indexOf('const INIMIGOS = {'), main.indexOf('\n};', main.indexOf('const INIMIGOS = {')));
  const tipos = new Set([...bloco.matchAll(/^ {2}([A-Z]\w+): +\{nome:/gm)].map(m => m[1]));
  for (const m of main.matchAll(/^INIMIGOS\.([A-Z]\w+) = \{nome:/gm)) tipos.add(m[1]);
  assert.ok(tipos.size >= 7, [...tipos].join());
  for (const t of tipos) assert.ok(NPC[t]?.golpe, `${t} sem som de golpe`);
  const tem = (t, n) => NPC[t].golpe.some(p => [].concat(p[0]).includes(n));
  assert.ok(tem('Zumbi', 'garra1') && tem('Carnical', 'garra2'), 'garras');
  assert.ok(tem('Esqueleto', 'espada1'), 'espada do esqueleto');
  assert.ok(NPC.Zumbi.grito[0][0] === 'gemido' && NPC.Necromante.maldicao, 'zumbi geme; necromante sussurra na maldição');
  for (const k of ['esp_dash', 'esp_leap', 'esp_stun', 'esp_bleed', 'esp_infection', 'esp_summon']) assert.ok(NPC_PADRAO[k], k);
});

test('som de monstro: só com o arquivo carregado, grito por sorte, sem repetir no mesmo instante, cota própria e chefe mais grave', async () => {
  const m = await import('../src/audio/efeitos.js');
  const ctx = ctxFalso();
  m._definirBanco(null);
  assert.equal(m.tocarNpc(ctx, {}, 'Zumbi', 'golpe', 1), false, 'sem o arquivo: monstro mudo');
  m._definirBanco({buf:{tipo:'banco'}, desvio:0});
  assert.equal(m.tocarNpc(ctx, {}, 'Zumbi', 'grito', 1, false, () => .9), false, 'sorte ruim: não grita');
  assert.equal(m.tocarNpc(ctx, {}, 'Zumbi', 'grito', 1, false, () => .1), true, 'sorte boa: geme');
  assert.equal(m.tocarNpc(ctx, {}, 'Esqueleto', 'grito', 1, false, () => 0), false, 'esqueleto não grita');
  assert.equal(m.tocarNpc(ctx, {}, 'Esqueleto', 'golpe', 1), true);
  assert.equal(m.tocarNpc(ctx, {}, 'Esqueleto', 'golpe', 1), false, 'dois esqueletos no mesmo instante: um som só');
  ctx.currentTime += .1;
  assert.equal(m.tocarNpc(ctx, {}, 'Esqueleto', 'golpe', 1), true);
  assert.equal(m.tocarNpc(ctx, {}, 'TipoNovo', 'golpe', 1), true, 'tipo sem som próprio: soco genérico');
  assert.equal(m.tocarNpc(ctx, {}, 'Orc', 'esp_stun', 1), true, 'especial: atordoar');
  const antes = ctx.log.fontes.length;
  ctx.currentTime += .1; m.tocarNpc(ctx, {}, 'Troll', 'golpe', .5, true);
  const f = ctx.log.fontes[antes];
  assert.ok(f.playbackRate.value < .75 * .92, 'chefe troll mais grave');
  assert.ok(ctx.log.ganhos.at(-1).gain.value > .95 * .5 * 1.2, 'chefe mais forte');
  // horda: cota de vozes dos monstros não toca a do herói
  for (let k = 0; k < 30; k++) { ctx.currentTime += .1; m.tocarNpc(ctx, {}, 'Carnical', 'golpe', 1); }
  assert.equal(m.vozesNpcAtivas(), m.MAX_VOZES_NPC);
  assert.equal(m.vozesAtivas(), 0);
  assert.equal(m.tocarEfeito(ctx, {}, 'Mago', 1, 1), true, 'o herói ainda toca com a horda batendo');
  m._definirBanco(null);
});

test('patch: monstros soam no golpe, às vezes gritam, maldição e especiais', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /golpes:I\.golpes, i:0, feito:false\}; rpSomNpc\(this, 'grito'\);/);
  assert.match(s, /a\.i\+\+; if \(a\.i === a\.golpes\.length\) a\.feito = true; rpSomNpc\(this, 'golpe'\);/);
  assert.match(s, /c\.feito = true; rpSomNpc\(this, 'maldicao'\);/);
  assert.match(s, /if\(u<1\)return true;\n rpSomNpc\(e,'esp_'\+a\.tipo\);/);
  assert.match(s, /function rpSomNpc\(e, acao\) \{[^}]*rpMusica\.npc\(e\.tipo, acao, v, !!e\.chefe\)/);
});
