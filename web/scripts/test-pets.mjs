// Pets do Meshy, pet visível para os outros jogadores, botão Menu da coluna da direita e montarias fora do jogo
// (patch-pets.cjs e patch-doca.cjs). Roda na cópia montada do build, depois dos dois patches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { ACOES } from '../src/ui/teclas-regras.js';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('pets do Meshy: arquivos leves no build e carregados no lugar dos do kit', () => {
  for (const f of ['pet_corvo', 'pet_fantasma', 'pet_caveira']) {
    const tam = statSync(new URL(`../src/modelos/${f}.glb`, import.meta.url)).size;
    assert.ok(tam > 5000 && tam < 150_000, `${f}.glb: ${tam} bytes`);
    assert.ok(main.includes(`'${f}'`), `${f} no jogo`);
  }
  assert.match(main, /ITKIT\['Pet_' \+ id\] = \{partes, box\}/);
  assert.match(main, /const g = rpMalhaPet\(id\); scene\.add\(g\);/);
});

test('o pet vai no estado de rede e aparece seguindo o herói dos outros', () => {
  assert.match(main, /\.\.\.\(SAVE\.pet \? \{pt:SAVE\.pet\} : \{\}\)/, 'pt no rpPoseH');
  assert.match(main, /r\.petId = typeof m\.pt === 'string' && ITENS\[m\.pt\]\?\.tipo === 'pet' \? m\.pt : null;/, 'só aceita pet de verdade');
  assert.match(main, /rpPetRemoto\(r, dt, ver\);/);
  assert.match(main, /if\(r\.petG\)scene\.remove\(r\.petG\.g\);r\.tag\.remove\(\);REMOTOS\.delete\(id\);/, 'o pet some quando o dono sai');
});

test('montarias fora do jogo; botão Menu na coluna da direita', () => {
  assert.match(main, /function montar\(on = !montado\) \{\n {2}if \(on\) return false;/);
  assert.match(main, /\$\('#montarBtn'\)\.hidden = true;/);
  assert.ok(!main.includes('MONTARIAS.map(id => cartaoColecao'), 'aba sem as montarias');
  assert.ok(!ACOES.some(a => a.id === 'montar'), 'tecla Montar fora da configuração');
  assert.ok(readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('<span>Pets</span>'));
  const hud = readFileSync(new URL('../public/hud-limpo.js', import.meta.url), 'utf8');
  assert.ok(hud.includes("'campo','rpDockMenu','bolsaBtn'"), 'Menu logo abaixo da placa do mapa');
  assert.match(main, /rpCriarMenuDoca\(\)\.montar\(\);/);
});

test('fantasma some e aparece; caveira com fogo; linha de pets no Dev menu', () => {
  assert.match(main, /function rpPetAnimar\(p\)/);
  assert.match(main, /o\.material = o\.material\.clone\(\); o\.material\.transparent = true;/, 'fantasma com material próprio');
  assert.match(main, /for \(const m of g\.userData\.mats\) m\.opacity = a;/);
  assert.match(main, /g\.userData\.brilho = br;/, 'brilho de fogo da caveira');
  assert.equal((main.match(/rpPetAnimar\(p\);/g) || []).length, 2, 'anima o seu pet e o dos outros');
  assert.match(main, /rpDevPets\(document\.querySelector\('#rpLojaTeste \.rp-staff-level'\)\);\n\}/, 'a linha entra quando o Dev menu é criado');
  assert.match(main, /if \(!b \|\| PERFIL_ATUAL === null \|\| !await rpPermitirDev\(\)\) return;/, 'só a equipe pega pet pelo Dev menu');
});
