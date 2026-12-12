import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dados = nome => JSON.parse(ler(`src/dados/${nome}.json`));
const NOVOS = ['Esqueleto', 'Carnical', 'Necromante', 'Vampiro'];

test('monstros do Meshy: textura dentro do GLB, animações, retrato e peso para celular', () => {
  const meta = dados('meta'), pal = dados('paletas'), ret = dados('retratos'), tam = dados('tamanhos');
  for (const n of NOVOS) {
    assert.ok(!pal[n], `${n} não usa mais paleta`);
    for (const c of ['Rise', 'Idle', 'Walk', 'Attack', 'Hit', 'Die']) assert.ok(meta[n].clips[c], `${n} tem a animação ${c}`);
    assert.ok(ret.idx['Retrato_' + n] != null, `${n} tem retrato na folha dos retratos`);
    assert.ok(tam[n] > 100_000 && tam[n] < 260_000, `${n}.glb com ${tam[n]} bytes`);
    assert.ok(meta[n].tris <= 10_000, `${n} com ${meta[n].tris} triângulos`);
  }
  assert.equal(ret.cols * ret.rows, Object.keys(ret.idx).length, 'folha dos retratos sem casa vazia');
  assert.ok(meta.Esqueleto.clips.Rise.rise_out_m > 0, 'a caveira ainda sai da cova');
  assert.ok(meta.Necromante.clips.Attack.release_s > 0 && meta.Necromante.clips.Cast.cast_s > 0);
});

test('Vampiro hemomante: animações de mãos vazias com o instante do disparo e da Sangria', () => {
  const c = dados('meta').Vampiro.clips;
  assert.ok(c.Attack.release_s > .2 && c.Attack.release_s < c.Attack.seconds, 'a lança sai no meio do gesto');
  assert.ok(c.Cast.cast_s > .3 && c.Cast.cast_s < c.Cast.seconds);
  assert.ok(!c.Run, 'o Vampiro anda, não corre');
});

test('patch dos monstros: sangue sem brilho, cura do vampiro, Sangria e saque igual ao do servidor', () => {
  const p = ler('patch-monstros.cjs');
  for (const g of ["sangue:true", "distancia:true", "ret:'Retrato_Vampiro'", 'matRaioSangue', 'MeshBasicMaterial', 'rpSangue.jorrar(',
    "tipo:'bleed'", "nome:'Sangria'", "Vampiro:['Magic'", 'I.maldicao && d <= I.maldicao.alcance', "al < 0", "'ic-heroi'"])
    assert.ok(p.includes(g), 'falta no patch: ' + g);
  assert.ok(!/matRaioSangue = brilho\(/.test(p), 'a lança de sangue não usa material com brilho');
  // a lança que acerta passa o vampiro como atacante, para o rpAndares.drenar devolver vida a ele
  assert.ok(p.includes('r.sangue ? (esqs.find(q => q.id === r.dono && !q.morto) || null) : null'));
  // o servidor sorteia o saque do Vampiro como corpo a corpo (uma vez); a tela sem conta tem de fazer igual
  assert.ok(/DISTANCIA = new Set\(\['Necromante'(, 'GoblinXama'(, 'GoblinArqueiro')?)?\]\)/.test(ler('servidor/motor.js')), 'servidor: só os de longe sem sangue (Necromante, Xamã Goblin e Goblin Arqueiro) sorteiam duas vezes');
  assert.ok(p.includes('(this.T.distancia && !this.T.sangue) ? 2 : 1'));
  assert.ok(ler('build-lobby-aura.sh').includes('node patch-monstros.cjs'));
});
