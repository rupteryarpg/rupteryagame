// Corpos sólidos sem prisão: o herói continua não atravessando um monstro de passagem, mas
// 1) quando encosta num corpo, escorrega pela lateral dele em vez de parar seco;
// 2) se fica tentando andar, os corpos seguram quase todo o passo por um instante e não sobra nenhuma saída (dois
//    esqueletos e uma lápide, um monstro de cada lado num corredor), ele se espreme entre eles por um momento curto e
//    sai do cerco. Com uma saída livre, nada muda: dá para contornar, como antes.
import { bloquearPassagemPorCorpos } from './colisao-corpos.js';

export const ANTI_TRAP = Object.freeze({
  espera:.45,      // segundos seguidos com o passo segurado pelos corpos antes de liberar
  fantasma:.75,    // segundos em que os corpos não seguram o herói depois disso
  segurado:.35,    // o passo conta como segurado quando andou menos que 35% do que queria
});

/**
 * Move de origem até destino respeitando os corpos, escorregando pela lateral do primeiro corpo encostado.
 * Altera destino. Devolve true se algum corpo segurou parte do passo.
 */
export function deslizarEntreCorpos(origem, destino, entidades, raioHeroi = .38) {
  const quer = {x:destino.x, z:destino.z};
  if (!bloquearPassagemPorCorpos(origem, destino, entidades, raioHeroi)) return false;
  // o que sobrou do passo, sem a parte que entra no corpo mais perto: escorrega na tangente
  const rx = quer.x - destino.x, rz = quer.z - destino.z;
  let corpo = null, menor = Infinity;
  for (const e of entidades) {
    if (!e || e.morto || e.sumir || e.estado === 'subindo') continue;
    const p = e.g?.position ?? e.pos; if (!p) continue;
    const d = Math.hypot(destino.x - p.x, destino.z - p.z) - (e.T?.raio ?? e.raio ?? .4);
    if (d < menor) { menor = d; corpo = p; }
  }
  if (!corpo) return true;
  let nx = destino.x - corpo.x, nz = destino.z - corpo.z; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n;
  const dentro = rx * nx + rz * nz;
  const tx = rx - dentro * nx, tz = rz - dentro * nz;
  if (Math.hypot(tx, tz) < 1e-4) return true;
  // um fio para fora do corpo, para o deslize nunca contar como "entrar" nele
  const inicio = {x:destino.x, z:destino.z}, fim = {x:destino.x + tx + nx * .002, z:destino.z + tz + nz * .002};
  bloquearPassagemPorCorpos(inicio, fim, entidades, raioHeroi);
  destino.x = fim.x; destino.z = fim.z;
  return true;
}

/** Relógio do cerco: diz quando os corpos deixam de segurar o herói por um instante. */
export function criarAntiTrap(cfg = ANTI_TRAP) {
  let preso = 0, livreAte = -Infinity;
  return {
    livre: agora => agora < livreAte,
    /** quer: quanto o herói queria andar neste quadro (m); andou: quanto andou depois dos corpos;
     *  cercado(): diz se não sobrou nenhuma direção livre (só é perguntado quando o tempo segurado vence). */
    passo(agora, dt, quer, andou, cercado = () => true) {
      if (agora < livreAte) return false;
      if (quer > 1e-4 && andou < quer * cfg.segurado) preso += dt;
      else preso = Math.max(0, preso - dt * 2);
      if (preso < cfg.espera) return false;
      preso = 0;
      if (!cercado()) return false;
      livreAte = agora + cfg.fantasma; return true;
    },
    zerar() { preso = 0; livreAte = -Infinity; },
  };
}
