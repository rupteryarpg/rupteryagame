// Ranking de Poder e de Nível: regras puras (testadas em scripts/test-ranking.mjs). Quem calcula e ordena é o servidor
// (Edge Function rp-ranking + rp_srv_ranking_top); aqui ficam o pedido, os filtros por classe e a mesma ordem para o
// modo sem servidor e para os testes.
//
// Cada personagem aparece UMA vez por ranking, com o herói que vale mais naquele ranking. No filtro de uma classe
// (Lutador, Atirador...), conta só o melhor herói daquela classe: um personagem com Monge 40 aparece em Lutador mesmo
// jogando de Cowboy agora.
export const TIPOS = Object.freeze({
  poder:{nome:'Poder', desc:'Poder com o equipamento vestido, conjuntos, pet e montaria (elixires não contam).'},
  nivel:{nome:'Nível', desc:'Nível do herói; no empate, quem tem mais experiência.'},
});
export const LIMITE = 100;

// classes do filtro: Geral + as funções da tela de personagens (FUNCOES/PERSONAGENS de src/lobby/personagens.js)
export function categorias(PERSONAGENS, FUNCOES) {
  const lista = [{nome:'Geral', herois:null}];
  for (const f of FUNCOES || []) {
    if (f.nome === 'Todas') continue;
    const herois = (PERSONAGENS || []).filter(p => p.funcao === f.nome).map(p => p.nome);
    if (herois.length) lista.push({nome:f.nome, herois});
  }
  return lista;
}

// o pedido que vem do navegador, conferido (o servidor só confia nisto)
export function pedidoRanking(b, HEROIS) {
  const tipo = b?.tipo === 'nivel' ? 'nivel' : b?.tipo === 'poder' ? 'poder' : null;
  if (!tipo) return null;
  let herois = null;
  if (b.herois != null) {
    if (!Array.isArray(b.herois) || !b.herois.length || b.herois.length > 12) return null;
    herois = [...new Set(b.herois.map(String))];
    if (herois.some(h => !HEROIS.includes(h))) return null;
  }
  const limite = Math.max(1, Math.min(LIMITE, Math.floor(Number(b.limite) || LIMITE)));
  return {tipo, herois, limite};
}

// mesma ordem do SQL: poder (nível, xp no empate) ou nível (xp, poder no empate); por fim o nome
const chave = (l, tipo) => tipo === 'nivel' ? [l.nivel, l.xp || 0, l.poder] : [l.poder, l.nivel, l.xp || 0];
export function comparar(a, b, tipo) {
  const x = chave(a, tipo), y = chave(b, tipo);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
  return String(a.nome).localeCompare(String(b.nome), 'pt-BR');
}
/** personagens: [{id, nome, linhas:[{heroi, nivel, xp, poder}]}] → lista ordenada com pos (o melhor herói de cada um). */
export function ordenar(personagens, tipo, herois = null) {
  const melhor = [];
  for (const p of personagens || []) {
    const ls = (p.linhas || []).filter(l => !herois || herois.includes(l.heroi)).map(l => ({...l, nome:p.nome, id:p.id}));
    if (ls.length) melhor.push(ls.sort((a, b) => comparar(a, b, tipo))[0]);
  }
  return melhor.sort((a, b) => comparar(a, b, tipo)).map((l, i) => ({pos:i + 1, ...l}));
}

export const numero = n => Math.max(0, Math.round(Number(n) || 0)).toLocaleString('pt-BR');
export const medalha = pos => pos === 1 ? 'ouro' : pos === 2 ? 'prata' : pos === 3 ? 'bronze' : '';
