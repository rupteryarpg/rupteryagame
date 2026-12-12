// Ferreiro do Salão da Guilda. Usado pelo jogo (lojas.js, patch-lucro.cjs e patch-poder.cjs) e pelo servidor (motor.js).
//  - Banho de prata na arma: uma Barra de Prata (cai dos goblins da floresta) e um pouco de ouro dão a propriedade Prata
//    (a mesma das armas de prata: +20% de dano contra vampiros). Fica na lista `prata` (ids das armas banhadas).
//  - Propriedades na armadura: qualquer peça de cabeça, peito, pernas ou pés, vestida ou na mochila, ganha Prata, Selo
//    Rúnico, Anticorte, Anti-impacto ou Antiperfuração, nível 1 a 3 (regras em src/combate/poder.js). Fica em `props`
//    ({id da peça: {Blood:n, ...}}). Como o save guarda o id do item, a propriedade vale para as cópias iguais da peça.
import { PROPRIEDADES } from '../andares/regras.js';
import { PROPRIEDADES_FORJA, NIVEL_MAX_PROP, MATERIAL_POR_NIVEL, pecaComProp } from '../combate/poder.js';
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
  if (contar(estado.mochila, BARRA) < 1) return 'Falta uma Barra de Prata (cai dos goblins da floresta).';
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

// ---------------------------------------------------------------- propriedades na armadura
// ouro de um nível: cresce com o nível da peça e com o nível da propriedade
export const custoPropOuro = (it, nivel) => Math.round((40 + 4 * Math.max(1, Number(it?.nivelItem) || 1)) * Math.max(1, nivel));
export const nivelProp = (props, id, t) => Math.max(0, Math.min(NIVEL_MAX_PROP, Math.floor(Number(props?.[id]?.[t]) || 0)));
// o que custa subir a propriedade t da peça id para o próximo nível (null = já está no máximo ou não dá)
export function custoProp(ITENS, props, id, t) {
  const def = PROPRIEDADES_FORJA[t], it = ITENS[id], n = nivelProp(props, id, t) + 1;
  if (!def || !pecaComProp(it) || n > NIVEL_MAX_PROP) return null;
  return {nivel:n, mat:def.mat, qtd:MATERIAL_POR_NIVEL[n], ouro:custoPropOuro(it, n)};
}
// por que não dá para subir (null = dá)
export function motivoProp(ITENS, estado, id, t) {
  const def = PROPRIEDADES_FORJA[t], it = ITENS[id];
  if (!def) return 'Propriedade desconhecida.';
  if (!pecaComProp(it)) return 'Só peças de cabeça, peito, pernas ou pés ganham propriedades.';
  if (!possui(estado, id)) return 'Você não tem essa peça.';
  const c = custoProp(ITENS, estado.props, id, t);
  if (!c) return `${def.nome} já está no nível ${NIVEL_MAX_PROP} nesta peça.`;
  const tem = contar(estado.mochila, c.mat);
  if (tem < c.qtd) return `Faltam ${c.qtd - tem} × ${ITENS[c.mat]?.nome || c.mat}.`;
  if ((Number(estado.ouro) || 0) < c.ouro) return `Faltam ${c.ouro - (Number(estado.ouro) || 0)} de ouro.`;
  return null;
}
// sobe um nível: tira o material (do fim da mochila para o começo) e o ouro. Muda o estado só se der certo.
export function subirProp(ITENS, estado, id, t) {
  const erro = motivoProp(ITENS, estado, id, t); if (erro) return {ok:false, msg:erro};
  const c = custoProp(ITENS, estado.props, id, t);
  let falta = c.qtd;
  for (let i = estado.mochila.length - 1; i >= 0 && falta; i--) {
    const s = estado.mochila[i]; if (s?.id !== c.mat) continue;
    const k = Math.min(falta, s.n); falta -= k;
    estado.mochila[i] = s.n - k > 0 ? {...s, n:s.n - k} : null;
  }
  estado.ouro -= c.ouro;
  estado.props = {...(estado.props || {}), [id]:{...(estado.props?.[id] || {}), [t]:c.nivel}};
  return {ok:true, nivel:c.nivel, custo:c.ouro, msg:`${ITENS[id].nome}: ${PROPRIEDADES_FORJA[t].nome} ${c.nivel}. -${c.qtd} ${ITENS[c.mat]?.nome || c.mat}, -${c.ouro} ouro.`};
}
// as propriedades guardadas, limpas: só peças que o personagem ainda tem, propriedades conhecidas, nível 1 a 3
export function propsValidas(estado, ITENS) {
  const out = {}, p = estado?.props;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
  let n = 0;
  for (const [id, v] of Object.entries(p)) {
    if (n >= 300 || !v || typeof v !== 'object' || !pecaComProp(ITENS[id]) || !possui(estado, id)) continue;
    const l = {};
    for (const t of Object.keys(PROPRIEDADES_FORJA)) { const k = nivelProp(p, id, t); if (k) l[t] = k; }
    if (Object.keys(l).length) { out[id] = l; n++; }
  }
  return out;
}
