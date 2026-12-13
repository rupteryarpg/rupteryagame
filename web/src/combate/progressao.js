// Progressão dos encontros. Nenhum cálculo consulta o herói, o mapa global ou a rede.
import { RITMO_HUNT } from './ritmo-hunt.js'; // hunts cheias: cada monstro com um pouco menos de vida, dano e XP
export const NIVEL_MAXIMO = 50;

export const FAIXAS_MAPAS = Object.freeze({
  cemiterio:Object.freeze([1, 10]),
  floresta:Object.freeze([10, 24]),
  catacumba:Object.freeze([25, 50])
});

export const FAIXAS_INIMIGOS = Object.freeze({
  Esqueleto:Object.freeze([1, 10]),
  Goblin:Object.freeze([10, 24]),
  GoblinFacas:Object.freeze([10, 24]),
  GoblinBruto:Object.freeze([10, 24]),
  Zumbi:Object.freeze([25, 38]),
  Carnical:Object.freeze([30, 45]),
  Necromante:Object.freeze([40, 50])
});

const PERFIS = Object.freeze(Object.fromEntries(Object.entries({
  Esqueleto:{vida:1, dano:1, armadura:.7, xp:1},
  Goblin:{vida:1.05, dano:1, armadura:1, xp:1},
  GoblinFacas:{vida:.85, dano:.60, armadura:1, xp:1},
  GoblinBruto:{vida:2.5, dano:2, armadura:2.5, xp:2.5},
  Zumbi:{vida:1.15, dano:1.15, armadura:1, xp:1},
  // Facas e Carniçal possuem dois eventos de acerto: este fator é POR ACERTO.
  Carnical:{vida:1, dano:.60, armadura:1, xp:1},
  Necromante:{vida:1.2, dano:1.25, armadura:.8, xp:1.5}
}).map(([nome, perfil]) => [nome, Object.freeze(perfil)])));

function nivelInteiro(nivel) {
  if (!Number.isFinite(nivel)) throw new TypeError('O nível deve ser um número finito.');
  return Math.max(1, Math.min(NIVEL_MAXIMO, Math.trunc(nivel)));
}

function faixaNormalizada(faixa) {
  if (faixa === undefined || faixa === null) return [1, NIVEL_MAXIMO];
  const valores = Array.isArray(faixa) ? faixa : [faixa, faixa];
  if (valores.length !== 2 || !valores.every(Number.isFinite)) {
    throw new TypeError('A faixa deve ser um nível ou um par [mínimo, máximo].');
  }
  if (valores[0] > valores[1]) throw new RangeError('O mínimo da faixa excede o máximo.');
  return valores.map(nivelInteiro);
}

/**
 * Sorteia um nível inteiro na INTERSEÇÃO das faixas do tipo e da origem.
 * Ex.: tipo [40,50], origem [40,45] nunca gera 46–50.
 * O gerador é injetável; não há ajuste conforme o nível de quem ativou o encontro.
 */
export function nivelDeInimigo(tipoFaixa, origemFaixa, random = Math.random) {
  const tipo = faixaNormalizada(tipoFaixa), origem = faixaNormalizada(origemFaixa);
  const min = Math.max(tipo[0], origem[0]), max = Math.min(tipo[1], origem[1]);
  if (min > max) throw new RangeError('As faixas do inimigo e da origem não se intersectam.');
  if (min === max) return min;
  const valor = random();
  if (!Number.isFinite(valor)) throw new TypeError('O sorteio deve retornar um número finito.');
  const u = Math.max(0, Math.min(1 - Number.EPSILON, valor));
  return min + Math.floor(u * (max - min + 1));
}

function pontoOrigem(origem) {
  const x = Number.isFinite(origem?.sx) ? origem.sx : origem?.x;
  const z = Number.isFinite(origem?.sz) ? origem.sz : origem?.z;
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new TypeError('A origem precisa de posição x/z.');
  return {x, z};
}

/**
 * Faixa permanente do ponto no mapa. `inicio` aceita [x,z,rotação] ou {x,z};
 * `limites` contém as meias extensões {x,z}, como nos JSONs dos mapas.
 * Uma faixa explícita é preservada dentro dos limites do mapa. Isso migra
 * as tocas antigas [20,20] para [25,25], sem alterar o objeto de origem.
 */
export function faixaNivelOrigem(mapaId, origem, inicio, limites) {
  const mapa = FAIXAS_MAPAS[mapaId];
  if (!mapa) throw new RangeError(`Mapa de caça desconhecido: ${mapaId}`);
  if (origem?.nivel !== undefined && origem.nivel !== null) {
    return faixaNormalizada(origem.nivel).map(n => Math.max(mapa[0], Math.min(mapa[1], n)));
  }
  if (mapaId === 'catacumba') {
    const faixa = FAIXAS_INIMIGOS[origem?.tipo] || mapa;
    return faixa.map(n => Math.max(mapa[0], Math.min(mapa[1], n)));
  }

  const p = pontoOrigem(origem);
  const ix = Array.isArray(inicio) ? inicio[0] : inicio?.x;
  const iz = Array.isArray(inicio) ? inicio[1] : inicio?.z;
  if (![ix, iz, limites?.x, limites?.z].every(Number.isFinite) || limites.x <= 0 || limites.z <= 0) {
    throw new TypeError('Informe o início e os limites positivos do mapa.');
  }
  if (mapaId === 'cemiterio') {
    // A entrada central é fácil; as alas laterais e as criptas do fundo avançam.
    const diagonal = Math.hypot(Math.abs(ix) + limites.x, Math.abs(iz) + limites.z);
    const distancia = Math.hypot(p.x - ix, p.z - iz) / diagonal;
    if (distancia < .16) return [1, 3];
    if (distancia < .30) return [4, 6];
    if (distancia < .55) return [7, 8];
    return [9, 10];
  }
  // A floresta atual avança para -z. Usa a saída da tenda, não o seu centro.
  const profundidade = (iz - p.z) / (Math.abs(iz) + limites.z);
  if (profundidade < .55) return [10, 14];
  if (profundidade < .78) return [15, 19];
  return [20, 24];
}

// Evita que a representação binária de fatores como 1,15 transforme 126,5 em 126.
const arredondar = n => Math.round(n + Number.EPSILON * Math.max(1, Math.abs(n)));

/**
 * Perfil de combate puro. O fator de espécie entra antes do arredondamento final.
 * `armadura` são pontos: a mitigação depende do nível do atacante em atributos.js.
 * Velocidade, alcance, animação e número de acertos continuam no perfil de IA.
 */
export function calcularInimigo(tipo, nivel = 1) {
  const perfil = PERFIS[tipo];
  if (!perfil) throw new RangeError(`Tipo de inimigo desconhecido: ${tipo}`);
  nivel = nivelInteiro(nivel);
  const d = nivel - 1;
  return {
    nivel,
    vida:arredondar((110 + 13 * d + .10 * d * d) * perfil.vida * RITMO_HUNT.vida),
    dano:arredondar((9 + 1.9 * d) * perfil.dano * RITMO_HUNT.dano),
    armadura:arredondar((4 + .8 * nivel) * perfil.armadura * 100) / 100,
    xp:Math.max(1, arredondar((18 + 4 * d) * perfil.xp * RITMO_HUNT.xp))
  };
}

/**
 * Multiplicador comum de XP, ouro e chance de saque de inimigos obsoletos.
 * Até cinco níveis abaixo: 100%. Aos vinte abaixo: 5%, sem cair mais.
 * Inimigos acima do herói não concedem multiplicador adicional.
 * Aplique uma vez a cada recompensa; para saque, multiplique a probabilidade.
 */
export function fatorRecompensa(nivelInimigo, nivelHeroi) {
  if (!Number.isFinite(nivelHeroi)) throw new TypeError('O nível do herói deve ser um número finito.');
  // Saves anteriores permitem heróis acima de 50; não rejuvenescer esse herói
  // no cálculo de obsolescência. Apenas os NPCs têm faixa global de 1 a 50.
  const diferenca = Math.max(1, Math.trunc(nivelHeroi)) - nivelInteiro(nivelInimigo);
  if (diferenca <= 5) return 1;
  if (diferenca >= 20) return .05;
  return 1 - (diferenca - 5) * .95 / 15;
}
