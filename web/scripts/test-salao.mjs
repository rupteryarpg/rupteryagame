import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import * as R from '../src/salao/regras.js';
import { criarSalao } from '../src/salao/salao.js';
import { conectar } from '../src/online/local.js';

const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const espera = ms => new Promise(ok => setTimeout(ok, ms));
globalThis.addEventListener ??= () => {};          // a rede de teste escuta o pagehide do navegador

test('salão: enche um antes de abrir outro', () => {
  const em = (...ns) => ns.map((n, i) => ({id:'j' + i, sl:n}));
  assert.equal(R.escolherSalao([]), 1, 'o primeiro jogador abre o salão 1');
  assert.equal(R.escolherSalao([{id:'a'}, {id:'b', sl:undefined}]), 1, 'quem está caçando não conta');
  assert.equal(R.escolherSalao(em(1, 1, 1)), 1);
  assert.equal(R.escolherSalao(em(...Array(R.SALAO_MAX).fill(1))), 2, 'cheio: abre o seguinte');
  assert.equal(R.escolherSalao(em(...Array(R.SALAO_MAX).fill(1), 2)), 2, 'e os próximos vão para ele');
  assert.equal(R.escolherSalao(em(...Array(R.SALAO_MAX).fill(1), ...Array(R.SALAO_MAX).fill(2))), 3);
  assert.equal(R.escolherSalao(em(...Array(R.SALAO_MAX).fill(2))), 1, 'o salão 1 esvaziou: volta a ser usado');
  assert.equal(R.escolherSalao(em(1, 1, 2, 2, 2)), 2, 'com dois abertos, o mais cheio que tem vaga');
  assert.equal(R.escolherSalao(em(1, 2)), 1, 'empate: o de menor número');
  assert.equal(R.escolherSalao(em(1, 1, 2), 3, 2), 2, 'o salão do grupo, se couber');
  assert.equal(R.escolherSalao(em(1, 2, 2, 2), 3, 2), 1, 'o do grupo está cheio: outro com vaga');
  assert.equal(R.escolherSalao(em(1, 1), 2), 2, 'total menor (teste): o terceiro abre o salão 2');
  assert.deepEqual([...R.contarSaloes(em(1, 1, 3))], [[1, 2], [3, 1]]);
});

test('rede de teste: o salão e a sala do grupo ficam abertos ao mesmo tempo, cada um com os seus eventos', async () => {
  const ev = {a:[], b:[]};
  const A = await conectar({}, {id:'a', nome:'Ana'}, (t, d) => ev.a.push([t, d]));
  const B = await conectar({}, {id:'b', nome:'Bia'}, (t, d) => ev.b.push([t, d]));
  try {
    const salaoA = await A.entrarSala(R.canalSalao(1), {id:'a'}, 'salao:'), salaoB = await B.entrarSala(R.canalSalao(1), {id:'b'}, 'salao:');
    const grupoA = await A.entrarSala('ABCD', {id:'a', anfitriao:true}), grupoB = await B.entrarSala('ABCD', {id:'b'});
    await espera(700);
    assert.deepEqual(salaoA.membros().map(m => m.id).sort(), ['a', 'b']);
    assert.deepEqual(grupoB.membros().map(m => m.id).sort(), ['a', 'b']);
    ev.a.length = ev.b.length = 0;
    salaoA.enviar({t:'h', i:'a'}); grupoA.enviar({t:'e', i:'a'});
    await espera(100);
    assert.deepEqual(ev.b.filter(e => e[0].endsWith('msg')).map(e => [e[0], e[1].t]), [['salao:msg', 'h'], ['msg', 'e']]);
    assert.equal(ev.a.filter(e => e[0].endsWith('msg')).length, 0, 'ninguém recebe a própria mensagem');
    // sair do salão não tira da sala do grupo
    await salaoB.sair(); await espera(100);
    assert.deepEqual(salaoA.membros().map(m => m.id), ['a']);
    assert.deepEqual(grupoA.membros().map(m => m.id).sort(), ['a', 'b']);
    ev.a.length = 0; grupoB.enviar({t:'d', i:'b'}); salaoB.enviar({t:'h', i:'b'}); await espera(100);
    assert.deepEqual(ev.a.filter(e => e[0].endsWith('msg')).map(e => e[0]), ['msg'], 'quem saiu do salão não fala mais nele');
    // entrar em outra sala de grupo troca só a sala de grupo
    const outra = await B.entrarSala('WXYZ', {id:'b'}); await espera(100);
    assert.deepEqual(grupoA.membros().map(m => m.id), ['a']);
    assert.deepEqual(outra.membros().map(m => m.id), ['b']);
  } finally { await A.sair(); await B.sair(); }
});

// ---- a rede de verdade (src/online/supabase.js) com um Realtime de mentira no lugar do servidor
const CANAIS = new Map();                           // nome -> Set de canais abertos (um por cliente)
const grupo = nome => { if (!CANAIS.has(nome)) CANAIS.set(nome, new Set()); return CANAIS.get(nome); };
class CanalFalso {
  constructor(nome, cfg) { this.nome = nome; this.chave = cfg?.config?.presence?.key; this.h = []; this.pres = null; this.state = 'closed'; }
  on(tipo, filtro, cb) { this.h.push({tipo, ev:filtro.event, cb}); return this; }
  subscribe(cb) { setTimeout(() => { this.state = 'joined'; grupo(this.nome).add(this); cb('SUBSCRIBED'); this.sinc(); }, 5); return this; }
  presenceState() { const o = {}; for (const c of grupo(this.nome)) if (c.pres) o[c.chave] = [c.pres]; return o; }
  emitir(tipo, ev, arg) { setTimeout(() => { if (this.state === 'joined') for (const h of this.h) if (h.tipo === tipo && h.ev === ev) h.cb(arg || {}); }, 5); }
  sinc() { for (const c of grupo(this.nome)) c.emitir('presence', 'sync'); }
  async track(meta) { this.pres = meta; this.sinc(); return 'ok'; }
  async untrack() { this.pres = null; this.sinc(); return 'ok'; }
  async send({event, payload}) { for (const c of grupo(this.nome)) if (c !== this) c.emitir('broadcast', event, {payload}); return 'ok'; }
  fechar() { this.state = 'closed'; this.pres = null; grupo(this.nome).delete(this); this.sinc(); }
}
globalThis.__RealtimeFalso = class {
  constructor() { this.canais = []; }
  async setAuth() {}
  isConnected() { return true; }
  channel(nome, cfg) { const c = new CanalFalso(nome, cfg); this.canais.push(c); return c; }
  async removeChannel(c) { c.fechar(); this.canais = this.canais.filter(x => x !== c); }
  async removeAllChannels() { for (const c of this.canais) c.fechar(); this.canais = []; }
  disconnect() {}
};
let supabaseFalso = null;
async function redeSupabase() {
  if (!supabaseFalso) {
    const arq = new URL('../src/online/.supabase-de-teste.mjs', import.meta.url);
    const fonte = ler('src/online/supabase.js');
    assert.ok(fonte.includes("import { RealtimeClient } from '@supabase/realtime-js';"));
    writeFileSync(arq, fonte.replace("import { RealtimeClient } from '@supabase/realtime-js';", 'const RealtimeClient = globalThis.__RealtimeFalso;'));
    try { supabaseFalso = await import(arq.href); } finally { unlinkSync(arq); }
  }
  return supabaseFalso.conectar;
}

test('rede de verdade (com servidor de mentira): salão, sala do grupo e pergunta no lobby pelos canais certos', async () => {
  const con = await redeSupabase(), ev = {a:[], b:[]};
  const A = await con({url:'http://teste', chave:'sb_x'}, {id:'a', nome:'Ana'}, (t, d) => ev.a.push([t, d]));
  const B = await con({url:'http://teste', chave:'sb_x'}, {id:'b', nome:'Bia'}, (t, d) => ev.b.push([t, d]));
  try {
    await espera(50);
    assert.deepEqual(ev.b.filter(e => e[0] === 'lobby').at(-1)[1].map(p => p.id).sort(), ['a', 'b'], 'os dois aparecem no lobby');
    const salaoA = await A.entrarSala(R.canalSalao(1), {id:'a'}, 'salao:'), salaoB = await B.entrarSala(R.canalSalao(1), {id:'b'}, 'salao:');
    const grupoA = await A.entrarSala('ABCD', {id:'a', anfitriao:true}), grupoB = await B.entrarSala('ABCD', {id:'b'});
    await espera(60);
    assert.deepEqual(salaoA.membros().map(m => m.id).sort(), ['a', 'b']);
    assert.deepEqual(grupoB.membros().map(m => m.id).sort(), ['a', 'b']);
    assert.ok(ev.a.some(e => e[0] === 'salao:membros') && ev.a.some(e => e[0] === 'membros'), 'a presença de cada canal chega com o nome certo');
    ev.a.length = ev.b.length = 0;
    salaoA.enviar({t:'h', i:'a'}); grupoA.enviar({t:'e', i:'a'}); A.perguntar({pvp:'q', de:'a'}); B.convidar('a', {pvp:'ci', de:'b'});
    await espera(60);
    assert.deepEqual(ev.b.filter(e => /msg$|pergunta/.test(e[0])).map(e => e[0]).sort(), ['msg', 'pergunta', 'salao:msg']);
    assert.deepEqual(ev.a.filter(e => e[0] === 'convite').map(e => e[1].pvp), ['ci'], 'a resposta volta só para quem perguntou');
    // os canais: um lobby, um do salão e um da sala, todos no mesmo espaço (o do ambiente de testes fica separado do site)
    const nomes = [...CANAIS.keys()].filter(n => CANAIS.get(n).size);
    const espaco = nomes.find(n => n.endsWith(':lobby')).slice(0, -6);
    assert.deepEqual(nomes.sort(), [espaco + ':lobby', espaco + ':sala:ABCD', espaco + ':sala:salao-1'].sort());
    await salaoB.sair(); await espera(60);
    assert.deepEqual(salaoA.membros().map(m => m.id), ['a']);
    assert.deepEqual(grupoA.membros().map(m => m.id).sort(), ['a', 'b'], 'sair do salão não tira da sala do grupo');
  } finally { await A.sair(); await B.sair(); }
});

// dois jogadores de mentira, cada um com a sua rede de teste e o seu módulo do salão
async function jogador(id, max, conectar_ = conectar) {
  const j = {id, lobby:[], remotos:new Map(), msgs:[], mapa:'cidade', quer:true, x:0, sala:[]};
  j.rede = await conectar_({url:'http://teste', chave:'sb_x'}, {id, nome:id}, (t, d) => {
    if (t === 'lobby') j.lobby = d.filter(p => p.id !== id);
    else if (t.startsWith('salao:')) j.salao.evento(t.slice(6), d);
  });
  j.salao = criarSalao({EU:{id, nome:id}, salaoMapa:'cidade', mapa:() => j.mapa, quer:() => j.quer && j.mapa === 'cidade',
    ligarRede:async () => true, rede:() => j.rede, lobby:() => j.lobby, membrosSala:() => j.sala, heroi:() => 'Mago',
    pose:() => ({t:'h', i:id, n:'Mago', mp:j.mapa, x:j.x, z:0, r:0}), marca:() => 'Mago|' + j.x,
    heroiRemoto:m => j.remotos.set(m.i, {id:m.i, x:m.x, salao:!j.sala.some(k => k.id === m.i)}),
    remotos:() => j.remotos, removerRemoto:i => j.remotos.delete(i), presentes() {}, msg:t => j.msgs.push(t),
    avisarLobby:() => j.rede.atualizarEu({sl:j.salao.numero() || undefined})});
  if (max) j.salao.definirMax(max);
  j.passos = async (ms = 900) => { const fim = Date.now() + ms; while (Date.now() < fim) { j.salao.tick(); await espera(25); } };
  return j;
}

test('salão: dois jogadores se veem; quem sai some; com o salão cheio o próximo abre outro', async () => {
  const a = await jogador('a'), b = await jogador('b'), c = await jogador('c', 2);
  try {
    await a.passos(700); await Promise.all([a.passos(900), b.passos(900)]);
    assert.equal(a.salao.numero(), 1); assert.equal(b.salao.numero(), 1, 'o segundo entra no mesmo salão');
    assert.ok(a.remotos.has('b') && b.remotos.has('a'), 'um vê o outro');
    b.x = 250; await Promise.all([a.passos(500), b.passos(500)]);
    assert.equal(a.remotos.get('b').x, 250, 'a posição chega');
    assert.equal(a.salao.estado().jogadores, 2);
    // o terceiro acha o salão 1 cheio (total 2 neste teste) e abre o 2: não vê os outros
    await Promise.all([a.passos(900), b.passos(900), c.passos(900)]);
    assert.equal(c.salao.numero(), 2); assert.equal(c.remotos.size, 0); assert.ok(!a.remotos.has('c'));
    // b vai caçar: sai do salão e some da tela de a na hora
    b.mapa = 'cemiterio'; b.salao.vaiViajar('cemiterio');
    await Promise.all([a.passos(400), b.passos(400)]);
    assert.equal(b.salao.numero(), 0); assert.equal(b.remotos.size, 0, 'quem saiu não leva ninguém junto');
    assert.ok(!a.remotos.has('b'), 'e some da tela de quem ficou');
    // volta para o salão: entra de novo no 1 (o 2 tem menos gente)
    b.mapa = 'cidade'; await Promise.all([a.passos(1200), b.passos(1200), c.passos(1200)]);
    assert.equal(b.salao.numero(), 1); assert.ok(a.remotos.has('b'));
  } finally { for (const j of [a, b, c]) { j.salao.sair(); await j.rede.sair(); } }
});

test('salão pela rede de verdade (servidor de mentira): cheio, o próximo confere a lotação no canal e abre outro', async () => {
  const con = await redeSupabase();
  const a = await jogador('a', 2, con), b = await jogador('b', 2, con), c = await jogador('c', 2, con);
  try {
    await Promise.all([a.passos(1500), b.passos(1500)]);
    assert.equal(a.salao.numero(), 1); assert.equal(b.salao.numero(), 1);
    assert.ok(a.remotos.has('b') && b.remotos.has('a'), 'um vê o outro');
    // aqui a presença do lobby demora (o limitador segura as atualizações): c não sabe quantos há em cada salão,
    // tenta o 1, vê o canal cheio e passa para o 2
    c.lobby = c.lobby.map(p => ({...p, sl:undefined}));
    await Promise.all([a.passos(2600), b.passos(2600), c.passos(2600)]);
    assert.equal(c.salao.numero(), 2, 'o terceiro foi para o salão 2');
    assert.equal(a.salao.estado().jogadores, 2); assert.ok(!a.remotos.has('c') && c.remotos.size === 0);
  } finally { for (const j of [a, b, c]) { j.salao.sair(); await j.rede.sair(); } }
});

test('patch do salão: ligado no jogo e na montagem', () => {
  const p = ler('patch-salao.cjs');
  for (const g of ["criarSalao({EU", "rpSalao?.tick()", "sl:rpSalao?.numero()", "'salao:membros'", "rpSalao?.vaiViajar(destino)", "rpSalao?.sair()", "salao:() => rpSalao", "function rpPoseH()"])
    assert.ok(p.includes(g), 'falta no patch: ' + g);
  assert.ok(ler('build-lobby-aura.sh').includes('node patch-salao.cjs'));
  assert.ok(ler('src/online/supabase.js').includes("ev(marca + 'membros'") && ler('src/online/supabase.js').includes("ev(marca + 'msg'"));
});

test('menu do botão direito do navegador fechado no jogo, aberto nos campos de texto', () => {
  const h = ler('index.html');
  const s = h.slice(h.indexOf("addEventListener('contextmenu'"), h.indexOf('</script>', h.indexOf("addEventListener('contextmenu'")));
  assert.ok(s.length > 40 && h.indexOf(s) < h.indexOf('</head>'), 'no começo da página, antes do jogo e do login');
  // roda o código com um documento de mentira
  let ouvinte = null, opcoes = null;
  class Element { constructor(campo) { this.campo = campo; } closest() { return this.campo ? this : null; } }
  new Function('addEventListener', 'Element', s)((tipo, fn, o) => { if (tipo === 'contextmenu') { ouvinte = fn; opcoes = o; } }, Element);
  assert.ok(ouvinte && opcoes?.capture, 'escuta na captura (antes de qualquer painel)');
  const clicar = alvo => { let bloqueou = false; ouvinte({target:alvo, preventDefault:() => { bloqueou = true; }}); return bloqueou; };
  assert.ok(clicar(new Element(false)), 'no jogo e nos painéis o menu não abre');
  assert.ok(!clicar(new Element(true)), 'num campo de texto o menu abre');
  assert.ok(clicar(null), 'fora de elementos também não abre');
});
