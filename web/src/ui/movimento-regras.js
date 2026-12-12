// Modo de movimento no computador (a parte sem tela, testável): o jogador escolhe andar pelo mouse ou por W A S D.
// mouse: clique direito anda e ataca · A ataca no cursor (kitar) · S para · habilidades em Q W E R (e 1 a 4)
// wasd:  W A S D andam (as setas também) · Espaço ataca o monstro mais perto (segurar continua caçando) · clique esquerdo
//        num monstro ataca · habilidades em 1 2 3 4 (o W é para andar; 5 e 6 seguem nas poções, tudo na mesma fileira)
// Nos dois modos o clique direito continua andando e atacando, e segurar a tecla da habilidade mostra a mira no cursor.
export const CHAVE_MOVIMENTO = 'rupterya-movimento';
export const MODOS = ['mouse', 'wasd'];
export const ROTULOS = {mouse:['Q', 'W', 'E', 'R'], wasd:['1', '2', '3', '4']};
export const TECLAS_HAB = {
  mouse:{KeyQ:0, KeyW:1, KeyE:2, KeyR:3, Digit1:0, Digit2:1, Digit3:2, Digit4:3},
  wasd:{Digit1:0, Digit2:1, Digit3:2, Digit4:3},
};
export const armazenamentoPadrao = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function lerModo(arm = armazenamentoPadrao()) {
  try { return arm?.getItem(CHAVE_MOVIMENTO) === 'wasd' ? 'wasd' : 'mouse'; } catch { return 'mouse'; }
}
export const rotuloHab = (i, modo = lerModo()) => (ROTULOS[modo] || ROTULOS.mouse)[i];
// direção pedida pelas teclas, em -1..1 por eixo (x: direita, z: para baixo na tela). Setas sempre; W A S D só no modo wasd.
export function direcaoTeclas(teclas, modo) {
  const t = c => (teclas.has(c) ? 1 : 0);
  let x = t('ArrowRight') - t('ArrowLeft'), z = t('ArrowDown') - t('ArrowUp');
  if (modo === 'wasd') { x += t('KeyD') - t('KeyA'); z += t('KeyS') - t('KeyW'); }
  return [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, z))];
}
// texto de ajuda dos controles (painel Teclas); nomes: as quatro habilidades do herói, em minúsculas
export function ajudaControles(modo, nomes) {
  const r = ROTULOS[modo] || ROTULOS.mouse;
  const habs = `<div>${nomes.map((n, i) => `<b>${r[i]}</b> ${n}`).join(' · ')}</div><div>Segure a tecla para ver a mira no cursor; solte para lançar</div>`;
  if (modo === 'wasd') return `<div><b>W A S D</b> andam · <b>Espaço</b> ataca o mais perto (segure para continuar) · <b>clique esquerdo</b> num monstro ataca</div>` + habs;
  return `<div><b>Clique direito</b> anda e ataca · <b>A</b> ataca no cursor (kitar) · <b>S</b> para</div>` + habs;
}
