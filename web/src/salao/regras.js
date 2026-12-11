// Salão da Guilda compartilhado: quem está no salão entra num "salão" numerado (um canal da rede) e vê os outros
// jogadores que estão nele. O jogo enche um salão até o total e só então abre o seguinte. Cada jogador anuncia no
// lobby da rede (a presença que todo mundo online recebe) o número do salão em que está: é por aí que quem chega
// escolhe onde tentar, e ao entrar confere a lotação no próprio canal do salão (se estiver cheio, tenta o seguinte).
export const SALAO_MAX = 12;             // jogadores por salão (cada um é um herói inteiro na tela: pesa no celular)
export const ENVIO_ANDANDO_MS = 150;     // posição no salão enquanto o herói se mexe
export const ENVIO_PARADO_MS = 1000;     // e parado: só para os outros saberem que continua ali
export const canalSalao = n => 'salao-' + n;

// lobby: a lista da presença (um por jogador online, com sl = salão em que está). Devolve Map(número -> jogadores).
export function contarSaloes(lobby) {
  const c = new Map();
  for (const p of lobby || []) { const n = p?.sl; if (Number.isInteger(n) && n > 0) c.set(n, (c.get(n) || 0) + 1); }
  return c;
}
// O salão em que quem chega deve tentar entrar: o preferido (onde o grupo já está) se tiver vaga; senão o mais cheio
// que ainda tem vaga (assim os salões enchem um de cada vez; no empate, o de menor número); se todos estão cheios, o
// primeiro número livre. cheios: salões que quem chega já tentou e encontrou lotados (a presença do lobby pode estar
// atrasada; a lotação de verdade só se vê dentro do canal do salão).
export function escolherSalao(lobby, max = SALAO_MAX, preferido = 0, cheios = new Set()) {
  const c = contarSaloes(lobby);
  if (preferido > 0 && !cheios.has(preferido) && (c.get(preferido) || 0) < max) return preferido;
  let melhor = 0, cheio = -1;
  for (const [n, q] of c) if (!cheios.has(n) && q < max && (q > cheio || q === cheio && n < melhor)) { melhor = n; cheio = q; }
  if (melhor) return melhor;
  let n = 1;
  while (c.has(n) || cheios.has(n)) n++;
  return n;
}
