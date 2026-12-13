// Poder e nível de cada herói de um personagem, lidos do ESTADO DO SERVIDOR (rp_srv.personagens). É a mesma soma da
// ficha do jogo (statsDe no main.js, com os patches): peças vestidas (armadura quebrada não dá defesa), bônus de
// conjunto e pet (a montaria saiu do jogo; só conta se pedir {montaria:true}); depois completarDefesa e poderDetalhe (src/combate/poder.js). Elixires não contam no
// ranking (acabam em minutos). Sem DOM: roda no navegador (testes) e na Edge Function rp-ranking.
import { calcularAtributos, BASE_HEROI } from '../combate/atributos.js';
import { completarDefesa, dividirDefesa } from '../combate/equipamento-combate.js';
import { bonusConjuntoNivel } from '../combate/equipamentos.js';
import { poderDetalhe } from '../combate/poder.js';

const ARMADURA = new Set(['cabeca', 'peito', 'pernas', 'pes']);
const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
function somar(st, alvo) { for (const [k, v] of Object.entries(st || {})) alvo[k] = (alvo[k] || 0) + v; }
// bônus de conjunto com defesa: dividida entre física e mágica pela classe (rpDividirBonus do jogo)
function dividirBonus(b, n) {
  if (!b.defesa) return b;
  const d = dividirDefesa(b.defesa, n);
  return {...b, defesa:d.fisica, resMagica:(b.resMagica || 0) + d.magica};
}
export const nivelDe = (E, n) => Math.max(1, Math.floor(num(E?.nivel?.[n]?.lv) || 1));

/** Atributos do herói n do estado E (como a ficha do jogo). opções: montaria (conta a montaria escolhida), efeitos (elixires). */
export function statsDoEstado(E, n, ITENS, CONJUNTOS, {montaria = false, efeitos = []} = {}) {   // as montarias saíram do jogo
  const t = {vida:0, mana:0, dano:0, danoBase:0, defesa:0, vel:0, regen:0, velAtq:0, recarga:0, critico:0, danoCritico:0};
  const eq = E?.equip?.[n] || {};
  const durabilidade = id => Math.max(0, Math.min(100, Number(E?.durabilidade?.[id] ?? 100)));
  for (const [slot, id] of Object.entries(eq)) if (id && ITENS[id]) {
    const st = ITENS[id].st || {};
    const armadura = ARMADURA.has(slot) || (slot === 'secundaria' && (st.defesa || 0) > 0);
    if (armadura && durabilidade(id) <= 0) { const {defesa, resMagica, ...resto} = st; somar(resto, t); }
    else somar(st, t);
  }
  for (const [c, cj] of Object.entries(CONJUNTOS || {})) {
    const niveis = Object.values(eq).filter(id => id && ITENS[id]?.conj === c).map(id => ITENS[id].nivelItem || 1).sort((a, b) => b - a);
    for (const [q, b] of Object.entries(cj.bonus || {})) if (niveis.length >= +q) somar(dividirBonus(bonusConjuntoNivel(b, niveis.slice(0, +q)), n), t);
  }
  if (E?.pet && ITENS[E.pet]) somar(ITENS[E.pet].st, t);
  for (const st of efeitos || []) somar(st, t);
  if (montaria && E?.montaria && ITENS[E.montaria]) { const {vel = 0, ...outros} = ITENS[E.montaria].st || {}; somar(outros, t); t.velMontaria = vel; }
  return completarDefesa(calcularAtributos(n, nivelDe(E, n), t), t, n);
}
export const poderDoEstado = (E, n, ITENS, CONJUNTOS, opcoes) => poderDetalhe(statsDoEstado(E, n, ITENS, CONJUNTOS, opcoes), n).total;

// os heróis do personagem que entram no ranking: o que ele está usando e os que já passaram do nível 1
export function heroisDoEstado(E) {
  return Object.keys(E?.nivel || {}).filter(h => BASE_HEROI[h] && (h === E.heroi || nivelDe(E, h) >= 2));
}
const nomeValido = n => { const t = String(n ?? '').replace(/\s+/g, ' ').trim(); return t.length >= 2 && [...t].length <= 16 ? t : null; };

/** O que o ranking guarda de um personagem: o nome e uma linha por herói (nível, xp e poder). */
export function linhasDoEstado(E, ITENS, CONJUNTOS) {
  const linhas = [];
  for (const h of heroisDoEstado(E)) {
    let poder;
    try { poder = poderDoEstado(E, h, ITENS, CONJUNTOS); } catch { poder = 30 * nivelDe(E, h); }   // item que o servidor não conhece: só o nível
    linhas.push({heroi:h, nivel:nivelDe(E, h), xp:Math.max(0, Math.floor(num(E.nivel[h]?.xp))), poder:Math.max(0, Math.round(num(poder))), atual:h === E.heroi});
  }
  return {nome:nomeValido(E?._s?.nome) || 'Aventureiro', linhas};
}
