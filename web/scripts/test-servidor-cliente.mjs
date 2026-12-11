// Camada de pedidos (src/servidor/cliente.js) com um servidor falso e com o motor de verdade em memória.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarCliente } from '../src/servidor/cliente.js';
import * as M from '../servidor/motor.js';

const rapido = {janela:5, esperar:() => Promise.resolve()};
const espera = ms => new Promise(ok => setTimeout(ok, ms));

test('junta as ações num lote e devolve a resposta de cada uma', async () => {
  const chamadas = [];
  const c = criarCliente({...rapido, slot:1, amb:'teste', invocar:async b => { chamadas.push(b); return {ok:true, estado:{ouro:b.acoes.length}, r:b.acoes.map(a => ({ok:true, eco:a.t}))}; }});
  const [a, b] = await Promise.all([c.pedir({t:'x'}), c.pedir({t:'y'})]);
  assert.equal(chamadas.length, 1); assert.equal(chamadas[0].slot, 1); assert.equal(chamadas[0].amb, 'teste'); assert.equal(chamadas[0].op, 'acoes');
  assert.ok(chamadas[0].lote); assert.equal(a.eco, 'x'); assert.equal(b.eco, 'y');
});

test('ações com a mesma chave viram uma só', async () => {
  const chamadas = [];
  const c = criarCliente({...rapido, invocar:async b => { chamadas.push(b); return {ok:true, estado:{}, r:b.acoes.map(a => ({ok:true, v:a.v}))}; }});
  const [a, b] = await Promise.all([c.pedir({t:'organizar', v:1}, {chave:'org'}), c.pedir({t:'organizar', v:2}, {chave:'org'})]);
  assert.equal(chamadas[0].acoes.length, 1); assert.equal(chamadas[0].acoes[0].v, 2); assert.equal(a.v, 2); assert.equal(b.v, 2);
});

test('queda de rede: repete o MESMO lote até responder', async () => {
  const lotes = []; let falhas = 2;
  const c = criarCliente({...rapido, invocar:async b => { lotes.push(b.lote); if (falhas-- > 0) throw new Error('rede'); return {ok:true, estado:{}, r:[{ok:true}]}; }});
  const r = await c.pedir({t:'abate'});
  assert.equal(r.ok, true); assert.equal(lotes.length, 3); assert.equal(new Set(lotes).size, 1);
});

test('login inválido para o cliente e responde erro', async () => {
  let n = 0, erroFatal = null;
  const c = criarCliente({...rapido, aoErro:(e, fatal) => { if (fatal) erroFatal = e; }, invocar:async () => { n++; throw Object.assign(new Error('Entre na sua conta.'), {status:401}); }});
  const r = await c.pedir({t:'abate'});
  assert.equal(r.ok, false); assert.equal(n, 1); assert.ok(erroFatal); assert.equal(c.parado, true);
  assert.equal((await c.pedir({t:'ping'})).ok, false);
});

test('estado do servidor só entra quando nenhuma ação otimista está esperando', async () => {
  const aplicados = []; let libera;
  const portao = new Promise(ok => libera = ok);
  let n = 0;
  const c = criarCliente({...rapido, aoEstado:e => aplicados.push(e.n), invocar:async b => { n++; if (n === 1) await portao; return {ok:true, estado:{n}, r:b.acoes.map(() => ({ok:true}))}; }});
  const p1 = c.pedir({t:'abate'});
  await espera(15);
  const p2 = c.pedir({t:'vender'}, {otimista:true});   // chega enquanto o primeiro lote está no ar
  libera(); await p1;
  assert.deepEqual(aplicados, [], 'com a venda na fila, o estado do abate não sobrescreve a tela');
  await p2; assert.deepEqual(aplicados, [2]);
});

test('ping só quando ocioso; carregar espera a fila', async () => {
  const ops = []; let relogio = 100000;
  const c = criarCliente({...rapido, agora:() => relogio, invocar:async b => { ops.push(b.op + ':' + (b.acoes?.map(a => a.t).join() || '')); return {ok:true, estado:{}, r:(b.acoes || []).map(() => ({ok:true}))}; }});
  c.ociosoPing(); await espera(15); assert.deepEqual(ops, ['acoes:ping']);
  relogio = 101000; c.ociosoPing(); await espera(15); assert.equal(ops.length, 1, 'acabou de falar com o servidor');
  void c.pedir({t:'abate'}); await c.carregar({heroi:'Mago'});
  assert.deepEqual(ops.slice(1), ['acoes:abate', 'carregar:']);
});

// ---- de ponta a ponta com o motor do servidor no lugar da Edge Function
function servidorMemoria() {
  let estado = null, rev = 0, relogio = 5_000_000;
  return {
    passar: ms => { relogio += ms; },
    async invocar(b) {
      if (b.op === 'carregar') { if (!estado || b.novo) estado = M.novoEstado(b.heroi, b.nome); }
      const res = M.processar(estado, {acoes:b.op === 'acoes' ? b.acoes : [], lote:b.lote}, {agora:relogio, uid:'u', slot:b.slot, rng:() => .01});
      estado = res.estado; rev++;
      return {ok:true, rev, estado:M.publico(estado), r:res.r, ev:res.eventos};
    },
  };
}
test('ponta a ponta: viajar, abater, pegar o saque e vender com o servidor decidindo', async () => {
  const srv = servidorMemoria(); let tela = null;
  const c = criarCliente({...rapido, slot:0, invocar:srv.invocar, aoEstado:e => { tela = e; }});
  const ini = await c.carregar({heroi:'Mago', nome:'Ana', novo:true});
  assert.equal(ini.estado.ouro, 0); assert.equal(ini.estado.nome, 'Ana');
  assert.equal((await c.pedir({t:'viajar', mapa:'cemiterio'})).ok, true);
  srv.passar(3000);
  const k = await c.pedir({t:'abate', h:'Mago', tipo:'Esqueleto', nv:1});
  assert.equal(k.ok, true); assert.ok(k.drops.length > 0);
  const p = await c.pedir({t:'pegar', d:k.drops[0][0]});
  assert.equal(p.ok, true);
  await espera(10);
  assert.equal(tela.mochila.find(Boolean).id, k.drops[0][1]); assert.equal(tela.ouro, k.ouro);
  const v = await c.pedir({t:'vender', id:k.drops[0][1], n:1}, {otimista:true});
  assert.equal(v.ok, true); await espera(10); assert.equal(tela.ouro, k.ouro + v.ouro);
  const falso = await c.pedir({t:'vender', id:'cajado_fogo_verdadeiro', n:1}, {otimista:true});
  assert.equal(falso.ok, false, 'vender o que não tem é recusado pelo servidor');
  assert.equal(c.estado().ouro, tela.ouro);
});
