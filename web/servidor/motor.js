// Motor do servidor do Rupterya: o único lugar que muda o que tem valor (ouro, XP e nível, itens, equipamento,
// durabilidade, guilda, andares, PvP). O navegador manda pedidos ("ações"); aqui cada ação é conferida contra o estado
// guardado no banco e contra as tabelas do servidor (preços, saque, limites por mapa e nível). Sem tela, sem banco e
// sem rede: a Edge Function (supabase/functions/rp-jogo) lê a linha, chama processar() e grava o resultado.
// As regras de guilda, andares, lojas, PvP e progressão são os mesmos módulos puros do jogo.
import { FAIXAS_MAPAS, FAIXAS_INIMIGOS, calcularInimigo, fatorRecompensa } from '../src/combate/progressao.js';
import { recompensaAcima, fatorDesafio } from '../src/combate/tipos-dano.js';
import { idItemNivel, bonusConjuntoNivel } from '../src/combate/equipamentos.js';
import { calcularAtributos } from '../src/combate/atributos.js';
import * as G from '../src/guilda/regras.js';
import * as A from '../src/andares/regras.js';
import * as P from '../src/pvp/regras.js';
import * as B from '../src/pvp/bolsa-regras.js';
import * as L from '../src/itens/lucro.js';
import * as F from '../src/itens/forja.js';
import * as AQ from '../src/itens/alquimia.js';
import { comprarLoja } from '../src/lojas-economia.js';
import { registrarAbate, itemExclusivo } from '../src/bestiario.js';
import * as D from './dados.gerados.js';

export const VERSAO = 1;
const { ITENS, HEROIS } = D;
const GUILDA = 'cidade';
const MOCHILA = 30;
// ---- limites (servidor)
export const LIMITES = {
  balde:20, porSegundo:1.2,        // abates com recompensa: 20 de uma vez, depois 1,2 por segundo (72/min)
  chegada:1500,                    // ms no mapa antes do primeiro abate valer
  chefeVolta:80000, chefeChegada:8000,
  saqueDura:120000, saqueMax:120,  // bolsas no chão esperando o herói passar
  suprema:15000, acoesPorPedido:60,
  ouroImportado:1000000,
  // teto de dano: o navegador não manda o dano, então o servidor confere se o herói, com o nível e o equipamento que
  // tem aqui, teria dano para matar o que diz que matou. As folgas são largas de propósito: quem joga de verdade
  // nunca chega perto; quem inventa abates (monstro ou chefe muito acima, ritmo impossível) para.
  potencia:4,          // dano por segundo num alvo, em golpes de dano base 30: 2 ataques/s no teto, habilidades e combos
  danoFixo:40,         // danos que não crescem com o herói (veneno do ninja, investidas, sombra)
  afinidadeMax:.6,     // maior vantagem de elemento: +40% × 1,5 da amplificação dos acessórios
  prataVampiro:1.2,    // armas de prata: +20% contra vampiros
  alvos:4,             // monstros atingidos de uma vez, em média, quando o herói luta contra um grupo
  folegoS:20,          // segundos de dano guardados: um grupo inteiro morto de uma vez ainda vale
  chefeNivel:10,       // o chefe só vale para herói com nível de pelo menos (nível do chefe − 10)
};
const SLOT_TIPO = {colar:'colar', cabeca:'cabeca', capa:'capa', arma:'arma', peito:'peito', secundaria:'secundaria', anel1:'anel', anel2:'anel', pernas:'pernas', pes:'pes'};
const ARMADURA = new Set(['cabeca', 'peito', 'pernas', 'pes']);
// tabelas de saque do servidor (o mesmo desenho do jogo: faixa 0 cemitério, 2 catacumbas e andares de baixo)
const PESO_RAR = [
  [['comum', 40], ['incomum', 32], ['raro', 18], ['epico', 8.3], ['lendario', 1.4], ['conjunto', .3]],
  [['comum', 26], ['incomum', 34], ['raro', 26], ['epico', 11.2], ['lendario', 2.2], ['conjunto', .6]],
  [['comum', 12], ['incomum', 28], ['raro', 33], ['epico', 19], ['lendario', 5], ['conjunto', 3]]];
const BRUTO = new Set(['GoblinBruto', 'OrcMarreta', 'Troll', 'FeralGorila']), DISTANCIA = new Set(['Necromante', 'GoblinXama', 'GoblinArqueiro']);
const MAPAS_GUILDA = Object.fromEntries([...A.ANDARES, ...A.AREAS_FLORESTA].map(a => [a.mapa, {nivel:a.niveis[0], nivelMax:a.niveis[1]}]));

// ---------------------------------------------------------------- utilidades
const int = (v, d = 0) => Number.isFinite(+v) ? Math.trunc(+v) : d;
const heroiDe = (E, h) => HEROIS.includes(h) ? h : E.heroi;
export const precoVenda = id => D.PRECO_ITEM[id] ?? Math.round((D.PRECO_RAR[ITENS[id]?.rar] ?? 5) * (1 + .025 * ((ITENS[id]?.nivelItem || 1) - 1)));
export function custoReparo(id, falta) {
  const fator = {comum:.15, incomum:.25, raro:.4, epico:.65, lendario:.9, conjunto:.8}[ITENS[id]?.rar] || .15;
  return Math.max(1, Math.ceil(Math.max(0, falta) * fator * (1 + .025 * ((ITENS[id]?.nivelItem || 1) - 1))));
}
const ehArmadura = (slot, id) => ARMADURA.has(slot) || (slot === 'secundaria' && !!ITENS[id]?.def);
const durab = (E, id) => Math.max(0, Math.min(100, Number(E.durabilidade?.[id] ?? 100)));
const armaduras = (E, h) => Object.entries(E.equip[h] || {}).filter(([sl, id]) => id && ehArmadura(sl, id)).map(([, id]) => id);
const noMapaDeCaca = E => !!A.areaDoMapa(E._s.mapa);
const naGuilda = E => E._s.mapa === GUILDA;
const nomeValido = n => { const t = String(n ?? '').replace(/\s+/g, ' ').trim(); return t.length >= 2 && [...t].length <= 16 && /^[\p{L}\p{N} _-]+$/u.test(t) ? t : null; };

function precisa(lv) { return D.precisa(lv); }
function ganharXP(E, h, x) {
  const nv = E.nivel[h]; const antes = nv.lv;
  nv.xp += Math.max(0, Math.round(x));
  while (nv.xp >= precisa(nv.lv)) { nv.xp -= precisa(nv.lv); nv.lv++; }
  return nv.lv - antes;
}
function contarItem(E, id) { return E.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0); }
// põe n de id na mochila (tudo ou nada); pets e montarias vão para a coleção
export function poeItem(E, id, n = 1) {
  const it = ITENS[id]; if (!it || !(n > 0)) return false;
  if (it.tipo === 'pet' || it.tipo === 'montaria') {
    const lista = it.tipo === 'pet' ? E.pets : E.montarias;
    if (!lista.includes(id)) lista.push(id);
    if (it.tipo === 'pet' && !E.pet) E.pet = id;
    if (it.tipo === 'montaria' && !E.montaria) E.montaria = id;
    return true;
  }
  const pilha = Math.max(1, it.pilha || 1), m = E.mochila.map(s => s ? {...s} : null);
  let falta = n;
  for (const s of m) { if (s && s.id === id && s.n < pilha) { const k = Math.min(falta, pilha - s.n); s.n += k; falta -= k; } if (!falta) break; }
  while (falta > 0) { const i = m.indexOf(null); if (i < 0) return false; const k = Math.min(falta, pilha); m[i] = {id, n:k}; falta -= k; }
  E.mochila = m; return true;
}
// tira n de id (preferindo o espaço i); false se não tem
function tiraItem(E, id, n = 1, i = -1) {
  if (contarItem(E, id) < n) return false;
  const ordem = [...E.mochila.keys()].reverse(); if (i >= 0 && i < E.mochila.length) ordem.unshift(i);
  for (const k of ordem) { const s = E.mochila[k]; if (!s || s.id !== id || n <= 0) continue; const q = Math.min(n, s.n); s.n -= q; n -= q; if (!s.n) E.mochila[k] = null; }
  return true;
}
function sortearEquip(faixa, nivel, h, rng) {
  const peso = PESO_RAR[faixa] || PESO_RAR[0];
  let x = rng() * 100, rar = 'comum'; for (const [k, w] of peso) { if ((x -= w) < 0) { rar = k; break; } }
  let pool = D.EQUIPAVEIS.filter(id => ITENS[id]?.rar === rar && !itemExclusivo(ITENS[id]));
  if (!pool.length) pool = D.EQUIPAVEIS.filter(id => ITENS[id] && !itemExclusivo(ITENS[id]));
  const meus = pool.filter(id => !ITENS[id].classe || ITENS[id].classe === h); if (meus.length && rng() < .7) pool = meus;
  const id = idItemNivel(pool[Math.floor(rng() * pool.length)], nivel);
  return ITENS[id] ? id : pool[0];
}
function rolarSaque(mapa, nivel, h, rng) {
  const cata = mapa === 'catacumba' || /^andar\d+$/.test(mapa), flor = /^floresta\d*$/.test(mapa), r = rng();
  return cata ? (r < .15 ? 'pocao_vida' : r < .26 ? 'pocao_mana' : r < .33 ? 'osso' : r < .38 ? 'vela' : r < .44 ? 'ectoplasma' : r < .66 ? sortearEquip(2, nivel, h, rng) : null)
    : flor ? (r < .14 ? 'pocao_vida' : r < .26 ? 'pocao_mana' : r < .44 ? sortearEquip(1, nivel, h, rng) : null)
    : (r < .26 ? 'osso' : r < .38 ? 'pocao_vida' : r < .48 ? 'pocao_mana' : r < .54 ? 'vela' : r < .58 ? 'ectoplasma' : r < .7 ? sortearEquip(0, nivel, h, rng) : null);
}
function premioId(E, id, h) {
  const ORDEM = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'conjunto'];
  if (id[0] !== '@') return ITENS[id]?.nivelItem ? idItemNivel(id, E.nivel[h].lv) : id;
  const [tipo, rar] = id.slice(1).split(':'), alvo = ORDEM.indexOf(rar);
  const lista = Object.keys(ITENS).filter(k => ITENS[k].idBase === k && ITENS[k].tipo === tipo && ITENS[k].classe === h);
  lista.sort((a, b) => { const da = ORDEM.indexOf(ITENS[a].rar) - alvo, db = ORDEM.indexOf(ITENS[b].rar) - alvo; return Math.abs(da) - Math.abs(db) || db - da; });
  const r = lista[0] ? idItemNivel(lista[0], E.nivel[h].lv) : 'pocao_vida';
  return ITENS[r] ? r : lista[0] || 'pocao_vida';
}

// ---------------------------------------------------------------- teto de dano
// A mesma soma do jogo (statsDe no main.js): peças vestidas, conjuntos, pet, montaria e elixires ativos.
const ATAQUE = ['dano', 'danoBase', 'velAtq', 'critico', 'danoCritico'];
const somarAtaque = (st, t) => { for (const k of ATAQUE) if (Number.isFinite(st?.[k])) t[k] += st[k]; };
/** Dano por segundo que o herói consegue tirar de UM alvo, no máximo (com folga). */
export function danoMaxPorSegundo(E, h, agora) {
  const t = {dano:0, danoBase:0, velAtq:0, critico:0, danoCritico:0}, eq = E.equip?.[h] || {};
  for (const id of Object.values(eq)) if (id) somarAtaque(ITENS[id]?.at, t);
  for (const [c, cj] of Object.entries(D.CONJUNTOS || {})) {
    const niveis = Object.values(eq).filter(id => id && ITENS[id]?.conj === c).map(id => ITENS[id].nivelItem || 1).sort((a, b) => b - a);
    for (const [q, b] of Object.entries(cj.bonus)) if (niveis.length >= +q) somarAtaque(bonusConjuntoNivel(b, niveis.slice(0, +q)), t);
  }
  if (E.pet) somarAtaque(ITENS[E.pet]?.at, t);
  if (E.montaria) somarAtaque(ITENS[E.montaria]?.at, t);
  try { for (const st of AQ.efeitosAtivos(E.efeitos || {}, ITENS, agora)) somarAtaque(st, t); } catch { /* elixir desconhecido: sem bônus */ }
  const s = calcularAtributos(h, Math.max(1, E.nivel[h]?.lv || 1), t);
  const critico = 1 + Math.min(1, s.critico / 100) * Math.max(0, s.danoCritico / 100 - 1);
  const mestria = s.nivel >= 50 ? 1.1 : 1;
  return s.danoMult * 30 * LIMITES.potencia * critico * mestria + LIMITES.danoFixo;
}
/** Dano que o herói precisa causar para derrubar o monstro, já com toda vantagem possível a favor dele. */
export function custoAbate(tipo, nivel, nivelHeroi, chefeDef = null) {
  const def = calcularInimigo(tipo, nivel);
  const vida = chefeDef ? def.vida * A.multChefe(chefeDef).vida : def.vida;
  const vantagem = (1 + LIMITES.afinidadeMax) * (tipo === 'Vampiro' ? LIMITES.prataVampiro : 1);
  return vida / (fatorDesafio(nivelHeroi, nivel) * vantagem);
}

// ---------------------------------------------------------------- estado
export function novoEstado(heroi, nome) {
  const h = HEROIS.includes(heroi) ? heroi : 'Mago';
  const E = {v:VERSAO, heroi:h, ouro:0, mochila:Array(MOCHILA).fill(null),
    equip:Object.fromEntries(HEROIS.map(n => [n, {arma:'inicial_' + n}])), nivel:Object.fromEntries(HEROIS.map(n => [n, {lv:1, xp:0}])),
    durabilidade:{}, pets:[], montarias:[], pet:null, montaria:null, cacadas:{},
    stats:{abatidos:Object.fromEntries(HEROIS.map(n => [n, 0])), tipos:{}, supremas:0, vendas:{n:0, ouro:0}},
    guilda:G.completarGuilda(null), andares:A.completarAndares(null), pvp:P.novoPvP(),
    _s:{mapa:GUILDA, desde:0, perigosa:false, inst:null, balde:LIMITES.balde, baldeT:0, drops:{}, seq:0, chefeT:{}, supremaT:0, nome:nomeValido(nome) || 'Aventureiro', lote:null, loteR:null}};
  return completar(E);
}
// garante a estrutura (estados antigos do servidor ganham os campos novos)
export function completar(E) {
  for (const n of HEROIS) { E.equip[n] ||= {arma:'inicial_' + n}; E.nivel[n] ||= {lv:1, xp:0}; E.stats.abatidos[n] ??= 0; }
  E.guilda = G.completarGuilda(E.guilda); E.andares = A.completarAndares(E.andares); E.pvp = P.completarPvP(E.pvp);
  E.durabilidade ||= {}; E.cacadas ||= {}; E.stats.tipos ||= {}; E.stats.vendas ||= {n:0, ouro:0};
  E.prata = F.prataValida(E, ITENS);   // armas banhadas em prata pelo ferreiro (vendeu ou perdeu a arma: sai da lista)
  E.props = F.propsValidas(E, ITENS);  // propriedades da forja nas peças de armadura: {id: {Blood:n, ...}}
  if (!E.efeitos || typeof E.efeitos !== 'object' || Array.isArray(E.efeitos)) E.efeitos = {};   // elixires bebidos: {id: quando acaba}
  if (!E.guilda.ofertas.length) G.gerarOfertas(E.guilda, {nivel:E.nivel[E.heroi].lv, mapas:MAPAS_GUILDA, liberado:E.andares.liberado, liberadoFloresta:E.andares.floresta?.liberado || 1});
  return E;
}
// primeira vez no servidor: aproveita o progresso que estava no save da conta, conferindo cada valor
export function importar(antigo, heroi, nome) {
  const E = novoEstado(heroi, nome);
  if (!antigo || typeof antigo !== 'object' || antigo.v !== 1) return E;
  E.ouro = Math.max(0, Math.min(LIMITES.ouroImportado, int(antigo.ouro)));
  const item = s => s && ITENS[s.id] ? {id:s.id, n:Math.max(1, Math.min(ITENS[s.id].pilha || 1, int(s.n, 1)))} : null;
  if (Array.isArray(antigo.mochila)) E.mochila = Array.from({length:MOCHILA}, (_, i) => item(antigo.mochila[i]));
  for (const n of HEROIS) {
    const lv = antigo.nivel?.[n]; if (lv) E.nivel[n] = {lv:Math.max(1, Math.min(100, int(lv.lv, 1))), xp:Math.max(0, int(lv.xp))};
    const eq = antigo.equip?.[n]; if (eq && typeof eq === 'object') {
      E.equip[n] = {};
      for (const [sl, id] of Object.entries(eq)) if (SLOT_TIPO[sl] && ITENS[id] && ITENS[id].tipo === SLOT_TIPO[sl] && (!ITENS[id].classe || ITENS[id].classe === n)) E.equip[n][sl] = id;
      E.equip[n].arma ||= 'inicial_' + n;
    }
    E.stats.abatidos[n] = Math.max(0, int(antigo.stats?.abatidos?.[n]));
  }
  for (const [id, v] of Object.entries(antigo.durabilidade || {})) if (ITENS[id]) E.durabilidade[id] = Math.max(0, Math.min(100, int(v, 100)));
  E.pets = (antigo.pets || []).filter(id => ITENS[id]?.tipo === 'pet'); E.montarias = (antigo.montarias || []).filter(id => ITENS[id]?.tipo === 'montaria');
  E.pet = E.pets.includes(antigo.pet) ? antigo.pet : null; E.montaria = E.montarias.includes(antigo.montaria) ? antigo.montaria : null;
  for (const id of Object.keys(antigo.cacadas || {})) E.cacadas[id] = 1;
  for (const [k, v] of Object.entries(antigo.stats?.tipos || {})) if (/^[A-Za-z]{2,20}$/.test(k)) E.stats.tipos[k] = Math.max(0, int(v));
  E.stats.supremas = Math.max(0, int(antigo.stats?.supremas));
  const g = antigo.guilda;
  if (g && typeof g === 'object') {
    E.guilda.pontos = Math.max(0, Math.min(5000, int(g.pontos))); E.guilda.entregues = Math.max(0, int(g.entregues));
    E.guilda.pergaminhos = Math.max(0, Math.min(G.MAX_PERGAMINHOS, int(g.pergaminhos, 1)));
    E.guilda.bagSave = Array.isArray(g.bagSave) ? g.bagSave.slice(0, G.RANKS.at(-1).bagSave).map(item) : E.guilda.bagSave;
    E.guilda = G.completarGuilda(E.guilda); E.guilda.ofertas = []; E.guilda.contratos = [];
  }
  E.andares = A.completarAndares({liberado:antigo.andares?.liberado, chefes:{...(antigo.andares?.chefes || {})}, premios:{}});
  const pv = antigo.pvp; if (pv && typeof pv === 'object') { E.pvp.pk = Math.max(0, int(pv.pk)); E.pvp.hero = Math.max(0, int(pv.hero)); E.pvp.mortes = Math.max(0, int(pv.mortes)); }
  E._s.importado = true;
  return completar(E);
}
// o que o navegador recebe: tudo menos a parte interna do servidor
export function publico(E) {
  const {_s, ...resto} = E;
  // recursos: o que este servidor sabe fazer (o jogo confere antes de contar com isso; um servidor antigo não manda)
  return {...resto, mapaServidor:_s.mapa, perigosa:_s.perigosa, nome:_s.nome, recursos:{bolsas:true, forja:true, alquimia:true, propriedades:true}};
}

// a caçada Perigosa em que o personagem está (null fora dela): as bolsas de PvP são da caçada
export const instanciaPerigosa = E => E && E._s && E._s.perigosa && E._s.inst && noMapaDeCaca(E) ? String(E._s.inst) : null;
export const BOLSA_DURA = B.BOLSA.dura;

// ---------------------------------------------------------------- ações
const nao = msg => ({ok:false, msg});
const AC = {};

AC.nome = (E, a) => { const n = nomeValido(a.nome); if (!n) return nao('Nome inválido.'); E._s.nome = n; return {ok:true}; };

AC.viajar = (E, a, c) => {
  const s = E._s, destino = String(a.mapa || '');
  if (destino === GUILDA) {
    s.mapa = GUILDA; s.desde = c.agora; s.perigosa = false; s.inst = null; E.guilda.saque = {};
    return {ok:true};
  }
  const andar = A.areaDoMapa(destino);
  if (!andar) return nao('Mapa desconhecido.');
  if (!A.liberadoArea(E.andares, andar)) return nao(andar.regiao === 'floresta' ? 'Essa área ainda está fechada: derrote o chefe da área anterior.' : 'Esse andar ainda está trancado: derrote o chefe de cima.');
  if (s.mapa !== destino) { s.mapa = destino; s.desde = c.agora; }
  s.perigosa = !!a.perigosa; s.inst = s.perigosa ? String(a.inst || '').slice(0, 32) || null : null;
  return {ok:true};
};

AC.abate = (E, a, c) => {
  const s = E._s, h = heroiDe(E, a.h), andar = A.areaDoMapa(s.mapa), cemiterio = andar?.regiao === 'cemiterio', chaveChefe = andar ? (cemiterio ? andar.n : andar.mapa) : null;
  if (!andar) return nao('fora de caçada');
  if (c.agora - s.desde < LIMITES.chegada) return nao('cedo');
  const tipo = String(a.tipo || ''), nivel = int(a.nv), chefe = !!a.chefe;
  if (chefe) {
    if (tipo !== andar.chefe.tipo || nivel !== andar.chefe.nivel) return nao('chefe inválido');
    if (c.agora - (s.chefeT[chaveChefe] || 0) < LIMITES.chefeVolta || c.agora - s.desde < LIMITES.chefeChegada) return nao('chefe cedo');
  } else {
    if (!andar.monstros.includes(tipo)) return nao('monstro fora do mapa');
    const fm = FAIXAS_MAPAS[s.mapa], fi = FAIXAS_INIMIGOS[tipo];
    if (!fm || !fi || nivel < Math.max(fm[0], fi[0]) || nivel > Math.min(fm[1], fi[1])) return nao('nível fora do mapa');
  }
  // teto de dano: o herói precisa ter dano para derrubar esse monstro (o chefe, sozinho; os outros, em grupo)
  const lvH = E.nivel[h].lv, dps = danoMaxPorSegundo(E, h, c.agora), custo = custoAbate(tipo, nivel, lvH, chefe ? andar.chefe : null);
  if (chefe) {
    if (lvH < andar.chefe.nivel - LIMITES.chefeNivel) return nao('chefe forte demais');
    const desde = Math.max(s.desde || 0, s.chefeT[chaveChefe] || 0);
    if ((c.agora - desde) / 1000 * dps < custo) return nao('chefe cedo');
  } else {
    const taxa = dps * LIMITES.alvos, cheio = taxa * LIMITES.folegoS;
    s.dano = Math.min(cheio, (Number.isFinite(s.dano) ? s.dano : cheio) + Math.max(0, c.agora - (s.danoT || c.agora)) / 1000 * taxa);
    s.danoT = c.agora;
    if (s.dano <= 0) return nao('limite');
  }
  // balde de abates: quem passa do ritmo possível não ganha nada
  s.balde = Math.min(LIMITES.balde, s.balde + Math.max(0, c.agora - (s.baldeT || c.agora)) / 1000 * LIMITES.porSegundo); s.baldeT = c.agora;
  if (s.balde < 1) return nao('limite');
  s.balde -= 1;
  if (!chefe) s.dano -= custo;
  if (chefe) s.chefeT[chaveChefe] = c.agora;
  const rng = c.rng, lv = E.nivel[h].lv, bonus = s.perigosa ? P.HUNTS.perigosa.bonus : 1;
  const recompensa = fatorRecompensa(nivel, lv) * recompensaAcima(nivel, lv);
  const def = calcularInimigo(tipo, nivel), mChefe = chefe ? A.multChefe(andar.chefe) : null;
  const xp = Math.max(1, Math.round((chefe ? Math.round(def.xp * mChefe.xp) : def.xp) * recompensa * bonus));
  const subiu = ganharXP(E, h, xp);
  E.stats.abatidos[h] = (E.stats.abatidos[h] || 0) + 1;
  const bp = registrarAbate(E.stats.tipos, tipo, rng);
  let vezes = chefe || BRUTO.has(tipo) ? 3 : DISTANCIA.has(tipo) ? 2 : 1;
  if (bonus > 1) { const x = vezes * bonus; vezes = Math.floor(x) + (rng() < x % 1 ? 1 : 0); }
  const ouroBruto = (2 + Math.floor(rng() * 5)) * (1 + .12 * (nivel - 1)) * vezes * recompensa;
  let ouro = Math.floor(ouroBruto) + (rng() < ouroBruto % 1 ? 1 : 0);
  const itens = [];
  for (let k = 0; k < vezes; k++) { if (rng() >= recompensa) continue; const id = rolarSaque(s.mapa, nivel, h, rng); if (id) itens.push(id); }
  // saque para vender, pelo monstro (dente de vampiro, olho de zumbi...); o chefe deixa o troféu do andar
  for (const id of L.saqueDeLucro(tipo, {chefe, andar:cemiterio ? andar.n : 0, chance:recompensa * bonus, rng})) if (ITENS[id]) itens.push(id);
  if (bp.drop && ITENS[bp.drop]) itens.push(bp.drop);
  let ch = null;
  if (chefe) {
    const r = A.chefeDerrotadoArea(E.andares, andar);
    ouro += Math.round(nivel * mChefe.ouro);
    if (cemiterio && andar.n >= 3 && (r.primeira || rng() < .2)) { const id = idItemNivel(A.armaPrataDe(h), nivel); if (ITENS[id]) itens.push(id); }
    ch = {primeira:r.primeira, abriu:r.abriu ? r.abriu.n : null};
  }
  E.ouro += ouro;
  const drops = itens.map(id => { const d = 'd' + (++s.seq); s.drops[d] = {i:id, t:c.agora}; return [d, id]; });
  limparSaque(s, c.agora);
  return {ok:true, xp, ouro, subiu, drops, bp:{figurinha:bp.figurinha, liberou:bp.liberou, nome:bp.nome, mitico:!!bp.drop}, chefe:ch};
};
function limparSaque(s, agora) {
  const ids = Object.keys(s.drops);
  for (const d of ids) if (agora - s.drops[d].t > LIMITES.saqueDura) delete s.drops[d];
  const resto = Object.keys(s.drops); if (resto.length > LIMITES.saqueMax) for (const d of resto.slice(0, resto.length - LIMITES.saqueMax)) delete s.drops[d];
}

AC.pegar = (E, a, c) => {
  const s = E._s, d = s.drops[String(a.d)];
  if (!d || c.agora - d.t > LIMITES.saqueDura) { delete s.drops[String(a.d)]; return nao('sumiu'); }
  if (a.vender) { const v = precoVenda(d.i); E.ouro += v; E.stats.vendas.n++; E.stats.vendas.ouro += v; delete s.drops[String(a.d)]; return {ok:true, item:d.i, vendido:v}; }
  if (!poeItem(E, d.i, 1)) return nao('cheia');
  delete s.drops[String(a.d)];
  if (noMapaDeCaca(E)) E.guilda.saque[d.i] = (E.guilda.saque[d.i] || 0) + 1;   // saque em risco até chegar na guilda
  return {ok:true, item:d.i};
};

AC.vender = (E, a) => {
  const id = String(a.id), n = Math.max(1, int(a.n, 1));
  if (!ITENS[id] || !tiraItem(E, id, n, int(a.i, -1))) return nao('Item não está na mochila.');
  const v = precoVenda(id) * n; E.ouro += v; E.stats.vendas.n += n; E.stats.vendas.ouro += v;
  if (E.guilda.saque[id]) { E.guilda.saque[id] = Math.max(0, E.guilda.saque[id] - n); if (!E.guilda.saque[id]) delete E.guilda.saque[id]; }
  return {ok:true, ouro:v};
};
AC.excluir = (E, a) => {
  const id = String(a.id), n = Math.max(1, int(a.n, 1));
  if (!ITENS[id] || !tiraItem(E, id, n, int(a.i, -1))) return nao('Item não está na mochila.');
  return {ok:true};
};
AC.comprar = (E, a) => {
  if (!naGuilda(E)) return nao('As lojas ficam no Salão da Guilda.');
  const loja = a.loja === 'pocoes' ? 'pocoes' : 'equipamentos';
  const r = comprarLoja(E, ITENS, loja, heroiDe(E, a.h), String(a.id), int(a.n), precoVenda);
  return {ok:r.ok, msg:r.mensagem, total:r.total};
};
AC.usar = (E, a, c) => {
  const id = String(a.id), it = ITENS[id], h = heroiDe(E, a.h);
  if (!it || it.tipo !== 'consumivel' || !tiraItem(E, id, 1, int(a.i, -1))) return nao('Sem esse item.');
  if (it.usar?.efeito) E.efeitos = AQ.beber(E.efeitos, ITENS, id, c.agora);   // elixir: o efeito vale por alguns minutos
  const subiu = it.usar?.xp ? ganharXP(E, h, it.usar.xp) : 0;
  return {ok:true, subiu};
};
// arrumar a mochila e o equipamento do herói: só rearranja o que já existe (não cria item); trocar o que está vestido
// só no salão, respeitando classe e nível. O que o pedido esqueceu volta para os espaços vazios.
AC.organizar = (E, a) => {
  const h = heroiDe(E, a.h), eqAntes = E.equip[h] || {};
  if (!Array.isArray(a.mochila) || a.mochila.length !== MOCHILA || !a.equip || typeof a.equip !== 'object') return nao('Pedido inválido.');
  const conta = new Map(), soma = (id, n) => conta.set(id, (conta.get(id) || 0) + n);
  for (const s of E.mochila) if (s) soma(s.id, s.n);
  for (const id of Object.values(eqAntes)) if (id) soma(id, 1);
  const nova = [], eq = {};
  for (const s of a.mochila) {
    if (!s) { nova.push(null); continue; }
    const id = String(s.id), n = int(s.n), it = ITENS[id];
    if (!it || n < 1 || n > Math.max(1, it.pilha || 1)) return nao('Item inválido na mochila.');
    nova.push({id, n}); soma(id, -n);
  }
  let mudouEquip = false;
  for (const [sl, v] of Object.entries(a.equip)) {
    if (!SLOT_TIPO[sl]) return nao('Espaço inválido.');
    if (!v) { if (eqAntes[sl]) mudouEquip = true; continue; }
    const id = String(v), it = ITENS[id];
    if (!it) return nao('Item inválido.');
    eq[sl] = id; soma(id, -1);
    if (eqAntes[sl] !== id) {
      mudouEquip = true;
      if (it.tipo !== SLOT_TIPO[sl]) return nao('Esse item não vai nesse espaço.');
      if (it.classe && it.classe !== h) return nao('Item de outra classe.');
      if (E.nivel[h].lv < (it.nivelMin || 1)) return nao(`${it.nome} exige nível ${it.nivelMin}.`);
    }
  }
  for (const sl of Object.keys(eqAntes)) if (eqAntes[sl] && !(sl in a.equip)) mudouEquip = true;
  if (mudouEquip && !naGuilda(E)) return nao('O equipamento só pode ser trocado no Salão da Guilda.');
  for (const n of conta.values()) if (n < 0) return nao('Item que não existe no servidor.');
  const antes = {mochila:E.mochila, equip:eqAntes};
  E.mochila = nova; E.equip[h] = eq;
  for (const [id, n] of conta) if (n > 0 && !poeItem(E, id, n)) { E.mochila = antes.mochila; E.equip[h] = antes.equip; return nao('Mochila cheia.'); }
  return {ok:true};
};
AC.reparar = (E, a) => {
  if (!naGuilda(E)) return nao('O conserto é feito na Guilda.');
  const h = heroiDe(E, a.h), eq = E.equip[h] || {};
  const ids = [...new Set((Array.isArray(a.ids) ? a.ids : []).map(String))].filter(id =>
    Object.entries(eq).some(([sl, x]) => x === id && ehArmadura(sl, id)) || E.mochila.some(s => s && s.id === id && ehArmadura(ITENS[id]?.tipo, id)));
  let custo = 0; for (const id of ids) if (durab(E, id) < 100) custo += custoReparo(id, 100 - durab(E, id));
  if (!custo) return nao('Nada para consertar.');
  if (E.ouro < custo) return nao('Ouro insuficiente para o conserto.');
  E.ouro -= custo; for (const id of ids) E.durabilidade[id] = 100;
  return {ok:true, custo};
};
// o desgaste acontece no combate (no aparelho): o servidor só aceita durabilidade que DESCE
AC.desgaste = (E, a) => {
  for (const [id, v] of Object.entries(a.dur || {})) if (ITENS[id]) { const n = Math.max(0, Math.min(100, int(v, 100))); if (n < durab(E, id)) E.durabilidade[id] = n; }
  return {ok:true};
};
AC.morte = (E, a, c) => {
  const s = E._s, h = heroiDe(E, a.h);
  if (!noMapaDeCaca(E)) return {ok:true, perdido:{}};
  const perdido = G.perderSaque(E.mochila, E.guilda.saque); E.guilda.saque = {};
  const caveira = P.temCaveira(E.pvp, c.agora);
  if (caveira) { for (const x of E.guilda.bagSave) if (x) perdido[x.id] = (perdido[x.id] || 0) + x.n; E.guilda.bagSave = E.guilda.bagSave.map(() => null); }
  G.perderDurabilidade(E.durabilidade, armaduras(E, h));
  const k = String(a.pvp?.k || '');
  if (s.perigosa) {
    E.pvp.mortes++;
    // o saque perdido não vai mais direto para quem matou: fica numa bolsa no chão, onde o jogador caiu, e qualquer
    // caçador da mesma caçada pode revistar (o banco cria a bolsa depois que este estado é gravado). Um jogo antigo,
    // que não diz onde caiu, segue como era: o saque vai no relato para quem matou.
    const comBolsa = Number.isFinite(a.x) && Number.isFinite(a.z);
    if (s.inst && /^[0-9a-f-]{36}$/.test(k) && k !== c.uid)
      c.relatos.push({lado:'v', inst:s.inst, killer:k, vitima:c.uid, vslot:c.slot, tipo:a.pvp.tipo === 'hero' ? 'hero' : 'pk', itens:comBolsa ? {} : perdido, caveira, nome:s.nome});
    const itens = B.limparItens(perdido, id => !!ITENS[id]);
    if (comBolsa && s.inst && !B.vazia(itens)) c.bolsas.push({inst:s.inst, mapa:s.mapa, nome:s.nome, itens, x:B.coordenada(a.x), z:B.coordenada(a.z)});
  }
  s.mapa = GUILDA; s.desde = c.agora; s.perigosa = false; s.inst = null;
  return {ok:true, perdido, caveira};
};
// pegar um item da bolsa que outro jogador deixou ao morrer. Aqui só se confere a caçada e se cabe na mochila; quem
// tira da bolsa é o banco (um jogador só leva cada item) e o item chega pela caixa, como recado 'pvp_saque'
AC.bolsa_pegar = (E, a, c) => {
  const s = E._s, b = int(a.b), id = String(a.id), n = Math.max(1, Math.min(9999, int(a.n, 1)));
  if (!noMapaDeCaca(E) || !s.perigosa || !s.inst) return nao('A bolsa ficou em outra caçada.');
  if (!(b > 0) || !ITENS[id]) return nao('Item inválido.');
  if (c.pegar.length >= B.BOLSA.porPedido) return nao('Muitos itens de uma vez.');
  c.reserva ||= {mochila:E.mochila, pets:[...E.pets], montarias:[...E.montarias], pet:E.pet, montaria:E.montaria};
  if (!poeItem(c.reserva, id, n)) return nao('Mochila cheia.');
  c.pegar.push({b, inst:s.inst, id, n});
  return {ok:true};
};
AC.pvp_abate = (E, a, c) => {
  const s = E._s, v = String(a.v || '');
  if (!s.perigosa || !s.inst || !/^[0-9a-f-]{36}$/.test(v) || v === c.uid) return nao('fora da caçada Perigosa');
  c.relatos.push({lado:'k', inst:s.inst, killer:c.uid, kslot:c.slot, vitima:v, tipo:a.tipo === 'hero' ? 'hero' : 'pk', nome:s.nome});
  return {ok:true};
};
AC.pergaminho_comprar = E => {
  if (!naGuilda(E)) return nao('Compre no Salão da Guilda.');
  if (E.guilda.pergaminhos >= G.MAX_PERGAMINHOS) return nao('Você já carrega o máximo de pergaminhos.');
  if (E.ouro < G.PRECO_PERGAMINHO) return nao('Ouro insuficiente.');
  E.ouro -= G.PRECO_PERGAMINHO; E.guilda.pergaminhos++; return {ok:true};
};
AC.pergaminho_usar = (E, a, c) => {
  if (!noMapaDeCaca(E) || E.guilda.pergaminhos <= 0) return nao('Sem pergaminho.');
  E.guilda.pergaminhos--; return AC.viajar(E, {mapa:GUILDA}, c);
};
const ofertas = (E, h) => G.gerarOfertas(E.guilda, {nivel:E.nivel[h].lv, mapas:MAPAS_GUILDA, liberado:E.andares.liberado, liberadoFloresta:E.andares.floresta?.liberado || 1});
AC.contrato_aceitar = (E, a) => {
  if (!naGuilda(E)) return nao('Os contratos ficam no balcão da Guilda.');
  const r = G.aceitar(E.guilda, String(a.id), E.stats.tipos);
  if (r.ok && !E.guilda.ofertas.length) ofertas(E, heroiDe(E, a.h));
  return {ok:r.ok, msg:r.msg};
};
AC.contrato_desistir = (E, a) => ({ok:G.desistir(E.guilda, String(a.id))});
AC.contrato_entregar = (E, a) => {
  if (!naGuilda(E)) return nao('Entregue no balcão da Guilda.');
  const r = G.entregar(E.guilda, String(a.id), E.stats.tipos);
  if (r.ok) { E.ouro += r.ouro; ofertas(E, heroiDe(E, a.h)); }
  return {ok:r.ok, msg:r.msg, ouro:r.ouro, subiu:r.subiu?.nome || null};
};
AC.contrato_renovar = (E, a) => { if (!naGuilda(E)) return nao('O mural fica na Guilda.'); ofertas(E, heroiDe(E, a.h)); return {ok:true}; };
// ferreiro: banho de prata na arma (uma Barra de Prata e ouro; só no Salão da Guilda)
AC.forja_prata = (E, a) => {
  if (!naGuilda(E)) return nao('O ferreiro fica no Salão da Guilda.');
  const id = String(a.id || ''), erro = F.motivoPrata(ITENS, E, id);
  if (erro) return nao(erro);
  const custo = F.custoPrata(ITENS[id]);
  tiraItem(E, F.BARRA, 1); E.ouro -= custo; E.prata.push(id);
  return {ok:true, custo};
};
// ferreiro: propriedade numa peça de armadura (Prata, Selo Rúnico, Anticorte, Anti-impacto, Antiperfuração), um nível por vez
AC.forja_prop = (E, a) => {
  if (!naGuilda(E)) return nao('O ferreiro fica no Salão da Guilda.');
  E.props = F.propsValidas(E, ITENS);
  const r = F.subirProp(ITENS, E, String(a.id || ''), String(a.p || ''));
  return r.ok ? {ok:true, nivel:r.nivel, custo:r.custo} : nao(r.msg);
};
// alquimista (balcão de Poções): material de monstro + taxa = elixir na mochila
AC.alquimia = (E, a) => {
  if (!naGuilda(E)) return nao('O alquimista fica no Salão da Guilda.');
  const r = AQ.fazerReceita(E, ITENS, String(a.id || ''), int(a.n, 1));
  return r.ok ? {ok:true, custo:r.custo} : nao(r.msg);
};
AC.bag_guardar = (E, a) => { const r = G.guardarNaBagSave(E.guilda, E.mochila, int(a.i, -1)); return {ok:r.ok, msg:r.msg}; };
AC.bag_tirar = (E, a) => { const r = G.tirarDaBagSave(E.guilda, E.mochila, int(a.j, -1)); return {ok:r.ok, msg:r.msg}; };
AC.cacada = (E, a) => {
  const h = heroiDe(E, a.h), c = D.caçadasDo(E).find(x => x.id === a.id);
  if (!c || E.cacadas[c.id] || c.prog() < c.meta) return nao('Caçada ainda não cumprida.');
  const premios = c.premio.map(([id, q]) => [premioId(E, id, h), q]);
  const vagas = premios.filter(([id]) => !['pet', 'montaria'].includes(ITENS[id]?.tipo)).length;
  if (E.mochila.filter(x => !x).length < vagas) return nao('Libere espaço na mochila primeiro.');
  if (c.gasta && !tiraItem(E, ...c.gasta)) return nao('Faltam itens.');
  for (const [id, q] of premios) poeItem(E, id, q);
  E.ouro += c.ouro; E.cacadas[c.id] = 1;
  return {ok:true, ouro:c.ouro};
};
AC.pet = (E, a) => {
  const id = a.id ? String(a.id) : null;
  if (a.tipo === 'montaria') { if (id && !E.montarias.includes(id)) return nao('Montaria que você não tem.'); E.montaria = id; }
  else { if (id && !E.pets.includes(id)) return nao('Pet que você não tem.'); E.pet = id; }
  return {ok:true};
};
AC.heroi = (E, a) => { if (!HEROIS.includes(a.h)) return nao('Herói inválido.'); if (E.heroi !== a.h && noMapaDeCaca(E) && E._s.perigosa) return nao('Na Perigosa o herói só se troca no salão.'); E.heroi = a.h; return {ok:true}; };
AC.suprema = (E, a, c) => { if (c.agora - E._s.supremaT < LIMITES.suprema) return nao('cedo'); E._s.supremaT = c.agora; E.stats.supremas++; return {ok:true}; };
AC.ping = () => ({ok:true});
AC.reiniciar = (E, a, c) => { const n = novoEstado(E.heroi, E._s.nome); Object.keys(E).forEach(k => delete E[k]); Object.assign(E, n); E._s.desde = c.agora; return {ok:true}; };
// ferramentas da equipe: só contas que o servidor marcou como desenvolvedor (app_metadata no token)
AC.dev_item = (E, a, c) => { if (!c.dev) return nao('Só para a equipe.'); const id = String(a.id); return poeItem(E, id, Math.max(1, Math.min(99, int(a.n, 1)))) ? {ok:true} : nao('Mochila cheia.'); };
AC.dev_ouro = (E, a, c) => { if (!c.dev) return nao('Só para a equipe.'); E.ouro = Math.max(E.ouro, 1000000000); return {ok:true}; };
AC.dev_nivel = (E, a, c) => {
  if (!c.dev) return nao('Só para a equipe.');
  const h = heroiDe(E, a.h), alvo = Math.max(1, Math.min(100, int(a.lv))), nv = E.nivel[h];
  if (alvo <= nv.lv) return nao('Escolha um nível acima do atual.');
  const antes = nv.lv; E.nivel[h] = {lv:alvo, xp:0}; return {ok:true, subiu:alvo - antes};
};

// recados que outros jogadores deixaram para este personagem (crédito de PvP), aplicados antes das ações
function aplicarCaixa(E, item, c) {
  if (item?.t === 'pvp_saque') {   // itens que este personagem tirou de uma bolsa de PvP
    const ev = {t:'pvp_saque', bolsa:int(item.b), dono:String(item.nome || 'um caçador').slice(0, 16), itens:0, perdidos:0, lista:[]};
    for (const [id, q] of Object.entries(B.limparItens(item.itens, x => !!ITENS[x]))) {
      if (poeItem(E, id, q)) { ev.itens += q; ev.lista.push([id, q]); if (noMapaDeCaca(E)) E.guilda.saque[id] = (E.guilda.saque[id] || 0) + q; } else ev.perdidos += q;
    }
    return ev;
  }
  if (item?.t !== 'pvp_credito') return null;
  const p = E.pvp, ev = {t:'pvp_credito', tipo:item.tipo, contou:!!item.contou, vitima:item.nome || 'um caçador', itens:0, perdidos:0, caveira:false};
  if (item.contou) {
    if (item.tipo === 'pk') {
      const antes = P.temCaveira(p, c.agora);
      p.pk++; p.pkTemp++;
      if (antes || (item.injustos || 0) >= P.ABATES_CAVEIRA) p.caveiraAte = c.agora + P.CAVEIRA_HORAS * 3600e3;
      ev.caveira = !antes && P.temCaveira(p, c.agora);
    } else { p.hero++; p.heroTemp++; }
  }
  for (const [id, n] of Object.entries(item.itens || {})) {
    const q = Math.max(0, int(n)); if (!ITENS[id] || !q) continue;
    if (poeItem(E, id, q)) { ev.itens += q; if (noMapaDeCaca(E)) E.guilda.saque[id] = (E.guilda.saque[id] || 0) + q; } else ev.perdidos += q;
  }
  return ev;
}

// processa um pedido: aplica a caixa, depois cada ação em ordem. Devolve o novo estado, a resposta de cada ação,
// os eventos para a tela e os relatos de PvP que o banco precisa casar.
export function processar(estado, {acoes = [], lote = null, caixa = []} = {}, ctx = {}) {
  const E = completar(structuredClone(estado));
  const c = {agora:ctx.agora ?? Date.now(), rng:ctx.rng || Math.random, uid:ctx.uid || '', slot:ctx.slot ?? 0, dev:!!ctx.dev, relatos:[], bolsas:[], pegar:[], reserva:null};
  if (lote && E._s.lote === lote && E._s.loteR) return {estado:E, r:E._s.loteR, eventos:[], relatos:[], bolsas:[], pegar:[], repetido:true};
  const eventos = [];
  for (const it of caixa) { const ev = aplicarCaixa(E, it, c); if (ev) eventos.push(ev); }
  const r = [];
  for (const a of (Array.isArray(acoes) ? acoes : []).slice(0, LIMITES.acoesPorPedido)) {
    const f = Object.hasOwn(AC, a?.t) ? AC[a.t] : null;
    let res;
    try { res = f ? f(E, a, c) : nao('Ação desconhecida.'); } catch (e) { res = nao('Erro no servidor.'); }
    r.push(res);
  }
  if (lote) { E._s.lote = String(lote).slice(0, 40); E._s.loteR = r; }
  // bolsas: bolsas de PvP para criar; pegar: itens pedidos de bolsas (o banco decide quem leva)
  return {estado:E, r, eventos, relatos:c.relatos, bolsas:c.bolsas, pegar:c.pegar};
}
