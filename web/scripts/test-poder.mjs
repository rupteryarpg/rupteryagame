// Testes do poder do personagem e dos materiais de armadura (src/combate/poder.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/combate/poder.js';
import { calcularAtributos } from '../src/combate/atributos.js';
import { prepararEquipamentos } from '../src/combate/equipamentos.js';

test('poder: nível sozinho e item somando', () => {
  assert.equal(P.poder(calcularAtributos('Mago', 1), 'Mago'), 30);
  assert.equal(P.poder(calcularAtributos('Mago', 20), 'Mago'), 600);
  assert.equal(P.poderItem({st:{dano:10, defesa:5}}), 60);
  assert.equal(P.poderItem({st:{}}), 0);
  const d = P.poderDetalhe(calcularAtributos('Ninja', 12, {vida:100}), 'Ninja');
  assert.deepEqual(d, {total:360 + 50, nivel:360, equipamento:50});
});

test('peças de material: 12 peças, sem classe, com níveis', () => {
  const I = P.itensDeMaterial({});
  assert.equal(Object.keys(I).length, 12);
  for (const it of Object.values(I)) { assert.ok(!it.classe); assert.ok(it.material); assert.ok(it.ic.startsWith('SM_Mat_')); }
  prepararEquipamentos(I);
  assert.ok(I.mat_prata_peito_nv50, 'ganha os níveis como as outras peças');
  assert.ok(I.mat_prata_peito_nv50.st.defesa > I.mat_prata_peito.st.defesa);
  assert.equal(I.mat_prata_peito_nv50.material, 'prata');
});

test('resistências: pesos das peças e o conjunto inteiro', () => {
  const I = P.itensDeMaterial({});
  const prata = ['cabeca', 'peito', 'pernas', 'pes'].map(t => I['mat_prata_' + t]);
  assert.deepEqual(P.resistencias(prata), {Blood:.3, Slash:-.15, Impact:-.15});
  assert.deepEqual(P.resistencias([I.mat_prata_peito]), {Blood:.12, Slash:-.06, Impact:-.06});
  assert.ok(P.temQuatro(prata, 'prata')); assert.ok(!P.temQuatro(prata.slice(1), 'prata'));
  const misto = P.resistencias([I.mat_aco_peito, I.mat_aco_pernas, I.mat_runico_cabeca, I.mat_runico_pes]);
  assert.equal(misto.Slash, Math.round((.25 * .67 - .1 * .33) * 1000) / 1000);
  assert.deepEqual(P.resistencias([{tipo:'peito', st:{}}]), {}, 'peça comum não muda nada');
});

test('dano por tipo de monstro e combinação com o andar', () => {
  const r = {Blood:.3, Slash:-.15, Impact:-.15};
  assert.equal(P.danoComMaterial(100, r, 'Vampiro'), 70);
  assert.equal(P.danoComMaterial(100, r, 'Esqueleto'), 115);
  assert.equal(P.danoComMaterial(100, r, 'Necromante'), 100);
  assert.equal(P.danoComMaterial(100, r, 'TipoDesconhecido'), 100);
  assert.equal(P.danoComMaterial(1, {Blood:.5}, 'Vampiro'), 1, 'nunca zera');
  assert.equal(P.combinacaoAndar(r, ['Vampiro', 'Vampiro']), 30);
  assert.equal(P.combinacaoAndar(r, ['Vampiro', 'Esqueleto']), 8);
  assert.equal(P.combinacaoAndar(r, []), 0);
  assert.equal(P.textoResistencias(r), 'Sangue −30% · Corte +15% · Impacto +15%');
});
