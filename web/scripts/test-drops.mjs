// Sprite do item sobre a bolsa de saque (patch-drops.cjs + src/drops.webp). Roda na cópia montada do build, depois do patch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const main = ler('../src/main.js'), lucro = ler('../src/itens/lucro.js');
const folha = JSON.parse(ler('../src/dados/drops.json'));

test('a folha de drops tem um sprite para cada item que pode cair', () => {
  const ics = new Set([...`${main}\n${lucro}`.matchAll(/ic:'(SM_(?:Item|Set|Mat)_[A-Za-z0-9_]+)'/g)].map(m => m[1]));
  for (const m of lucro.matchAll(/M\('[^']+', '[a-z]+', '(SM_[A-Za-z0-9_]+)'/g)) ics.add(m[1]);
  assert.ok(ics.size > 150, `${ics.size} ícones achados`);
  const faltam = [...ics].filter(ic => folha.idx[ic] == null);
  assert.deepEqual(faltam, [], 'itens sem sprite de drop');
  assert.ok(Object.values(folha.idx).every(i => i < folha.cols * folha.rows));
});

test('folha leve', () => {
  const tam = statSync(new URL('../src/drops.webp', import.meta.url)).size;
  assert.ok(tam > 50_000 && tam < 600_000, `drops.webp: ${tam} bytes`);
  assert.ok(folha.cell <= 96, 'célula pequena');
});

test('o item da vez flutua sobre a bolsa; a bolsa continua', () => {
  assert.match(main, /import rpUrlDrops from '\.\/drops\.webp';/);
  assert.match(main, /m = malhaBolsa\(false\)/, 'a bolsa de saque continua');
  assert.match(main, /const ic = rpIconeDrop\(id\); if \(ic\) g\.add\(ic\);/);
  assert.match(main, /resto:\[\], po, ic\}\);/);
  assert.match(main, /if \(d\.ic\) rpPassoIconeDrop\(d, u\);\n    if \(d\.aberta\)/);
  assert.match(main, /MAT_KIT\.add\(rpDropMat\);/, 'material compartilhado não é descartado');
});
