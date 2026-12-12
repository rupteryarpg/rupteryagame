// Esqueleto comum sem habilidade e os efeitos novos do Vampiro e do Necromante.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ESPECIAIS, podeEspecial } from '../src/combate/balanceamento.js';
import { criarTrevas } from '../src/vfx/trevas.js';

const pronto = tipo => ({tipo, estado:'andando', rpProxEspecial:0});
test('o Esqueleto comum só tem ataque básico; o Rei Esqueleto mantém o Golpe esmagador', () => {
  assert.equal(podeEspecial(pronto('Esqueleto'), 5, 2), false);
  assert.equal(podeEspecial({...pronto('Esqueleto'), chefe:true}, 5, 2), true);
  for (const tipo of Object.keys(ESPECIAIS).filter(t => t !== 'Esqueleto')) assert.equal(podeEspecial(pronto(tipo), 5, 1), true, tipo);
});

test('efeitos do Vampiro e do Necromante nascem, animam e saem da cena', () => {
  const cena = new THREE.Scene(), chamadas = {};
  const FX = new Proxy({}, {get:(_, nome) => (...a) => { chamadas[nome] = (chamadas[nome] || 0) + 1; }});
  const tr = criarTrevas(THREE, cena, FX), p = new THREE.Vector3(3, 0, 4), de = new THREE.Vector3(0, 0, 0);
  const lanca = tr.lanca(), orbe = tr.orbe();
  assert.ok(lanca.children.length >= 3 && orbe.children.length === 3);
  tr.voo({m:lanca, p:new THREE.Vector3(), v:new THREE.Vector3(0, 0, 9), sangue:true}, .016, false);
  tr.voo({m:orbe, p:new THREE.Vector3(), v:new THREE.Vector3(0, 0, 9), sangue:false}, .016, false);
  tr.disparo(p, new THREE.Vector3(0, 0, 1), true); tr.disparo(p, new THREE.Vector3(0, 0, 1), false);
  tr.estouro(p, de, true); tr.estouro(p, de, false);
  const aviso = tr.sigilo(p, 1.6, .9, de); tr.espinhos(p, 1.6);
  tr.ritual(de, 1.6, 2); tr.fimRitual(de); tr.surgir(p, de); tr.maldicaoAviso(p, 2.6, .75); tr.maldicaoAtiva(p, 2.6, 7); tr.auraInvocado(p, 1);
  assert.ok(cena.children.length >= 5, 'malhas na cena: ' + cena.children.length);
  tr.cancelar(aviso);
  for (let k = 0; k < 600; k++) tr.atualizar(1 / 60);     // 10 s
  assert.equal(cena.children.length, 0, 'tudo saiu da cena');
  assert.ok(chamadas.emitir > 100 && chamadas.coluna >= 3 && chamadas.circulo >= 3);
  tr.sigilo(p, 1.6, .9, de); tr.limpar(); assert.equal(cena.children.length, 0);
});

test('jogo montado usa os efeitos novos', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const trecho of ['rpTrevas.lanca()', 'rpTrevas.orbe()', 'rpTrevas.voo(r, dt * lento, semTela)', 'rpTrevas.sigilo(centro,a.raio,a.aviso,pos)', 'rpTrevas.espinhos(p,a.raio)',
    'rpTrevas.ritual(pos,a.aviso,a.raio)', 'rpTrevas.surgir(p.clone(),origem.clone())', 'rpTrevas.maldicaoAtiva(p, m.r, m.fim - T)', 'rpTrevas.atualizar(dt * lento)'])
    assert.ok(main.includes(trecho), trecho);
});
