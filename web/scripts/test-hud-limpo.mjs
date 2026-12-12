// HUD limpa: entra no index.html depois do tema, guarda o lugar novo numa chave nova e põe o Automático na barra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAVE_HUD } from '../src/ui/hud-layout.js';

const raiz = new URL('..', import.meta.url);
const ler = f => readFileSync(new URL(f, raiz), 'utf8');

test('o index.html carrega a HUD limpa depois do tema', () => {
  const html = ler('index.html');
  const tema = html.indexOf('rupterya-tema.css'), css = html.indexOf('hud-limpo.css'), js = html.indexOf('hud-limpo.js');
  assert.ok(tema > 0, 'tema no index.html');
  assert.ok(css > tema && js > tema, 'hud-limpo depois do tema');
  assert.equal(html.split('hud-limpo.css').length, 2, 'uma vez só');
});

test('o lugar guardado dos painéis usa a chave nova', () => {
  assert.equal(CHAVE_HUD, 'rupterya-hud-v2');
});

test('o Automático vai para a barra de habilidades e volta no toque', () => {
  const js = ler('public/hud-limpo.js');
  assert.match(js, /\$\('autoBtn'\)/);
  assert.match(js, /rpCombatHud/);
  assert.match(js, /autoDeVolta/);
  // não recria o botão: o clique e a tecla do jogo continuam ligados nele
  assert.doesNotMatch(js, /createElement\('button'\)/);
});

test('o botão Auto mostra ligado e desligado pelo estado do próprio botão', () => {
  const css = ler('public/hud-limpo.css');
  assert.match(css, /#autoBtn:is\(\.on,\[aria-pressed=true\]\)/);
  assert.match(css, /content:"Atacando"/);
  assert.match(css, /content:"Parado"/);
});

test('a tecla do Automático aparece no botão', () => {
  assert.match(ler('src/ui/movimento.js'), /window\.rpTeclaNome = acao =>/);
});
