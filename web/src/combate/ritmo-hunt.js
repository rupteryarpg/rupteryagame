// Ritmo das caçadas, na pegada do Tibia: o lugar de caça já está cheio quando a gente chega, os bandos andam juntos e
// voltam inteiros, e o monstro renasce longe de quem caça (no Tibia, nada nasce a menos de 7 quadrados de um jogador),
// para a rota dar a volta e encontrar tudo de pé de novo. Com mais monstros e lutas mais curtas, cada monstro dá menos
// XP e bate menos, para o ganho por hora não explodir. Sem tela e sem 3D (testado em scripts/test-hunts.mjs).
// O jogo (patch-hunts.cjs) e o servidor (via progressao.js) leem estes números.
export const RITMO_HUNT = Object.freeze({
  raioSurgir:16,     // m: os pontos de monstro a até 16 m de alguém já soltam os bichos (antes 5 m e com visão livre)
  raioBloqueio:7,    // m: ninguém renasce com um herói mais perto que isso
  raioRenascer:30,   // m: só renasce com alguém na caçada por perto (poupa o navegador nos mapas vazios)
  renascer:14,       // s depois que o último do bando cai (antes 20 s, um monstro só e com o herói a 5 m do ponto)
  extraBando:1,      // monstros a mais em cada bando da Floresta (2 ou 3 viram 3 ou 4)
  extraToca:1,       // monstros a mais em cada toca dos andares (1 vira 2)
  maxVivos:Object.freeze({floresta:32, andar:24, cemiterio:20}),
  // por monstro: a vida cai um pouco (luta mais corrida), o dano e a XP caem mais (mais monstros por vez)
  vida:.85, dano:.8, xp:.6,
});

const ehFloresta = id => /^floresta\d+$/.test(String(id || ''));
const ehAndar = id => /^andar\d+$/.test(String(id || '')) || id === 'catacumba';

/** Quantos monstros podem estar vivos ao mesmo tempo neste mapa de caça. */
export function maxVivosHunt(mapaId, base = 12) {
  const m = RITMO_HUNT.maxVivos;
  if (ehFloresta(mapaId)) return Math.max(base, m.floresta);
  if (ehAndar(mapaId)) return Math.max(base, m.andar);
  if (mapaId === 'cemiterio') return Math.max(base, m.cemiterio);
  return base;
}

/** Monstros a mais que saem junto com o bando de um ponto (sempre da mesma turma do ponto). */
export function extrasDoPonto(origem, mapaId, rng = Math.random) {
  const turma = [origem?.tipo, ...(origem?.bando || [])].filter(Boolean);
  if (!turma.length) return [];
  const n = ehFloresta(mapaId) ? RITMO_HUNT.extraBando : ehAndar(mapaId) && origem?.toca ? RITMO_HUNT.extraToca : 0;
  return Array.from({length:n}, () => turma[Math.min(turma.length - 1, Math.floor(rng() * turma.length))]);
}

/** O ponto pode renascer? Precisa de alguém na caçada por perto, mas ninguém colado nele. */
export function podeRenascer(distanciaMaisPerto) {
  return Number.isFinite(distanciaMaisPerto) && distanciaMaisPerto >= RITMO_HUNT.raioBloqueio && distanciaMaisPerto <= RITMO_HUNT.raioRenascer;
}
