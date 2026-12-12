// Ferreiro do Salão da Guilda: banho de prata. Uma Barra de Prata (cai dos vampiros) e um pouco de ouro deixam uma arma
// com a propriedade Prata (a mesma das armas de prata: +20% de dano contra vampiros). Fica guardado no personagem, na
// lista `prata` (ids das armas banhadas). Usado pelo jogo (lojas.js e patch-lucro.cjs) e pelo servidor (motor.js).
import { PROPRIEDADES } from '../andares/regras.js';
export const BARRA = 'barra_prata';
export const TEXTO_PRATA = PROPRIEDADES.prata.txt;
// ouro do banho: cresce com o nível da arma
export const custoPrata = it => Math.round(50 + 5 * Math.max(1, Number(it?.nivelItem) || 1));
const contar = (mochila, id) => (Array.isArray(mochila) ? mochila : []).reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
// a arma já é de prata? (feita de prata ou banhada)
export const ehDePrata = (ITENS, prata, id) => !!ITENS[id]?.prop?.includes('prata') || (Array.isArray(prata) && prata.includes(id));
// o personagem tem a arma? (mochila, equipada em qualquer herói ou na bag save)
export function possui(estado, id) {
  if (!id || !estado) return false;
  if (contar(estado.mochila, id) > 0) return true;
  if (Object.values(estado.equip || {}).some(eq => eq && Object.values(eq).includes(id))) return true;
  return (estado.guilda?.bagSave || []).some(s => s && s.id === id);
}
// por que não dá para banhar (null = dá)
export function motivoPrata(ITENS, estado, id) {
  const it = ITENS[id];
  if (!it || it.tipo !== 'arma') return 'Só armas podem ser banhadas em prata.';
  if (!possui(estado, id)) return 'Você não tem essa arma.';
  if (ehDePrata(ITENS, estado.prata, id)) return 'Essa arma já é de prata.';
  if (contar(estado.mochila, BARRA) < 1) return 'Falta uma Barra de Prata (cai dos vampiros).';
  const custo = custoPrata(it);
  if ((Number(estado.ouro) || 0) < custo) return `Faltam ${custo - (Number(estado.ouro) || 0)} de ouro.`;
  return null;
}
// a lista guardada, limpa: só ids de armas que o personagem ainda tem, sem repetição (vendeu ou excluiu: sai da lista)
export function prataValida(estado, ITENS = null) {
  const out = [];
  for (const id of Array.isArray(estado?.prata) ? estado.prata : []) {
    if (typeof id !== 'string' || out.includes(id) || out.length >= 300) continue;
    if (ITENS && ITENS[id]?.tipo !== 'arma') continue;
    if (possui(estado, id)) out.push(id);
  }
  return out;
}
