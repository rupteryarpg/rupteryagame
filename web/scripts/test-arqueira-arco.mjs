// Arqueira com tiro de arqueiro de verdade: clipes novos no GLB, tempos iguais aos do jogo e patch aplicado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEMPOS } from '../ferramentas/animacoes/arqueira-arco.mjs';

const META = JSON.parse(readFileSync(new URL('../src/dados/meta.json', import.meta.url), 'utf8')).Arqueira.clips;
function jsonDoGlb(buf) {   // primeiro pedaço do GLB é o JSON
  assert.equal(buf.toString('ascii', 0, 4), 'glTF');
  const n = buf.readUInt32LE(12); assert.equal(buf.toString('ascii', 16, 20), 'JSON');
  return JSON.parse(buf.toString('utf8', 20, 20 + n));
}

test('tempos das animações novas = tempos que o jogo usa (soltar, pegar na aljava, encaixar)', () => {
  for (const [nome, t] of Object.entries(TEMPOS)) {
    assert.ok(Math.abs(META[nome].seconds - t.dur) < .02, `${nome}: duração`);
    if (t.solta !== undefined) {
      assert.equal(t.solta, META[nome].release_s, `${nome}: soltar`);
      assert.equal(t.encaixa, META[nome].nock_s, `${nome}: encaixar`);
      assert.ok(t.solta < t.pega && t.pega < t.encaixa && t.encaixa < t.dur, `${nome}: ordem`);
    }
  }
});

test('GLB da Arqueira: clipes de tiro refeitos (todos os ossos de cima + corda), soquetes do arco e da corda', () => {
  const g = jsonDoGlb(readFileSync(new URL('../src/modelos/Arqueira.glb', import.meta.url)));
  const nomes = g.nodes.map(n => n.name);
  for (const n of ['Arco', 'Corda', 'Nock', 'ArrowRest', 'Spine', 'Head', 'RightHand', 'LeftHand']) assert.ok(nomes.includes(n), n);
  const anims = Object.fromEntries(g.animations.map(a => [a.name, a]));
  for (const n of ['Idle', 'Walk', 'Run', 'Hit', 'Die', 'Recuo', ...Object.keys(TEMPOS)]) assert.ok(anims[n], `clipe ${n}`);
  for (const n of Object.keys(TEMPOS)) {
    const alvo = anims[n].channels.map(c => nomes[c.target.node] + '.' + c.target.path);
    for (const o of ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'])
      assert.ok(alvo.includes(o + '.rotation'), `${n}: ${o}`);
    assert.ok(alvo.includes('Corda.translation'), `${n}: corda`);
  }
  assert.ok(readFileSync(new URL('../src/modelos/Arqueira.glb', import.meta.url)).length < 470e3, 'modelo continua leve');
});

test('patch: arco no alto entre os tiros, flecha na mão até soltar e de novo ao encaixar, tronco sem o giro do quadril', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(s, /heroi\.anim\.setMira\(mirando\); \/\/ a arqueira segura o arco no alto/);
  assert.match(s, /v = ac\.time < ev\.release_s \|\| \(ev\.nock_s !== undefined && ac\.time >= ev\.nock_s\);/);
  assert.match(s, /heroi\.anim\.update\(dt\); rpAprumarArqueira\(heroi\);/);
  assert.match(s, /r\.obj\.anim\.update\(dt\);rpAprumarArqueira\(r\.obj\);/);
  assert.match(s, /function rpAprumarArqueira\(h\) \{/);
  assert.match(s, /H\.miraAte = T \+ preparo \+ \(heroi\.nome === 'Arqueira' \? 1\.3 : \.3\);/);
  assert.match(s, /if \(o\.ultimo && t\.equals\(o\.ultimo\)\) t\.copy\(o\.base\)/, 'a correção não se acumula');
});
