// Alquimia: no balcão de Poções do Salão da Guilda o alquimista junta material de monstro (ossos, velas, ectoplasma e o
// saque de lucro) num elixir. Beber dá um efeito por alguns minutos (resistência mágica, armadura, velocidade de ataque,
// crítico, dano, mana). Usado pelo jogo (src/main.js, via patch-lucro.cjs) e pelo servidor (motor.js, gerar-dados.mjs).
const MIN = 60;
const E = (nome, rar, ic, preco, efeito, dura, txt) => ({nome, tipo:'consumivel', rar, ic, pilha:10, alquimia:true, preco, usar:{efeito, dura}, txt});
const LISTA = {
  elixir_resistencia:E('Poção de Resistência Mágica', 'incomum', 'SM_Item_Elixir_Resist_01', 35, {resMagica:40}, 5 * MIN,
    'Pó de necromante dissolvido em cera de cova. Segura raio sombrio, magia de necromante e mordida de vampiro.'),
  elixir_osso:E('Elixir Pele de Osso', 'incomum', 'SM_Item_Elixir_Bone_01', 30, {defesa:40}, 5 * MIN,
    'Ossos moídos e crânio fervido. A pele fica dura feito tampa de caixão.'),
  tonico_carnical:E('Tônico do Carniçal', 'raro', 'SM_Item_Elixir_Ghoul_01', 40, {velAtq:12}, 5 * MIN,
    'Tem gosto do que o carniçal comia. Os braços não param quietos.'),
  colirio_olho:E('Colírio do Olho Morto', 'raro', 'SM_Item_Elixir_Eye_01', 45, {critico:8}, 5 * MIN,
    'Uma gota em cada olho e você enxerga a junta da armadura de longe.'),
  elixir_sangue:E('Elixir de Sangue Antigo', 'epico', 'SM_Item_Elixir_Blood_01', 90, {dano:15}, 5 * MIN,
    'Sangue de vampiro com presa moída. Força de quem não morre, por um tempo.'),
  essencia_espectral:E('Essência Espectral', 'epico', 'SM_Item_Elixir_Spirit_01', 70, {regen:3, recarga:10}, 5 * MIN,
    'Ectoplasma destilado com tinta de grimório. A mana volta sozinha e as magias esfriam mais rápido.'),
};
export const ELIXIRES = Object.freeze(LISTA);
export const PRECO_ALQUIMIA = Object.freeze(Object.fromEntries(Object.entries(LISTA).map(([id, it]) => [id, it.preco])));
// receitas: o que gasta (só da mochila) e a taxa do alquimista, para fazer 1 elixir
export const RECEITAS = Object.freeze([
  {id:'elixir_resistencia', de:{po_necromante:2, osso:3, vela:1}, ouro:15},
  {id:'elixir_osso', de:{osso:6, cranio_rachado:2}, ouro:15},
  {id:'tonico_carnical', de:{garra_carnical:3, carne_podre:2}, ouro:20},
  {id:'colirio_olho', de:{olho_zumbi:2, vela:1}, ouro:20},
  {id:'elixir_sangue', de:{frasco_sangue:1, dente_vampiro:2}, ouro:30},
  {id:'essencia_espectral', de:{ectoplasma:1, pagina_grimorio:2, po_necromante:1}, ouro:25},
].map(r => Object.freeze(r)));
const MOCHILA_MAX = 99;

export function itensDeAlquimia(ITENS) {
  for (const [id, it] of Object.entries(LISTA)) { const {preco, ...resto} = it; ITENS[id] = {...resto, usar:{...resto.usar, efeito:{...resto.usar.efeito}}}; }
  return ITENS;
}
export const receita = id => RECEITAS.find(r => r.id === id) || null;
// quantos tem na mochila (o alquimista não mexe no que está vestido nem na bag save)
export function naMochila(estado, id) { return (estado?.mochila || []).reduce((n, s) => n + (s?.id === id ? s.n : 0), 0); }
// quantos dá para fazer agora (material e ouro; o espaço na mochila é conferido ao fazer)
export function quantosDa(estado, id) {
  const r = receita(id); if (!r) return 0;
  let n = Math.floor((Number(estado?.ouro) || 0) / Math.max(1, r.ouro));
  for (const [m, q] of Object.entries(r.de)) n = Math.min(n, Math.floor(naMochila(estado, m) / q));
  return Math.max(0, n);
}
// faz `vezes` elixires: tira o material, cobra o ouro e põe o elixir na mochila. Não muda nada se faltar algo.
export function fazerReceita(estado, ITENS, id, vezes = 1) {
  const r = receita(id), it = r && ITENS[id];
  if (!r || !it) return {ok:false, msg:'Receita desconhecida.'};
  if (!Number.isInteger(vezes) || vezes < 1 || vezes > 10) return {ok:false, msg:'Quantidade inválida.'};
  for (const [m, q] of Object.entries(r.de)) {
    const falta = q * vezes - naMochila(estado, m);
    if (falta > 0) return {ok:false, msg:`Falta ${falta} × ${ITENS[m]?.nome || m}.`};
  }
  const custo = r.ouro * vezes;
  if (!Number.isFinite(estado.ouro) || estado.ouro < custo) return {ok:false, msg:`Faltam ${custo - (Number(estado.ouro) || 0)} de ouro.`};
  const mochila = estado.mochila.map(s => s ? {...s} : null);
  for (const [m, q] of Object.entries(r.de)) {   // tira do fim para o começo, como quem pega da pilha mais nova
    let falta = q * vezes;
    for (let i = mochila.length - 1; i >= 0 && falta; i--) if (mochila[i]?.id === m) { const k = Math.min(falta, mochila[i].n); mochila[i].n -= k; falta -= k; if (!mochila[i].n) mochila[i] = null; }
  }
  const pilha = Math.max(1, Math.min(MOCHILA_MAX, it.pilha || 1));
  let falta = vezes;
  for (const s of mochila) { if (s?.id === id && s.n < pilha) { const k = Math.min(falta, pilha - s.n); s.n += k; falta -= k; } if (!falta) break; }
  while (falta) { const i = mochila.indexOf(null); if (i < 0) return {ok:false, msg:'Mochila cheia. Libere espaço antes.'}; const k = Math.min(falta, pilha); mochila[i] = {id, n:k}; falta -= k; }
  estado.mochila.splice(0, estado.mochila.length, ...mochila); estado.ouro -= custo;
  return {ok:true, custo, msg:`Pronto: ${vezes > 1 ? vezes + ' × ' : ''}${it.nome}. -${custo} ouro.`};
}
// efeitos: {id do elixir: quando acaba (ms)}. Beber de novo o mesmo renova o tempo (não soma).
export function beber(efeitos, ITENS, id, agora) {
  const u = ITENS[id]?.usar; const e = limparEfeitos(efeitos, ITENS, agora);
  if (u?.efeito && u.dura > 0) e[id] = agora + u.dura * 1000;
  return e;
}
export function limparEfeitos(efeitos, ITENS, agora) {
  const e = {};
  if (efeitos && typeof efeitos === 'object') for (const [id, fim] of Object.entries(efeitos)) {
    const u = ITENS[id]?.usar;
    if (u?.efeito && Number.isFinite(fim) && fim > agora && fim <= agora + (u.dura + 60) * 1000) e[id] = fim;
  }
  return e;
}
// os atributos que valem agora (somados aos do equipamento)
export function efeitosAtivos(efeitos, ITENS, agora) {
  return Object.entries(limparEfeitos(efeitos, ITENS, agora)).map(([id]) => ITENS[id].usar.efeito);
}
export function restante(fim, agora) { const s = Math.max(0, Math.ceil((fim - agora) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
