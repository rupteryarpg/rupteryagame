// Samurai (patch-samurai.cjs + servidor/samurai-dados.mjs): roda na cópia montada do build, depois dos dois.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BASE_HEROI } from '../src/combate/atributos.js';
import { MELHORIAS, descricao } from '../src/combate/melhorias.js';
import { TIPO_PRINCIPAL } from '../src/combate/tipos-dano.js';
import * as D from '../servidor/dados.gerados.js';
import * as M from '../servidor/motor.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const meta = JSON.parse(readFileSync(new URL('../src/dados/meta.json', import.meta.url), 'utf8'));

test('o modelo traz todos os clipes que o código usa', () => {
  for (const c of ['Idle', 'Walk', 'Run', 'Basic1', 'Basic2', 'Slash', 'Dash', 'Gust', 'Iai', 'Final', 'Hit', 'Die']) assert.ok(meta.Samurai.clips[c], c);
  assert.ok(meta.Samurai.clips.Dash.dash_s?.length === 2 && meta.Samurai.clips.Slash.hit_s > 0);
});

test('o samurai entra em todas as tabelas do jogo', () => {
  assert.match(main, /const HEROIS = \[[^\]]*'Samurai'\]/);
  for (const f of ['function corteTrovao', 'function passoTrovao', 'function tamborRaijin', 'function ultimoSuspiro', 'function estourarMarcas', 'function efeitosSamurai'])
    assert.ok(main.includes(f), f);
  assert.equal(BASE_HEROI.Samurai.alcanceBasico, 2.5); assert.equal(TIPO_PRINCIPAL.Samurai, 'Slash');
  assert.equal(MELHORIAS.Samurai.length, 4); assert.ok(descricao('Samurai', 1, 3).includes('terceiro passo'));
});

test('servidor: herói válido, itens e arma inicial', () => {
  assert.ok(D.HEROIS.includes('Samurai'));
  for (const id of ['katana_ronin', 'katana_tempestade_nv50', 'inicial_Samurai', 'arma_prata_samurai', 'arma_elemental_samurai_impact_nv25'])
    assert.equal(D.ITENS[id]?.classe, 'Samurai', id);
  assert.ok(D.EQUIPAVEIS.includes('katana_raiju'));
  const E = M.novoEstado('Samurai', 'Kenji');
  assert.equal(E.heroi, 'Samurai'); assert.equal(E.equip.Samurai.arma, 'inicial_Samurai');
});
