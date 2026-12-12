// Motor do servidor (servidor/motor.js): roda depois de servidor/gerar-dados.mjs, na cópia montada do build.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../servidor/motor.js';

const UID = '11111111-1111-4111-8111-111111111111', OUTRO = '22222222-2222-4222-8222-222222222222';
let relogio = 1_000_000;
const rodar = (E, acoes, extra = {}) => M.processar(E, {acoes, ...extra}, {agora:relogio, uid:UID, slot:0, rng:extra.rng || (() => .01), dev:extra.dev});
const um = (E, a, extra) => { const r = rodar(E, [a], extra); return [r.estado, r.r[0], r]; };
function noCemiterio() { let E = M.novoEstado('Mago', 'Teste'); [E] = um(E, {t:'viajar', mapa:'cemiterio'}); relogio += 5000; return E; }

test('estado novo e o que o navegador recebe', () => {
  const E = M.novoEstado('Ninja', 'Kai');
  assert.equal(E.heroi, 'Ninja'); assert.equal(E.ouro, 0); assert.equal(E.mochila.length, 30); assert.equal(E.equip.Ninja.arma, 'inicial_Ninja');
  const p = M.publico(E); assert.equal(p._s, undefined); assert.equal(p.mapaServidor, 'cidade'); assert.equal(p.nome, 'Kai');
  assert.equal(E.guilda.ofertas.length, 3, 'o mural já nasce com ofertas do servidor');
});

test('abate só vale dentro da caçada, depois da chegada, com monstro e nível do mapa', () => {
  let E = M.novoEstado('Mago', 'T'), r;
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:2}); assert.equal(r.ok, false, 'na guilda não há abate');
  [E, r] = um(E, {t:'viajar', mapa:'catacumba'}); assert.equal(r.ok, false, 'andar 2 trancado');
  [E, r] = um(E, {t:'viajar', mapa:'cemiterio'}); assert.equal(r.ok, true);
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:2}); assert.equal(r.msg, 'cedo');
  relogio += 3000;
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Zumbi', nv:2}); assert.equal(r.ok, false, 'zumbi não mora no cemitério');
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:30}); assert.equal(r.ok, false, 'nível 30 não existe no cemitério');
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:2});
  assert.equal(r.ok, true); assert.ok(r.xp > 0); assert.ok(r.ouro >= 2); assert.equal(E.ouro, r.ouro);
  assert.equal(E.stats.tipos.Esqueleto, 1); assert.ok(r.drops.length >= 1, 'com sorte baixa cai saque');
});

test('ritmo de abates: o balde esvazia e enche com o tempo', () => {
  let E = noCemiterio();
  const r = rodar(E, Array.from({length:30}, () => ({t:'abate', h:'Mago', tipo:'Esqueleto', nv:1})));
  assert.equal(r.r.filter(x => x.ok).length, 20); assert.equal(r.r.at(-1).msg, 'limite');
  E = r.estado; relogio += 10000;
  const r2 = rodar(E, Array.from({length:30}, () => ({t:'abate', h:'Mago', tipo:'Esqueleto', nv:1})));
  assert.equal(r2.r.filter(x => x.ok).length, 12, '10 s × 1,2 por segundo');
});

test('saque: pegar a bolsa sorteada no servidor uma vez só, ou vender na hora', () => {
  let E = noCemiterio(), r;
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:1});
  const [d, item] = r.drops[0];
  [E, r] = um(E, {t:'pegar', d}); assert.equal(r.ok, true); assert.equal(E.mochila.find(Boolean).id, item);
  assert.equal(E.guilda.saque[item], 1, 'na caçada o saque fica em risco');
  [E, r] = um(E, {t:'pegar', d}); assert.equal(r.msg, 'sumiu');
  [E, r] = um(E, {t:'pegar', d:'d999'}); assert.equal(r.ok, false, 'bolsa inventada não existe');
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:1});
  const ouro = E.ouro; [E, r] = um(E, {t:'pegar', d:r.drops[0][0], vender:true});
  assert.equal(E.ouro, ouro + M.precoVenda(r.item));
  relogio += 200000; [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:1}); const velho = r.drops[0][0];
  relogio += M.LIMITES.saqueDura + 1; [E, r] = um(E, {t:'pegar', d:velho}); assert.equal(r.msg, 'sumiu', 'bolsa velha some');
});

test('venda, exclusão, compra e poção com preços do servidor', () => {
  let E = M.novoEstado('Mago', 'T'), r;
  E.mochila[3] = {id:'osso', n:5};
  [E, r] = um(E, {t:'vender', id:'osso', n:2, i:3}); assert.equal(r.ok, true); assert.equal(E.ouro, M.precoVenda('osso') * 2); assert.equal(E.mochila[3].n, 3);
  [E, r] = um(E, {t:'vender', id:'osso', n:9}); assert.equal(r.ok, false, 'não vende o que não tem');
  [E, r] = um(E, {t:'vender', id:'elixir_dourado', n:1}); assert.equal(r.ok, false);
  [E, r] = um(E, {t:'excluir', id:'osso', n:3}); assert.equal(E.mochila[3], null);
  E.ouro = 100;
  [E, r] = um(E, {t:'comprar', loja:'pocoes', id:'pocao_vida', n:5}); assert.equal(r.ok, true); assert.equal(E.ouro, 50);
  [E, r] = um(E, {t:'comprar', loja:'pocoes', id:'elixir_dourado', n:1}); assert.equal(r.ok, false, 'a loja não vende elixir');
  [E, r] = um(E, {t:'comprar', loja:'pocoes', id:'pocao_vida', n:50}); assert.equal(r.ok, false);
  E.mochila[9] = {id:'elixir_dourado', n:1};
  [E, r] = um(E, {t:'usar', h:'Mago', id:'elixir_dourado', i:9}); assert.equal(r.ok, true); assert.equal(E.mochila[9], null); assert.equal(r.subiu, 1); assert.deepEqual(E.nivel.Mago, {lv:2, xp:150 - 136});
  E = noCemiterio(); E.ouro = 100;
  [E, r] = um(E, {t:'comprar', loja:'pocoes', id:'pocao_vida', n:1}); assert.equal(r.ok, false, 'loja só no salão');
});

test('organizar: rearranja e veste no salão, nunca cria item', () => {
  let E = M.novoEstado('Mago', 'T'), r;
  E.mochila[0] = {id:'cajado_brasa', n:1}; E.mochila[1] = {id:'revolver', n:1};
  const m = E.mochila.map(s => s && {...s});
  [m[0], m[5]] = [null, m[0]];
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:m, equip:E.equip.Mago}); assert.equal(r.ok, true); assert.equal(E.mochila[5].id, 'cajado_brasa');
  const falso = E.mochila.map(s => s && {...s}); falso[10] = {id:'cajado_fogo_verdadeiro', n:1};
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:falso, equip:E.equip.Mago}); assert.equal(r.ok, false, 'item inventado');
  const veste = E.mochila.map(s => s && {...s}); veste[5] = {id:'inicial_Mago', n:1};
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:veste, equip:{arma:'cajado_brasa'}}); assert.equal(r.ok, true); assert.equal(E.equip.Mago.arma, 'cajado_brasa');
  const outra = E.mochila.map(s => s && {...s}); outra[1] = {id:'cajado_brasa', n:1};
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:outra, equip:{arma:'revolver'}}); assert.equal(r.ok, false, 'revólver é do Cowboy');
  const esquecido = E.mochila.map(() => null);
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:esquecido, equip:E.equip.Mago}); assert.equal(r.ok, true);
  assert.equal(E.mochila.filter(Boolean).length, 2, 'o que o pedido esqueceu volta para a mochila');
  [E] = um(E, {t:'viajar', mapa:'cemiterio'});
  const tira = E.mochila.map(s => s && {...s}); const i = tira.indexOf(null); tira[i] = {id:'cajado_brasa', n:1};
  [E, r] = um(E, {t:'organizar', h:'Mago', mochila:tira, equip:{}}); assert.equal(r.ok, false, 'fora do salão o equipamento trava');
});

test('morte na caçada: perde o saque, a bag save protege e a durabilidade cai', () => {
  let E = noCemiterio(), r;
  E.mochila[0] = {id:'osso', n:4}; E.guilda.saque = {osso:3}; E.guilda.bagSave[0] = {id:'vela', n:2}; E.equip.Mago.peito = 'tunica_arcana';
  [E, r] = um(E, {t:'morte', h:'Mago'});
  assert.deepEqual(r.perdido, {osso:3}); assert.equal(E.mochila[0].n, 1); assert.equal(E.guilda.bagSave[0].id, 'vela');
  assert.equal(E.durabilidade.tunica_arcana, 90); assert.equal(M.publico(E).mapaServidor, 'cidade');
  [E, r] = um(E, {t:'reparar', h:'Mago', ids:['tunica_arcana']}); assert.equal(r.ok, false, 'sem ouro');
  E.ouro = 500; [E, r] = um(E, {t:'reparar', h:'Mago', ids:['tunica_arcana']}); assert.equal(r.ok, true); assert.equal(E.durabilidade.tunica_arcana, 100);
  [E] = um(E, {t:'desgaste', dur:{tunica_arcana:70}}); assert.equal(E.durabilidade.tunica_arcana, 70);
  [E] = um(E, {t:'desgaste', dur:{tunica_arcana:100}}); assert.equal(E.durabilidade.tunica_arcana, 70, 'durabilidade só desce sem conserto');
});

test('Perigosa: morte com assassino gera relato com o saque; caveira perde a bag save', () => {
  let E = M.novoEstado('Mago', 'Vitima'), r, res;
  [E] = um(E, {t:'viajar', mapa:'cemiterio', perigosa:true, inst:'ABC123'}); relogio += 5000;
  [E, r] = um(E, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:1}); assert.ok(r.xp >= 1);
  E.mochila[0] = {id:'osso', n:2}; E.guilda.saque = {osso:2}; E.guilda.bagSave[0] = {id:'vela', n:1}; E.pvp.caveiraAte = relogio + 1000;
  [E, r, res] = um(E, {t:'morte', h:'Mago', pvp:{k:OUTRO, tipo:'pk'}});
  assert.equal(r.caveira, true); assert.deepEqual(r.perdido, {osso:2, vela:1}); assert.equal(E.guilda.bagSave[0], null);
  assert.equal(res.relatos.length, 1); assert.equal(res.relatos[0].killer, OUTRO); assert.equal(res.relatos[0].inst, 'ABC123');
  [E, r] = um(E, {t:'pvp_abate', v:OUTRO}); assert.equal(r.ok, false, 'fora da Perigosa não há abate de jogador');
});

test('crédito de PvP vem pela caixa: PK, caveira no terceiro e saque da vítima', () => {
  let E = M.novoEstado('Mago', 'K');
  const r = M.processar(E, {acoes:[], caixa:[{t:'pvp_credito', tipo:'pk', contou:true, injustos:3, itens:{osso:2}, nome:'V'}]}, {agora:relogio, uid:UID});
  E = r.estado; assert.equal(E.pvp.pk, 1); assert.ok(E.pvp.caveiraAte > relogio); assert.equal(E.mochila[0].id, 'osso'); assert.equal(r.eventos[0].caveira, true);
  const r2 = M.processar(E, {caixa:[{t:'pvp_credito', tipo:'hero', contou:false, itens:{}}]}, {agora:relogio, uid:UID});
  assert.equal(r2.estado.pvp.hero, 0, 'abate que não contou não pontua');
});

test('chefe do andar abre o próximo, com volta mínima', () => {
  let E = noCemiterio(), r; E.nivel.Mago.lv = 10;
  const chefe = {t:'abate', h:'Mago', tipo:'Esqueleto', nv:12, chefe:true};
  relogio += 9000;
  [E, r] = um(E, chefe); assert.equal(r.ok, true); assert.equal(r.chefe.abriu, 2); assert.ok(r.ouro >= 12 * 15);
  [E, r] = um(E, chefe); assert.equal(r.msg, 'chefe cedo');
  [E, r] = um(E, {...chefe, nv:13}); assert.equal(r.ok, false);
  [E, r] = um(E, {t:'viajar', mapa:'catacumba'}); assert.equal(r.ok, true);
});

test('teto de dano: chefe e monstro muito acima do herói não valem; quem joga normal não sente', () => {
  const chefe = {t:'abate', h:'Mago', tipo:'Esqueleto', nv:12, chefe:true};
  let E = noCemiterio(), r; relogio += 60000;   // Mago nível 1 com a arma inicial
  [E, r] = um(E, chefe); assert.equal(r.msg, 'chefe forte demais', 'o Rei Esqueleto (12) pede nível 2');
  let F = noCemiterio(); F.nivel.Mago.lv = 2;
  [F, r] = um(F, chefe); assert.equal(r.msg, 'chefe cedo', 'ninguém derruba o chefe em 5 s');
  relogio += 20000;
  [F, r] = um(F, chefe); assert.equal(r.ok, true, 'depois de tempo de luta possível, vale');
  // grupo de esqueletos do começo morto de uma vez: tudo vale
  let G = noCemiterio(), ok = 0; relogio += 1000;
  for (let i = 0; i < 20; i++) { [G, r] = um(G, {t:'abate', h:'Mago', tipo:'Esqueleto', nv:3}); ok += r.ok ? 1 : 0; }
  assert.equal(ok, 20);
  // herói nível 1 no último andar dizendo que mata Necromante nível 50: poucos valem, o resto para no teto
  let H = M.novoEstado('Mago', 'T'); H.andares.liberado = 8;
  [H, r] = um(H, {t:'viajar', mapa:'andar8'}); assert.equal(r.ok, true); relogio += 5000;
  const nec = () => { [H, r] = um(H, {t:'abate', h:'Mago', tipo:'Necromante', nv:50}); return r; };
  let valeram = 0; for (let i = 0; i < 10; i++) valeram += nec().ok ? 1 : 0;
  assert.ok(valeram <= 4, `valeram ${valeram}`); assert.equal(r.msg, 'limite');
  assert.ok(M.danoMaxPorSegundo(H, 'Mago', relogio) > 100);
});

test('contrato e caçada do diário usam os abates do servidor', () => {
  let E = M.novoEstado('Mago', 'T'), r;
  [E, r] = um(E, {t:'cacada', h:'Mago', id:'ossos'}); assert.equal(r.ok, false, 'diário sem abates');
  const of = E.guilda.ofertas[0];
  [E, r] = um(E, {t:'contrato_aceitar', h:'Mago', id:of.id}); assert.equal(r.ok, true);
  [E, r] = um(E, {t:'contrato_entregar', h:'Mago', id:of.id}); assert.equal(r.ok, false, 'sem abates não entrega');
  E.stats.tipos[of.tipo] = (E.stats.tipos[of.tipo] || 0) + of.meta;
  [E, r] = um(E, {t:'contrato_entregar', h:'Mago', id:of.id}); assert.equal(r.ok, true); assert.equal(E.ouro, of.ouro); assert.equal(E.guilda.pontos, of.pontos);
  E.stats.tipos.Esqueleto = 10; const antes = E.ouro;
  [E, r] = um(E, {t:'cacada', h:'Mago', id:'ossos'}); assert.equal(r.ok, true); assert.equal(E.ouro, antes + 40); assert.ok(E.pets.includes('corvo_vigia'));
  [E, r] = um(E, {t:'cacada', h:'Mago', id:'ossos'}); assert.equal(r.ok, false, 'só uma vez');
  E.ouro = 100; [E, r] = um(E, {t:'pergaminho_comprar'}); assert.equal(r.ok, true); assert.equal(E.guilda.pergaminhos, 2);
});

test('mesmo lote repetido não é aplicado duas vezes', () => {
  let E = M.novoEstado('Mago', 'T'); E.mochila[0] = {id:'osso', n:3};
  const a = rodar(E, [{t:'vender', id:'osso', n:1}], {lote:'L1'});
  const b = rodar(a.estado, [{t:'vender', id:'osso', n:1}], {lote:'L1'});
  assert.equal(b.repetido, true); assert.equal(b.estado.ouro, a.estado.ouro); assert.deepEqual(b.r, a.r);
});

test('ferramentas da equipe exigem conta de desenvolvedor', () => {
  let E = M.novoEstado('Mago', 'T'), r;
  [E, r] = um(E, {t:'dev_ouro'}); assert.equal(r.ok, false); assert.equal(E.ouro, 0);
  [E, r] = um(E, {t:'dev_ouro'}, {dev:true}); assert.equal(E.ouro, 1000000000);
  [E, r] = um(E, {t:'dev_nivel', h:'Mago', lv:30}, {dev:true}); assert.equal(E.nivel.Mago.lv, 30);
  [E, r] = um(E, {t:'inexistente'}); assert.equal(r.ok, false);
});

test('importar confere o save antigo', () => {
  const E = M.importar({v:1, ouro:5e12, mochila:[{id:'osso', n:500}, {id:'item_que_nao_existe', n:1}], nivel:{Mago:{lv:999, xp:5}},
    equip:{Mago:{arma:'revolver', peito:'tunica_arcana'}}, pets:['corvo_vigia', 'osso'], guilda:{v:1, pontos:99999, pergaminhos:50}}, 'Mago', 'X');
  assert.equal(E.ouro, M.LIMITES.ouroImportado); assert.equal(E.mochila[0].n, 99); assert.equal(E.mochila[1], null);
  assert.equal(E.nivel.Mago.lv, 100); assert.equal(E.equip.Mago.arma, 'inicial_Mago', 'arma de outra classe não entra');
  assert.equal(E.equip.Mago.peito, 'tunica_arcana'); assert.deepEqual(E.pets, ['corvo_vigia']); assert.equal(E.guilda.pontos, 5000); assert.equal(E.guilda.pergaminhos, 5);
});
