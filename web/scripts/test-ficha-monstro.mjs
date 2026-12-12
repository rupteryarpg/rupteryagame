import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ic = await import('../src/ui/icones-tipos.js');
const { ELEMENTOS } = await import('../src/combate/elementos-arma.js');

test('todo elemento e tipo de dano tem nome em português e ícone próprio', () => {
  for (const t of [...ELEMENTOS, 'Sangue', 'Physical', 'Magic']) {
    if (t !== 'Sangue') assert.notEqual(ic.nomeTipo(t), t, t + ' sem nome em português');
    assert.match(ic.iconeTipo(t), /^<svg class="rp-ico-tipo"/);
    assert.doesNotMatch(ic.iconeTipo(t), /<circle cx="12" cy="12" r="5" fill="currentColor"\/><\/svg>$/, t + ' caiu no ícone genérico');
  }
  assert.equal(ic.nomeTipo('Holy'), 'Luz sagrada');
  assert.equal(ic.nomeTipo('Necro'), 'Trevas');
  assert.equal(ic.nomeTipo('Slash'), 'Corte');
});

test('a ficha do alvo não mostra mais os nomes em inglês nem "Resistente"', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /from '\.\/ui\/icones-tipos\.js'/);
  assert.doesNotMatch(main, /chip\.textContent=tipo\+' · '/);
  assert.doesNotMatch(main, /' · Resist\. mágica '/);
  assert.match(main, /rot\.textContent=sign>0\?'Fraco':'Resiste'/);
});
