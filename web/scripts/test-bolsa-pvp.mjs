// Bolsa de saque do PvP: regras puras, motor do servidor e Edge Function (com o banco imitado em memória; o SQL de
// verdade é conferido em test-bolsa-pvp-sql.mjs). Roda na cópia montada do build, depois de servidor/empacotar.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import * as R from '../src/pvp/bolsa-regras.js';
import * as M from '../servidor/motor.js';

// ---------------------------------------------------------------- regras
test('regras: itens limpos, tirar e grade de revista', () => {
  assert.deepEqual(R.limparItens({osso:3, vela:0, falso:2, anel_osso:'1', x:-4}, id => id !== 'falso'), {osso:3, anel_osso:1});
  assert.deepEqual(R.limparItens([['osso', 2], ['osso', 1], 'lixo', ['vela', 1.9]]), {osso:3, vela:1});
  assert.deepEqual(R.limparItens(null), {}); assert.ok(R.vazia({})); assert.ok(R.vazia({osso:0})); assert.ok(!R.vazia({osso:1}));
  const muitos = Object.fromEntries(Array.from({length:60}, (_, i) => ['i' + i, 1]));
  assert.equal(Object.keys(R.limparItens(muitos)).length, R.BOLSA.max);
  const it = {osso:3, vela:1}; assert.equal(R.tirar(it, 'osso', 2), 2); assert.equal(R.tirar(it, 'osso', 5), 1); assert.equal(R.tirar(it, 'osso', 1), 0); assert.deepEqual(it, {vela:1});
  assert.equal(R.totalItens({a:2, b:3}), 5);
  const rar = id => ({espada:'lendario', anel:'raro'})[id] || 'comum';
  const c = R.casas({espada:1, osso:4, anel:1, vela:2}, rar, 77);
  assert.equal(c.total, 15, 'grade mínima de 5 x 3');
  assert.deepEqual(c.itens.map(x => x.id), ['osso', 'vela', 'anel', 'espada'], 'comuns primeiro, o lendário por último');
  assert.equal(new Set(c.itens.map(x => x.casa)).size, 4); assert.ok(c.itens.every(x => x.casa >= 0 && x.casa < 15));
  assert.deepEqual(R.casas({espada:1, osso:4, anel:1, vela:2}, rar, 77).itens.map(x => x.casa), c.itens.map(x => x.casa), 'mesma bolsa, mesma arrumação');
  assert.ok(c.itens[3].pronto - c.itens[2].pronto > c.itens[1].pronto - c.itens[0].pronto, 'o raro demora mais para revelar');
  assert.equal(R.revelados(c, 0), 0); assert.equal(R.revelados(c, c.itens[1].pronto), 2); assert.equal(R.revelados(c, c.tempo), 4);
  assert.equal(R.casas(Object.fromEntries(Array.from({length:17}, (_, i) => ['i' + i, 1]))).total, 20, 'a grade cresce em linhas inteiras');
  assert.ok(R.perto({x:0, z:0}, {x:1.2, z:1.2})); assert.ok(!R.perto({x:0, z:0}, {x:2, z:2}));
  assert.equal(R.coordenada('abc'), 0); assert.equal(R.coordenada(1e9), 500); assert.equal(R.coordenada(3.14159), 3.14);
});

// ---------------------------------------------------------------- motor
const KILLER = '22222222-2222-4222-8222-222222222222', VIT = '11111111-1111-4111-8111-111111111111';
let relogio = 5_000_000;
const rodar = (E, acoes, extra = {}) => M.processar(E, {acoes, ...extra}, {agora:relogio, uid:extra.uid || VIT, slot:0, rng:() => .5});
function naPerigosa(nome = 'Ana', inst = 'SALA01') {
  let E = M.novoEstado('Mago', nome);
  const r = rodar(E, [{t:'viajar', mapa:'cemiterio', perigosa:true, inst}]); assert.equal(r.r[0].ok, true);
  relogio += 5000; return r.estado;
}

test('motor: morrer na Perigosa cria a bolsa com o saque perdido, onde o jogador caiu', () => {
  const E = naPerigosa();
  E.mochila[0] = {id:'osso', n:5}; E.mochila[1] = {id:'pocao_vida', n:2}; E.guilda.saque = {osso:3};
  const r = rodar(E, [{t:'morte', h:'Mago', pvp:{k:KILLER, tipo:'pk'}, x:12.345, z:-7.5}]);
  assert.equal(r.r[0].ok, true); assert.deepEqual(r.r[0].perdido, {osso:3});
  assert.deepEqual(r.bolsas, [{inst:'SALA01', mapa:'cemiterio', nome:'Ana', itens:{osso:3}, x:12.35, z:-7.5}]);
  assert.equal(r.relatos.length, 1); assert.deepEqual(r.relatos[0].itens, {}, 'quem matou não recebe mais o saque direto');
  assert.equal(r.estado.mochila[0].n, 2, 'o saque em risco saiu da mochila'); assert.equal(r.estado.mochila[1].n, 2, 'o que não era saque da caçada fica');
  assert.equal(M.publico(r.estado).mapaServidor, 'cidade');
});

test('motor: morte para monstro na Perigosa também deixa bolsa; na Segura e sem saque, não', () => {
  let E = naPerigosa(); E.mochila[0] = {id:'osso', n:1}; E.guilda.saque = {osso:1};
  let r = rodar(E, [{t:'morte', h:'Mago', x:1, z:2}]);
  assert.equal(r.relatos.length, 0, 'sem jogador que matou não há relato de abate'); assert.equal(r.bolsas.length, 1); assert.deepEqual(r.bolsas[0].itens, {osso:1});
  E = naPerigosa(); r = rodar(E, [{t:'morte', h:'Mago', pvp:{k:KILLER, tipo:'pk'}}]);
  assert.equal(r.bolsas.length, 0, 'morreu sem saque: nada no chão'); assert.equal(r.relatos.length, 1);
  E = M.novoEstado('Mago', 'Ana'); E = rodar(E, [{t:'viajar', mapa:'cemiterio'}]).estado; relogio += 5000;
  E.mochila[0] = {id:'osso', n:1}; E.guilda.saque = {osso:1};
  r = rodar(E, [{t:'morte', h:'Mago'}]);
  assert.equal(r.bolsas.length, 0, 'na Segura o saque só se perde'); assert.deepEqual(r.r[0].perdido, {osso:1});
});

test('motor: jogo antigo (não diz onde caiu) segue como era: o saque vai no relato para quem matou', () => {
  const E = naPerigosa(); E.mochila[0] = {id:'osso', n:2}; E.guilda.saque = {osso:2};
  const r = rodar(E, [{t:'morte', h:'Mago', pvp:{k:KILLER, tipo:'pk'}}]);
  assert.equal(r.bolsas.length, 0); assert.deepEqual(r.relatos[0].itens, {osso:2});
  assert.deepEqual(M.publico(E).recursos, {bolsas:true}, 'o servidor novo avisa que tem bolsas');
});

test('motor: com caveira a bag save cai na bolsa junto', () => {
  const E = naPerigosa(); E.pvp.caveiraAte = relogio + 1e6;
  E.mochila[0] = {id:'osso', n:2}; E.guilda.saque = {osso:2}; E.guilda.bagSave[0] = {id:'vela', n:4};
  const r = rodar(E, [{t:'morte', h:'Mago', x:0, z:0}]);
  assert.deepEqual(r.bolsas[0].itens, {osso:2, vela:4}); assert.equal(r.estado.guilda.bagSave[0], null);
});

test('motor: pegar confere a caçada e reserva lugar na mochila; o item chega pela caixa', () => {
  let E = naPerigosa('Bia'), r;
  r = rodar(E, [{t:'bolsa_pegar', b:7, id:'osso', n:2}, {t:'bolsa_pegar', b:7, id:'anel_osso', n:1}, {t:'bolsa_pegar', b:0, id:'osso', n:1}, {t:'bolsa_pegar', b:7, id:'nada', n:1}], {uid:KILLER});
  assert.deepEqual(r.r.map(x => x.ok), [true, true, false, false]);
  assert.deepEqual(r.pegar, [{b:7, inst:'SALA01', id:'osso', n:2}, {b:7, inst:'SALA01', id:'anel_osso', n:1}]);
  assert.deepEqual(r.estado.mochila.filter(Boolean).length, E.mochila.filter(Boolean).length, 'pedir não põe nada na mochila');
  // mochila quase cheia: só cabe um item que não empilha
  E = naPerigosa('Bia'); for (let i = 0; i < E.mochila.length - 1; i++) E.mochila[i] = {id:'anel_osso', n:1};
  r = rodar(E, [{t:'bolsa_pegar', b:7, id:'anel_osso', n:1}, {t:'bolsa_pegar', b:7, id:'anel_osso', n:1}], {uid:KILLER});
  assert.deepEqual(r.r.map(x => x.ok), [true, false]); assert.match(r.r[1].msg, /cheia/); assert.equal(r.pegar.length, 1);
  // fora da Perigosa (na guilda, ou na Segura) não pega
  r = rodar(M.novoEstado('Mago', 'Bia'), [{t:'bolsa_pegar', b:7, id:'osso', n:1}]); assert.equal(r.r[0].ok, false); assert.equal(r.pegar.length, 0);
  // limite por pedido
  E = naPerigosa('Bia'); r = rodar(E, Array.from({length:R.BOLSA.porPedido + 3}, () => ({t:'bolsa_pegar', b:7, id:'osso', n:1})));
  assert.equal(r.pegar.length, R.BOLSA.porPedido);
});

test('motor: recado pvp_saque põe os itens na mochila como saque em risco', () => {
  const E = naPerigosa('Bia');
  const r = rodar(E, [], {uid:KILLER, caixa:[{t:'pvp_saque', b:7, nome:'Ana', itens:{osso:2}}, {t:'pvp_saque', b:7, nome:'Ana', itens:{anel_osso:1, nada:3}}]});
  assert.deepEqual(r.eventos.map(e => [e.t, e.itens, e.dono]), [['pvp_saque', 2, 'Ana'], ['pvp_saque', 1, 'Ana']]);
  assert.deepEqual(r.eventos[0].lista, [['osso', 2]]);
  const tem = id => r.estado.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  assert.equal(tem('osso'), 2); assert.equal(tem('anel_osso'), 1);
  assert.deepEqual(r.estado.guilda.saque, {osso:2, anel_osso:1}, 'quem pegou e morrer depois deixa esses itens na própria bolsa');
  // crédito de abate sem itens (o saque agora fica na bolsa)
  const c = rodar(E, [], {uid:KILLER, caixa:[{t:'pvp_credito', tipo:'pk', contou:true, itens:{}, nome:'Ana'}]});
  assert.equal(c.eventos[0].itens, 0); assert.equal(c.estado.pvp.pk, 1);
});

test('motor: a caçada do personagem (para listar as bolsas)', () => {
  assert.equal(M.instanciaPerigosa(naPerigosa('Bia', 'XYZ')), 'XYZ');
  assert.equal(M.instanciaPerigosa(M.novoEstado('Mago', 'Bia')), null);
  assert.equal(M.instanciaPerigosa(null), null);
  assert.equal(M.BOLSA_DURA, R.BOLSA.dura);
});

// ---------------------------------------------------------------- Edge Function com o banco imitado
// index.ts só carrega com o node tirando os tipos (--experimental-strip-types, ou ligado por padrão nas versões novas)
const semTipos = !(process.execArgv.some(x => x.includes('strip-types')) || !!process.features?.typescript);
const banco = {linhas:new Map(), caixa:[], bolsas:[], seq:0, semMigracao:false, conflitoNaSegunda:false, gravacoes:0};
const usuarios = {'vit.a.b':{id:VIT, app_metadata:{}}, 'kil.a.b':{id:KILLER, app_metadata:{}}};
let handler = null;
async function prepararFuncao() {
  if (handler) return;
  globalThis.Deno = {env:{get:k => ({SUPABASE_URL:'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY:'eyJservico', SUPABASE_ANON_KEY:'eyJanon'})[k]}, serve:h => { handler = h; }};
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(url), json = (s, b) => new Response(JSON.stringify(b), {status:s}), fim = u.pathname.split('/').pop();
    if (u.pathname === '/auth/v1/user') { const t = (op.headers.Authorization || '').replace('Bearer ', ''); return usuarios[t] ? json(200, usuarios[t]) : json(401, {}); }
    const a = JSON.parse(op.body || '{}'), k = a.p_uid + ':' + a.p_slot;
    if (fim === 'rp_srv_ler') { const l = banco.linhas.get(k); return json(200, l ? {rev:l.rev, estado:l.estado, caixa:banco.caixa.filter(c => c.k === k).map(c => ({id:c.id, item:c.item}))} : null); }
    if (fim === 'rp_srv_importar') return json(200, null);
    if (fim === 'rp_srv_gravar') {
      const l = banco.linhas.get(k); banco.gravacoes++;
      if ((l ? l.rev : 0) !== a.p_rev) return json(200, {conflito:true});
      if (banco.conflitoNaSegunda && !a.p_relatos.length && a.p_caixa.length) { banco.conflitoNaSegunda = false; return json(200, {conflito:true}); }
      banco.linhas.set(k, {rev:a.p_rev + 1, estado:a.p_estado}); banco.caixa = banco.caixa.filter(c => !(c.k === k && a.p_caixa.includes(c.id)));
      return json(200, {rev:a.p_rev + 1, eventos:[]});
    }
    if (banco.semMigracao && fim.startsWith('rp_srv_bolsa')) return json(404, {message:'function not found'});
    if (fim === 'rp_srv_bolsa_criar') { const b = {id:++banco.seq, inst:a.p_inst, mapa:a.p_mapa, nome:a.p_nome, itens:{...a.p_itens}, x:a.p_x, z:a.p_z, resta:a.p_dura}; banco.bolsas.push(b); return json(200, b.id); }
    if (fim === 'rp_srv_bolsas') return json(200, banco.bolsas.filter(b => b.inst === a.p_inst && Object.keys(b.itens).length).map(b => ({...b, itens:{...b.itens}})));
    if (fim === 'rp_srv_bolsa_pegar') {
      let itens = 0;
      for (const p of a.p_pedidos) { const b = banco.bolsas.find(x => x.id === p.b && x.inst === a.p_inst); if (!b) continue; const q = R.tirar(b.itens, p.id, p.n); if (!q) continue;
        banco.caixa.push({id:++banco.seq, k, item:{t:'pvp_saque', b:b.id, nome:b.nome, itens:{[p.id]:q}}}); itens += q; }
      return json(200, {itens});
    }
    return json(404, {});
  };
  await import(pathToFileURL(new URL('../supabase/functions/rp-jogo/index.ts', import.meta.url).pathname).href);
}
const pedir = async (corpo, token) => {
  const r = await handler(new Request('https://f/rp-jogo', {method:'POST', headers:{authorization:'Bearer ' + token, 'content-type':'application/json'}, body:JSON.stringify(corpo)}));
  return {status:r.status, corpo:await r.json().catch(() => null)};
};
const linha = (uid, slot = 0) => banco.linhas.get(uid + ':' + slot);
const tem = (estado, id) => estado.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
async function doisNaPerigosa(inst) {
  await pedir({op:'carregar', slot:0, heroi:'Mago', nome:'Ana', novo:true}, 'vit.a.b');
  await pedir({op:'carregar', slot:0, heroi:'Ninja', nome:'Bia', novo:true}, 'kil.a.b');
  for (const t of ['vit.a.b', 'kil.a.b']) assert.equal((await pedir({op:'acoes', slot:0, acoes:[{t:'viajar', mapa:'cemiterio', perigosa:true, inst}]}, t)).corpo.r[0].ok, true);
  const v = linha(VIT).estado; v.mochila[0] = {id:'osso', n:3}; v.mochila[1] = {id:'anel_osso', n:1}; v.guilda.saque = {osso:3, anel_osso:1};
}

test('função: quem morre cria a bolsa; quem está na caçada lista, pega e já recebe a mochila nova', {skip:semTipos && 'node sem --experimental-strip-types'}, async () => {
  await prepararFuncao(); await doisNaPerigosa('SALA77');
  const m = await pedir({op:'acoes', slot:0, lote:'m1', acoes:[{t:'morte', h:'Mago', pvp:{k:KILLER, tipo:'pk'}, x:3, z:4}]}, 'vit.a.b');
  assert.equal(m.status, 200);
  const ev = m.corpo.ev.find(e => e.t === 'pvp_bolsa'); assert.ok(ev, 'a vítima fica sabendo da bolsa (para avisar a sala)'); assert.equal(ev.x, 3); assert.equal(ev.mapa, 'cemiterio');
  assert.equal(banco.bolsas.length, 1); assert.equal(banco.bolsas[0].inst, 'principal:SALA77'); assert.deepEqual(banco.bolsas[0].itens, {osso:3, anel_osso:1});
  assert.equal(tem(m.corpo.estado, 'osso'), 0, 'a vítima perdeu o saque');
  // repetir o mesmo lote não cria outra bolsa
  await pedir({op:'acoes', slot:0, lote:'m1', acoes:[{t:'morte', h:'Mago', pvp:{k:KILLER, tipo:'pk'}, x:3, z:4}]}, 'vit.a.b');
  assert.equal(banco.bolsas.length, 1);
  // a vítima, já na guilda, não vê bolsa nenhuma; quem está na caçada vê
  assert.deepEqual((await pedir({op:'bolsas', slot:0}, 'vit.a.b')).corpo.bolsas, []);
  const l = await pedir({op:'bolsas', slot:0}, 'kil.a.b');
  assert.equal(l.corpo.bolsas.length, 1); assert.equal(l.corpo.bolsas[0].nome, 'Ana'); const b = l.corpo.bolsas[0].id;
  const p = await pedir({op:'acoes', slot:0, lote:'p1', acoes:[{t:'bolsa_pegar', b, id:'osso', n:2}]}, 'kil.a.b');
  assert.equal(p.status, 200); assert.equal(p.corpo.r[0].ok, true);
  assert.equal(tem(p.corpo.estado, 'osso'), 2, 'a resposta já traz o item na mochila');
  assert.deepEqual(p.corpo.estado.guilda.saque, {osso:2});
  assert.deepEqual(p.corpo.ev.filter(e => e.t === 'pvp_saque').map(e => e.itens), [2]);
  assert.deepEqual(p.corpo.bolsas.map(x => x.itens), [{osso:1, anel_osso:1}], 'e o que sobrou na bolsa');
  assert.equal(banco.caixa.length, 0, 'recado aplicado e apagado'); assert.equal(tem(linha(KILLER).estado, 'osso'), 2);
});

test('função: conflito na segunda gravação deixa o item na caixa para o próximo pedido', {skip:semTipos && 'node sem --experimental-strip-types'}, async () => {
  await prepararFuncao();
  const b = banco.bolsas[0].id; banco.conflitoNaSegunda = true;
  const p = await pedir({op:'acoes', slot:0, lote:'p2', acoes:[{t:'bolsa_pegar', b, id:'anel_osso', n:1}, {t:'bolsa_pegar', b, id:'osso', n:9}]}, 'kil.a.b');
  assert.equal(p.status, 200); assert.equal(tem(p.corpo.estado, 'anel_osso'), 0, 'ainda não chegou'); assert.equal(banco.caixa.length, 2);
  assert.deepEqual(p.corpo.bolsas, [], 'a bolsa esvaziou');
  const q = await pedir({op:'acoes', slot:0, lote:'p3', acoes:[{t:'ping'}]}, 'kil.a.b');
  assert.equal(tem(q.corpo.estado, 'anel_osso'), 1); assert.equal(tem(q.corpo.estado, 'osso'), 3); assert.equal(banco.caixa.length, 0);
  assert.equal(q.corpo.ev.filter(e => e.t === 'pvp_saque').length, 2);
});

test('função: sem a migração 005 o jogo não quebra (a morte é gravada, só não há bolsa)', {skip:semTipos && 'node sem --experimental-strip-types'}, async () => {
  await prepararFuncao(); banco.bolsas.length = 0; await doisNaPerigosa('SALA88'); banco.semMigracao = true;
  const m = await pedir({op:'acoes', slot:0, lote:'m9', acoes:[{t:'morte', h:'Mago', x:0, z:0}]}, 'vit.a.b');
  assert.equal(m.status, 200); assert.equal(m.corpo.r[0].ok, true); assert.equal(tem(m.corpo.estado, 'osso'), 0); assert.equal(banco.bolsas.length, 0);
  const p = await pedir({op:'acoes', slot:0, lote:'p9', acoes:[{t:'bolsa_pegar', b:1, id:'osso', n:1}]}, 'kil.a.b');
  assert.equal(p.status, 200); assert.equal(p.corpo.bolsas, undefined);
  assert.equal((await pedir({op:'bolsas', slot:0}, 'kil.a.b')).status, 500, 'listar falha sem a migração (o jogo trata como "sem bolsas")');
  banco.semMigracao = false;
});

// ---------------------------------------------------------------- jogo
test('jogo: os ganchos da bolsa estão no main.js e o saque cai na hora da morte', () => {
  const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const x of ['rpGuilda?.morreu();rpPvP?.morreu();rpGuilda?.caiu?.();', 'cabeNaMochila:rpCabeNaMochila', 'function rpCabeNaMochila(', "srvConsultar:op => SRV ? SRV.consultar(op)", 'if (rpPvP?.eventoServidor?.(e)) return;', "x:Math.round(H.pos.x * 100) / 100"])
    assert.ok(s.includes(x), 'falta no main.js: ' + x);
  const g = readFileSync(new URL('../src/guilda/guilda.js', import.meta.url), 'utf8');
  assert.ok(g.includes('caiu() {') && g.includes('function perder() {'), 'a guilda perde o saque na hora da morte na Perigosa');
  const p = readFileSync(new URL('../src/pvp/pvp.js', import.meta.url), 'utf8');
  assert.ok(p.includes("bolsas.criarLocal({itens:perdido") && !p.includes("t:'pi', para:m.killer"), 'o saque não vai mais direto para quem matou');
});
