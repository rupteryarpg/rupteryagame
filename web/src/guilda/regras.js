// Regras da Guilda dos Aventureiros sem tela nem 3D (testadas em scripts/test-guilda.mjs).
// O salão é o lugar central: as caçadas saem do balcão de missões. Contratos são opcionais e dão ouro e pontos de
// guilda; os pontos sobem o rank, e o rank aumenta a bag save (os itens que não se perdem quando o herói morre na caçada).

export const RANKS = [
  {id:'cobre', nome:'Cobre', pontos:0, bagSave:2, cor:'#c8794a'},
  {id:'prata', nome:'Prata', pontos:150, bagSave:3, cor:'#cfd6de'},
  {id:'ouro', nome:'Ouro', pontos:500, bagSave:4, cor:'#f0c34e'},
  {id:'platina', nome:'Platina', pontos:1200, bagSave:5, cor:'#9fe7e0'},
];

import { ANDARES, AREAS_FLORESTA } from '../andares/regras.js';
// caçadas que o balcão oferece: os andares do Cemitério (o andar só aparece liberado depois do chefe de cima cair) e as
// áreas da Floresta (a área só aparece liberada depois do chefe da área anterior cair)
export const CACADAS = [
  ...ANDARES.map(a => ({mapa:a.mapa, regiao:'cemiterio', andar:a.n, monstros:[...a.monstros], rank:'cobre'})),
  ...AREAS_FLORESTA.map(a => ({mapa:a.mapa, regiao:'floresta', area:a.n, andar:a.n + 1, monstros:[...a.monstros], rank:'cobre'})),
];
// a parte da caçada que precisa estar liberada (andar no Cemitério, área na Floresta)
export const parteDaCacada = c => c.regiao === 'floresta' ? c.area : c.andar;
export function cacadaLiberada(c, liberado = 1, liberadoFloresta = 1) {
  return parteDaCacada(c) <= (c.regiao === 'floresta' ? liberadoFloresta : liberado);
}

export const NOME_MONSTRO = {Esqueleto:'esqueletos', Goblin:'goblins', GoblinFacas:'goblins das facas', GoblinBruto:'goblins brutos',
  Zumbi:'zumbis', Carnical:'carniçais', Necromante:'necromantes', Vampiro:'vampiros', GoblinXama:'xamãs goblins', Orc:'orcs',
  OrcMarreta:'orcs da marreta', Troll:'trolls', GoblinArqueiro:'goblins arqueiros', FeralLeopardo:'orcs ferais leopardo',
  FeralGorila:'orcs ferais gorila', Chitara:'Chitara'};
// força de cada monstro na recompensa do contrato
const PESO = {Esqueleto:1, Goblin:1.6, GoblinFacas:1.9, GoblinBruto:3, Zumbi:2.2, Carnical:2.8, Necromante:4.5, Vampiro:6,
  GoblinXama:3.4, Orc:4, OrcMarreta:5, Troll:6.5, GoblinArqueiro:2.2, FeralLeopardo:5, FeralGorila:6, Chitara:9};

export const SEM_COMBATE_TELEPORTE = 60; // segundos sem ser atacado para o pergaminho de retorno funcionar
export const CANAL_TELEPORTE = 3;        // segundos lendo o pergaminho (ser atacado cancela)
export const PRECO_PERGAMINHO = 60;
export const MAX_PERGAMINHOS = 5;
export const RAIO_SEGURO = 3.6;          // área segura em volta da porta de chegada de cada caçada
export const PERDA_DURABILIDADE_MORTE = 10;
export const MAX_CONTRATOS = 3;

export function novaGuilda() {
  return {v:1, pontos:0, contratos:[], ofertas:[], seq:0, pergaminhos:1, bagSave:[null, null], saque:{}, ultima:null, entregues:0};
}

// garante a estrutura (saves antigos não têm guilda; a bag save cresce com o rank)
export function completarGuilda(g) {
  const base = novaGuilda();
  if (!g || typeof g !== 'object' || g.v !== 1) g = base;
  for (const [k, v] of Object.entries(base)) if (g[k] === undefined) g[k] = v;
  if (!Array.isArray(g.contratos)) g.contratos = [];
  if (!Array.isArray(g.ofertas)) g.ofertas = [];
  if (!Array.isArray(g.bagSave)) g.bagSave = [null, null];
  if (!g.saque || typeof g.saque !== 'object') g.saque = {};
  g.pontos = Math.max(0, Math.floor(Number(g.pontos) || 0));
  g.pergaminhos = Math.max(0, Math.min(MAX_PERGAMINHOS, Math.floor(Number(g.pergaminhos) || 0)));
  const vagas = rankDe(g.pontos).bagSave;
  while (g.bagSave.length < vagas) g.bagSave.push(null);
  return g;
}

export function rankDe(pontos) {
  let r = RANKS[0];
  for (const k of RANKS) if (pontos >= k.pontos) r = k;
  return r;
}
export function proximoRank(pontos) { return RANKS.find(k => k.pontos > pontos) || null; }
export const rankIndice = id => RANKS.findIndex(r => r.id === id);

// ---- contratos: "cace N de um monstro" num mapa de caça. O progresso vem da contagem de abates por tipo do save.
export function gerarOfertas(g, {nivel = 1, mapas = {}, liberado = 1, liberadoFloresta = 1, sorte = Math.random} = {}) {
  const ri = rankIndice(rankDe(g.pontos).id);
  const lista = [];
  for (const c of CACADAS) {
    if (rankIndice(c.rank) > ri || !cacadaLiberada(c, liberado, liberadoFloresta)) continue;
    const m = mapas[c.mapa]; if (!m) continue;
    if (nivel + 4 < (m.nivel || 1)) continue; // longe demais do nível do herói
    for (const tipo of c.monstros) lista.push({mapa:c.mapa, tipo, andar:c.andar});
  }
  const usados = new Set(g.contratos.map(k => k.tipo));
  const livres = lista.filter(x => !usados.has(x.tipo));
  const ofertas = [];
  while (ofertas.length < 3 && livres.length) {
    const i = Math.floor(sorte() * livres.length), x = livres.splice(i, 1)[0];
    const meta = [20, 30, 45][Math.floor(sorte() * 3)];
    ofertas.push(contrato(g, x.mapa, x.tipo, meta, x.andar));
  }
  // com poucos monstros liberados (no começo só há esqueletos), o mural repete o monstro em tamanhos diferentes
  for (const meta of [20, 45, 80]) {
    if (ofertas.length >= 3 || !lista.length) break;
    const x = lista[Math.floor(sorte() * lista.length)];
    if (!ofertas.some(o => o.tipo === x.tipo && o.meta === meta) && !g.contratos.some(c => c.tipo === x.tipo && c.meta === meta)) ofertas.push(contrato(g, x.mapa, x.tipo, meta, x.andar));
  }
  g.ofertas = ofertas;
  return ofertas;
}

export function contrato(g, mapa, tipo, meta, andar = 1) {
  const p = (PESO[tipo] || 1) * (1 + .35 * (andar - 1)); // mais fundo, mais recompensa
  return {id:'c' + (++g.seq), mapa, tipo, meta, ouro:Math.round(meta * p * 3.2), pontos:Math.max(5, Math.round(meta * p * .5)), base:null};
}

export function aceitar(g, id, abatesPorTipo) {
  if (g.contratos.length >= MAX_CONTRATOS) return {ok:false, msg:`No máximo ${MAX_CONTRATOS} contratos ao mesmo tempo.`};
  const i = g.ofertas.findIndex(o => o.id === id); if (i < 0) return {ok:false, msg:'Esse contrato não está mais no mural.'};
  const c = g.ofertas.splice(i, 1)[0];
  c.base = abatesPorTipo?.[c.tipo] || 0;
  g.contratos.push(c);
  return {ok:true, msg:`Contrato aceito: cace ${c.meta} ${NOME_MONSTRO[c.tipo] || c.tipo}.`, contrato:c};
}

export function progresso(c, abatesPorTipo) {
  return Math.max(0, Math.min(c.meta, (abatesPorTipo?.[c.tipo] || 0) - (c.base || 0)));
}

export function desistir(g, id) {
  const i = g.contratos.findIndex(c => c.id === id); if (i < 0) return false;
  g.contratos.splice(i, 1); return true;
}

// entrega no balcão: paga ouro e pontos; o rank novo aumenta a bag save
export function entregar(g, id, abatesPorTipo) {
  const i = g.contratos.findIndex(c => c.id === id); if (i < 0) return {ok:false, msg:'Contrato não encontrado.'};
  const c = g.contratos[i];
  if (progresso(c, abatesPorTipo) < c.meta) return {ok:false, msg:'O contrato ainda não foi cumprido.'};
  const antes = rankDe(g.pontos);
  g.contratos.splice(i, 1);
  g.pontos += c.pontos; g.entregues = (g.entregues || 0) + 1;
  const depois = rankDe(g.pontos);
  while (g.bagSave.length < depois.bagSave) g.bagSave.push(null);
  return {ok:true, ouro:c.ouro, pontos:c.pontos, subiu:depois.id !== antes.id ? depois : null,
    msg:`Contrato entregue: +${c.ouro} ouro e +${c.pontos} pontos de guilda.`};
}

// ---- morte na caçada: o saque pego nesta caçada sai da mochila (menos o que está na bag save)
// mochila: lista de {id, n} ou null; saque: {id: quantidade pega desde que entrou}
export function perderSaque(mochila, saque) {
  const perdido = {};
  for (const [id, qtd] of Object.entries(saque || {})) {
    let falta = Math.max(0, Math.floor(qtd));
    for (let i = mochila.length - 1; i >= 0 && falta > 0; i--) {
      const s = mochila[i]; if (!s || s.id !== id) continue;
      const k = Math.min(falta, s.n); s.n -= k; falta -= k; perdido[id] = (perdido[id] || 0) + k;
      if (s.n <= 0) mochila[i] = null;
    }
  }
  return perdido;
}

// ---- bag save: move um item inteiro (a pilha) entre a mochila e a bag save
export function guardarNaBagSave(g, mochila, i) {
  const s = mochila[i]; if (!s) return {ok:false, msg:'Escolha um item da mochila.'};
  const vagas = rankDe(g.pontos).bagSave, j = g.bagSave.findIndex((x, k) => !x && k < vagas);
  if (j < 0) return {ok:false, msg:`A bag save está cheia (${vagas} espaços no rank ${rankDe(g.pontos).nome}).`};
  g.bagSave[j] = {id:s.id, n:s.n}; mochila[i] = null;
  // o que foi guardado deixa de contar como saque em risco
  if (g.saque[s.id]) { g.saque[s.id] = Math.max(0, g.saque[s.id] - s.n); if (!g.saque[s.id]) delete g.saque[s.id]; }
  return {ok:true, msg:'Guardado na bag save.'};
}
export function tirarDaBagSave(g, mochila, j) {
  const s = g.bagSave[j]; if (!s) return {ok:false, msg:'Espaço vazio.'};
  const i = mochila.indexOf(null); if (i < 0) return {ok:false, msg:'A mochila está cheia.'};
  mochila[i] = {id:s.id, n:s.n}; g.bagSave[j] = null;
  return {ok:true, msg:'Voltou para a mochila.'};
}

// ---- durabilidade: perda na morte e conserto (só na guilda)
export function perderDurabilidade(durabilidade, ids, pontos = PERDA_DURABILIDADE_MORTE) {
  for (const id of ids) durabilidade[id] = Math.max(0, Math.min(100, Number(durabilidade[id] ?? 100)) - pontos);
}

// ---- analisador de caçada: soma o que o jogo mede (rpMed) desde a chegada no mapa
export function novaSessao(mapa, agora) {
  return {mapa, inicio:agora, tempo:0, xp:0, ouro:0, vendas:0, abates:0, poVida:0, poMana:0, custoPocoes:0, reparos:0, mortes:0, recebido:0, dano:0};
}
export function somarSessao(s, campo, valor) {
  if (!s || !(campo in s) || campo === 'mapa' || campo === 'inicio' || !Number.isFinite(valor) || valor <= 0) return;
  s[campo] += valor;
}
export function resumoSessao(s) {
  const h = Math.max(s.tempo, 1) / 3600, lucro = s.ouro + s.vendas - s.custoPocoes - s.reparos;
  const porHora = v => s.tempo >= 10 ? Math.round(v / h) : null;
  return {tempo:s.tempo, xp:s.xp, xpHora:porHora(s.xp), ouro:s.ouro + s.vendas, lucro, lucroHora:porHora(lucro),
    abates:s.abates, poVida:s.poVida, poMana:s.poMana, mortes:s.mortes};
}

export function fmtTempo(seg) {
  seg = Math.max(0, Math.floor(seg));
  const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
