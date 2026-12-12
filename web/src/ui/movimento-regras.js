// Modo de movimento no computador e teclas (a parte sem tela, testável). O jogador escolhe andar pelo mouse ou por
// W A S D, e pode trocar a tecla de cada ação (teclas-regras.js). Teclas de fábrica:
// mouse: clique direito anda e ataca · A ataca no cursor (kitar) · S para · habilidades em Q W E R (e 1 a 4)
// wasd:  W A S D andam · Espaço ataca o monstro mais perto (segurar continua caçando) · clique esquerdo num monstro
//        ataca · habilidades em 1 2 3 4 (o W é para andar; 5 e 6 seguem nas poções, tudo na mesma fileira)
// Nos dois modos o clique direito continua andando e atacando, as setas sempre andam e segurar a tecla da habilidade
// mostra a mira no cursor.
import { CHAVE_TECLAS, MOVIMENTO, normalizarTeclas, teclasDoModo, nomeTecla } from './teclas-regras.js';
export const CHAVE_MOVIMENTO = 'rupterya-movimento';
export const MODOS = ['mouse', 'wasd'];
export const armazenamentoPadrao = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function lerModo(arm = armazenamentoPadrao()) {
  try { return arm?.getItem(CHAVE_MOVIMENTO) === 'wasd' ? 'wasd' : 'mouse'; } catch { return 'mouse'; }
}
export function lerTeclas(arm = armazenamentoPadrao()) {
  try { return normalizarTeclas(JSON.parse(arm?.getItem(CHAVE_TECLAS) || 'null')); } catch { return normalizarTeclas(null); }
}
// a tecla mostrada na habilidade i (0 a 3): a principal; sem principal, a alternativa; sem nenhuma, um traço
export function rotuloHab(i, mapa = teclasDoModo(lerModo(), lerTeclas()), layout = null) {
  const t = mapa['hab' + (i + 1)] || ['', ''];
  return nomeTecla(t[0] || t[1], layout) || '—';
}
// direção pedida pelas teclas, em -1..1 por eixo (x: direita, z: para baixo na tela): as setas e as teclas de andar
export function direcaoTeclas(teclas, mapa) {
  const t = c => (teclas.has(c) ? 1 : 0), k = id => (mapa[id] || []).some(c => c && teclas.has(c)) ? 1 : 0;
  const x = t('ArrowRight') - t('ArrowLeft') + k('direita') - k('esquerda'), z = t('ArrowDown') - t('ArrowUp') + k('baixo') - k('cima');
  return [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, z))];
}
export const ehMovimento = (mapa, code) => !!code && MOVIMENTO.some(id => (mapa[id] || []).includes(code));
// texto de ajuda dos controles (painel Teclas); nomes: as quatro habilidades do herói, em minúsculas
export function ajudaControles(modo, nomes, mapa, layout = null) {
  const k = id => { const t = mapa[id] || ['', '']; return nomeTecla(t[0] || t[1], layout); };
  const anda = MOVIMENTO.map(k);
  const l1 = [];
  if (anda.some(Boolean)) l1.push(`<b>${anda.map(x => x || '—').join(' ')}</b> andam`);
  l1.push('<b>clique direito</b> anda e ataca');
  if (modo === 'wasd') l1.push('<b>clique esquerdo</b> num monstro ataca');
  if (k('atacar')) l1.push(`<b>${k('atacar')}</b> ataca o mais perto (segure para continuar)`);
  if (k('atacarCursor')) l1.push(`<b>${k('atacarCursor')}</b> ataca no cursor (kitar)`);
  if (k('parar')) l1.push(`<b>${k('parar')}</b> para`);
  const habs = nomes.map((n, i) => `<b>${rotuloHab(i, mapa, layout)}</b> ${n}`).join(' · ');
  const extra = [['trocarHeroi', 'troca de herói'], ['auto', 'automático'], ['pocaoVida', 'poção de vida'], ['pocaoMana', 'poção de mana']]
    .filter(([id]) => k(id)).map(([id, t]) => `<b>${k(id)}</b> ${t}`);
  extra.push('<b>F7</b> ajustar HUD');
  return `<div>${l1.join(' · ')}</div><div>${habs}</div><div>Segure a tecla para ver a mira no cursor; solte para lançar</div><div>${extra.join(' · ')}</div>`;
}
