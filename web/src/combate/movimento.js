// Distâncias em metros e tempos em segundos. O clipe só determina o ritmo visual;
// nenhuma velocidade de jogo depende da malha, do nível ou do alvo perseguido.
export const MOVIMENTO = Object.freeze({
  corrida:2.5, caminhada:1.35, combateMultiplicador:1, combateMax:2.6,
  combateSegundos:6, bonusMax:15, slowMultiplicador:.65, slowMax:2,
  controleImunidade:2, atordoamentoMax:3, mobilidadeRecargaMin:6,
  leashAberto:14, leashGrade:18, semAlvoMax:6,
});

const PERSEGUICAO = Object.freeze({
  Esqueleto:2.35, Goblin:2.35, GoblinFacas:2.4, GoblinBruto:2.3,
  Zumbi:2.3, Carnical:2.4, Necromante:2.2,
});

export function velocidadePerseguicao(tipo) {
  return PERSEGUICAO[tipo] ?? 2.35;
}

export function velocidadeHeroi(atributos, {caminhando = false, combate = false, montado = false, buff = 1} = {}) {
  // A corrida conserva uma pequena vantagem sobre a perseguição. O preparo
  // parado dos ataques permite ao inimigo recuperar terreno quando o herói luta.
  const bonus = Math.max(0, Math.min(MOVIMENTO.bonusMax, Number(atributos?.vel) || 0));
  const montaria = montado && !combate ? Math.max(0, Number(atributos?.velMontaria) || 0) : 0;
  const base = caminhando ? MOVIMENTO.caminhada : MOVIMENTO.corrida;
  const velocidade = base * (1 + (bonus + montaria) / 100) * Math.max(0, Number(buff) || 0);
  return combate ? Math.min(MOVIMENTO.combateMax, velocidade * MOVIMENTO.combateMultiplicador) : velocidade;
}

// As evasões têm uma janela real de aproximação, inclusive com recarga equipada.
// O modo de teste sem recarga continua sendo decidido pelo chamador.
export function recargaHabilidade(nome, indice, cdBase, reducao = 0) {
  const cd = Math.max(0, cdBase) * (1 - Math.max(0, Math.min(40, reducao)) / 100);
  return indice === 1 && (nome === 'Cowboy' || nome === 'Arqueira')
    ? Math.max(MOVIMENTO.mobilidadeRecargaMin, cd) : cd;
}
