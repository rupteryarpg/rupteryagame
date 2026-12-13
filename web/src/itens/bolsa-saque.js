// Saque dos monstros: UMA bolsa por monstro morto. Tudo o que cai junto (mesmo lugar, mesmo instante) entra na mesma
// bolsa; ao passar por cima, o herói pega os itens um a um (cada um continua sendo um saque separado no servidor, que
// confere e entrega cada um). Regras puras, testadas em scripts/test-bolsa-saque.mjs; o patch-bolsa-saque liga ao jogo.
export const JUNTO_TEMPO = .35;    // s: o que cai até aqui depois do primeiro item vai na mesma bolsa
export const JUNTO_DIST = .1;      // distância entre os pontos de queda (o lugar do monstro, não o da bolsa)
export const PAUSA_ITEM = .22;     // s entre um item e o próximo da mesma bolsa (os avisos não se amontoam)

/** A bolsa ainda fechada que recebeu saque do mesmo monstro agora há pouco, ou null. */
export function bolsaJunto(drops, p, T) {
  for (const d of drops || []) {
    if (d.aberta || !d.origem || T - d.t0 > JUNTO_TEMPO || T < d.t0) continue;
    if (Math.hypot(d.origem.x - p.x, d.origem.z - p.z) <= JUNTO_DIST) return d;
  }
  return null;
}
/** Põe mais um item na bolsa (vai para a fila; o da vez continua em d.id/d.srv). */
export function guardar(d, id, srv = null) { (d.resto ||= []).push({id, srv}); return d; }
/** O item da vez foi pego: passa para o próximo. true se ainda havia item (a bolsa continua fechada). */
export function proximo(d, T) {
  const n = d.resto?.shift();
  if (!n) return false;
  d.id = n.id; d.srv = n.srv; d.pedindo = false; d.esperaAte = T + PAUSA_ITEM;
  return true;
}
export const itensNaBolsa = d => (d?.aberta ? 0 : 1 + (d?.resto?.length || 0));
