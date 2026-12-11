export const RAIO_ATIVACAO = 5;

// Tendas ativam pela saída; covas e outras origens usam sua própria posição.
export function posicaoOrigem(origem) {
  return {x: origem?.sx ?? origem?.x, z: origem?.sz ?? origem?.z};
}

function posicaoValida(pos) {
  return pos != null && Number.isFinite(pos.x) && Number.isFinite(pos.z);
}

/** Retorna o herói vivo e visível mais próximo, sem alterar a origem ou os heróis. */
export function encontrarAtivador(origem, local, remotos, mapa, linhaVisivel = () => true, raio = RAIO_ATIVACAO) {
  const centro = posicaoOrigem(origem);
  if (!posicaoValida(centro) || !Number.isFinite(raio) || raio < 0) return null;

  let maisProximo = null;
  const considerar = (pos, id) => {
    if (!posicaoValida(pos)) return;
    const distancia = Math.hypot(pos.x - centro.x, pos.z - centro.z);
    if (distancia > raio || !linhaVisivel(centro, pos)) return;
    if (maisProximo === null || distancia < maisProximo.distancia) {
      maisProximo = {pos, id, distancia};
    }
  };

  if (local?.vivo) considerar(local.pos, null);
  for (const remoto of remotos ?? []) {
    if (remoto?.vivo && remoto.obj && remoto.mapa === mapa) considerar(remoto.pos, remoto.id);
  }
  return maisProximo;
}
