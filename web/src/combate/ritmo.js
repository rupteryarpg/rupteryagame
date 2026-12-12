// Ritmo do combate: cadência do ataque básico de cada herói e os tetos que valem para todos.
// Os atiradores (Cowboy e Arqueira) atiram mais vezes por segundo que os de corpo a corpo (Ninja, Monge e Guerreiro);
// cada golpe do corpo a corpo bate mais forte para compensar. Os magos ficam no meio.
// Os tetos valem para qualquer fonte: itens, conjuntos, pet, montaria e efeitos de habilidade.
export const LIMITES_RITMO = Object.freeze({
  ataquesPorSegundoMax:2,   // nenhum herói ataca mais que 2 vezes por segundo
  velAtqBonusMax:100,       // a velocidade de ataque somada dos itens para em +100%
  movimentoMax:4,           // ninguém anda mais que 4 m/s (herói a pé ou montado, monstro perseguindo)
});

export const CATEGORIA_RITMO = Object.freeze({
  Cowboy:'atirador', Arqueira:'atirador',
  Ninja:'corpo', Monge:'corpo', Guerreiro:'corpo',
  Mago:'magia', Druida:'magia',
});

// ataques por segundo sem itens, e o coeficiente do básico (fração do dano base 30 por golpe)
export const RITMO_BASICO = Object.freeze({
  Cowboy:   {ataquesBase:.95, coefBasico:.41},
  Arqueira: {ataquesBase:.90, coefBasico:.43},
  Ninja:    {ataquesBase:.85, coefBasico:.61},
  Monge:    {ataquesBase:.80, coefBasico:.71},
  Guerreiro:{ataquesBase:.70, coefBasico:.73},
  Mago:     {ataquesBase:.75, coefBasico:.45},
  Druida:   {ataquesBase:.75, coefBasico:.44},
});

const numero = v => Number.isFinite(Number(v)) ? Number(v) : 0;

/** Bônus de velocidade de ataque dos itens, já no teto. */
export function limitarBonusAtaque(velAtq) {
  return Math.max(0, Math.min(LIMITES_RITMO.velAtqBonusMax, numero(velAtq)));
}

/** Ataques por segundo finais: base × (1 + bônus), nunca acima do teto do jogo. */
export function ataquesPorSegundo(base, velAtq = 0) {
  const bruto = Math.max(0, numero(base)) * (1 + limitarBonusAtaque(velAtq) / 100);
  return Math.min(LIMITES_RITMO.ataquesPorSegundoMax, bruto);
}

/** Velocidade de movimento em m/s, nunca acima do teto do jogo. */
export function limitarMovimento(metrosPorSegundo) {
  return Math.max(0, Math.min(LIMITES_RITMO.movimentoMax, numero(metrosPorSegundo)));
}
